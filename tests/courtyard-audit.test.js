import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildWalls, withExterior, isBlocked, findPath } from '../src/world.js';

const read=async n=>JSON.parse(await readFile(new URL('../config/'+n+'.json',import.meta.url),'utf8'));
const world=await read('world'),exterior=await read('exterior'),furniture=await read('furniture');
const extended=withExterior(world,exterior),walls=buildWalls([...world.rooms,...extended.extraRooms]);

test('glazed entrances connect the hall to the courtyard and park',()=>{
  const doors=exterior.props.filter(p=>p.asset==='office_facade_entry');
  assert.equal(doors.length,1);
  assert.equal(doors[0].h,6);
  assert.equal(exterior.areas.find(a=>a.id==='courtyard').h,exterior.officeBounds.h);
  for(const d of doors) {
    const dest={x:45.5,y:d.y+d.h/2};
    assert.equal(isBlocked(44.05,dest.y,extended,walls,furniture),false);
    assert.ok(findPath(world.spawn,dest,extended,walls,furniture).length);
  }
  assert.ok(findPath({x:45.5,y:10.5},exterior.areas.find(a=>a.id==='park').destination,extended,walls,furniture).length);
  assert.ok(isBlocked(44.05,5,extended,walls,furniture));
  assert.ok(isBlocked(44.05,45,extended,walls,furniture));
  assert.ok(findPath({x:43,y:12},{x:53,y:53},extended,walls,furniture).length);
});

test('custom courtyard and office fixtures are embedded locally',async()=>{
  const assets=await read('tet-assets');
  for(const id of ['yard_bollard','yard_bin','yard_bike_rack','fixture_coffee','fixture_fridge','fixture_game','fixture_display']) {
    const a=assets[id];assert.ok(a,id);
    const b=await readFile(new URL('../'+a.src,import.meta.url));
    assert.equal(b.readUInt32BE(16),a.width);assert.equal(b.readUInt32BE(20),a.height);
  }
});
