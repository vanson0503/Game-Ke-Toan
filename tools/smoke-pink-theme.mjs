import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {createGameServer} from '../server/game-server.js';
import {createAuthService} from '../server/auth.js';
import {withBrowser} from './browser-chill.mjs';

const dir=await mkdtemp(join(tmpdir(),'chill-pink-'));let game;
try {
  const auth=await createAuthService({accountFile:join(dir,'accounts.sqlite')});
  await auth.createAdmin({username:'pinkadmin',password:'admin-preview-123'});auth.close();
  game=await createGameServer({dataFile:join(dir,'game.json'),accountFile:join(dir,'accounts.sqlite')});
  game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
  const origin='http://127.0.0.1:'+game.server.address().port;process.env.PORT=String(game.server.address().port);
  const registration=await fetch(origin+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({username:'pinkpreview',password:'pink-preview-123'})});
  const cookie=registration.headers.get('set-cookie').split(';')[0],user=(await registration.json()).user;
  const login=await fetch(origin+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({username:'pinkadmin',password:'admin-preview-123'})});
  const adminCookie=login.headers.get('set-cookie').split(';')[0];
  const grant=await fetch(origin+'/api/admin/accounts/'+user.id+'/developer',{method:'POST',
    headers:{cookie:adminCookie,'content-type':'application/json'},body:JSON.stringify({developer:true})});
  assert.equal(grant.status,200);
  await withBrowser(async({call,evaluate,wait,screenshot,errors,sleep})=>{
    await call('Network.enable');await call('Network.setCookie',{url:origin,name:'sid',value:cookie.slice(4)});
    await call('Page.navigate',{url:origin+'/'});
    await wait('typeof renderer!=="undefined" && renderer?.stats?.().frame>0','game renderer',120000);
    await evaluate("document.getElementById('creator-form').requestSubmit()");
    await wait("!document.getElementById('creator').open",'character selection');
    const read=()=>evaluate(`(()=>{let changed=0;renderer.worldRoot.traverse(o=>{
      if(o.isMesh && o.userData.originalThemeMaterial && o.material!==o.userData.originalThemeMaterial)changed++});
      return {changed,background:renderer.scene.background.getHexString(),
        pressed:document.getElementById('pink-tone').getAttribute('aria-pressed'),
        visible:!document.getElementById('pink-tone').hidden && !document.getElementById('developer-map').hidden};})()`);
    const original=await read();
    assert.equal(original.visible,true);
    await evaluate("document.getElementById('pink-tone').click()");await sleep(300);
    const pink=await read();assert.equal(pink.pressed,'true');
    assert.notEqual(pink.background,original.background);
    assert.ok(pink.changed>100,pink.changed);
    if(process.argv.includes('--preview'))await screenshot('docs/pink-tone-preview.png');
    await evaluate("document.getElementById('pink-tone').click()");await sleep(200);
    const restored=await read();assert.equal(restored.changed,0);assert.equal(restored.background,original.background);
    assert.equal(restored.pressed,'false');
    await evaluate("document.getElementById('pink-tone').click()");
    await call('Page.reload');
    await wait('typeof renderer!=="undefined" && renderer?.stats?.().frame>0 && document.getElementById("pink-tone").getAttribute("aria-pressed")==="true"','saved theme',120000);
    assert.deepEqual(errors,[]);
    console.log('Pink tone toggle, restore and reload passed.');
  });
} finally {if(game)await game.close();await rm(dir,{recursive:true,force:true});}
