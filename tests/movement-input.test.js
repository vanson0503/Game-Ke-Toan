import test from 'node:test';
import assert from 'node:assert/strict';
import { MovementInput, movementKey, mapMovement } from '../src/movement-input.js';

test('WASD and arrows follow map axes independent of screen projection',()=>{
  for(const [keys,expected] of [
    [['w'],{x:0,y:-1}],[['s'],{x:0,y:1}],[['a'],{x:-1,y:0}],[['d'],{x:1,y:0}],
    [['arrowup'],{x:0,y:-1}],[['arrowdown'],{x:0,y:1}],
    [['arrowleft'],{x:-1,y:0}],[['arrowright'],{x:1,y:0}],
    [['w','s','a','d'],{x:0,y:0}]
  ])assert.deepEqual(mapMovement(new Set(keys)),expected);
  const diagonal=mapMovement(new Set(['w','d']));
  assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-9);
  assert.ok(diagonal.x>0 && diagonal.y<0);
});

test('release uses physical key even when the reported character changes',()=>{
  const input=new MovementInput();
  input.press({code:'KeyW',key:'w'},0);
  input.release({code:'KeyW',key:'W'});
  assert.equal(input.active,false);
  assert.equal(movementKey({code:'ArrowLeft',key:'ArrowLeft'}),'arrowleft');
});

test('missing keyup expires and a new repeat responds immediately',()=>{
  const input=new MovementInput();
  input.press({code:'KeyD'},0);
  input.expire(1500);
  assert.equal(input.active,false);
  assert.equal(input.press({code:'KeyD',repeat:true},1600),true);
  assert.equal(input.active,true);
  input.clear();
  input.press({code:'KeyD'},1700);
  input.clear();
  assert.equal(input.active,false);
});

test('a tap released between frames is consumed exactly once',()=>{
  const input=new MovementInput();
  input.press({code:'KeyW'},0);
  input.release({code:'KeyW'});
  assert.equal(input.takeFrame().has('w'),true);
  assert.equal(input.takeFrame().size,0);
  input.press({code:'KeyA'},10);
  input.clear();
  assert.equal(input.takeFrame().size,0);
});

test('held keys renew independently and releasing one preserves the other',()=>{
  const input=new MovementInput();
  input.press({code:'KeyW'},0);
  input.press({code:'KeyD'},0);
  input.press({code:'KeyW',repeat:true},500);
  input.release({code:'KeyD'});
  input.expire(1000);
  assert.equal(input.has('w'),true);
  assert.equal(input.has('d'),false);
  input.expire(1200);
  assert.equal(input.active,false);
});
