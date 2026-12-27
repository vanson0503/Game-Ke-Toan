import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {createGameServer} from '../server/game-server.js';
import {withBrowser} from './browser-chill.mjs';

const dir=await mkdtemp(join(tmpdir(),'chill-landscape-'));let game;
try {
  game=await createGameServer({dataFile:join(dir,'game.json'),accountFile:join(dir,'accounts.sqlite')});
  game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
  const origin='http://127.0.0.1:'+game.server.address().port;process.env.PORT=String(game.server.address().port);
  const registration=await fetch(origin+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({username:'landscape',password:'landscape-preview-123'})});
  const cookie=registration.headers.get('set-cookie').split(';')[0];
  await withBrowser(async({call,evaluate,wait,screenshot,sleep})=>{
    await call('Network.enable');await call('Network.setCookie',{url:origin,name:'sid',value:cookie.slice(4)});
    await call('Page.navigate',{url:origin+'/'});
    await wait('typeof renderer!=="undefined" && renderer?.stats?.().frame>0','landscape renderer',120000);
    await evaluate("document.getElementById('creator-form').requestSubmit()");
    await wait("!document.getElementById('creator').open",'character selection');
    for(const [name,x,y,zoom] of [['courtyard',50.5,23,1.1],['park',73,22,1],['koi',79.4,12.5,1]]) {
      await evaluate(`player.x=${x};player.y=${y};renderer.zoom=${zoom}`);await sleep(700);
      await screenshot('docs/landscape-'+name+'.png');
    }
  });
} finally {if(game)await game.close();await rm(dir,{recursive:true,force:true});}
