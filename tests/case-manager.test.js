import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {performCaseAction,caseScenarios,caseTargets} from '../server/case-manager.js';
import {withExterior,buildWalls,isBlocked,routeToPoint} from '../src/world.js';

const read=name=>JSON.parse(readFileSync(new URL(`../config/${name}.json`,import.meta.url),'utf8'));
const characters=read('characters'),furniture=read('furniture');
const scenario=caseScenarios[0];
const act=(progress,relations,kind,id,position)=>performCaseAction(progress,relations,
  {caseId:scenario.id,kind,id},position,characters,furniture);

test('a case supports clues in different orders, correction and a single reward',()=>{
  const progress={},relations={},ha=characters.find(p=>p.id==='ha'),linh=characters.find(p=>p.id==='linh');
  const bao=characters.find(p=>p.id==='bao'),scanner=furniture.find(f=>f.id==='invoices-0');
  assert.equal(act(progress,relations,'clue','ask-ha',{x:1,y:1}).ok,false);
  assert.equal(act(progress,relations,'clue','ask-linh',linh).ok,false);
  assert.equal(act(progress,relations,'clue','check-scanner',scanner).ok,true);
  assert.equal(act(progress,relations,'clue','ask-ha',ha).ok,true);
  assert.equal(act(progress,relations,'clue','ask-linh',linh).ok,true);
  assert.equal(act(progress,relations,'clue','check-archive',bao).ok,true);
  assert.equal(act(progress,relations,'choice','replace',bao).completed,false);
  const result=act(progress,relations,'choice','verify',bao);
  assert.equal(result.completed,true);assert.deepEqual(result.reward,{xp:18,coins:12});
  assert.equal(act(progress,relations,'choice','verify',bao).ok,false);
  assert.equal(relations.ha,5);
});

test('every configured case has reachable clues, a correction path and a valid conclusion',()=>{
  for(const scenario of caseScenarios){
    const progress={},relations={};
    for(const step of scenario.steps){
      const target=caseTargets(scenario,step.id,characters,furniture)[0];
      assert.ok(target,step.id);
      assert.equal(actFor(scenario,progress,relations,'clue',step.id,target).ok,true,scenario.id+':'+step.id);
    }
    assert.ok(scenario.choices.some(choice=>!choice.correct),scenario.id);
    const correct=scenario.choices.find(choice=>choice.correct);
    assert.ok(correct,scenario.id);
    assert.equal(actFor(scenario,progress,relations,'choice',correct.id,characters[0]).completed,true,scenario.id);
  }
});

function actFor(scenario,progress,relations,kind,id,position){
  return performCaseAction(progress,relations,{caseId:scenario.id,kind,id},position,characters,furniture);
}

test('case destinations are accessible and removed furniture has a usable fallback',()=>{
  const world=withExterior(read('world'),read('exterior'));
  const walls=buildWalls([...world.rooms,...world.extraRooms]),spawn=world.spawn;
  for(const scenario of caseScenarios)for(const step of scenario.steps){
    const targets=caseTargets(scenario,step.id,characters,furniture);
    assert.ok(targets.some(target=>{
      for(const radius of [0,1,1.35,1.7])for(let index=0;index<8;index++){
        const angle=index*Math.PI/4,point={x:target.x+Math.cos(angle)*radius,y:target.y+Math.sin(angle)*radius};
        if(!isBlocked(point.x,point.y,world,walls,furniture) && routeToPoint(spawn,point,world,walls,furniture).length)return true;
      }
      return false;
    }),scenario.id+':'+step.id);
  }
  const progress={},relations={},withoutScanner=furniture.filter(item=>!['invoices-0','invoices-1'].includes(item.id));
  const ha=characters.find(person=>person.id==='ha');
  assert.equal(performCaseAction(progress,relations,{caseId:'missing-invoice',kind:'clue',id:'check-scanner'},
    ha,characters,withoutScanner).ok,true);
});
