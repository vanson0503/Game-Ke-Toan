import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {createGameServer} from '../server/game-server.js';

function waitFor(ws,type){
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{ws.off('message',receive);reject(Error('Timeout '+type));},5000);
    const receive=bytes=>{const value=JSON.parse(bytes.toString());if(value.type!==type)return;
      clearTimeout(timer);ws.off('message',receive);resolve(value);};
    ws.on('message',receive);
  });
}

test('case actions save to account, validate distance and award only once',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'chill-case-'));
  const options={dataFile:join(dir,'game.json'),accountFile:join(dir,'accounts.sqlite')};
  let game=await createGameServer(options),ws;
  try{
    game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
    let address='127.0.0.1:'+game.server.address().port;
    const response=await fetch('http://'+address+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({username:'caseplayer',password:'test-pass-123'})});
    const cookie=response.headers.get('set-cookie').split(';')[0];
    ws=new WebSocket('ws://'+address,{headers:{cookie}});await once(ws,'open');
    let result=waitFor(ws,'joined');ws.send(JSON.stringify({type:'join',name:'Case player',profile:{xp:0,avatar:'ha'}}));await result;
    result=waitFor(ws,'case-updated');ws.send(JSON.stringify({type:'case-action',caseId:'missing-invoice',kind:'clue',id:'ask-ha'}));
    assert.equal((await result).ok,false);
    for(const [x,y,kind,id] of [[36.5,25.2,'clue','ask-ha'],[11.2,25.3,'clue','ask-linh'],
      [28,23.5,'clue','check-scanner'],[39.5,33.1,'clue','check-archive']]){
      ws.send(JSON.stringify({type:'move',x,y,moving:false}));
      result=waitFor(ws,'case-updated');ws.send(JSON.stringify({type:'case-action',caseId:'missing-invoice',kind,id}));
      assert.equal((await result).ok,true,id);
    }
    result=waitFor(ws,'case-updated');ws.send(JSON.stringify({type:'case-action',caseId:'missing-invoice',kind:'choice',id:'verify'}));
    const completed=await result;assert.equal(completed.completed,true);assert.equal(completed.xp,18);
    result=waitFor(ws,'case-updated');ws.send(JSON.stringify({type:'case-action',caseId:'missing-invoice',kind:'choice',id:'verify'}));
    assert.equal((await result).ok,false);
    ws.terminate();ws=null;await game.close();game=null;
    game=await createGameServer(options);game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
    address='127.0.0.1:'+game.server.address().port;
    const login=await fetch('http://'+address+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({username:'caseplayer',password:'test-pass-123'})});
    const newCookie=login.headers.get('set-cookie').split(';')[0];
    ws=new WebSocket('ws://'+address,{headers:{cookie:newCookie}});await once(ws,'open');
    result=waitFor(ws,'joined');ws.send(JSON.stringify({type:'join',name:'Case player',profile:{xp:0,avatar:'ha'}}));
    const joined=await result;assert.equal(joined.profile.caseProgress['missing-invoice'].completed,true);
    assert.equal(joined.profile.xp,18);
  }finally{if(ws)ws.terminate();if(game)await game.close();await rm(dir,{recursive:true,force:true});}
});

test('two accounts contribute to one shared case and both receive the completion reward',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'chill-shared-case-'));
  const game=await createGameServer({dataFile:join(dir,'game.json'),accountFile:join(dir,'accounts.sqlite')});
  const clients=[];
  try{
    game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
    const address='127.0.0.1:'+game.server.address().port;
    for(const username of ['casealice','casebob']){
      const response=await fetch('http://'+address+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({username,password:'test-pass-123'})});
      const cookie=response.headers.get('set-cookie').split(';')[0],ws=new WebSocket('ws://'+address,{headers:{cookie}});
      await once(ws,'open');clients.push(ws);
      const joined=waitFor(ws,'joined');ws.send(JSON.stringify({type:'join',name:username,profile:{xp:0,avatar:'ha'}}));await joined;
    }
    const [alice,bob]=clients;
    const clue=async(ws,x,y,id)=>{
      ws.send(JSON.stringify({type:'move',x,y,moving:false}));
      const response=waitFor(ws,'case-updated');ws.send(JSON.stringify({type:'case-action',caseId:'missing-invoice',kind:'clue',id}));
      assert.equal((await response).ok,true,id);
    };
    await clue(alice,36.5,25.2,'ask-ha');
    await clue(bob,28,23.5,'check-scanner');
    await clue(alice,11.2,25.3,'ask-linh');
    await clue(bob,39.5,33.1,'check-archive');
    const aliceReward=waitFor(alice,'case-reward'),bobResult=waitFor(bob,'case-updated');
    bob.send(JSON.stringify({type:'case-action',caseId:'missing-invoice',kind:'choice',id:'verify'}));
    assert.equal((await bobResult).xp,18);
    assert.equal((await aliceReward).xp,18);
  }finally{for(const ws of clients)ws.terminate();await game.close();await rm(dir,{recursive:true,force:true});}
});
