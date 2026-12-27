import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { createGameServer, gameRecord } from '../server/game-server.js';
import { createAdminRenderer } from '../server/admin-report.js';
import { createAuthService } from '../server/auth.js';

function client(url,cookie) {
  const ws=new WebSocket(url,{headers:{cookie}}),messages=[],waiters=[];
  ws.on('message',bytes=>{
    const m=JSON.parse(bytes.toString());messages.push(m);
    for(const w of [...waiters])if(w.type===m.type){waiters.splice(waiters.indexOf(w),1);w.resolve(m);}
  });
  const wait=type=>{
    const existing=messages.find(m=>m.type===type);
    if(existing){messages.splice(messages.indexOf(existing),1);return Promise.resolve(existing);}
    return new Promise((resolve,reject)=>{
      const w={type,resolve:m=>{clearTimeout(timer);messages.splice(messages.indexOf(m),1);resolve(m);}};
      const timer=setTimeout(()=>reject(Error('Timed out waiting for '+type)),4000);waiters.push(w);
    });
  };
  return {ws,wait,send:m=>ws.send(JSON.stringify(m))};
}

async function register(address,username) {
  const response=await fetch('http://'+address+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({username,password:'test-pass-123'})});
  assert.equal(response.status,200);return response.headers.get('set-cookie').split(';')[0];
}

test('accounts persist in SQLite and admin access requires admin login',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'office-accounts-')),dataFile=join(dir,'game.json'),accountFile=join(dir,'accounts.sqlite');
  const auth=await createAuthService({accountFile});await auth.createAdmin({username:'admin',password:'admin-test-password'});auth.close();
  const game=await createGameServer({dataFile,accountFile});game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
  const base='http://127.0.0.1:'+game.server.address().port;
  try {
    assert.equal((await fetch(base+'/',{redirect:'manual'})).status,302);
    const player=await register(base.slice(7),'player');
    assert.equal((await fetch(base+'/admin',{headers:{cookie:player},redirect:'manual'})).status,302);
    const bad=await fetch(base+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'admin',password:'wrong'})});
    assert.equal(bad.status,401);
    const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'admin',password:'admin-test-password'})});
    assert.equal((await login.json()).redirect,'/admin');const cookie=login.headers.get('set-cookie').split(';')[0];
    assert.equal((await fetch(base+'/admin',{headers:{cookie}})).status,200);
    await fetch(base+'/api/auth/logout',{method:'POST',headers:{cookie}});
    assert.equal((await fetch(base+'/admin',{headers:{cookie},redirect:'manual'})).status,302);
  } finally {await game.close();await rm(dir,{recursive:true,force:true});}
});

test('server exchanges presence, chat and rankings and persists guest records',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'office-multi-'));
  const dataFile=join(dir,'game.json'),pageFile=join(dir,'page.html');
  await writeFile(pageFile,'<h1>Game</h1>');
  const game=await createGameServer({dataFile,pageFile});
  game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
  const address='127.0.0.1:'+game.server.address().port;
  const cookieA=await register(address,'alice'),cookieB=await register(address,'binh');
  const a=client('ws://'+address,cookieA),b=client('ws://'+address,cookieB);
  try {
    assert.equal(await (await fetch('http://'+address,{headers:{cookie:cookieA}})).text(),'<h1>Game</h1>');
    await a.wait('welcome');await b.wait('welcome');
    a.send({type:'join',name:'An',profile:{xp:10,avatar:'linh',position:{x:22,y:25}}});
    const joinedA=await a.wait('joined');
    b.send({type:'join',name:'Bình',profile:{xp:20,avatar:'ha',position:{x:23,y:25}}});
    const joinedB=await b.wait('joined');assert.notEqual(joinedA.id,joinedB.id);
    b.send({type:'chat',text:'Chào mọi người'});
    const message=(await a.wait('chat')).message;
    assert.equal(message.text,'Chào mọi người');assert.equal(message.playerId,joinedB.id);
    await new Promise(r=>setTimeout(r,450));
    const live=JSON.parse(await readFile(dataFile,'utf8'));
    assert.equal(live.online.count,2);assert.ok(live.online.playerIds.includes(joinedA.id));
    assert.ok(live.activity.some(e=>e.type==='chat' && e.playerId===joinedB.id));
    assert.match(await readFile(join(dir,'admin-live.html'),'utf8'),/http-equiv="refresh"/);
    a.send({type:'state',revision:joinedA.revision,name:'An',profile:{xp:35,invoiceCorrect:2,turn:1,
      notes:[{kind:'invoice',correct:true,lesson:'Đối chiếu hóa đơn'}]}});
    for(let i=0;i<30 && game.ranking()[0]?.xp!==35;i++)await new Promise(r=>setTimeout(r,20));
    assert.equal(game.ranking()[0].name,'An');
    a.send({type:'move',x:24,y:26,facing:'SE',moving:true});
    for(let i=0;i<30;i++) {
      const p=await b.wait('presence');
      if(p.players.some(v=>v.id===joinedA.id && v.x===24))break;
    }
    a.send({type:'move',x:24,y:26,facing:'SE',moving:false,action:'water'});
    let watering=false;
    for(let i=0;i<30;i++) {
      const p=await b.wait('presence');
      if(p.players.some(v=>v.id===joinedA.id && v.action==='water')){watering=true;break;}
    }
    assert.equal(watering,true);
  } finally {
    a.ws.close();b.ws.close();await Promise.all([once(a.ws,'close'),once(b.ws,'close')]);
    await game.close();
    const saved=JSON.parse(await readFile(dataFile,'utf8'));
    assert.equal(saved.players.length,2);assert.equal(saved.chat.length,1);
    assert.equal(saved.online.count,0);assert.ok(saved.activity.some(e=>e.type==='leave'));
    assert.ok(saved.activity.some(e=>e.type==='result' && e.name==='An' && e.correct));
    await rm(dir,{recursive:true,force:true});
  }
});

test('admin report embeds a readable snapshot and standalone editor',async()=>{
  const render=await createAdminRenderer();
  const snapshot={players:[{id:'1',name:'<Tên>'}],activity:[],online:{count:1,playerIds:['1']}};
  const html=render(snapshot),json=html.match(/<script id="snapshot" type="application\/json">(.*?)<\/script>/s)[1];
  assert.deepEqual(JSON.parse(json),snapshot);assert.ok(!json.includes('<'));
  assert.match(render(null),/<script id="snapshot" type="application\/json">null/);
});

test('game data is compressed and reusable while each HTML response keeps its own account',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'office-cache-'));
  const game=await createGameServer({dataFile:join(dir,'game.json')});
  game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
  const host='127.0.0.1:'+game.server.address().port,base='http://'+host;
  try {
    const alice=await register(host,'cachealice'),bob=await register(host,'cachebob');
    const first=await fetch(base+'/',{headers:{cookie:alice,'accept-encoding':'gzip'}});
    assert.equal(first.headers.get('content-encoding'),'gzip');assert.equal(first.headers.get('cache-control'),'no-store');
    const html=await first.text();assert.ok(html.includes('cachealice'));assert.ok(!html.includes('cachebob'));
    const path=html.match(/src="(\/game-data\.[a-f0-9]{20}\.js)"/)?.[1];assert.ok(path);
    const animationUrls=JSON.parse(html.match(/window\.GAME_ANIMATION_URLS=(\{[^;]+\});/)?.[1] || '{}');
    assert.equal(Object.keys(animationUrls).length,12);assert.equal(new Set(Object.values(animationUrls)).size,12);
    const secondHtml=await (await fetch(base+'/',{headers:{cookie:bob}})).text();
    assert.ok(secondHtml.includes('cachebob'));assert.ok(!secondHtml.includes('cachealice'));assert.ok(secondHtml.includes(path));
    const data=await fetch(base+path,{headers:{'accept-encoding':'gzip'}});
    assert.equal(data.headers.get('content-encoding'),'gzip');assert.match(data.headers.get('cache-control'),/immutable/);
    const script=await data.text();assert.ok(script.startsWith('const GAME_DATA = '));assert.ok(!script.includes('cachealice'));
    const payload=JSON.parse(script.slice('const GAME_DATA = '.length).trim().slice(0,-1));
    assert.ok(payload.config.sprites.minh.clips.idle.src);
    assert.equal(payload.config.sprites.minh.clips.walk.src,undefined);
    const animation=await fetch(base+animationUrls.minh,{headers:{'accept-encoding':'gzip'}});
    assert.equal(animation.status,200);assert.equal(animation.headers.get('content-encoding'),'gzip');
    assert.ok((await animation.text()).includes('window.GAME_ANIMATIONS["minh"]'));
    const uncompressed=await fetch(base+path,{headers:{'accept-encoding':'gzip;q=0'}});
    assert.equal(uncompressed.headers.get('content-encoding'),null);
  } finally {await game.close();await rm(dir,{recursive:true,force:true});}
});

test('game records keep game progress fields',()=>{
  assert.deepEqual(gameRecord(null),{});
  assert.deepEqual(gameRecord({xp:12,avatar:'ha',position:{x:1,y:2}}),{xp:12,avatar:'ha',position:{x:1,y:2}});
  const record=gameRecord({xp:12,restedDay:4,history:{invoice:[1,2]},penalty:null,
    jail:{until:123,returnPosition:{x:2,y:3}},timed:true});
  assert.deepEqual(record,{xp:12,restedDay:4,history:{invoice:[1,2]},penalty:null,
    jail:{until:123,returnPosition:{x:2,y:3}},timed:true});
});

test('account saves resume after restart and admin edits propagate to a live player',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'office-resume-')),dataFile=join(dir,'game.json');
  const setup=await createAuthService({accountFile:join(dir,'accounts.sqlite')});
  await setup.createAdmin({username:'admin',password:'admin-test-password'});setup.close();
  let game=await createGameServer({dataFile});
  const listen=async()=>{game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
    return 'ws://127.0.0.1:'+game.server.address().port;};
  const disconnect=async c=>{c.ws.close();await once(c.ws,'close');};
  try {
    const address=(await listen()).slice(5);let cookie=await register(address,'mai');
    let a=client('ws://'+address,cookie);await a.wait('welcome');
    a.send({type:'join',name:'Mai',profile:{xp:42,avatar:'ha',restedDay:3}});
    const {id}=await a.wait('joined');await disconnect(a);await game.close();
    game=await createGameServer({dataFile});const address2=(await listen()).slice(5);
    const response=await fetch('http://'+address2+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'mai',password:'test-pass-123'})});
    cookie=response.headers.get('set-cookie').split(';')[0];a=client('ws://'+address2,cookie);await a.wait('welcome');
    a.send({type:'join',name:'Mai',profile:{xp:0}});const loaded=await a.wait('joined');
    assert.equal(loaded.id,id);assert.equal(loaded.profile.xp,42);assert.equal(loaded.profile.restedDay,3);
    const admin=await fetch('http://'+address2+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'admin',password:'admin-test-password'})});
    const adminCookie=admin.headers.get('set-cookie').split(';')[0];
    const patch=(c,xp)=>fetch('http://'+address2+'/api/admin/players/'+id,{method:'PATCH',headers:{cookie:c,'content-type':'application/json'},body:JSON.stringify({name:'Mai mới',xp})});
    assert.equal((await patch(cookie,100)).status,403);
    assert.equal((await patch(adminCookie,100)).status,200);
    const updated=await a.wait('profile-updated');assert.equal(updated.profile.xp,100);
    a.send({type:'state',revision:loaded.revision,name:'Mai',profile:{xp:1}});
    assert.equal((await a.wait('profile-updated')).profile.xp,100);
    await disconnect(a);
  } finally {
    await game.close();const data=JSON.parse(await readFile(dataFile,'utf8'));
    assert.equal(data.players.length,1);await rm(dir,{recursive:true,force:true});
  }
});
