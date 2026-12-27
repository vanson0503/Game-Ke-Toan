import test from 'node:test';
import assert from 'node:assert/strict';
import {RemoteMotion} from '../src/remote-motion.js';

test('remote motion interpolates updates and settles after stopping',()=>{
  const motion=new RemoteMotion(150),p={id:'a',x:1,y:2,moving:false,facing:'east'};
  motion.receive([p],1000);
  motion.receive([{...p,x:2,moving:true}],1100);
  assert.equal(motion.sample(1200)[0].x,1.5);
  assert.equal(motion.sample(1200)[0].moving,true);
  motion.receive([{...p,x:3,moving:false}],1200);
  assert.equal(motion.sample(1400)[0].x,3);
  assert.equal(motion.sample(1400)[0].moving,false);
  motion.receive([],1500);assert.deepEqual(motion.sample(1600),[]);
});

test('idle gaps resume smoothly and teleports snap',()=>{
  const motion=new RemoteMotion(150),p={id:'a',x:1,y:2,moving:false};
  motion.receive([p],1000);motion.receive([{...p,x:2,moving:true}],5000);
  assert.equal(motion.sample(5000)[0].x,1);
  assert.equal(motion.sample(5100)[0].x,1.5);
  assert.equal(motion.sample(6000)[0].moving,false);
  motion.receive([{...p,x:50}],6100);assert.equal(motion.sample(6100)[0].x,50);
  motion.clear();assert.deepEqual(motion.sample(6200),[]);
});
