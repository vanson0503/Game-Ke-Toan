import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildWalls, withExterior, findPath, isBlocked } from '../src/world.js';

const read=async n=>JSON.parse(await readFile(new URL('../config/'+n+'.json',import.meta.url),'utf8'));
const world=await read('world'),furniture=await read('furniture'),exterior=await read('exterior');
const decor=await read('room-decor'),characters=await read('characters');

test('office wings and central hall have clear, separate footprints',()=>{
  for(let i=0;i<world.rooms.length;i++) {
    const a=world.rooms[i];
    assert.ok(a.x+a.w<=18 || a.x>=26,a.id);
    for(const b of world.rooms.slice(i+1)) {
      const overlapX=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
      const overlapY=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
      assert.ok(overlapX<=0 || overlapY<=0,a.id+' / '+b.id);
    }
  }
  for(const f of furniture)
    assert.ok(f.x+f.w<=18 || f.x>=26,f.id+' should stay out of the central hall');
});

test('furniture does not overlap and stays inside its room',()=>{
  for(let i=0;i<furniture.length;i++) {
    const a=furniture[i];
    if(!a.id.startsWith('spine-')) {
      const room=world.rooms.find(r=>a.id.startsWith(r.id+'-'));
      assert.ok(room && a.x>=room.x && a.y>=room.y && a.x+a.w<=room.x+room.w+.001 && a.y+a.h<=room.y+room.h+.001,a.id);
    }
    for(const b of furniture.slice(i+1)) {
      const dx=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
      const dy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
      assert.ok(dx<.04 || dy<.04,a.id+' / '+b.id);
    }
  }
});

test('central hall connects the office to the courtyard',()=>{
  const extended=withExterior(world,exterior),walls=buildWalls([...world.rooms,...extended.extraRooms]);
  assert.ok(findPath(world.spawn,{x:44.5,y:9.5},extended,walls,furniture).length);
  assert.ok(findPath(world.spawn,{x:22.5,y:55.5},extended,walls,furniture).length);
});

test('every room door opens onto a clear corridor and room floor',()=>{
  const extended=withExterior(world,exterior),walls=buildWalls([...world.rooms,...extended.extraRooms]);
  for(const room of world.rooms) {
    const x=room.x+room.door.offset+room.door.size/2;
    const y=room.y+(room.door.side==='south' ? room.h : 0);
    const outward=room.door.side==='south' ? 1 : -1;
    const outside={x,y:y+outward*.5},inside={x,y:y-outward*.5};
    assert.equal(isBlocked(outside.x,outside.y,extended,walls,furniture),false,room.id+' outside');
    assert.equal(isBlocked(inside.x,inside.y,extended,walls,furniture),false,room.id+' inside');
    assert.ok(findPath(outside,inside,extended,walls,furniture).length,room.id+' route');
  }
});

test('director suite has separate working and visitor zones with a clear route',()=>{
  const room=world.rooms.find(room=>room.id==='director');
  const items=furniture.filter(item=>item.id.startsWith('director-'));
  assert.ok(items.length>=13);
  assert.equal(items.filter(item=>item.asset==='chair').length,4);
  assert.equal(items.filter(item=>item.asset==='shelf').length,2);
  assert.equal(decor.filter(item=>item.asset==='executive_rug').length,2);
  for(const item of decor)assert.ok(item.x>=room.x && item.y>=room.y && item.x+item.w<=room.x+room.w && item.y+item.h<=room.y+room.h,item.id);
  const extended=withExterior(world,exterior),walls=buildWalls([...world.rooms,...extended.extraRooms]);
  const director=characters.find(person=>person.roomId==='director');
  const door={x:room.x+room.door.offset+room.door.size/2,y:room.y+.5};
  assert.equal(isBlocked(director.x,director.y,extended,walls,furniture),false);
  assert.ok(findPath(door,director,extended,walls,furniture).length);
});
