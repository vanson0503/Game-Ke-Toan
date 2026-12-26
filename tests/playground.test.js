import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { withExterior, buildWalls, isBlocked, findPath } from '../src/world.js';
import {
  playgroundPrompts, makeSlideCourse, slideGateOutcome, makeSwingSequence,
  sandboxSolved, climbNeighbors, canClimb, makeClimbingBoard,
  seesawBalanced, rotationAt, inRotationTarget
} from '../src/playground-games.js';

const read=async n=>JSON.parse(await readFile(new URL('../config/'+n+'.json',import.meta.url),'utf8'));
const exterior=await read('exterior'),world=withExterior(await read('world'),exterior);
const furniture=await read('furniture'),walls=buildWalls([...world.rooms,...world.extraRooms]);
const settings=await read('playground-games');
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};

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

test('slide gates always have a safe star lane and distinguish collisions from misses',()=>{
  const course=makeSlideCourse(settings.slide.gates,seeded(123));
  assert.equal(course.length,settings.slide.gates);
  for(const gate of course) {
    assert.notEqual(gate.star,gate.obstacle);
    assert.equal(slideGateOutcome(gate.star,gate),'star');
    assert.equal(slideGateOutcome(gate.obstacle,gate),'hit');
    assert.equal(slideGateOutcome([0,1,2].find(l=>l!==gate.star && l!==gate.obstacle),gate),'safe');
  }
});

test('swing memory sequences grow each round and only use the three controls',()=>{
  for(let round=0;round<settings.swing.rounds;round++) {
    const sequence=makeSwingSequence(settings.swing.firstLength+round,seeded(round+1));
    assert.equal(sequence.length,settings.swing.firstLength+round);
    assert.ok(sequence.every(value=>[0,1,2].includes(value)));
  }
  assert.notDeepEqual(makeSwingSequence(12,seeded(1)),makeSwingSequence(12,seeded(2)));
});

test('sandcastle checks every cell and all configured templates can be built',()=>{
  for(const target of settings.sandbox.patterns) {
    assert.equal(target.length%settings.sandbox.columns,0);
    assert.ok(target.every(value=>[0,1,2,3].includes(value)));
    assert.ok(sandboxSolved([...target],target));
    assert.equal(sandboxSolved(target.slice(1),target),false);
    const wrong=[...target];wrong[0]=(wrong[0]+1)%4;
    assert.equal(sandboxSolved(wrong,target),false);
  }
});

test('climbing only permits adjacent holds and never wraps between rows',()=>{
  assert.deepEqual(climbNeighbors(4,5),[9,3]);
  assert.equal(canClimb(4,5,[4,5],5),false);
  assert.equal(canClimb(4,3,[4],5),false);
  assert.equal(canClimb(4,3,[4,3],5),true);
});

test('every generated climbing wall has a route from the starting hold to its flag',()=>{
  for(let seed=0;seed<100;seed++) {
    const board=makeClimbingBoard(settings.climbing.size,seeded(seed));
    const reached=new Set([board.start]),queue=[board.start];
    for(let i=0;i<queue.length;i++)for(const next of climbNeighbors(queue[i],board.size)) {
      if(canClimb(queue[i],next,board.holds,board.size) && !reached.has(next)){reached.add(next);queue.push(next);}
    }
    assert.ok(reached.has(board.goal),'seed '+seed);
    assert.ok(board.goal<board.size);
  }
});

test('seesaw accepts equal torques and each configured target has a solution',()=>{
  assert.ok(seesawBalanced(2,3,{weight:3,distance:2}));
  assert.equal(seesawBalanced(2,2,{weight:3,distance:2}),false);
  assert.equal(seesawBalanced(0,3,{weight:0,distance:3}),false);
  for(const target of settings.seesaw.targets)assert.ok(settings.seesaw.weights.some(weight=>
    settings.seesaw.distances.some(distance=>seesawBalanced(weight,distance,target))));
});

test('roundabout uses circular timing, including a target crossing the start of a turn',()=>{
  assert.equal(rotationAt(0),0);assert.equal(rotationAt(600),.25);assert.equal(rotationAt(2400),0);
  assert.ok(inRotationTarget(.98,.02,.08));
  assert.equal(inRotationTarget(.2,.02,.08),false);
  for(const target of settings.roundabout.targets) {
    assert.ok(inRotationTarget(target,target,settings.roundabout.tolerance));
    assert.equal(inRotationTarget((target+.3)%1,target,settings.roundabout.tolerance),false);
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
