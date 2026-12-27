import {withBrowser} from './browser-chill.mjs';
import assert from 'node:assert/strict';

await withBrowser(async({call,evaluate,wait,screenshot,errors,sleep})=>{
  const username='exterior'+Date.now();
  const registration=await evaluate(`fetch('/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:${JSON.stringify(username)},password:'test-pass-123'})}).then(r=>r.json())`);
  assert.equal(registration.ok,true);
  await call('Page.navigate',{url:'http://127.0.0.1:'+(process.env.PORT || 3002)+'/'});
  await wait('typeof renderer !== "undefined" && renderer?.stats?.().frame>0','exterior renderer',120000);
  await evaluate("document.getElementById('creator-form').requestSubmit()");
  await wait("!document.getElementById('creator').open",'character selection');
  for(const [name,x,y,zoom] of [['courtyard',50.5,29.8,1.25],['facade',45.8,12,1],['playground',99,12,1.25],['garden',61,30,1.25],['tulip',71,40.8,1.1],['koi',79.4,12.5,1.0],['overview',55,30,0]]) {
    await evaluate(`player.x=${x};player.y=${y};renderer.zoom=${zoom}`);
    await sleep(500);
    await screenshot(`docs/chill-${name}-preview.png`);
  }
  await evaluate('player.x=80;player.y=10;renderer.zoom=1.25;goTo({x:82.2,y:8})');
  await wait('path.length===0 && player.x>80.8 && pondWaterDistance(player.x,player.y,config.exterior.koiPond)<.85','koi shoreline walk',15000);
  await screenshot('docs/chill-koi-shore.png');
  await evaluate("profile.jail={until:Date.now()+300000,returnPosition:{x:79.4,y:12.5}};Object.assign(player,config.exterior.prisonSpawn);renderer.zoom=1");
  await sleep(300);
  assert.deepEqual(await evaluate('({world:renderer.worldRoot.visible,jail:renderer.jailRoot.visible})'),{world:false,jail:true});
  console.log(JSON.stringify({stats:await evaluate('renderer.stats()'),errors},null,2));
  assert.deepEqual(errors,[]);
});
