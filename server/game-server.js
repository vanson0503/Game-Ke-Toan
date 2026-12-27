import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rename, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomUUID, createHash } from 'node:crypto';
import { gzip as gzipCallback } from 'node:zlib';
import { promisify } from 'node:util';
import { networkInterfaces } from 'node:os';
import { WebSocketServer, WebSocket } from 'ws';
import { createAdminRenderer } from './admin-report.js';
import { createAuthService, sessionCookie } from './auth.js';
import { createMapEditor } from './map-editor.js';
import { recentChat } from './chat-history.js';
import {performCaseAction,caseScenarios} from './case-manager.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const caseCharacters=JSON.parse(readFileSync(resolve(root,'config/characters.json'),'utf8'));
const caseFurniture=JSON.parse(readFileSync(resolve(root,'config/furniture.json'),'utf8'));
const caseRooms=JSON.parse(readFileSync(resolve(root,'config/world.json'),'utf8')).rooms;
const defaultDataDir=resolve(process.env.GAME_DATA_DIR || resolve(root,'server-data'));
const gzip=promisify(gzipCallback);
const acceptsGzip=req=>String(req.headers['accept-encoding'] || '').split(',').some(part=>{
  const [name,...params]=part.trim().split(';');
  return name.toLowerCase()==='gzip' && !params.some(value=>/^\s*q\s*=\s*0(?:\.0*)?\s*$/.test(value));
});
const numericFields=['xp','coins','cash','tax','boss','sanity','day','turn','month','years','streak','bestStreak',
  'invoiceCorrect','invoiceStreak','mstCaught','journalCorrect','survival','missStreak',
  'restedDay','protectedDay','leisureGameDay','playgroundDay'];

// Game records contain progress and appearance for a guest session.
export function gameRecord(profile={}) {
  if(!profile || typeof profile!=='object')return {};
  const result={};
  for(const key of numericFields)if(Number.isFinite(profile[key]) && profile[key]>=0)result[key]=profile[key];
  if(typeof profile.avatar==='string')result.avatar=profile.avatar.slice(0,32);
  if(profile.position && Number.isFinite(profile.position.x) && Number.isFinite(profile.position.y))
    result.position={x:profile.position.x,y:profile.position.y};
  for(const key of ['owned','claimed','badges','quizSeen'])if(Array.isArray(profile[key]))
    result[key]=profile[key].filter(v=>typeof v==='string').slice(0,1000);
  if(profile.npcStories && typeof profile.npcStories==='object' && !Array.isArray(profile.npcStories)){
    result.npcStories={};
    for(const [id,state] of Object.entries(profile.npcStories).slice(0,30)){
      if(!/^[a-z]{2,16}$/.test(id) || !state || typeof state!=='object')continue;
      if(!Number.isInteger(state.chapter) || !Number.isInteger(state.lastDay))continue;
      result.npcStories[id]={chapter:Math.max(0,Math.min(8,state.chapter)),lastDay:Math.max(0,Math.min(100000,state.lastDay))};
    }
  }
  if(Array.isArray(profile.notes))result.notes=profile.notes.slice(0,100).filter(n=>n && typeof n.lesson==='string')
    .map(n=>({day:n.day,date:typeof n.date==='string' ? n.date.slice(0,64) : undefined,correct:!!n.correct,
      kind:String(n.kind || '').slice(0,32),lesson:n.lesson.slice(0,1000)}));
  for(const key of ['timed','tetDecor','clickToMove'])if(typeof profile[key]==='boolean')result[key]=profile[key];
  if(profile.clickMoveVersion===1)result.clickMoveVersion=1;
  if(profile.history && typeof profile.history==='object') {
    result.history={};
    for(const key of ['invoice','journal','survival'])if(Array.isArray(profile.history[key]))
      result.history[key]=profile.history[key].filter(Number.isInteger).slice(-4);
  }
  if(profile.penalty && [1,2,3].includes(profile.penalty.level) && Number.isInteger(profile.penalty.remaining))
    result.penalty={level:profile.penalty.level,remaining:profile.penalty.remaining};
  else if(profile.penalty===null)result.penalty=null;
  if(profile.jail && Number.isFinite(profile.jail.until)) {
    const p=profile.jail.returnPosition;
    result.jail={until:profile.jail.until,returnPosition:p && Number.isFinite(p.x) && Number.isFinite(p.y) ? {x:p.x,y:p.y} : null};
  } else if(profile.jail===null)result.jail=null;
  return result;
}

async function readJsonBody(req) {
  let body='';
  for await (const chunk of req) {
    body+=chunk;
    if(body.length>1024*1024)throw Object.assign(new Error('Dữ liệu gửi lên quá lớn.'),{status:413});
  }
  if(!body.trim())return {};
  try {return JSON.parse(body);}catch {throw Object.assign(new Error('Dữ liệu JSON không hợp lệ.'),{status:400});}
}

function sendJson(res,status,payload,headers={}) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8',...headers});
  res.end(JSON.stringify(payload));
}

function redirectPath(value,fallback='/') {
  const path=typeof value==='string' ? value.trim() : '';
  return path.startsWith('/') && !path.startsWith('//') ? path : fallback;
}

export async function createGameServer({dataFile=resolve(defaultDataDir,'game.json'),pageFile=resolve(root,'multiplayer.html'),
  accountFile=resolve(dirname(dataFile),'accounts.sqlite')}={}) {
  const renderAdmin=await createAdminRenderer();
  const mapEditor=await createMapEditor(root,dirname(dataFile));
  const caseMap=()=>{
    const layout=mapEditor.current();
    if(!layout?.objects?.length)return {characters:caseCharacters,furniture:caseFurniture};
    const rooms=new Map((layout.rooms || []).map(room=>[room.id,room]));
    const objects=new Map(layout.objects.map(item=>[item.id,item]));
    const characters=caseCharacters.map(person=>{
      const old=caseRooms.find(room=>room.id===person.roomId),room=rooms.get(person.roomId);
      const roomDx=room && old ? room.x-old.x : 0,roomDy=room && old ? room.y-old.y : 0;
      const seat=caseFurniture.find(item=>item.id===person.workSeat),edited=objects.get('furniture:'+person.workSeat);
      return {...person,x:person.x+(edited && seat ? edited.x+edited.w/2-seat.x-seat.w/2 : roomDx),
        y:person.y+(edited && seat ? edited.y+edited.h/2-seat.y-seat.h/2 : roomDy)};
    });
    const furniture=caseFurniture.flatMap(item=>{
      const edited=objects.get('furniture:'+item.id);
      return edited ? [{...item,x:edited.x,y:edited.y,w:edited.w,h:edited.h}] : [];
    });
    return {characters,furniture};
  };
  const auth=await createAuthService({accountFile});
  let stored={players:[],chat:[]};
  try {stored=JSON.parse(await readFile(dataFile,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  const players=Array.isArray(stored.players) ? stored.players : [];
  let sharedCase=caseScenarios.some(item=>item.id===stored.sharedCase?.id) && stored.sharedCase?.state &&
    Array.isArray(stored.sharedCase.state.clues) ? stored.sharedCase :
    {id:caseScenarios[0].id,state:{clues:[],attempts:[],completed:false},contributors:[]};
  if(!Array.isArray(sharedCase.contributors))sharedCase.contributors=[];
  sharedCase.startedAt ||=Date.now();
  const caseSessions=stored.caseSessions && typeof stored.caseSessions==='object' ? stored.caseSessions : {};
  let pinkTone=stored.appearance?.pinkTone===true;
  const chat=Array.isArray(stored.chat) ? recentChat(stored.chat) : [];
  const pruneChat=()=>{const recent=recentChat(chat);chat.splice(0,chat.length,...recent);};
  const activity=Array.isArray(stored.activity) ? stored.activity.slice(-1000) : [];
  const live=new Map();
  const logActivity=(type,record,detail={})=>{
    activity.push({at:new Date().toISOString(),type,playerId:record?.id || null,name:record?.name || '',...detail});
    if(activity.length>1000)activity.shift();
  };
  let timer=null,writing=Promise.resolve();
  const currentState=()=>{
    pruneChat();
    const online=[...live.values()].filter(c=>c.record).map(c=>c.record.id);
    return {players,chat,activity,sharedCase,caseSessions,appearance:{pinkTone},online:{count:online.length,playerIds:online,at:new Date().toISOString()}};
  };
  const persist=()=>{
    clearTimeout(timer);timer=null;
    const state=currentState();
    const snapshot=JSON.stringify(state,null,2),report=renderAdmin(state),reportFile=resolve(dirname(dataFile),'admin-live.html');
    writing=writing.then(async()=>{
      await mkdir(dirname(dataFile),{recursive:true});
      await writeFile(dataFile+'.tmp',snapshot,'utf8');await rename(dataFile+'.tmp',dataFile);
      await writeFile(reportFile+'.tmp',report,'utf8');await rename(reportFile+'.tmp',reportFile);
    });
    return writing;
  };
  const schedule=()=>{if(!timer)timer=setTimeout(()=>persist().catch(console.error),300);};
  const send=(ws,type,data)=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type,...data}));};
  const broadcast=(type,data)=>{for(const ws of live.keys())send(ws,type,data);};
  const caseTimer=setInterval(()=>{
    const completed=sharedCase.state.completed;
    if(completed ? Date.now()-(sharedCase.completedAt || 0)<90000 :
      Date.now()-sharedCase.startedAt<30*60*1000)return;
    if(!completed)caseSessions[sharedCase.id]=sharedCase;
    const current=caseScenarios.findIndex(item=>item.id===sharedCase.id);
    const nextId=caseScenarios[(current+1)%caseScenarios.length].id;
    sharedCase=caseSessions[nextId] || {id:nextId,state:{clues:[],attempts:[],completed:false},contributors:[]};
    delete caseSessions[nextId];sharedCase.startedAt=Date.now();
    schedule();broadcast('case-shared',{sharedCase});
  },5000);
  caseTimer.unref();
  const ranking=()=>{
    return players.map(p=>({id:p.id,name:p.name,xp:p.progress?.xp || 0}))
      .sort((a,b)=>b.xp-a.xp || a.name.localeCompare(b.name,'vi') || a.id.localeCompare(b.id)).slice(0,50);
  };
  const presence=()=>[...live.values()].filter(p=>p.record && p.position).map(p=>({
    id:p.record.id,name:p.record.name,avatar:p.record.progress.avatar, ...p.position,facing:p.facing,moving:p.moving,
    interaction:p.interaction || null,action:p.action || null
  }));
  let presenceDirty=false;
  const publishPresence=()=>{presenceDirty=false;broadcast('presence',{players:presence()});};
  const presenceTimer=setInterval(()=>{if(presenceDirty)publishPresence();},100);
  presenceTimer.unref();
  const disconnectAccount=(id,code,reason)=>{
    for(const [ws,client] of live)if(client.userId===id) {
      client.revoked=true;ws.close(code,reason);
    }
  };
  let pageCache=null,pageLoading=null;
  const bundles=new Map();
  async function getGamePage() {
    const info=await stat(pageFile),version=info.mtimeMs+':'+info.size;
    if(pageCache?.version===version)return pageCache;
    if(pageLoading)return pageLoading;
    pageLoading=(async()=>{
      let html=await readFile(pageFile,'utf8');
      const match=html.match(/<script>(const GAME_DATA = .*?;)\r?\n/);
      if(match) {
        const data=JSON.parse(match[1].slice('const GAME_DATA = '.length,-1)),animations={};
        for(const [id,sprite] of Object.entries(data.config.sprites || {})) {
          for(const [name,clip] of Object.entries(sprite.clips || {}))if(name!=='idle' && clip.src) {
            (animations[id] ||= {})[name]=clip.src;delete clip.src;
          }
        }
        async function addBundle(script,compressNow=false) {
          const content=Buffer.from(script,'utf8');
          const hash=createHash('sha256').update(content).digest('hex').slice(0,20);
          const path='/game-data.'+hash+'.js';
          if(!bundles.has(path))bundles.set(path,{content,compressed:null,compression:null});
          const bundle=bundles.get(path);
          if(compressNow && !bundle.compressed)bundle.compressed=await gzip(content,{level:6});
          return path;
        }
        const path=await addBundle('const GAME_DATA = '+JSON.stringify(data)+';\n',true);
        const animationUrls={};
        for(const [id,clips] of Object.entries(animations))
          animationUrls[id]=await addBundle('window.GAME_ANIMATIONS = window.GAME_ANIMATIONS || {}; window.GAME_ANIMATIONS['+JSON.stringify(id)+'] = '+JSON.stringify(clips)+';\n');
        while(bundles.size>60)bundles.delete(bundles.keys().next().value);
        html=html.replace(match[0],'<script>window.GAME_DATA_URL='+JSON.stringify(path)+';window.GAME_ANIMATION_URLS='+JSON.stringify(animationUrls)+';</script>\n'+
          '<script src="'+path+'" onerror="document.getElementById(\'loading-banner\').textContent=\'Không tải được dữ liệu game. Hãy tải lại trang.\'"></script>\n<script>\n');
      }
      pageCache={version,html};return pageCache;
    })();
    try{return await pageLoading;}finally{pageLoading=null;}
  }
  const server=createServer(async(req,res)=>{
    const url=new URL(req.url || '/',`http://${req.headers.host || 'localhost'}`);
    const path=url.pathname;
    try {
      if(req.method==='GET' && /^\/assets\/chill\/(?:lib\/|vendor\/|portraits\/|previews\/)?[a-zA-Z0-9_.-]+$/.test(path)) {
        const file=resolve(root,'.'+path);
        const ext=path.split('.').at(-1),types={js:'application/javascript; charset=utf-8',png:'image/png',txt:'text/plain; charset=utf-8',json:'application/json; charset=utf-8'};
        if(!types[ext]){res.writeHead(404);res.end();return;}
        let body;try{body=await readFile(file);}catch(error){if(error.code!=='ENOENT')throw error;res.writeHead(404);res.end();return;}
        res.writeHead(200,{'Content-Type':types[ext],'Cache-Control':url.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'no-cache'});res.end(body);return;
      }
      if(req.method==='GET' && /^\/game-data\.[a-f0-9]{20}\.js$/.test(path)) {
        await getGamePage();
        const bundle=bundles.get(path);
        if(!bundle){res.writeHead(404);res.end();return;}
        const compressed=acceptsGzip(req);
        if(compressed && !bundle.compressed) {
          bundle.compression ||= gzip(bundle.content,{level:6});
          try {bundle.compressed=await bundle.compression;} finally {bundle.compression=null;}
        }
        const body=compressed ? bundle.compressed : bundle.content;
        const headers={'Content-Type':'application/javascript; charset=utf-8','Content-Length':body.length,
          'Cache-Control':'public, max-age=31536000, immutable','Vary':'Accept-Encoding'};
        if(compressed)headers['Content-Encoding']='gzip';
        res.writeHead(200,headers);res.end(body);return;
      }
      if(req.method==='GET' && ['/auth','/login','/register'].includes(path)) {
        const html=await readFile(resolve(root,'src','auth.html'),'utf8');
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;
      }
      if(path==='/api/auth/me' && req.method==='GET') {
        const user=auth.userForRequest(req);
        sendJson(res,200,{authenticated:!!user,user:user ? {id:user.id,username:user.username,displayName:user.displayName,role:user.role,developer:user.developer} : null});
        return;
      }
      if(path==='/api/auth/logout' && req.method==='POST') {
        const user=auth.userForRequest(req);auth.revokeRequest(req);
        if(user)for(const [ws,client] of live)if(client.userId===user.id)ws.close(1008,'Logged out');
        sendJson(res,200,{ok:true},{'Set-Cookie':sessionCookie('',0)});return;
      }
      if(['/api/auth/register','/api/auth/login'].includes(path) && req.method==='POST') {
        const body=await readJsonBody(req);
        const result=path.endsWith('/register') ? await auth.register(body) : await auth.login(body);
        const redirect=result.user.role==='admin' ? '/admin' : '/';
        sendJson(res,200,{ok:true,user:result.user,redirect},{'Set-Cookie':sessionCookie(result.token,auth.sessionTtlSeconds)});
        return;
      }
      if(path==='/admin' || path==='/admin/') {
        const user=auth.userForRequest(req);
        if(!user || user.role!=='admin') {
          res.writeHead(302,{Location:'/auth?next=/admin'});res.end();return;
        }
        const report=renderAdmin({...currentState(),accounts:auth.listPlayers(),
          onlineAccounts:[...live.values()].filter(client=>client.record && !client.revoked).map(client=>client.userId)},{online:true});
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(report);return;
      }
      if(path==='/api/world/pink-tone' && req.method==='POST') {
        const user=auth.userForRequest(req);
        if(!user || (user.role!=='admin' && !user.developer)){sendJson(res,403,{error:'Bạn chưa có quyền nhà phát triển.'});return;}
        const body=await readJsonBody(req);
        if(typeof body.enabled!=='boolean'){sendJson(res,400,{error:'Trạng thái màu không hợp lệ.'});return;}
        pinkTone=body.enabled;await persist();broadcast('world-theme',{pinkTone});
        sendJson(res,200,{ok:true,pinkTone});return;
      }
      if(path==='/admin/map' || path==='/admin/map/' || path==='/admin/map/editor.js' || path==='/admin/map/editor.css' ||
        path==='/admin/map/layout.js' || path==='/admin/map/world.js' || path==='/admin/map/scene.js' || path==='/api/admin/map') {
        const user=auth.userForRequest(req);
        if(!user || (user.role!=='admin' && !user.developer)){sendJson(res,403,{ok:false,error:'Bạn chưa có quyền chỉnh bản đồ.'});return;}
        if(path==='/api/admin/map') {
          if(req.method==='GET'){sendJson(res,200,mapEditor.snapshot());return;}
          if(req.method==='PUT'){
            const layout=await mapEditor.save(await readJsonBody(req));
            broadcast('map-updated',{updatedAt:layout.updatedAt});sendJson(res,200,{ok:true,layout});return;
          }
        } else if(req.method==='GET') {
          const name=path.endsWith('/layout.js') ? 'map-layout.js' : path.endsWith('/world.js') ? 'world.js' :
            path.endsWith('/scene.js') ? 'map-scene-preview.js' :
            path.endsWith('.js') ? 'map-editor.js' : path.endsWith('.css') ? 'map-editor.css' : 'map-editor.html';
          const type=name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : 'text/html';
          res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});
          const content=await readFile(resolve(root,'src',name));
          res.end(name==='map-editor.html' && user.role!=='admin' ?
            content.toString().replace('href="/admin">← Quản trị','href="/">← Trở lại game') : content);return;
        }
        res.writeHead(405);res.end();return;
      }
      const accountAction=path.match(/^\/api\/admin\/accounts\/([^/]+)\/(lock|password|developer)$/);
      if(accountAction && req.method==='POST') {
        const user=auth.userForRequest(req);
        if(!user || user.role!=='admin'){sendJson(res,403,{error:'Bạn không có quyền quản trị.'});return;}
        if(!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
          sendJson(res,415,{error:'Yêu cầu cần dữ liệu JSON.'});return;
        }
        const id=decodeURIComponent(accountAction[1]),body=await readJsonBody(req);
        const account=auth.listPlayers().find(item=>item.id===id);
        const record=players.find(p=>p.accountId===id) || {name:account?.username || ''};
        if(accountAction[2]==='lock') {
          auth.setLocked(id,body.locked);
          if(body.locked)disconnectAccount(id,4003,'Account locked');
          logActivity(body.locked ? 'account-lock' : 'account-unlock',record,{accountId:id,actor:user.username});
        } else if(accountAction[2]==='developer') {
          auth.setDeveloper(id,body.developer);
          for(const [ws,client] of live)if(client.userId===id)send(ws,'developer-updated',{developer:body.developer});
          logActivity('developer-access',record,{accountId:id,actor:user.username,developer:body.developer});
        } else {
          await auth.resetPassword(id,body.password);disconnectAccount(id,4004,'Password changed');
          logActivity('password-reset',record,{accountId:id,actor:user.username});
        }
        schedule();sendJson(res,200,{ok:true});return;
      }
      if(path.startsWith('/api/admin/players/') && req.method==='PATCH') {
        const user=auth.userForRequest(req);
        if(!user || user.role!=='admin'){sendJson(res,403,{error:'Bạn không có quyền quản trị.'});return;}
        const id=decodeURIComponent(path.slice('/api/admin/players/'.length));
        const record=players.find(p=>p.id===id);
        if(!record){sendJson(res,404,{error:'Không tìm thấy người chơi.'});return;}
        const body=await readJsonBody(req),name=typeof body.name==='string' ? body.name.trim() : '',xp=body.xp;
        if(name.length<2 || name.length>24 || !Number.isSafeInteger(xp) || xp<0) {
          sendJson(res,400,{error:'Tên cần 2–24 ký tự và XP là số nguyên không âm.'});return;
        }
        record.name=name;record.progress={...record.progress,xp};record.updatedAt=new Date().toISOString();
        record.revision=(record.revision || 0)+1;
        logActivity('admin-edit',record,{xp});await persist();
        for(const [ws,client] of live)if(client.record===record)
          send(ws,'profile-updated',{profile:{...record.progress,displayName:record.name,created:true},revision:record.revision});
        broadcast('ranking',{ranking:ranking()});sendJson(res,200,{ok:true,player:record});return;
      }
      if(req.method!=='GET' || !['/','/index.html'].includes(path)){res.writeHead(404);res.end();return;}
      const user=auth.userForRequest(req);
      if(!user){res.writeHead(302,{Location:'/auth'});res.end();return;}
      if(user.role==='admin'){res.writeHead(302,{Location:'/admin'});res.end();return;}
      const saved=players.find(p=>p.accountId===user.id);
      const bootstrap=JSON.stringify({user,profile:saved ? {...saved.progress,displayName:saved.name,created:true} : null})
        .replace(/</g,'\\u003c');
      const map=JSON.stringify(mapEditor.current()).replace(/</g,'\\u003c');
      const html=(await getGamePage()).html.replace('</head>',()=>'<script>window.GAME_ACCOUNT='+bootstrap+';window.GAME_MAP_LAYOUT='+map+';window.GAME_WORLD_THEME='+JSON.stringify({pinkTone})+';</script></head>');
      const raw=Buffer.from(html,'utf8'),compressed=acceptsGzip(req),body=compressed ? await gzip(raw,{level:6}) : raw;
      const headers={'Content-Type':'text/html; charset=utf-8','Content-Length':body.length,'Cache-Control':'no-store','Vary':'Accept-Encoding'};
      if(compressed)headers['Content-Encoding']='gzip';
      res.writeHead(200,headers);res.end(body);
    } catch(error) {
      const status=Number(error.status) || 500;
      if(status===500)console.error('Request failed:',path,error);
      if(path.startsWith('/api/'))sendJson(res,status,{ok:false,error:status===500 ? error.publicMessage || 'Máy chủ gặp lỗi.' : error.message,
        ...(error.objectId ? {objectId:error.objectId} : {}),...(error.roomId ? {roomId:error.roomId} : {})});
      else if(status===500){res.writeHead(500);res.end('Hãy chạy npm run build:multiplayer trước.');}
      else {res.writeHead(status);res.end(error.message);}
    }
  });
  const sockets=new WebSocketServer({server});
  sockets.on('connection',(ws,req)=>{
    const user=auth.userForRequest(req);
    if(!user || user.role!=='user'){ws.close(1008,'Login required');return;}
    const client={userId:user.id,record:null,position:null,facing:'south',moving:false};live.set(ws,client);
    pruneChat();send(ws,'welcome',{chat,serverNow:Date.now(),ranking:ranking(),pinkTone,developer:user.developer,sharedCase});
    ws.on('message',bytes=>{
      if(client.revoked)return;
      let m;try{m=JSON.parse(bytes.toString());}catch{return;}
      if(!m || typeof m!=='object')return;
      if(m.type==='join' && !client.record) {
        const name=String(m.name || '').trim().slice(0,24);
        if(name.length<2)return;
        const existing=players.find(p=>p.accountId===user.id);
        if([...live.values()].some(c=>c!==client && c.userId===user.id && c.record)) {
          send(ws,'join-error',{message:'Tài khoản này đang chơi ở nơi khác.'});return;
        }
        const progress=gameRecord(m.profile);
        if(existing) {client.record=existing;}
        else {
          client.record={id:randomUUID(),accountId:user.id,name,progress,revision:0,joinedAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
          players.push(client.record);
        }
        client.position=client.record.progress.position || {x:35.5,y:9.5};
        logActivity('join',client.record);
        send(ws,'joined',{id:client.record.id,revision:client.record.revision || 0,profile:{...client.record.progress,displayName:client.record.name,created:true}});schedule();publishPresence();broadcast('ranking',{ranking:ranking()});
      } else if(client.record && m.type==='state') {
        if(m.revision!==(client.record.revision || 0)) {
          send(ws,'profile-updated',{profile:{...client.record.progress,displayName:client.record.name,created:true},revision:client.record.revision || 0});return;
        }
        const oldXp=client.record.progress?.xp || 0;
        const oldTurn=client.record.progress?.turn || 0;
        client.record.progress={...client.record.progress,...gameRecord(m.profile)};
        if(typeof m.name==='string' && m.name.trim().length>=2)client.record.name=m.name.trim().slice(0,24);
        if((client.record.progress.xp || 0)!==oldXp)logActivity('progress',client.record,{xp:client.record.progress.xp || 0});
        if((client.record.progress.turn || 0)>oldTurn && client.record.progress.notes?.[0]) {
          const note=client.record.progress.notes[0];
          logActivity('result',client.record,{kind:note.kind,correct:note.correct,lesson:note.lesson});
        }
        client.record.updatedAt=new Date().toISOString();schedule();broadcast('ranking',{ranking:ranking()});
      } else if(client.record && m.type==='case-action') {
        if(m.caseId!==sharedCase.id){send(ws,'case-updated',{ok:false,error:'Hồ sơ chung đã chuyển sang tình huống khác.'});return;}
        const progress=client.record.progress;
        if(progress.jail?.until>Date.now() || progress.penalty){
          send(ws,'case-updated',{ok:false,error:'Hãy hoàn thành thời gian xử lý KPI trước khi nhận hồ sơ.'});return;
        }
        progress.caseProgress ??={};progress.npcRelations ??={};
        const {characters,furniture}=caseMap();
        const sharedProgress={[sharedCase.id]:sharedCase.state};
        const outcome=performCaseAction(sharedProgress,progress.npcRelations,m,client.position,characters,furniture);
        if(!outcome.ok){send(ws,'case-updated',{ok:false,error:outcome.error});return;}
        sharedCase.state=outcome.state;
        if(m.kind==='clue' || outcome.completed)
          sharedCase.contributors=[...new Set([...sharedCase.contributors,client.record.id])];
        let actorReward=null;
        if(outcome.completed){
          sharedCase.completedAt=Date.now();
          for(const playerRecord of players.filter(item=>sharedCase.contributors.includes(item.id))){
            playerRecord.progress.caseProgress ??={};
            const already=playerRecord.progress.caseProgress[sharedCase.id]?.completed;
            playerRecord.progress.caseProgress[sharedCase.id]={...outcome.state};
            if(playerRecord!==client.record){
              playerRecord.progress.npcRelations ??={};
              const scenario=caseScenarios.find(item=>item.id===sharedCase.id);
              for(const npcId of scenario.npcs || [])playerRecord.progress.npcRelations[npcId]=
                Math.min(100,(playerRecord.progress.npcRelations[npcId] || 0)+2);
            }
            if(!already){
              playerRecord.progress.xp=(playerRecord.progress.xp || 0)+outcome.reward.xp;
              playerRecord.progress.coins=(playerRecord.progress.coins || 0)+outcome.reward.coins;
              if(playerRecord===client.record)actorReward=outcome.reward;
            }
            if(playerRecord!==client.record)for(const [peer,connected] of live)
              if(connected.record===playerRecord)send(peer,'case-reward',{progress:playerRecord.progress.caseProgress,
                relations:playerRecord.progress.npcRelations,xp:playerRecord.progress.xp,coins:playerRecord.progress.coins,
                reward:already ? null : outcome.reward});
          }
        }
        client.record.updatedAt=new Date().toISOString();schedule();
        send(ws,'case-updated',{...outcome,reward:actorReward,kind:m.kind,stepId:m.id,
          caseId:m.caseId,progress:progress.caseProgress,relations:progress.npcRelations,xp:progress.xp,coins:progress.coins});
        broadcast('case-shared',{sharedCase,actorId:client.record.id,actorName:client.record.name,
          clue:m.kind==='clue' ? outcome.clue : null,stepId:m.kind==='clue' ? m.id : null,reply:outcome.reply});
        if(outcome.completed)broadcast('ranking',{ranking:ranking()});
      } else if(client.record && m.type==='move') {
        if(!Number.isFinite(m.x) || !Number.isFinite(m.y) || m.x<0 || m.x>136 || m.y<0 || m.y>60)return;
        client.position={x:m.x,y:m.y};client.facing=String(m.facing || 'south').slice(0,8);client.moving=!!m.moving;
        client.action=!client.moving && m.action==='water' ? 'water' : null;
        const i=m.interaction;
        client.interaction=!client.moving && i && typeof i.id==='string' && i.id.length<=80 && Number.isInteger(i.index) && i.index>=0 && i.index<4
          ? {id:i.id,index:i.index,action:String(i.action || '').slice(0,24)} : null;
        presenceDirty=true;
      } else if(client.record && m.type==='chat') {
        const text=String(m.text || '').trim().slice(0,300);if(!text)return;
        const message={playerId:client.record.id,name:client.record.name,text,at:new Date().toISOString()};
        pruneChat();chat.push(message);logActivity('chat',client.record,{text});schedule();broadcast('chat',{message});
      }
    });
    ws.on('close',()=>{live.delete(ws);if(client.record){logActivity('leave',client.record);schedule();}publishPresence();});
  });
  const close=async()=>{
    clearInterval(presenceTimer);
    clearInterval(caseTimer);
    for(const ws of live.keys())ws.close();
    await new Promise(resolve=>sockets.close(resolve));
    await new Promise(resolve=>server.close(resolve));
    await persist();
    auth.close();
  };
  schedule();
  return {server,close,ranking};
}

if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const game=await createGameServer();
  const port=Number(process.env.PORT || 3000);
  const host=process.env.HOST || '0.0.0.0';
  game.server.listen(port,host,()=>{
    console.log('Game nhiều người chơi đang chạy tại http://localhost:'+port);
    for(const addresses of Object.values(networkInterfaces()))for(const a of addresses || [])
      if(a.family==='IPv4' && !a.internal)console.log('Trong mạng LAN: http://'+a.address+':'+port);
  });
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await game.close();process.exit(0);});
}
