import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {createGameServer} from '../server/game-server.js';
import {withBrowser} from './browser-chill.mjs';

const dir=await mkdtemp(join(tmpdir(),'chill-case-browser-'));
let game;
try{
  game=await createGameServer({dataFile:join(dir,'game.json'),accountFile:join(dir,'accounts.sqlite')});
  game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
  const port=game.server.address().port;process.env.PORT=String(port);
  await withBrowser(async({call,evaluate,wait,screenshot,sleep,errors})=>{
    const username='case'+Date.now();
    const registered=await evaluate(`fetch('/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({username:${JSON.stringify(username)},password:'test-pass-123'})}).then(r=>r.json())`);
    assert.equal(registered.ok,true);
    await call('Page.navigate',{url:`http://127.0.0.1:${port}/`});
    await wait('typeof renderer !== "undefined" && renderer?.stats?.().frame>0','game renderer',120000);
    await evaluate("document.getElementById('creator-form').requestSubmit()");
    await wait("!document.getElementById('creator').open && !!window.getLocalPlayerId?.()",'player join');
    await evaluate("document.getElementById('case-open').click()");
    await wait("document.getElementById('modal-title').textContent==='Hóa đơn biến mất'",'case file');
    await screenshot('docs/chill-case-file.png');
    await evaluate("close();player.x=36.5;player.y=25.2;renderer.zoom=1");
    await sleep(350);
    await evaluate("window.sendCaseAction('missing-invoice','clue','ask-ha')");
    await wait("window.sharedCase?.state?.clues.includes('ask-ha')",'shared clue');
    assert.deepEqual(errors,[]);
  });
  await withBrowser(async({call,evaluate,wait,screenshot,errors})=>{
    const username='casemobile'+Date.now();
    const registered=await evaluate(`fetch('/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({username:${JSON.stringify(username)},password:'test-pass-123'})}).then(r=>r.json())`);
    assert.equal(registered.ok,true);
    await call('Page.navigate',{url:`http://127.0.0.1:${port}/`});
    await wait('typeof renderer !== "undefined" && renderer?.stats?.().frame>0','mobile game renderer',120000);
    await evaluate("document.getElementById('creator-form').requestSubmit()");
    await wait("!document.getElementById('creator').open",'mobile character selection');
    await evaluate("document.getElementById('case-open').click()");
    await wait("document.getElementById('modal').open",'mobile case dialog');
    await screenshot('docs/chill-case-mobile.png');
    assert.deepEqual(errors,[]);
  },{width:390,height:844,mobile:true});
  console.log('Case browser smoke passed.');
}finally{if(game)await game.close();await rm(dir,{recursive:true,force:true,maxRetries:8,retryDelay:150});}
