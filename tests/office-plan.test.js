import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildWalls, withExterior, findPath } from '../src/world.js';

const read=async n=>JSON.parse(await readFile(new URL('../config/'+n+'.json',import.meta.url),'utf8'));
const world=await read('world'),furniture=await read('furniture'),exterior=await read('exterior');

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
