import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const profile=await mkdtemp(join(tmpdir(),'office-audit-'));
const chrome=process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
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
  ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{
    const m=JSON.parse(e.data),p=pending.get(m.id);
    if(p){pending.delete(m.id);m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result);}
  };
  const call=(method,params={})=>new Promise((resolve,reject)=>{
    const key=++id;pending.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params}));
  });
  const evaluate=async expression=>{
    const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description || 'Evaluation failed');
    return r.result.value;
  };
  await call('Page.enable');await call('Page.navigate',{url:pathToFileURL(resolve(process.argv[2])).href});
  let ready=false;
  for(let i=0;i<150 && !ready;i++){await sleep(100);ready=await evaluate('!!window.auditReady');}
  if(!ready)throw Error('Audit did not initialize');
  const count=await evaluate('window.auditReady');
  await mkdir(process.argv[3],{recursive:true});
  for(let i=0;i<count;i++) {
    const name=await evaluate('window.auditJump('+i+')');
    const shot=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(join(process.argv[3],name+'.png'),Buffer.from(shot.data,'base64'));
    console.log(name);
  }
} finally {
  ws?.close();child.kill();await sleep(250);
  const target=await realpath(profile).catch(()=>null),temp=await realpath(tmpdir());
  if(target && dirname(target)===temp && basename(target).startsWith('office-audit-'))
    await rm(target,{recursive:true,force:true,maxRetries:10,retryDelay:150}).catch(()=>{});
}
