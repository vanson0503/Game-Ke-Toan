import {withBrowser} from './browser-chill.mjs';
import assert from 'node:assert/strict';

await withBrowser(async({call,evaluate,wait,screenshot,errors})=>{
  const username='chilltest'+Date.now();
  const result=await evaluate(`fetch('/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:${JSON.stringify(username)},password:'test-pass-123'})}).then(r=>r.json())`);
  assert.equal(result.ok,true);
  await call('Page.navigate',{url:'http://127.0.0.1:'+(process.env.PORT || 3002)+'/'});
  await wait('typeof renderer !== "undefined" && !!renderer && !!renderer.stats && renderer.frame>0','original renderer',120000);
  const initial=await evaluate('renderer.stats()');
  assert.equal(initial.hairStyle,'V1');assert.ok(initial.seats>0);
  await evaluate("document.getElementById('creator-form').requestSubmit()");
  await wait("!document.getElementById('creator').open",'character selection');
  await screenshot(process.env.CHILL_MOBILE ? 'docs/chill-game-mobile.png' : 'docs/chill-game-preview.png');
  const seat=await evaluate(`(()=>{const target=[...renderer.seats.values()].find(s=>s.id==='office_chair');player.x=target.source.x+target.source.w/2;player.y=target.source.y+target.source.h/2;return renderer.toggleFurniture(player)})()`);
  assert.ok(seat);await wait('!!renderer.getFurnitureState()','seat binding');
  await evaluate("renderer.seatedAction('eat')");
  assert.equal((await evaluate('renderer.getFurnitureState()')).action,'eat');
  await evaluate('renderer.leaveFurniture()');assert.equal(await evaluate('renderer.getFurnitureState()'),null);
  console.log(JSON.stringify({initial,errors},null,2));assert.deepEqual(errors,[]);
},process.env.CHILL_MOBILE ? {width:390,height:844,mobile:true,dpr:2} : {width:1280,height:900});
