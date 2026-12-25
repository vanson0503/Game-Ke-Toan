import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { createGameServer } from '../server/game-server.js';

const dir=await mkdtemp(join(tmpdir(),'office-jail-browser-'));
const game=await createGameServer({dataFile:join(dir,'game.json')});
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const host='127.0.0.1:'+game.server.address().port,origin='http://'+host;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const browsers=[];
async function register(username,displayName){
  const response=await fetch(origin+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({username,displayName,password:'test-pass-123'})});
  if(!response.ok)throw Error('Không thể đăng ký tài khoản thử');
  return response.headers.get('set-cookie').split(';')[0].slice(4);
}
async function openBrowser(name,cookie) {
  const profile=join(dir,name);
  const chrome=spawn(process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',[
    '--headless=new','--disable-gpu','--no-first-run','--window-size=1280,800','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],
    {windowsHide:true,stdio:'ignore'});
  const handle={chrome,ws:null};browsers.push(handle);
  let port;for(let i=0;i<150 && !port;i++){try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];}catch{}if(!port)await sleep(100);}
  if(!port)throw Error('Không khởi động được Chrome '+name);
  const page=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(p=>p.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);handle.ws=ws;
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  const evaluate=async expression=>{const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);return result.result.value;};
  const wait=async (expr,label)=>{for(let i=0;i<200;i++){try{if(await evaluate(expr))return;}catch{}await sleep(100);}throw Error(name+': '+label);};
  await call('Page.enable');await call('Network.enable');await call('Network.setCookie',{name:'sid',value:cookie,url:origin});
  await call('Page.navigate',{url:origin});
  await wait("document.querySelector('#creator')?.open && !document.querySelector('#creator-submit').disabled",'không mở được tạo nhân vật');
  await evaluate("document.querySelector('#creator-submit').click()");
  await wait("document.querySelector('#multi-status')?.textContent.includes('Đang chơi') && typeof renderer!=='undefined' && renderer?.floor",'không vào game');
  await evaluate("window.renderedPeers=[];window.drawCharacterOriginal=renderer.drawCharacter.bind(renderer);renderer.drawCharacter=(p,own,moving,time,npc)=>{if(!own&&!npc)window.renderedPeers.push(p.id);window.drawCharacterOriginal(p,own,moving,time,npc)}");
  return {call,evaluate,wait};
}
async function jail(browser) {
  await browser.evaluate("finish({kind:'invoice',correct:false,detail:'blacklist',lesson:'Kiểm tra hóa đơn',answer:'Đối chiếu',submitted:'Bỏ qua'});document.querySelector('#modal-body [data-next]').click()");
  await browser.wait('!!profile.jail && isPrisonPosition(player,config.exterior)','không vào nhà tù');
}
try {
  const [cookieA,cookieB]=await Promise.all([register('jail_a','An'),register('jail_b','Bình')]);
  const [a,b]=await Promise.all([openBrowser('chrome-a',cookieA),openBrowser('chrome-b',cookieB)]);
  const [idA,idB]=await Promise.all([a.evaluate('window.getLocalPlayerId()'),b.evaluate('window.getLocalPlayerId()')]);
  await Promise.all([a.wait(`window.renderedPeers.includes(${JSON.stringify(idB)})`,'không thấy Bình trong văn phòng'),
    b.wait(`window.renderedPeers.includes(${JSON.stringify(idA)})`,'không thấy An trong văn phòng')]);
  await jail(a);
  await b.wait(`window.remotePlayers.some(p=>p.id===${JSON.stringify(idA)} && isPrisonPosition(p,config.exterior))`,'chưa nhận vị trí trong tù');
  await b.evaluate('window.renderedPeers=[]');await sleep(350);
  if(await b.evaluate(`window.renderedPeers.includes(${JSON.stringify(idA)})`))throw Error('Người ngoài tù vẫn thấy người trong tù');
  await jail(b);
  await Promise.all([a.wait(`window.remotePlayers.some(p=>p.id===${JSON.stringify(idB)} && isPrisonPosition(p,config.exterior))`,'chưa nhận Bình vào tù'),
    b.wait(`window.remotePlayers.some(p=>p.id===${JSON.stringify(idA)} && isPrisonPosition(p,config.exterior))`,'chưa nhận An trong tù')]);
  await Promise.all([a.evaluate('window.renderedPeers=[]'),b.evaluate('window.renderedPeers=[]')]);
  await Promise.all([a.wait(`window.renderedPeers.includes(${JSON.stringify(idB)})`,'An không nhìn thấy Bình trong tù'),
    b.wait(`window.renderedPeers.includes(${JSON.stringify(idA)})`,'Bình không nhìn thấy An trong tù')]);
  const separation=await b.evaluate(`(()=>{const p=window.remotePlayers.find(v=>v.id===${JSON.stringify(idA)});return Math.hypot(p.x-player.x,p.y-player.y)})()`);
  if(separation<1.15)throw Error('Hai nhân vật bị chồng lên nhau khi vào tù');
  const step=await b.evaluate(`(()=>{
    const options=[['KeyW','w',0,-.5],['KeyS','s',0,.5],['KeyA','a',-.5,0],['KeyD','d',.5,0]];
    const choice=options.find(([, ,dx,dy])=>!blocked(player.x+dx,player.y+dy));
    if(!choice)throw Error('Không có hướng đi trong nhà tù');
    return {code:choice[0],key:choice[1],x:player.x,y:player.y};
  })()`);
  await b.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown',{code:${JSON.stringify(step.code)},key:${JSON.stringify(step.key)},bubbles:true}))`);
  await b.wait(`Math.hypot(player.x-${step.x},player.y-${step.y})>.15`,'không di chuyển được trong tù');
  await b.evaluate(`window.dispatchEvent(new KeyboardEvent('keyup',{code:${JSON.stringify(step.code)},key:${JSON.stringify(step.key)},bubbles:true}))`);
  await a.wait(`window.remotePlayers.some(p=>p.id===${JSON.stringify(idB)} && Math.hypot(p.x-${step.x},p.y-${step.y})>.1)`,'không đồng bộ di chuyển trong tù');
  if(process.env.SMOKE_JAIL_SCREENSHOT) {
    const shot=await a.call('Page.captureScreenshot',{format:'png'});
    await writeFile(process.env.SMOKE_JAIL_SCREENSHOT,Buffer.from(shot.data,'base64'));
  }
  await a.evaluate("document.querySelector('#multi-text').value='Chào bạn cùng phòng';document.querySelector('#multi-form').requestSubmit()");
  await b.wait(`window.getChatBubble(${JSON.stringify(idA)})==='Chào bạn cùng phòng'`,'không thấy chat trong tù');
  await b.evaluate('profile.jail.until=Date.now()-1');
  await b.wait('!profile.jail && !isPrisonPosition(player,config.exterior)','không được trả về văn phòng');
  await a.wait(`window.remotePlayers.some(p=>p.id===${JSON.stringify(idB)} && !isPrisonPosition(p,config.exterior))`,'chưa nhận Bình rời tù');
  await a.evaluate('window.renderedPeers=[]');await sleep(350);
  if(await a.evaluate(`window.renderedPeers.includes(${JSON.stringify(idB)})`))throw Error('Người đã rời tù vẫn hiện trong nhà tù');
  console.log('PASS: hai trình duyệt thấy nhau trong tù, chat và tách đúng khu vực sau khi ra tù');
} finally {
  for(const b of browsers){b.ws?.close();b.chrome.kill();}
  await sleep(500);await game.close();await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:150});
}
