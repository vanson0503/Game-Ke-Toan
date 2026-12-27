import {withBrowser} from './browser-chill.mjs';
import assert from 'node:assert/strict';

await withBrowser(async({call,evaluate,wait,screenshot,errors,sleep})=>{
  const username='garden'+Date.now();
  const registration=await evaluate(`fetch('/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:${JSON.stringify(username)},password:'test-pass-123'})}).then(r=>r.json())`);
  assert.equal(registration.ok,true);
  await call('Page.navigate',{url:'http://127.0.0.1:'+(process.env.PORT || 3002)+'/'});
  await wait('typeof renderer !== "undefined" && renderer?.stats?.().frame>0','garden renderer',120000);
  await evaluate("document.getElementById('creator-form').requestSubmit()");
  await wait("!document.getElementById('creator').open",'character selection');
  await evaluate('player.x=68.7;player.y=38.4;renderer.zoom=1.12;updateNear()');
  assert.equal(await evaluate("nearest?.flower?.prop.asset"),'tulip_bed');
  await evaluate('interact()');
  assert.equal(await evaluate("document.querySelector('#modal-title').textContent"),'Vườn hoa tulip');
  await evaluate("document.querySelector('[data-water]').click()");
  await sleep(500);
  assert.equal(await evaluate("renderer.localAction?.action"),'water');
  assert.ok(await evaluate('renderer.waterDrops.some(drop=>drop.visible)'));
  await screenshot('docs/chill-watering-tulips.png');
  const planter=await evaluate(`(()=>{
    for(const prop of config.exterior.props.filter(prop=>prop.asset==='raised_planter_u' || prop.asset==='raised_planter_v')) {
      for(const [x,y] of [[prop.x-.55,prop.y+prop.h/2],[prop.x+prop.w+.55,prop.y+prop.h/2],[prop.x+prop.w/2,prop.y-.55]]) {
        if(!blocked(x,y)){player.x=x;player.y=y;updateNear();if(nearest?.flower?.prop===prop)return {x,y};}
      }
    }
    return null;
  })()`);
  assert.ok(planter,'a planter has a reachable watering side');
  await evaluate('interact()');
  assert.equal(await evaluate("document.querySelector('#modal-title').textContent"),'Bồn hoa');
  await evaluate("document.querySelector('[data-water]').click()");
  assert.equal(await evaluate("renderer.localAction?.action"),'water');
  assert.deepEqual(errors,[]);
  console.log('Tulip beds and raised planters accept watering.');
});
