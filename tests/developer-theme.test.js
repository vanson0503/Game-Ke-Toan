import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {createAuthService} from '../server/auth.js';
import {createGameServer} from '../server/game-server.js';

test('developer access controls map and broadcasts the shared pink palette',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'chill-developer-')),dataFile=join(dir,'game.json'),accountFile=join(dir,'accounts.sqlite');
  const auth=await createAuthService({accountFile});await auth.createAdmin({username:'admin',password:'admin-password-123'});auth.close();
  let game=await createGameServer({dataFile,accountFile});game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
  let base='http://127.0.0.1:'+game.server.address().port;const sockets=[];
  const post=(path,body,cookie)=>fetch(base+path,{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify(body)});
  const register=async username=>{
    const response=await post('/api/auth/register',{username,password:'player-password-123'},'');
    return {user:(await response.json()).user,cookie:response.headers.get('set-cookie').split(';')[0]};
  };
  const receive=(ws,type)=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{ws.off('message',handler);reject(Error('Timeout '+type));},4000);
    const handler=bytes=>{const message=JSON.parse(bytes.toString());if(message.type!==type)return;
      clearTimeout(timer);ws.off('message',handler);resolve(message);};ws.on('message',handler);
  });
  try {
    const adminLogin=await post('/api/auth/login',{username:'admin',password:'admin-password-123'},'');
    const adminCookie=adminLogin.headers.get('set-cookie').split(';')[0],developer=await register('designer'),viewer=await register('viewer');
    const path='/api/admin/accounts/'+developer.user.id+'/developer';
    assert.equal((await post(path,{developer:true},developer.cookie)).status,403);
    assert.equal((await post('/api/world/pink-tone',{enabled:true},viewer.cookie)).status,403);
    assert.equal((await fetch(base+'/admin/map',{headers:{cookie:viewer.cookie}})).status,403);
    assert.equal((await post(path,{developer:true},adminCookie)).status,200);
    assert.equal((await fetch(base+'/admin/map',{headers:{cookie:developer.cookie}})).status,200);
    const snapshot=await (await fetch(base+'/api/admin/map',{headers:{cookie:developer.cookie}})).json();
    assert.equal((await fetch(base+'/api/admin/map',{method:'PUT',headers:{cookie:developer.cookie,'content-type':'application/json'},
      body:JSON.stringify({objects:snapshot.base,floors:[]})})).status,200);
    const designerPage=await (await fetch(base+'/',{headers:{cookie:developer.cookie}})).text();
    assert.match(designerPage,/"developer":true/);
    const open=async cookie=>{const ws=new WebSocket(base.replace('http:','ws:'),{headers:{cookie}});sockets.push(ws);await once(ws,'open');return ws;};
    const devSocket=await open(developer.cookie),viewerSocket=await open(viewer.cookie);
    const devTheme=receive(devSocket,'world-theme'),viewerTheme=receive(viewerSocket,'world-theme');
    assert.equal((await post('/api/world/pink-tone',{enabled:true},developer.cookie)).status,200);
    assert.equal((await devTheme).pinkTone,true);assert.equal((await viewerTheme).pinkTone,true);
    assert.equal(JSON.parse(await readFile(dataFile,'utf8')).appearance.pinkTone,true);
    const revocation=receive(devSocket,'developer-updated');
    assert.equal((await post(path,{developer:false},adminCookie)).status,200);
    assert.equal((await revocation).developer,false);
    assert.equal((await post('/api/world/pink-tone',{enabled:false},developer.cookie)).status,403);
    assert.equal((await fetch(base+'/admin/map',{headers:{cookie:developer.cookie}})).status,403);
    for(const ws of sockets)ws.close();await game.close();
    game=await createGameServer({dataFile,accountFile});game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
    base='http://127.0.0.1:'+game.server.address().port;
    const login=await post('/api/auth/login',{username:'viewer',password:'player-password-123'},'');
    const page=await (await fetch(base+'/',{headers:{cookie:login.headers.get('set-cookie').split(';')[0]}})).text();
    assert.match(page,/window\.GAME_WORLD_THEME=\{"pinkTone":true\}/);
  } finally {for(const ws of sockets)ws.close();await game.close();await rm(dir,{recursive:true,force:true});}
});
