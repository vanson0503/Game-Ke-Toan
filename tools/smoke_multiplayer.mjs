import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { WebSocket } from 'ws';
import { createGameServer } from '../server/game-server.js';

const dir=await mkdtemp(join(tmpdir(),'office-browser-multi-'));
const pageFile=join(dir,'page.html');
const check=`<script>
const check=setInterval(async()=>{
  if(typeof renderer==='undefined' || !renderer || !$('creator').open)return;
  clearInterval(check);
  try {
    $('creator-form').requestSubmit();
    const wait=async fn=>{for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setTimeout(r,50));}throw Error('Timed out');};
    await wait(()=>!$('multi-text').disabled && $('multi-status').textContent.includes('Đang chơi'));
    await wait(()=>window.remotePlayers.length>0);
    $('multi-text').value='Xin chào từ trình duyệt';$('multi-form').requestSubmit();
    await wait(()=>$('multi-chat').textContent.includes('Xin chào từ trình duyệt'));
    await wait(()=>window.getChatBubble(window.getLocalPlayerId())==='Xin chào từ trình duyệt');
    await wait(()=>window.remotePlayers.some(p=>window.getChatBubble(p.id)==='Xin chào từ đồng nghiệp'));
    const remoteId=window.remotePlayers.find(p=>window.getChatBubble(p.id)==='Xin chào từ đồng nghiệp').id;
    await wait(()=>$('multi-chat').textContent.includes('Xin chào từ đồng nghiệp'));
    await new Promise(r=>setTimeout(r,5200));
    if(window.getChatBubble(window.getLocalPlayerId()) || window.getChatBubble(remoteId))throw Error('Bong bóng chưa tự ẩn');
    if(!$('multi-chat').textContent.includes('Xin chào từ đồng nghiệp'))throw Error('Tin nhắn bị xóa khỏi chat');
    await wait(()=>$('multi-rank').textContent.includes('browser'));
    document.body.dataset.smoke='passed';
  }catch(e){document.body.dataset.smoke='failed: '+e.message;}
},100);
</script>`;
await writeFile(pageFile,(await readFile(resolve('multiplayer.html'),'utf8')).replace('</body>',check+'</body>'));
const game=await createGameServer({dataFile:join(dir,'game.json'),pageFile});
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const host='127.0.0.1:'+game.server.address().port;
async function register(username) {
  const res=await fetch('http://'+host+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password:'test-pass-123'})});
  if(!res.ok)throw Error('Không thể đăng ký kiểm thử');
  return res.headers.get('set-cookie').split(';')[0].slice(4);
}
const peerCookie=await register('peer'),browserCookie=await register('browser');
const peer=new WebSocket('ws://'+host,{headers:{cookie:'sid='+peerCookie}});
peer.on('message',bytes=>{
  const message=JSON.parse(bytes.toString());
  if(message.type==='chat' && message.message.text==='Xin chào từ trình duyệt')
    peer.send(JSON.stringify({type:'chat',text:'Xin chào từ đồng nghiệp'}));
});
await once(peer,'open');peer.send(JSON.stringify({type:'join',name:'Người chơi 2',profile:{xp:30,avatar:'ha',position:{x:22,y:25}}}));
try {
  const result=await promisify(execFile)('node',[resolve('tools/headless_smoke.mjs'),'http://'+host],{timeout:60000,env:{...process.env,SMOKE_COOKIE:browserCookie}});
  process.stdout.write(result.stdout);
} finally {
  peer.close();await once(peer,'close');await game.close();await rm(dir,{recursive:true,force:true});
}
