// Run a local smoke-test page in an isolated Chrome profile using real time.
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const chrome=process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profile=await mkdtemp(join(tmpdir(),'office-smoke-'));
const child=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--window-size=1440,900','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ws;
try {
  let port;
  for(let i=0;i<150 && !port;i++) {
    try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0].trim();}catch{}
    if(!port)await sleep(100);
  }
  if(!port)throw Error('Chrome did not start');
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  const page=pages.find(p=>p.type==='page');
  if(!page)throw Error('No test page');
  ws=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{
    const message=JSON.parse(e.data),p=pending.get(message.id);
    if(p){pending.delete(message.id);message.error ? p.reject(Error(message.error.message)) : p.resolve(message.result);}
  };
  const call=(method,params={})=>new Promise((resolve,reject)=>{
    const key=++id;pending.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params}));
  });
  await call('Page.enable');
  const target=process.argv[2];
  if(process.env.SMOKE_COOKIE && /^https?:\/\//.test(target)) {
    await call('Network.enable');
    await call('Network.setCookie',{name:'sid',value:process.env.SMOKE_COOKIE,url:target});
  }
  await call('Page.navigate',{url:/^https?:\/\//.test(target) ? target : pathToFileURL(resolve(target)).href});
  let status='';
  for(let i=0;i<300 && !status;i++) {
    await sleep(100);
    const result=await call('Runtime.evaluate',{expression:"document.body?.dataset.smoke || ''",returnByValue:true});
    status=result.result?.value || '';
  }
  console.log(status || 'Browser smoke test timed out');
  if(status==='passed' && process.env.SMOKE_SCREENSHOT) {
    const shot=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(process.env.SMOKE_SCREENSHOT,Buffer.from(shot.data,'base64'));
  }
  if(status!=='passed')process.exitCode=1;
} finally {
  ws?.close();child.kill();
  await sleep(250);
  const target=await realpath(profile).catch(()=>null),temp=await realpath(tmpdir());
  if(target && dirname(target)===temp && basename(target).startsWith('office-smoke-'))
    await rm(target,{recursive:true,force:true,maxRetries:10,retryDelay:150}).catch(()=>{});
}
