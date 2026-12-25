import test from 'node:test';
import assert from 'node:assert/strict';
import { routeToPoint, clearWalkSegment, isBlocked } from '../src/world.js';

test('clicking open ground reaches the exact point even near furniture',()=>{
  const world={width:10,height:10,obstacles:[{x:4.4,y:4.4,w:1,h:1}]};
  const start={x:2.5,y:4.1},end={x:4.1,y:4.1};
  const route=routeToPoint(start,end,world,[],[]);
  assert.deepEqual(route.at(-1),end);
  assert.ok(clearWalkSegment(start,end,world,[],[]));
});

test('click routing goes around obstacles and rejects blocked or invalid points',()=>{
  const world={width:10,height:10,obstacles:[{x:4,y:3,w:2,h:4}]};
  const start={x:2.5,y:5.5},end={x:7.2,y:5.2};
  const route=routeToPoint(start,end,world,[],[]);
  assert.ok(route.length>1);assert.deepEqual(route.at(-1),end);
  let previous=start;
  for(const p of route){assert.ok(clearWalkSegment(previous,p,world,[],[]));previous=p;}
  assert.deepEqual(routeToPoint(start,{x:5,y:5},world,[],[]),[]);
  assert.deepEqual(routeToPoint(start,{x:NaN,y:2},world,[],[]),[]);
});

test('both Y directions are walkable on unobstructed ground',()=>{
  const world={width:10,height:10};
  for(const y of [3,4,5,6,7]) {
    assert.equal(isBlocked(5,y+.25,world,[],[]),false);
    assert.equal(isBlocked(5,y-.25,world,[],[]),false);
  }
});
