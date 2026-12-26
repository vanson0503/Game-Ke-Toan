import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { createGameServer } from '../server/game-server.js';

const dir=await mkdtemp(join(tmpdir(),'chill-park-'));
const game=await createGameServer({dataFile:join(dir,'game.json')});
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const origin='http://127.0.0.1:'+game.server.address().port;
const chrome=spawn(process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+join(dir,'chrome'),'about:blank'
],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));let ws;
try {
  let port;
  for(let i=0;i<150 && !port;i++) {
    try{port=(await readFile(join(dir,'chrome','DevToolsActivePort'),'utf8')).split('\n')[0];}catch{}
    if(!port)await sleep(100);
  }
  if(!port)throw Error('Chrome did not start');
  const page=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');
  ws=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let id=0;const pending=new Map(),errors=[];
  ws.onmessage=event=>{
    const message=JSON.parse(event.data),request=pending.get(message.id);
    if(request){pending.delete(message.id);clearTimeout(request.timeout);message.error ? request.reject(Error(message.error.message)) : request.resolve(message.result);}
    if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  };
  const call=(method,params={})=>new Promise((resolve,reject)=>{
    const n=++id,timeout=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout: '+method));},30000);
    timeout.unref();pending.set(n,{resolve,reject,timeout});ws.send(JSON.stringify({id:n,method,params}));
  });
  const evaluate=async expression=>{
    const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  const wait=async (expression,label,timeout=20000)=>{
    const end=Date.now()+timeout;
    while(Date.now()<end){if(await evaluate(expression))return;await sleep(40);}
    throw Error('Timed out: '+label);
  };
  const click=async selector=>{
    if(!process.env.SMOKE_MOBILE)return evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
    const point=await evaluate(`(async()=>{
      const node=document.querySelector(${JSON.stringify(selector)});
      if(!node || node.disabled)throw Error('Unavailable touch control: '+${JSON.stringify(selector)});
      node.scrollIntoView({block:'center',behavior:'instant'});
      await new Promise(requestAnimationFrame);
      const r=node.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      if(!node.contains(document.elementFromPoint(x,y)))throw Error('Covered touch control: '+${JSON.stringify(selector)});
      return {x,y};
    })()`);
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const screenshot=async name=>{
    if(!process.env.PARK_SCREENSHOTS)return;
    await mkdir(process.env.PARK_SCREENSHOTS,{recursive:true});
    const shot=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(join(process.env.PARK_SCREENSHOTS,name+'.png'),Buffer.from(shot.data,'base64'));
  };
  const open=async station=>{
    await evaluate(`(()=>{
      close();path=[];
      const station=config.exterior.playStations.find(s=>s.id===${JSON.stringify(station)});
      Object.assign(player,{x:station.x+station.w/2,y:station.y+station.h+.65});
      nearest=findNearest();
      if(nearest?.station?.id!==station.id)throw Error('Wrong map interaction for '+station.id);
      interact();
    })()`);
    await wait(`document.querySelector('[data-park-game]')?.dataset.parkGame===${JSON.stringify(station)}`,'open '+station);
    const layout=await evaluate(`(()=>{
      const modal=document.querySelector('#modal'),box=modal.getBoundingClientRect();
      return {overflow:modal.scrollWidth>modal.clientWidth+1,left:box.left,right:box.right,width:innerWidth};
    })()`);
    assert.equal(layout.overflow,false,station+' horizontal overflow');
    assert.ok(layout.left>=0 && layout.right<=layout.width,station+' outside viewport');
    await screenshot(station);
  };
  const completed=async station=>{
    await wait("document.querySelector('#modal-title')?.textContent==='Hoàn thành trò chơi'",'complete '+station);
    assert.equal(await evaluate('profile.sanity'),55,'daily park reward must only be granted once');
    console.log('PASS '+station);
    await click('[data-play-done]');
    await wait("!document.querySelector('#modal').open",'close result');
  };
  await call('Page.enable');await call('Runtime.enable');
  const [width,height]=(process.env.SMOKE_MOBILE || '1280x900').split('x').map(Number);
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:!!process.env.SMOKE_MOBILE});
  if(process.env.SMOKE_MOBILE)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await call('Page.navigate',{url:origin+'/auth'});
  await wait("!!document.querySelector('#register-tab')",'registration page');
  await evaluate("document.querySelector('#register-tab').click();document.querySelector('#username').value='parkplayer';document.querySelector('#displayName').value='Bạn công viên';document.querySelector('#password').value='park-test-password';document.querySelector('#confirm').value='park-test-password';document.querySelector('#auth-form').requestSubmit()");
  await wait("location.pathname==='/' && !!document.querySelector('#creator')?.open",'character selection');
  await wait("!document.querySelector('#creator-submit').disabled",'assets ready');
  await click('#creator-submit');
  await wait("document.querySelector('#multi-status')?.textContent.includes('Đang chơi') && !!renderer?.floor",'game ready');
  await evaluate('profile.sanity=50;profile.playgroundDay=0');

  // Slide: lose by staying in the obstacle lane, then replay and collect every star.
  await open('slide');await click('[data-slide-start]');
  await evaluate(`new Promise(resolve=>{
    const tick=setInterval(()=>{
      const obstacle=document.querySelector('[data-slide-obstacle]');
      if(!obstacle){clearInterval(tick);resolve();return;}
      document.querySelector('[data-slide-lane="'+obstacle.dataset.lane+'"]').click();
    },35);
  })`);
  assert.equal(await evaluate("document.querySelector('#modal-title').textContent"),'Thử lại đường trượt');
  assert.equal(await evaluate('profile.sanity'),50,'losing should not earn energy');
  await click('[data-play-replay]');await click('[data-slide-start]');
  await evaluate(`new Promise(resolve=>{
    const tick=setInterval(()=>{
      const star=document.querySelector('[data-slide-star]');
      if(!star){clearInterval(tick);resolve();return;}
      document.querySelector('[data-slide-lane="'+star.dataset.lane+'"]').click();
    },35);
  })`);
  await completed('slide');

  // Swing: watch the actual pulses, make an error, then reproduce all three sequences.
  await open('swing');
  const watchSwing=async()=>{
    await click('[data-swing-watch]');
    return evaluate(`new Promise(resolve=>{
      const sequence=[],tick=setInterval(()=>{
        const pulse=document.querySelector('[data-swing-pulse]'),index=Number(pulse.dataset.index);
        if(index>=0)sequence[index]=Number(pulse.dataset.value);
        if(!document.querySelector('[data-swing-input]').disabled){clearInterval(tick);resolve(sequence);}
      },25);
    })`);
  };
  const first=await watchSwing();await click('[data-swing-input="'+((first[0]+1)%3)+'"]');
  assert.ok(await evaluate("document.querySelector('#play-feedback').textContent.includes('Chưa đúng')"));
  for(let round=0;round<3;round++)for(const value of await watchSwing())await click('[data-swing-input="'+value+'"]');
  await completed('swing');

  // Sandcastle: an incorrect submission remains editable, then copy the visible template.
  await open('sandbox');await click('[data-sand-check]');
  assert.ok(await evaluate("document.querySelector('#play-feedback').textContent.includes('Hãy nhìn lại')"));
  const template=await evaluate("[...document.querySelectorAll('[data-sand-target]')].map(n=>Number(n.dataset.sandTarget))");
  for(let index=0;index<template.length;index++) {
    await click('[data-sand-tool="'+template[index]+'"]');await click('[data-sand-cell="'+index+'"]');
  }
  await click('[data-sand-check]');await completed('sandbox');

  // Climbing: traverse the visible hold graph using only adjacent enabled controls.
  await open('climbing');
  const route=await evaluate(`(()=>{
    const cells=[...document.querySelectorAll('[data-climb-cell]')],size=Math.sqrt(cells.length);
    const start=Number(document.querySelector('.park-climb-grid .current').dataset.climbCell);
    const goal=Number(document.querySelector('[aria-label="Lá cờ"]').dataset.climbCell);
    const queue=[[start]],seen=new Set([start]);
    while(queue.length){const path=queue.shift(),index=path.at(-1);if(index===goal)return path.slice(1);
      for(const next of climbNeighbors(index,size))if(cells[next].dataset.hold==='true' && !seen.has(next)){seen.add(next);queue.push([...path,next]);}
    }
    throw Error('No climbing route');
  })()`);
  for(const index of route)await click('[data-climb-cell="'+index+'"]');
  await completed('climbing');

  // Seesaw: reject unequal torque, then solve the three weight-and-distance puzzles.
  await open('seesaw');await click('[data-seesaw-check]');
  assert.ok(await evaluate("document.querySelector('#play-feedback').textContent.includes('Chưa cân bằng')"));
  const targets=await evaluate('config.playgroundGames.seesaw.targets');
  for(const target of targets) {
    await click('[data-seesaw-weight="'+target.weight+'"]');
    await click('[data-seesaw-distance="'+target.distance+'"]');await click('[data-seesaw-check]');
  }
  await completed('seesaw');

  // Roundabout: stop the animated needle in each highlighted segment.
  await open('roundabout');
  for(const target of await evaluate('config.playgroundGames.roundabout.targets')) {
    await evaluate(`new Promise(resolve=>{
      const tick=setInterval(()=>{
        const needle=document.querySelector('[data-spin-needle]');
        const position=Number(needle.style.transform.slice(7,-4))/360;
        if(Math.abs(position-${target})<.025){clearInterval(tick);document.querySelector('[data-spin-stop]').click();resolve();}
      },15);
    })`);
  }
  await completed('roundabout');

  // The browser dispatches dialog close events later; an old event must not stop a newly opened game.
  await open('swing');
  await evaluate("close();playgroundGames.start(config.exterior.playStations.find(s=>s.id==='roundabout'))");
  await sleep(150);
  assert.ok(await evaluate("document.querySelector('#modal').open && playgroundGames.frame!==null && !!document.querySelector('[data-spin-needle]').style.transform"),'reopening must keep the new animation running');
  await click('[data-play-exit]');await sleep(100);

  // Leaving a game or using the dialog close button cancels every timer and frame.
  await open('swing');await click('[data-swing-watch]');await click('[data-play-exit]');
  await sleep(800);
  assert.deepEqual(await evaluate('({open:document.querySelector("#modal").open,timers:playgroundGames.timers.size,frame:playgroundGames.frame})'),{open:false,timers:0,frame:null});
  await open('slide');await click('[data-slide-start]');await click('#modal-close');
  await sleep(1600);
  assert.deepEqual(await evaluate('({open:document.querySelector("#modal").open,timers:playgroundGames.timers.size,frame:playgroundGames.frame,energy:profile.sanity})'),{open:false,timers:0,frame:null,energy:55});
  assert.deepEqual(errors,[],'uncaught browser errors');
  console.log('PASS all six park games, mistakes, replay, daily reward, cleanup and '+width+'×'+height+' layout');
} finally {
  ws?.close();chrome.kill();await sleep(500);await game.close();
  await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:150});
}
