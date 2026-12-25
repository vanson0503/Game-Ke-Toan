import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildWalls, buildDoorways, distanceToDoor } from '../src/world.js';
import { OfficeRenderer } from '../src/renderer.js';

const world=JSON.parse(await readFile(new URL('../config/world.json',import.meta.url),'utf8'));

test('automatic doors align with the room entrances',()=>{
  const doors=buildDoorways(world.rooms),walls=buildWalls(world.rooms);
  assert.equal(doors.length,world.rooms.length);
  for(const door of doors){
    assert.equal(distanceToDoor(door.x+door.width/2,door.y,door),0);
    assert.equal(distanceToDoor(door.x+door.width/2,door.y+2,door),2);
    assert.ok(!walls.some(w=>w.roomId===door.id && w.y===door.y && w.y2===door.y &&
      w.x<door.x+door.width && w.x2>door.x));
  }
});

test('closed doors use the Cozy door sprites and open doors draw hinged leaves',()=>{
  const r=new OfficeRenderer({getContext:()=>({})},{game:{tileWidth:80,tileHeight:40},world}, {}, []);
  const sprites=[],faces=[];
  r.drawCozy=(...args)=>sprites.push(args);
  r.polygon=(...args)=>faces.push(args);
  const door={...r.doorways[0],width:2};
  r.drawDoor(door,0);
  assert.equal(sprites.length,door.width);
  assert.ok(sprites.every(s=>s[0]==='office-wall-white-door' && s[1]==='sw'));
  r.drawDoor(door,1);
  assert.ok(faces.length>3);
});

test('wide office doors use two hinged leaves',()=>{
  const r=new OfficeRenderer({getContext:()=>({})},{game:{tileWidth:80,tileHeight:40},world},{},[]);
  const faces=[];r.polygon=(...args)=>faces.push(args);
  const door=r.doorways.find(d=>d.width===3);
  assert.ok(door);r.drawDoor(door,0);
  assert.ok(faces.length>=9);
  const closed=JSON.stringify(faces);faces.length=0;r.drawDoor(door,1);
  assert.notEqual(JSON.stringify(faces),closed);
});
