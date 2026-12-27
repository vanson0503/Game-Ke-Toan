import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {createMapEditor} from '../server/map-editor.js';
import {applyMapLayout} from '../src/map-layout.js';
import {createAuthService} from '../server/auth.js';
import {createGameServer} from '../server/game-server.js';

const config=async name=>JSON.parse(await readFile(new URL('../config/'+name+'.json',import.meta.url),'utf8'));

test('map edits persist and update scenery and assigned staff seats',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'chill-map-'));
  try {
    const editor=await createMapEditor(process.cwd(),dir),snapshot=editor.snapshot();
    assert.equal(snapshot.assets.length,504);
    assert.equal(snapshot.assets.filter(a=>a.id.startsWith('studio_')).length,300);
    assert.equal(snapshot.assets.filter(a=>a.id.startsWith('studio_') && a.label.includes('hồng')).length,150);
    assert.equal(snapshot.assets.filter(a=>a.id.startsWith('feature_')).length,60);
    const objects=structuredClone(snapshot.base),asset=snapshot.assets[0];
    const chair=objects.find(o=>o.id==='furniture:reception-6');chair.x+=.25;
    objects.push({id:'new_demo',asset:asset.id,x:60,y:30,w:asset.w,h:asset.d,yaw:0,source:'new'});
    const saved=await editor.save({objects,floors:[{x:60,y:32,w:2,h:2,kind:'path'}]});
    const reopened=await createMapEditor(process.cwd(),dir);
    assert.deepEqual(reopened.current(),saved);
    const gameConfig={world:await config('world'),exterior:await config('exterior'),roomDecor:await config('room-decor'),
      furniture:await config('furniture'),characters:await config('characters')};
    const oldX=gameConfig.characters.find(c=>c.workSeat==='reception-6').x;
    applyMapLayout(gameConfig,saved);
    assert.equal(gameConfig.characters.find(c=>c.workSeat==='reception-6').x,oldX+.25);
    assert.ok(gameConfig.exterior.props.some(p=>p.custom && p.asset===asset.id));
    assert.equal(gameConfig.mapLayout.floors[0].kind,'path');
    await assert.rejects(editor.save({objects:[...objects,{...objects.at(-1),id:'new_bad',x:-1}],floors:[]}));
    const withoutChair=await editor.save({objects:objects.filter(o=>o.id!==chair.id),floors:[]});
    const removed={world:await config('world'),exterior:await config('exterior'),roomDecor:await config('room-decor'),
      furniture:await config('furniture'),characters:await config('characters')};
    applyMapLayout(removed,withoutChair);
    assert.ok(!removed.furniture.some(f=>f.id==='reception-6'));
    assert.equal(removed.characters.find(c=>c.id==='minh').workSeat,undefined);
    const rooms=structuredClone(snapshot.baseRooms),reception=rooms.find(r=>r.id==='reception');
    reception.x++;reception.name='Sảnh đón khách';reception.door.offset=5;
    const moved=structuredClone(snapshot.base);
    for(const o of moved)if(o.source==='furniture' && o.id.startsWith('furniture:reception-'))o.x++;
    const roomLayout=await editor.save({objects:moved,floors:[],rooms});
    const fresh={world:await config('world'),exterior:await config('exterior'),roomDecor:await config('room-decor'),
      furniture:await config('furniture'),characters:await config('characters')};
    const before=fresh.characters.find(c=>c.workSeat==='reception-6').x;
    applyMapLayout(fresh,roomLayout);
    assert.equal(fresh.world.rooms[0].name,'Sảnh đón khách');
    assert.equal(fresh.world.rooms[0].x,27);
    assert.equal(fresh.characters.find(c=>c.workSeat==='reception-6').x,before+1);
    reception.x=1;reception.y=1;
    await assert.rejects(editor.save({objects:moved,floors:[],rooms}));
  } finally {await rm(dir,{recursive:true,force:true});}
});

test('wall and table placements persist at the correct height and existing scenery can be removed',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'chill-mount-'));
  try {
    const editor=await createMapEditor(process.cwd(),dir),s=editor.snapshot(),objects=structuredClone(s.base);
    const table=objects.find(o=>o.id==='furniture:reception-0');
    const computer=s.assets.find(a=>a.id==='computer'),clock=s.assets.find(a=>a.id==='wall_clock');
    objects.push({id:'new_computer',asset:computer.id,source:'new',x:table.x+.5,y:table.y+.2,w:computer.w,h:computer.d,
      yaw:0,mount:{type:'surface',target:table.id}});
    objects.push({id:'new_clock',asset:clock.id,source:'new',x:30,y:1.05,w:clock.w,h:clock.d,yaw:0,
      mount:{type:'wall',room:'reception',side:'north',along:5,height:1.6}});
    const saved=await editor.save({objects,floors:[]});
    assert.equal(saved.objects.find(o=>o.id==='new_computer').elevation,1.07);
    assert.ok(Math.abs(saved.objects.find(o=>o.id==='new_clock').elevation-1.3)<.001);
    const game={world:await config('world'),exterior:await config('exterior'),roomDecor:await config('room-decor'),
      furniture:await config('furniture'),characters:await config('characters')};
    applyMapLayout(game,saved);
    assert.equal(game.exterior.props.find(p=>p.mapId==='new_computer').block,false);
    const attachment=s.base.find(o=>o.source==='attachment' && o.mount.target===table.id && o.asset==='computer');
    assert.ok(attachment);
    const withoutComputer=await editor.save({objects:objects.filter(o=>o.id!==attachment.id),floors:[]});
    const fresh={world:await config('world'),exterior:await config('exterior'),roomDecor:await config('room-decor'),
      furniture:await config('furniture'),characters:await config('characters')};
    applyMapLayout(fresh,withoutComputer);
    assert.ok(!fresh.mapAttachments.some(o=>o.id===attachment.id));
    assert.ok(fresh.furniture.some(o=>o.id==='reception-0'));
    await assert.rejects(editor.save({objects:objects.filter(o=>o.id!==table.id),floors:[]}));
    const slide=s.base.find(o=>o.asset==='play_slide');
    const noSlide=await editor.save({objects:s.base.filter(o=>o.id!==slide.id),floors:[]});
    const outdoors={world:await config('world'),exterior:await config('exterior'),roomDecor:await config('room-decor'),
      furniture:await config('furniture'),characters:await config('characters')};
    const stationCount=outdoors.exterior.playStations.length;applyMapLayout(outdoors,noSlide);
    assert.equal(outdoors.exterior.playStations.length,stationCount-1);
  } finally {await rm(dir,{recursive:true,force:true});}
});

test('admin map page saves a layout and supplies it to the game',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'chill-map-http-')),accountFile=join(dir,'accounts.sqlite');
  const auth=await createAuthService({accountFile});
  await auth.createAdmin({username:'mapadmin',password:'map-test-password'});auth.close();
  const game=await createGameServer({dataFile:join(dir,'game.json'),accountFile});
  game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
  const base='http://127.0.0.1:'+game.server.address().port;
  const login=async(path,username,password)=>fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({username,password})});
  try {
    assert.equal((await fetch(base+'/api/admin/map')).status,403);
    const admin=await login('/api/auth/login','mapadmin','map-test-password');
    const cookie=admin.headers.get('set-cookie').split(';')[0],headers={cookie,'content-type':'application/json'};
    assert.equal((await fetch(base+'/admin/map',{headers})).status,200);
    const data=await (await fetch(base+'/api/admin/map',{headers})).json();
    const response=await fetch(base+'/api/admin/map',{method:'PUT',headers,body:JSON.stringify({objects:data.base,floors:[]})});
    assert.equal(response.status,200);
    const player=await login('/api/auth/register','mapplayer','player-test-password');
    const playerCookie=player.headers.get('set-cookie').split(';')[0];
    const page=await (await fetch(base+'/',{headers:{cookie:playerCookie}})).text();
    assert.match(page,/window\.GAME_MAP_LAYOUT=\{"version":3,"objects":/);
  } finally {await game.close();await rm(dir,{recursive:true,force:true});}
});

test('older layouts retain deletions and recover newly editable objects',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'chill-map-migration-'));
  try {
    const editor=await createMapEditor(process.cwd(),dir),base=editor.snapshot().base;
    const old=base.filter(o=>['outdoor','new'].includes(o.source) && o.asset!=='park_tree');
    await writeFile(join(dir,'map-layout.json'),JSON.stringify({objects:old,floors:[]}));
    const migrated=(await createMapEditor(process.cwd(),dir)).current();
    assert.equal(migrated.version,3);
    assert.ok(migrated.objects.some(o=>o.id==='furniture:reception-0'));
    assert.ok(migrated.objects.some(o=>o.source==='attachment'));
    assert.ok(!migrated.objects.some(o=>o.asset==='park_tree'));
    const v2={version:2,objects:base.filter(o=>o.source!=='attachment' && o.id!=='furniture:reception-0'),floors:[]};
    await writeFile(join(dir,'map-layout.json'),JSON.stringify(v2));
    const upgraded=(await createMapEditor(process.cwd(),dir)).current();
    assert.ok(!upgraded.objects.some(o=>o.mount?.target==='furniture:reception-0'));
  } finally {await rm(dir,{recursive:true,force:true});}
});
