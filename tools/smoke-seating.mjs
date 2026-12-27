import {withBrowser} from './browser-chill.mjs';
import assert from 'node:assert/strict';

function checkSeat(id) {
  const target=[...renderer.seats.values()].find(seat=>seat.id===id && renderer.controller.freeSeat(seat.prop)>=0);
  player.x=target.source.x+target.source.w/2;
  player.y=target.source.y+target.source.h/2;
  renderer.toggleFurniture(player);
  const mounted=renderer.getFurnitureState();
  if(!mounted)return {id,error:'mount failed'};
  if(id==='office_chair' || id==='visitor_chair')renderer.seatedAction(id==='office_chair' ? 'eat' : 'drink');
  renderer.controller.update(id==='swings' ? .8 : id==='seesaw' ? .7 : .6);
  player.x+=.25;
  player.facing=directionFromWorld(.25,0,renderer.tw,renderer.th);
  const state={player,npcs,moving:true,target:null,jail:null,tetDecor:true,remotePlayers:[]};
  renderer.draw(state,performance.now());
  const actor=renderer.actors.get('local');
  const result={id,mounted,seatAfterMove:renderer.getFurnitureState(),
    rotation:[actor.root.rotation.x,actor.root.rotation.y,actor.root.rotation.z],height:actor.root.position.y,
    scale:actor.root.scale.toArray(),parent:actor.root.parent===renderer.actorRoot};
  renderer.draw({...state,moving:false},performance.now());
  result.seatAfterStop=renderer.getFurnitureState();
  player.x=target.source.x+target.source.w/2;
  player.y=target.source.y+target.source.h/2;
  renderer.toggleFurniture(player);
  renderer.controller.update(id==='swings' ? .8 : id==='seesaw' ? .7 : .6);
  renderer.leaveFurniture();
  renderer.draw({...state,moving:false},performance.now());
  result.manualStand={seat:renderer.getFurnitureState(),rotation:[actor.root.rotation.x,actor.root.rotation.z],height:actor.root.position.y};
  return result;
}

await withBrowser(async({call,evaluate,wait,errors})=>{
  const username='seatcheck'+Date.now();
  const registration=await evaluate("fetch('/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'"+username+"',password:'test-pass-123'})}).then(r=>r.json())");
  assert.equal(registration.ok,true);
  await call('Page.navigate',{url:'http://127.0.0.1:'+(process.env.PORT || 3002)+'/'});
  await wait('typeof renderer!=="undefined" && !!renderer?.stats && renderer.frame>0','game world',120000);
  await evaluate("document.getElementById('creator-form').requestSubmit()");
  await wait("!document.getElementById('creator').open",'character selection');
  for(const id of ['office_chair','visitor_chair','swings','seesaw']) {
    const result=await evaluate('('+checkSeat.toString()+')('+JSON.stringify(id)+')');
    assert.ok(!result.error,JSON.stringify(result));
    assert.equal(result.seatAfterMove,null,id);
    assert.equal(result.seatAfterStop,null,id);
    assert.equal(result.manualStand.seat,null,id+' manual stand');
    assert.ok(result.manualStand.rotation.every(value=>Math.abs(value)<1e-6),id+' manual stand tilt');
    assert.ok(Math.abs(result.manualStand.height)<1e-6,id+' manual stand height');
    assert.ok(Math.abs(result.rotation[0])<1e-6 && Math.abs(result.rotation[2])<1e-6,id+' retained seat tilt');
    assert.ok(Math.abs(result.rotation[1]-Math.PI/2)<1e-6,id+' faces opposite to movement');
    assert.ok(Math.abs(result.height)<1e-6,id+' retained seat height');
    assert.deepEqual(result.scale,[1,1,1],id);
    assert.equal(result.parent,true,id);
    console.log(JSON.stringify(result));
  }
  assert.deepEqual(errors,[]);
},{width:1280,height:900});
