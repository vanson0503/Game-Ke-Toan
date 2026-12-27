import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {createGameServer} from '../server/game-server.js';
import {withBrowser} from './browser-chill.mjs';

const dir=await mkdtemp(join(tmpdir(),'chill-npc-meeting-'));
let game;
try{
  game=await createGameServer({dataFile:join(dir,'game.json'),accountFile:join(dir,'accounts.sqlite')});
  game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
  const port=game.server.address().port;process.env.PORT=String(port);
  await withBrowser(async({call,evaluate,wait,screenshot,sleep,errors})=>{
    const username='npcstory'+Date.now();
    const registration=await evaluate(`fetch('/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({username:${JSON.stringify(username)},password:'test-pass-123'})}).then(r=>r.json())`);
    assert.equal(registration.ok,true);
    await call('Page.navigate',{url:`http://127.0.0.1:${port}/`});
    await wait('typeof renderer !== "undefined" && renderer?.stats?.().frame>0','game renderer',120000);
    await evaluate("document.getElementById('creator-form').requestSubmit()");
    await wait("!document.getElementById('creator').open",'character selection');
    const story=await evaluate(`(()=>{
      openNpcStory(npcs.find(p=>p.id==='nhi'));
      return {chapter:profile.npcStories.nhi.chapter,title:document.getElementById('modal-title').textContent,
        text:document.getElementById('modal-body').textContent};
    })()`);
    assert.equal(story.chapter,1);assert.match(story.text,/pantry/i);
    await screenshot('docs/chill-npc-story.png');
    await evaluate(`(()=>{
      close();const real=Date.now();const cycle=config.officeMeetings.cycleSeconds*1000;
      window.__meetingClock=Math.floor(real/cycle)*cycle+config.officeMeetings.gatherSeconds*1000+1000;
      Date.now=()=>window.__meetingClock;
      player.x=9.5;player.y=7.5;makePeople();renderer.zoom=1.1;
    })()`);
    await wait("meetings.active?.members.length===5 && document.getElementById('meeting-status').textContent.includes('Đang thảo luận')",
      'meeting agenda');
    await wait("meetings.active.members.every(m=>renderer.controller.bindings.get(renderer.actors.get('npc:'+m.person.id))?.prop.userData.gameId===m.seatId)",
      'NPCs seated at meeting chairs');
    await sleep(200);await screenshot('docs/chill-npc-meeting.png');
    assert.deepEqual(errors,[]);
  });
  console.log('NPC stories and meeting browser smoke passed.');
}finally{
  if(game)await game.close();
  await rm(dir,{recursive:true,force:true,maxRetries:8,retryDelay:150});
}
