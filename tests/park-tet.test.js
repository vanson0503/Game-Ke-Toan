import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { foregroundOpacity, proximityOpacity } from '../src/visibility.js';
import { withExterior, buildWalls, isBlocked, findPath } from '../src/world.js';

const read=async name=>JSON.parse(await readFile(new URL('../config/'+name+'.json',import.meta.url),'utf8'));
const exterior=await read('exterior'),assets=await read('tet-assets');

test('foreground objects fade only when they overlap the player in front',()=>{
  const actor={x:0,y:0,w:44,h:106,depth:10},rect={x:2,y:5,w:40,h:80};
  assert.ok(foregroundOpacity(rect,actor,11)<.1);
  assert.equal(foregroundOpacity(rect,actor,9),1);
  assert.equal(foregroundOpacity({...rect,x:60},actor,11),1);
});

test('nearby fence sections fade smoothly and recover with distance',()=>{
  const fence={x:57.5,y:3,w:.14,h:1.5};
  assert.equal(proximityOpacity(fence,{x:57.6,y:4}),.06);
  const middle=proximityOpacity(fence,{x:56,y:4});
  assert.ok(middle>.06 && middle<1);
  assert.equal(proximityOpacity(fence,{x:53,y:4}),1);
});

test('park art has valid PNG dimensions and all seasonal props are available',async()=>{
  for(const prop of [...exterior.tetProps,...exterior.props.filter(p=>p.asset.startsWith('park_'))])
    assert.ok(assets[prop.asset],prop.asset);
  for(const [name,a] of Object.entries(assets)) {
    const bytes=await readFile(new URL('../'+a.src,import.meta.url));
    assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a',name);
    assert.equal(bytes.readUInt32BE(16),a.width,name);
    assert.equal(bytes.readUInt32BE(20),a.height,name);
  }
});

test('park fence blocks crossing while its wide gate remains usable',async()=>{
  const world=withExterior(await read('world'),exterior),furniture=await read('furniture');
  const walls=buildWalls([...world.rooms,...world.extraRooms]);
  assert.ok(isBlocked(57.57,4,world,walls,furniture));
  for(const y of [28.5,30,31.5]) {
    assert.equal(isBlocked(57.57,y,world,walls,furniture),false);
    assert.ok(findPath({x:56.5,y},{x:60.5,y},world,walls,furniture).length);
  }
  assert.ok(isBlocked(57.57,24.5,world,walls,furniture));
});

test('tulip garden has six planted beds and a clear route from the park gate',async()=>{
  const world=withExterior(await read('world'),exterior),furniture=await read('furniture');
  const walls=buildWalls([...world.rooms,...world.extraRooms]);
  const garden=exterior.areas.find(area=>area.id==='tulip-garden');
  const beds=exterior.props.filter(prop=>prop.asset==='tulip_bed');
  assert.equal(beds.length,6);
  assert.ok(exterior.props.some(prop=>prop.asset==='tulip_sign'));
  assert.equal(isBlocked(garden.destination.x,garden.destination.y,world,walls,furniture),false);
  assert.ok(findPath({x:58.5,y:30.5},garden.destination,world,walls,furniture).length);
  for(const bed of beds)assert.ok(isBlocked(bed.x+bed.w/2,bed.y+bed.h/2,world,walls,furniture));
});
