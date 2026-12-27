import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function withBrowser(task,{width=1440,height=1000,mobile=false,dpr=1}={}) {
  const temp=await mkdtemp(join(tmpdir(),'chill-asset-view-'));
  const chrome=spawn(process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',[
    '--headless=new','--enable-unsafe-swiftshader','--no-first-run','--disable-background-timer-throttling','--remote-debugging-port=0','--user-data-dir='+temp,'about:blank'
  ],{windowsHide:true,stdio:'ignore'});
  let ws;
  try {
    let port;
    for(let i=0;i<150 && !port;i++){try{port=(await readFile(join(temp,'DevToolsActivePort'),'utf8')).split('\n')[0];}catch{}if(!port)await sleep(100);}
    if(!port)throw Error('Unable to start Chrome');
    const page=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(page=>page.type==='page');
    ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
    let nextId=0;const pending=new Map(),errors=[];
    ws.onmessage=event=>{
      const message=JSON.parse(event.data),request=pending.get(message.id);
      if(request){pending.delete(message.id);clearTimeout(request.timeout);message.error ? request.reject(Error(message.error.message)) : request.resolve(message.result);}
      if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    };
    const call=(method,params={})=>new Promise((resolve,reject)=>{
      const id=++nextId,timeout=setTimeout(()=>{pending.delete(id);reject(Error('Timeout '+method));},120000);timeout.unref();
      pending.set(id,{resolve,reject,timeout});ws.send(JSON.stringify({id,method,params}));
    });
    const evaluate=async expression=>{
      const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    const wait=async(expression,label='app',limit=60000)=>{
      const end=Date.now()+limit;while(Date.now()<end){try{if(await evaluate(expression))return;}catch{}await sleep(100);}throw Error('Timed out '+label+'; '+errors.join('\n'));
    };
    await call('Page.enable');await call('Runtime.enable');
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile});
    if(mobile)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
    await call('Page.navigate',{url:'http://127.0.0.1:'+(process.env.PORT || 3002)+'/auth'});
    await wait('document.readyState==="complete"');
    const screenshot=async path=>{await evaluate('new Promise(requestAnimationFrame)');const result=await call('Page.captureScreenshot',{format:'png'});await writeFile(path,Buffer.from(result.data,'base64'));};
    await task({call,evaluate,wait,screenshot,errors,sleep});
  }finally{ws?.close();chrome.kill();await sleep(300);await rm(temp,{recursive:true,force:true,maxRetries:10,retryDelay:150});}
}
