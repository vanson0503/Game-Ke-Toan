import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {flowerAssets,nearestFlowerBed} from '../src/garden-care.js';
import {buildWalls,isBlocked,withExterior} from '../src/world.js';

const exterior=JSON.parse(await readFile(new URL('../config/exterior.json',import.meta.url),'utf8'));
const office=JSON.parse(await readFile(new URL('../config/world.json',import.meta.url),'utf8'));
const furniture=JSON.parse(await readFile(new URL('../config/furniture.json',import.meta.url),'utf8'));
const world=withExterior(office,exterior),walls=buildWalls([...world.rooms,...world.extraRooms]);

test('every flower bed can be selected from an adjacent walkway',()=>{
  const props=exterior.props;
  for(const [index,prop] of props.entries()) {
    if(!flowerAssets.has(prop.asset))continue;
    const sides=[{x:prop.x+prop.w/2,y:prop.y-.5},{x:prop.x+prop.w/2,y:prop.y+prop.h+.5},
      {x:prop.x-.5,y:prop.y+prop.h/2},{x:prop.x+prop.w+.5,y:prop.y+prop.h/2}];
    assert.ok(sides.some(side=>!isBlocked(side.x,side.y,world,walls,furniture) &&
      nearestFlowerBed(side,props)?.index===index),`${prop.asset} at ${prop.x},${prop.y}`);
  }
  assert.equal(nearestFlowerBed({x:0,y:0},props),null);
});
