import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { outdoorFootprint, withExterior, isBlocked, buildWalls } from '../src/world.js';

const read=async n=>JSON.parse(await readFile(new URL('../config/'+n+'.json',import.meta.url),'utf8'));
const world=await read('world'),exterior=await read('exterior'),furniture=await read('furniture');
const extended=withExterior(world,exterior),walls=buildWalls([...world.rooms,...extended.extraRooms]);

test('benches and planters leave the empty part of their sprite tiles walkable',()=>{
  for(const asset of ['courtyard_bench_v','raised_planter_v','courtyard_bench_u','raised_planter_u']) {
    const tile={asset,x:10,y:10,w:1.5,h:1.5},base=outdoorFootprint(tile);
    assert.ok(base.w*base.h<tile.w*tile.h*.6,asset);
    const small={width:30,height:30,obstacles:[base]};
    assert.ok(isBlocked(base.x+base.w/2,base.y+base.h/2,small,[],[]));
    assert.equal(isBlocked(10.1,10.1,small,[],[]),false);
  }
});

test('the passage beside the fountain bench is walkable',()=>{
  const clear=(x,y)=>!isBlocked(x,y,extended,walls,furniture);
  for(let x=70.9;x<=72.15;x+=.05)assert.ok(clear(x,22.8),'blocked at '+x);
  for(let y=22.3;y<=23.6;y+=.05)assert.ok(clear(71.1,y),'blocked at '+y);
});
