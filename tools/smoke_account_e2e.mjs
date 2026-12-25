import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { createGameServer } from '../server/game-server.js';
import { createAuthService } from '../server/auth.js';
const dir=await mkdtemp(join(tmpdir(),'office-e2e-'));
const auth=await createAuthService({accountFile:join(dir,'accounts.sqlite')});
await auth.createAdmin({username:'admin',password:'admin-test-password'});auth.close();
const game=await createGameServer({dataFile:join(dir,'game.json')});
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const origin='http://127.0.0.1:'+game.server.address().port;
const chrome=spawn(process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+join(dir,'chrome'),'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ws;
try {
  let port;for(let i=0;i<150 && !port;i++){try{port=(await readFile(join(dir,'chrome','DevToolsActivePort'),'utf8')).split('\n')[0];}catch{}if(!port)await sleep(100);}
  if(!port)throw Error('Chrome không khởi động');
  const page=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');
  ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const wait=async (expr,label)=>{for(let i=0;i<200;i++){try{if(await evaluate(expr))return;}catch{}await sleep(100);}throw Error('Hết thời gian: '+label);};
  await call('Page.enable');
  if(process.env.SMOKE_MOBILE) {
    const [width,height]=process.env.SMOKE_MOBILE.split('x').map(Number);
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
    await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  }
  if(process.env.SMOKE_CPU_MULTIPLIER)await call('Emulation.setCPUThrottlingRate',{rate:Number(process.env.SMOKE_CPU_MULTIPLIER)});
  await call('Page.navigate',{url:origin+'/auth'});
  await wait("!!document.querySelector('#register-tab')",'trang tài khoản');
  await evaluate("document.querySelector('#register-tab').click();document.querySelector('#username').value='e2eplayer';document.querySelector('#displayName').value='Người thử';document.querySelector('#password').value='player-pass-123';document.querySelector('#confirm').value='player-pass-123';document.querySelector('#auth-form').requestSubmit()");
  await wait("location.pathname==='/' && !!document.querySelector('#creator') && document.querySelector('#creator').open",'tạo nhân vật');
  if(process.env.SMOKE_SCREENSHOT) {
    const shot=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(process.env.SMOKE_SCREENSHOT,Buffer.from(shot.data,'base64'));
  }
  const selection=await evaluate("({count:document.querySelectorAll('#creator-avatars button').length, names:document.querySelector('#creator-avatars').textContent.trim(), input:!!document.querySelector('#creator-name')})");
  if(selection.count!==12 || selection.names || selection.input)throw Error('Danh sách ngoại hình không đúng '+JSON.stringify(selection));
  await evaluate("document.querySelector('#creator-avatars button[data-avatar=minh]').click()");
  await wait("!document.querySelector('#creator-submit').disabled",'chuẩn bị tài nguyên');
  await evaluate("document.querySelector('#creator-submit').click()");
  await wait("document.querySelector('#multi-status')?.textContent.includes('Đang chơi')",'vào phòng');
  if(process.env.SMOKE_GAME_SCREENSHOT) {
    await wait("typeof renderer!=='undefined' && !!renderer?.floor",'vẽ game');
    const shot=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(process.env.SMOKE_GAME_SCREENSHOT,Buffer.from(shot.data,'base64'));
  }
  const brand=await evaluate("({title:document.title,visible:document.querySelector('.brand strong')?.textContent})");
  if(!brand.title.includes('Kế toán chill') || brand.visible!=='Kế toán chill')throw Error('Tên game không đúng '+JSON.stringify(brand));
  await evaluate("window.renderedNames=[];window.originalLabel=renderer.label.bind(renderer);renderer.label=(...args)=>{if(window.renderedNames.length<2000)window.renderedNames.push(args[0]);window.originalLabel(...args)}");
  await wait("window.renderedNames?.some(name=>name.startsWith('NPC · '))",'nhãn NPC trên bản đồ');
  const logoutUi=await evaluate("({top:!!document.querySelector('.top #logout-player'),label:document.querySelector('#logout-player')?.textContent.trim(),sidebarLogout:!!document.querySelector('.multiplayer-panel #logout-player'),sidebarAccount:!!document.querySelector('#account-name'),statusHidden:document.querySelector('#multi-status')?.hidden})");
  if(!logoutUi.top || logoutUi.label!=='Đăng xuất' || logoutUi.sidebarLogout || logoutUi.sidebarAccount || !logoutUi.statusHidden)throw Error('Giao diện đăng xuất không đúng '+JSON.stringify(logoutUi));
  if(process.env.SMOKE_MOBILE) {
    const tap=async selector=>{
      const point=await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    };
    const layout=await evaluate("(()=>{const r=document.querySelector('#office').getBoundingClientRect();return {w:r.width,h:r.height,hint:document.querySelector('#movement-hint').textContent}})()");
    if(layout.w<250 || layout.h<120 || !layout.hint.includes('Chạm'))throw Error('Khung chơi mobile không phù hợp '+JSON.stringify(layout));
    await tap('#mobile-hud-open');
    await wait("getComputedStyle(document.querySelector('#game-sidebar')).display!=='none' && document.querySelector('#mobile-hud-open').getAttribute('aria-expanded')==='true'",'mở chat mobile');
    if(process.env.SMOKE_CHAT_SCREENSHOT) {
      const shot=await call('Page.captureScreenshot',{format:'png'});
      await writeFile(process.env.SMOKE_CHAT_SCREENSHOT,Buffer.from(shot.data,'base64'));
    }
    await evaluate("document.querySelector('#multi-text').value='Xin chào mobile';document.querySelector('#multi-form').requestSubmit()");
    await wait("document.querySelector('#multi-chat').textContent.includes('Xin chào mobile')",'gửi chat mobile');
    await tap('#hud-close');
    await wait("getComputedStyle(document.querySelector('#game-sidebar')).display==='none' && document.querySelector('#mobile-hud-open').getAttribute('aria-expanded')==='false'",'đóng chat mobile');
    const target=await evaluate(`(()=>{
      const r=canvas.getBoundingClientRect();
      for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0],[1,1]]) {
        const dest={x:player.x+dx,y:player.y+dy};
        if(!routeToPoint(player,dest,config.world,walls,config.furniture).length)continue;
        const p=renderer.project(dest.x,dest.y),x=r.left+p.x*renderer.scale+renderer.offset.x,y=r.top+p.y*renderer.scale+renderer.offset.y;
        if(document.elementFromPoint(x,y)===canvas){window.mobileStart={x:player.x,y:player.y};return {x,y};}
      }
      throw Error('Không tìm thấy ô sàn có thể chạm');
    })()`);
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[target]});
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await wait("Math.hypot(player.x-window.mobileStart.x,player.y-window.mobileStart.y)>.08",'chạm sàn để di chuyển');
  }
  const chosen=await evaluate("({name:profile.displayName,avatar:profile.avatar,reception:npcs.some(p=>p.id==='minh')})");
  if(chosen.name!=='Người thử' || chosen.avatar!=='minh' || !chosen.reception)throw Error('Tên hoặc nhân vật không đúng '+JSON.stringify(chosen));
  await evaluate('profile.xp=42;save()');await sleep(700);
  await evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w',bubbles:true}))");
  await wait("!!images.sprites?.minh?.walk",'tải hoạt ảnh khi di chuyển');
  await evaluate("window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w',bubbles:true}))");
  const initialLoad=await evaluate("performance.getEntriesByType('resource').filter(e=>e.name.endsWith(window.GAME_DATA_URL)).map(e=>({encoded:e.encodedBodySize,transfer:e.transferSize}))");
  if(initialLoad.length!==1 || !initialLoad[0].encoded)throw Error('Không tìm thấy dữ liệu game đã nén');
  await evaluate('location.reload()');
  await wait("document.querySelector('#multi-status')?.textContent.includes('Đang chơi')",'tải lại game');
  await wait("typeof renderer!=='undefined' && !!renderer?.floor",'vẽ bản đồ sau tải lại');
  const reloadTiming=await evaluate("({readyMs:Math.round(performance.now()),domMs:Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)})");
  console.log('Thời gian tải lại đến khi vẽ bản đồ: '+reloadTiming.readyMs+' ms (DOM '+reloadTiming.domMs+' ms)');
  const cachedLoad=await evaluate("performance.getEntriesByType('resource').filter(e=>e.name.endsWith(window.GAME_DATA_URL)).map(e=>({encoded:e.encodedBodySize,transfer:e.transferSize}))");
  if(cachedLoad.length!==1 || cachedLoad[0].transfer!==0)throw Error('Dữ liệu game chưa được dùng từ cache '+JSON.stringify(cachedLoad));
  console.log('Dữ liệu game lần đầu: '+initialLoad[0].encoded+' byte, tải lại: '+cachedLoad[0].transfer+' byte');
  await evaluate("document.querySelector('#logout-player').click()");
  await wait("location.pathname==='/auth' && !!document.querySelector('#auth-form')",'đăng xuất');
  await evaluate("document.querySelector('#username').value='admin';document.querySelector('#password').value='admin-test-password';document.querySelector('#auth-form').requestSubmit()");
  await wait("location.pathname==='/admin' && document.querySelector('#players')?.textContent.includes('Người thử')",'trang quản trị');
  await evaluate("[...document.querySelectorAll('#players button')].find(x=>x.textContent==='Sửa').click();document.querySelector('#edit-name').value='Minh mới';document.querySelector('#edit-xp').value='123';document.querySelector('#edit-form').requestSubmit()");
  await wait("document.querySelector('#message')?.textContent.includes('Đã lưu trực tiếp')",'lưu thay đổi');
  await evaluate("document.querySelector('#logout').click()");await wait("location.pathname==='/auth' && !!document.querySelector('#auth-form')",'thoát admin');
  await evaluate("document.querySelector('#username').value='e2eplayer';document.querySelector('#password').value='player-pass-123';document.querySelector('#auth-form').requestSubmit()");
  await wait("location.pathname==='/' && document.querySelector('#multi-status')?.textContent.includes('Đang chơi')",'đăng nhập lại');
  const restored=await evaluate('({xp:profile.xp,name:profile.displayName})');
  if(restored.xp!==123 || restored.name!=='Minh mới')throw Error('Bản lưu không khớp '+JSON.stringify(restored));
  await evaluate("document.querySelector('#logout-player').click()");
  await wait("location.pathname==='/auth' && !!document.querySelector('#auth-form')",'đăng xuất người chơi');
  await evaluate("document.querySelector('#register-tab').click();document.querySelector('#username').value='secondplayer';document.querySelector('#displayName').value='Người thứ hai';document.querySelector('#password').value='player-pass-123';document.querySelector('#confirm').value='player-pass-123';document.querySelector('#auth-form').requestSubmit()");
  await wait("location.pathname==='/' && document.querySelector('#creator')?.open",'nhân vật tài khoản thứ hai');
  const second=await evaluate('({xp:profile.xp,name:profile.displayName})');
  if(second.xp===123 || second.name==='Minh mới')throw Error('Hai tài khoản dùng chung bản lưu');
  console.log('PASS: đăng ký, chơi, đăng xuất, admin sửa và khôi phục bản lưu');
} finally {ws?.close();chrome.kill();await sleep(500);await game.close();await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:150});}
