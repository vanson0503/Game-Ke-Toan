import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { withExterior, buildWalls, isBlocked, findPath } from '../src/world.js';
import { playheadAt, playTarget, inPlayTarget, playgroundPrompts } from '../src/playground-games.js';

const read=async n=>JSON.parse(await readFile(new URL('../config/'+n+'.json',import.meta.url),'utf8'));
const exterior=await read('exterior'),world=withExterior(await read('world'),exterior);
const furniture=await read('furniture'),walls=buildWalls([...world.rooms,...world.extraRooms]);

test('all playground stations and picnic area are reachable',()=>{
  const hub={x:90.5,y:30.5};
  assert.ok(findPath(world.spawn,hub,world,walls,furniture).length);
  for(const s of exterior.playStations) {
    const dest={x:s.x+s.w/2,y:s.y+s.h+.65};
    assert.equal(isBlocked(dest.x,dest.y,world,walls,furniture),false,s.id);
    assert.ok(findPath(hub,dest,world,walls,furniture).length,s.id);
    assert.ok(playgroundPrompts[s.id]);
    assert.ok(isBlocked(s.x+s.w/2,s.y+s.h/2,world,walls,furniture));
  }
  const picnic=exterior.areas.find(a=>a.id==='picnic');
  assert.ok(findPath(hub,picnic.destination,world,walls,furniture).length);
});

test('playground timing targets accept only the indicated interval',()=>{
  assert.equal(playheadAt(0),0);assert.equal(playheadAt(800),1);assert.equal(playheadAt(1600),0);
  for(let r=0;r<3;r++) {
    assert.ok(inPlayTarget(playTarget(r),r));
    assert.equal(inPlayTarget(0,r),false);assert.equal(inPlayTarget(1,r),false);
  }
});

test('playground art is available locally and has valid dimensions',async()=>{
  const assets=await read('playground-assets');
  for(const p of exterior.props.filter(p=>p.asset.startsWith('play_')))assert.ok(assets[p.asset],p.asset);
  for(const [name,a] of Object.entries(assets)) {
    const b=await readFile(new URL('../'+a.src,import.meta.url));
    assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');
    assert.equal(b.readUInt32BE(16),a.width,name);assert.equal(b.readUInt32BE(20),a.height,name);
  }
});
