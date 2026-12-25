import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { createGameServer } from '../server/game-server.js';
import { createAuthService } from '../server/auth.js';

const dir=await mkdtemp(join(tmpdir(),'office-admin-browser-'));
const auth=await createAuthService({accountFile:join(dir,'accounts.sqlite')});
await auth.createAdmin({username:'admin',password:'admin-password-123'});auth.close();
const game=await createGameServer({dataFile:join(dir,'game.json')});
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const host='127.0.0.1:'+game.server.address().port,origin='http://'+host;
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),browsers=[];
async function post(path,body) {
  return fetch(origin+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
}
async function openBrowser(name,cookie,url) {
  const profile=join(dir,name),chrome=spawn(process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',[
    '--headless=new','--disable-gpu','--no-first-run','--window-size=1280,800','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],
    {windowsHide:true,stdio:'ignore'});
  const handle={chrome,ws:null};browsers.push(handle);
  let port;for(let i=0;i<150 && !port;i++){try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];}catch{}if(!port)await sleep(100);}
  if(!port)throw Error('Không khởi động được Chrome '+name);
  const page=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(p=>p.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);handle.ws=ws;await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  const evaluate=async expression=>{const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);return result.result.value;};
  const wait=async (expr,label)=>{for(let i=0;i<200;i++){try{if(await evaluate(expr))return;}catch{}await sleep(100);}throw Error(name+': '+label);};
  await call('Page.enable');await call('Network.enable');await call('Network.setCookie',{name:'sid',value:cookie,url:origin});
  await call('Page.navigate',{url:origin+url});return {call,evaluate,wait};
}
try {
  const player=await post('/api/auth/register',{username:'player',displayName:'Người chơi',password:'old-password'});
  const playerCookie=player.headers.get('set-cookie').split(';')[0].slice(4);
  await post('/api/auth/register',{username:'newcomer',displayName:'Chưa tạo nhân vật',password:'old-password'});
  const admin=await post('/api/auth/login',{username:'admin',password:'admin-password-123'});
  const adminCookie=admin.headers.get('set-cookie').split(';')[0].slice(4);
  const [p,a]=await Promise.all([openBrowser('player',playerCookie,'/'),openBrowser('admin',adminCookie,'/admin')]);
  await p.wait("document.querySelector('#creator')?.open && !document.querySelector('#creator-submit').disabled",'không mở tạo nhân vật');
  await p.evaluate("document.querySelector('#creator-submit').click()");
  await p.wait("document.querySelector('#multi-status')?.textContent.includes('Đang chơi')",'không vào game');
  await p.evaluate('profile.xp=42;save()');await sleep(500);
  await a.wait("document.querySelector('#accounts')?.textContent.includes('player') && document.querySelector('#accounts').textContent.includes('newcomer')",'thiếu danh sách tài khoản');
  if(process.env.SMOKE_ADMIN_SCREENSHOT) {
    const shot=await a.call('Page.captureScreenshot',{format:'png'});
    await writeFile(process.env.SMOKE_ADMIN_SCREENSHOT,Buffer.from(shot.data,'base64'));
  }
  await a.evaluate("window.confirm=()=>true;[...document.querySelectorAll('#accounts tr')].find(r=>r.textContent.includes('player')).querySelector('[data-action=lock]').click()");
  await p.wait("location.pathname==='/auth' && document.querySelector('#message')?.textContent.includes('bị khóa')",'người chơi chưa bị đăng xuất khi khóa');
  await a.wait("[...document.querySelectorAll('#accounts tr')].find(r=>r.textContent.includes('player'))?.textContent.includes('Đã khóa')",'trang admin chưa cập nhật trạng thái khóa');
  await a.evaluate("[...document.querySelectorAll('#accounts tr')].find(r=>r.textContent.includes('player')).querySelector('[data-action=lock]').click()");
  await a.wait("[...document.querySelectorAll('#accounts tr')].find(r=>r.textContent.includes('player'))?.querySelector('[data-action=lock]')?.textContent==='Khóa'",'không mở khóa được');
  await p.evaluate("document.querySelector('#username').value='player';document.querySelector('#password').value='old-password';document.querySelector('#auth-form').requestSubmit()");
  await p.wait("location.pathname==='/' && document.querySelector('#multi-status')?.textContent.includes('Đang chơi')",'không đăng nhập lại sau mở khóa');
  await a.evaluate("[...document.querySelectorAll('#accounts tr')].find(r=>r.textContent.includes('player')).querySelector('[data-action=password]').click();document.querySelector('#new-password').value='new-password-456';document.querySelector('#confirm-password').value='new-password-456';document.querySelector('#password-form').requestSubmit()");
  await a.wait("document.querySelector('#message')?.textContent.includes('Đã cấp lại mật khẩu')",'admin chưa cấp lại mật khẩu');
  await p.wait("location.pathname==='/auth' && document.querySelector('#message')?.textContent.includes('cấp lại')",'người chơi chưa đăng xuất sau cấp mật khẩu');
  await p.evaluate("document.querySelector('#username').value='player';document.querySelector('#password').value='old-password';document.querySelector('#auth-form').requestSubmit()");
  await p.wait("document.querySelector('#message')?.textContent.includes('không đúng')",'mật khẩu cũ vẫn hoạt động');
  await p.evaluate("document.querySelector('#password').value='new-password-456';document.querySelector('#auth-form').requestSubmit()");
  await p.wait("location.pathname==='/' && document.querySelector('#multi-status')?.textContent.includes('Đang chơi')",'mật khẩu mới không hoạt động');
  if(await p.evaluate('profile.xp')!==42)throw Error('Mất tiến trình sau khi cấp lại mật khẩu');
  console.log('PASS: admin khóa, mở khóa, cấp lại mật khẩu và người chơi giữ tiến trình');
} finally {
  for(const b of browsers){b.ws?.close();b.chrome.kill();}
  await sleep(500);await game.close();await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:150});
}
