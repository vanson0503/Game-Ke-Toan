import {withBrowser} from './browser-chill.mjs';
import assert from 'node:assert/strict';

await withBrowser(async({call,evaluate,wait,screenshot,errors,sleep})=>{
  const username='officeseat'+Date.now();
  const registration=await evaluate(`fetch('/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:${JSON.stringify(username)},password:'test-pass-123'})}).then(r=>r.json())`);
  assert.equal(registration.ok,true);
  await call('Page.navigate',{url:'http://127.0.0.1:'+(process.env.PORT || 3002)+'/'});
  await wait('typeof renderer !== "undefined" && renderer?.stats?.().frame>0','office renderer',120000);
  await evaluate("document.getElementById('creator-form').requestSubmit()");
  await wait("!document.getElementById('creator').open",'character selection');
  const doorCount=await evaluate("renderer.doorLeaves.filter(door=>!door.roomId.startsWith('jail-')).reduce((count,door)=>(count[door.side]++,count),{north:0,south:0})");
  assert.deepEqual(doorCount,{north:12,south:12});
  for(const [room,x,y,staff] of [['reception',34.5,9.5,['minh','visitor']],
    ['accounting',9.5,29.5,['linh','thao','khoa']],['meeting',9.5,9.5,['an','hung']],
    ['hr',34.5,19.5,['mai','tram']],['tax',9.5,29.5,['lan','phuc']],
    ['archive',35.5,29.5,['bao']],['shop',34.5,39.5,['vy','my']],['director',9.5,49.5,['nam']]]) {
    await evaluate(`player.x=${x};player.y=${y};renderer.zoom=1.08`);
    await sleep(700);
    const bound=await evaluate(`(${JSON.stringify(staff)}).map(id=>({id,seat:renderer.controller.bindings.get(renderer.actors.get('npc:'+id))?.prop.userData.gameId || null}))`);
    for(const person of bound)assert.ok(person.seat,`${room}: ${person.id} is not seated`);
    await screenshot(`docs/chill-${room}-work.png`);
    console.log(room,bound);
    if(room==='meeting') {
      await evaluate("npcs.find(p=>p.id==='an').workRemaining=.001");
      await wait("npcs.find(p=>p.id==='an').workMode==='break' && !renderer.controller.bindings.has(renderer.actors.get('npc:an'))",'meeting break');
      await evaluate("npcs.find(p=>p.id==='an').workRemaining=.001");
      await wait("npcs.find(p=>p.id==='an').workMode==='working' && renderer.controller.bindings.get(renderer.actors.get('npc:an'))?.prop.userData.gameId==='meeting-11'",'return to meeting seat');
    }
  }
  await evaluate('player.x=8.5;player.y=54.2;renderer.zoom=.78');
  await sleep(600);
  assert.equal(await evaluate("renderer.seats.get('director-5')?.id"),'executive_chair');
  assert.equal(await evaluate("renderer.seats.get('director-6')?.id"),'lounge_chair');
  await screenshot('docs/chill-director-interior.png');
  assert.deepEqual(errors,[]);
});
