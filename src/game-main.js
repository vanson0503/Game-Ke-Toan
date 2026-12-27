import { buildWalls, distanceToRect, isBlocked, findPath, routeToPoint, routeToPondShore, pondWaterDistance, pondRimWidth, roomAt, withExterior, insideRect } from './world.js';
import {nearestFlowerBed} from './garden-care.js';
import {applyMapLayout} from './map-layout.js';
import { beginJail, restoreJail, releaseJail, jailRemaining, formatJailTime, isPrisonPosition, playersInSameArea, choosePrisonSpawn } from './jail.js';
import { OfficeRenderer } from './renderer.js';
import { newProfile, rankFor, recordResult, unlockedBadges, claimQuest, rewardSnapshot, describeRewards, calendarDate } from './gameplay.js';
import { OfficeChallenges } from './challenges.js';
import { OfficeLeisure } from './leisure.js';
import { OfficeMeetings } from './office-meetings.js';
import { hearNpcStory, restoreNpcStories } from './npc-stories.js';
import { PantryGames } from './pantry-games.js';
import { PlaygroundGames } from './playground-games.js';
import { MovementInput, movementKey, mapMovement } from './movement-input.js';
import { directionFromWorld } from './character-sprites.js';
import { OfficeQuiz, quizTypes, quizLevels, quizPool } from './quiz.js';

const $=id=>document.getElementById(id);
const escapeText=v=>String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('vi-VN');
const labels={invoice:'Soi hóa đơn',journal:'Định khoản',survival:'Sự kiện văn phòng',
  quests:'Bảng nhiệm vụ',shop:'Cửa hàng KPI',rest:'Nghỉ ngơi',game:'Bàn giải trí',quiz:'Luyện tập'};
const config=GAME_DATA.config, data=GAME_DATA.legacy;
let pinkTone=window.GAME_WORLD_THEME?.pinkTone===true;
let developerTools=window.GAME_ACCOUNT?.user?.developer===true;
function setDeveloperTools(enabled) {
  developerTools=enabled===true;
  $('pink-tone').hidden=!developerTools;$('developer-map').hidden=!developerTools;
}
function applyPinkTone() {
  renderer?.setPinkTone?.(pinkTone);
  const button=$('pink-tone');button.textContent=pinkTone?'↩ Màu gốc':'🌸 Tông hồng';
  button.setAttribute('aria-pressed',String(pinkTone));
  button.title=pinkTone?'Trở về màu gốc':'Đổi cảnh vật và đồ vật sang tông hồng';
}
window.setDeveloperTools=setDeveloperTools;
window.applyWorldPinkTone=enabled=>{pinkTone=enabled===true;applyPinkTone();};
applyMapLayout(config,window.GAME_MAP_LAYOUT);
const quizBank=GAME_DATA.quiz;
config.world=withExterior(config.world,config.exterior);
const walls=buildWalls([...config.world.rooms,...config.world.extraRooms]);
const blocked=(x,y)=>isBlocked(x,y,config.world,walls,config.furniture);
const validPosition=p=>!!p && Number.isFinite(p.x) && Number.isFinite(p.y) && !blocked(p.x,p.y);
const leisure=new OfficeLeisure(config.leisure,config.world,walls,config.furniture);
const meetings=new OfficeMeetings(config.officeMeetings,config.world,walls,config.furniture,config.npcStories);
let profile=newProfile(config);
function restore(raw) {
  if (!raw || typeof raw!=='object' || !Number.isFinite(raw.xp)) throw new Error('Bản lưu không hợp lệ.');
  const base=newProfile(config);
  for (const k of ['xp','coins','cash','tax','boss','sanity','day','turn','month','years','streak','bestStreak',
    'invoiceCorrect','invoiceStreak','mstCaught','journalCorrect','survival','missStreak','restedDay','protectedDay','leisureGameDay','playgroundDay']) {
    if (Number.isFinite(raw[k]) && raw[k]>=0) base[k]=raw[k];
  }
  for (const k of ['owned','claimed','badges']) if (Array.isArray(raw[k])) base[k]=raw[k].filter(v=>typeof v==='string');
  if(Array.isArray(raw.quizSeen))base.quizSeen=[...new Set(raw.quizSeen.filter(id=>typeof id==='string' && /^Q\d{4}$/.test(id)))].slice(0,1000);
  base.npcStories=restoreNpcStories(raw.npcStories,config.npcStories);
  if(raw.caseProgress && typeof raw.caseProgress==='object')for(const scenario of config.caseScenarios || []){
    const state=raw.caseProgress[scenario.id];
    if(!state || typeof state!=='object')continue;
    base.caseProgress[scenario.id]={clues:Array.isArray(state.clues) ? state.clues.filter(id=>scenario.steps.some(s=>s.id===id)) : [],
      attempts:Array.isArray(state.attempts) ? state.attempts.filter(id=>scenario.choices.some(c=>c.id===id)) : [],
      completed:state.completed===true,completedAt:state.completedAt};
  }
  if(raw.npcRelations && typeof raw.npcRelations==='object')for(const person of config.characters){
    const value=raw.npcRelations[person.id];if(Number.isInteger(value))base.npcRelations[person.id]=Math.max(0,Math.min(100,value));
  }
  if (Array.isArray(raw.notes)) base.notes=raw.notes.slice(0,100).filter(n=>n && typeof n.lesson==='string');
  if (raw.history && typeof raw.history==='object') {
    for (const k of ['invoice','journal','survival']) if(Array.isArray(raw.history[k])) base.history[k]=raw.history[k].filter(Number.isInteger).slice(-4);
  }
  if (raw.penalty && config.penalties.levels[String(raw.penalty.level)] && Number.isInteger(raw.penalty.remaining)) {
    const rule=config.penalties.levels[String(raw.penalty.level)];
    base.penalty={level:raw.penalty.level,remaining:Math.max(0,Math.min(rule.rounds,raw.penalty.remaining)),
      total:rule.rounds,line:rule.lines[0]};
  }
  if (validPosition(raw.position) && !isPrisonPosition(raw.position,config.exterior))
    base.position={x:raw.position.x,y:raw.position.y};
  restoreJail(base,raw,config.exterior,validPosition,config.world.spawn);
  if(!base.jail && base.penalty?.level===3)beginJail(base,config.exterior,base.position);
  if (config.characters.some(c=>c.id===raw.avatar && c.playable)) base.avatar=raw.avatar;
  base.displayName=typeof raw.displayName==='string' ? raw.displayName.trim().slice(0,24) : '';
  base.created=raw.created===true && base.displayName.length>=2;
  base.timed=!!raw.timed;
  base.tetDecor=raw.tetDecor!==false;
  base.clickToMove=raw.clickMoveVersion===1 ? raw.clickToMove!==false : true;
  return base;
}
try {
  if(window.GAME_ACCOUNT) {
    if(window.GAME_ACCOUNT.profile)profile=restore(window.GAME_ACCOUNT.profile);
  } else {const saved=localStorage.getItem(config.game.saveKey);if(saved)profile=restore(JSON.parse(saved));}
} catch {}
function save() {
  try { localStorage.setItem(config.game.saveKey,JSON.stringify(profile)); } catch {}
  window.multiplayerSync?.(profile);
  updateHUD();
}
const images={rooms:{},characters:{},furniture:{},cozy:{},outdoors:{}};
const animationBundles=new Map(),animationLoads=new Map(),animationRetry=new Map();
window.ensureCharacterAnimation=(id,clip)=>{
  const definition=config.sprites[id]?.clips?.[clip],target=images.sprites?.[id];
  const key=id+'/'+clip;
  if(!definition || !target || target[clip] || animationLoads.has(key) || (animationRetry.get(key) || 0)>Date.now())return;
  const url=window.GAME_ANIMATION_URLS?.[id] || window.GAME_ANIMATIONS_URL;
  if(!definition.src && url && !animationBundles.has(url)) {
    const promise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src=url;
      script.onload=resolve;script.onerror=()=>reject(new Error('Không tải được hoạt ảnh nhân vật.'));document.head.append(script);
    });
    animationBundles.set(url,promise);
    promise.catch(()=>animationBundles.delete(url));
  }
  const load=(async()=>{
    if(!definition.src && url)await animationBundles.get(url);
    const src=definition.src || window.GAME_ANIMATIONS?.[id]?.[clip];
    if(!src)throw new Error('Thiếu hoạt ảnh '+key);
    const img=new Image();img.src=src;await img.decode();target[clip]=img;
  })().catch(error=>{animationRetry.set(key,Date.now()+30000);console.error(error);})
    .finally(()=>animationLoads.delete(key));
  animationLoads.set(key,load);
};
let renderer, npcs=[], player={...profile.position}, path=[], moving=false, nearest=null;
let timer=null, toastTimer=null, lastTime=0, dirty=false, ambient=0;
const keys=new MovementInput();
function makePeople() {
  const selected=config.characters.find(c=>c.id===profile.avatar);
  Object.assign(player,{name:profile.displayName || selected.name,asset:selected.asset});
  const schedule=config.officeBehavior;
  npcs=config.characters.map(c=>({...c,homeX:c.x,homeY:c.y,homeFacing:c.facing || 'south',
    workMode:c.workSeat ? 'working' : null,
    workRemaining:schedule.workSecondsMin+Math.random()*(schedule.workSecondsMax-schedule.workSecondsMin),
    wait:3+Math.random()*8}));
  const caseAtStart=config.caseScenarios?.find(item=>item.id===window.sharedCase?.id) || config.caseScenarios?.[0];
  if(caseAtStart && !window.sharedCase?.state?.completed)for(const p of npcs)
    p.caseAssigned=caseAtStart.npcs?.includes(p.id) || false;
  meetings.reset();meetings.update(0,Date.now(),performance.now(),npcs,player);
}
makePeople();
// Used by the multiplayer page to import a public server save through the same restore path.
window.applyMultiplayerProfile=raw=>{
  const restored=restore(raw);
  Object.assign(profile,restored);clearMovement();Object.assign(player,profile.position);
  makePeople();save();close();
  if($('creator').open)$('creator').close();
};
function toast(text) {
  $('toast').textContent=text; $('toast').style.display='block';
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('toast').style.display='none',3200);
}
const rewardLabels={xp:'XP',coins:'Xu KPI',cash:'triệu quỹ',tax:'uy tín nghiệp vụ',boss:'quan hệ sếp',sanity:'năng lượng'};
const rewardIcons={xp:'✦',coins:'◉',cash:'▣',tax:'✓',boss:'♥',sanity:'⚡'};
function rewardMarkup(reward) {
  const chips=reward.items.map(i=>'<span class="reward-chip reward-'+i.key+'">'+
    rewardIcons[i.key]+' +'+fmt(i.amount)+' '+rewardLabels[i.key]+'</span>');
  if(reward.rank)chips.push('<span class="reward-chip reward-rank">★ Lên cấp · '+escapeText(reward.rank)+'</span>');
  for(const badge of reward.badges)chips.push('<span class="reward-chip reward-rank">🏅 '+escapeText(badge)+'</span>');
  for(const extra of reward.extras || [])chips.push('<span class="reward-chip">✦ '+escapeText(extra)+'</span>');
  return chips.length ? '<div class="reward-chips">'+chips.join('')+'</div>' : '';
}
let rewardTimer=null, rewardNode=null;
function celebrate(reward,title='Nhận thưởng') {
  const chips=rewardMarkup(reward);
  if(!chips)return;
  if(rewardNode)rewardNode.remove();
  clearTimeout(rewardTimer);
  rewardNode=document.createElement('div');rewardNode.className='reward-fx';
  rewardNode.setAttribute('role','status');rewardNode.setAttribute('aria-live','polite');
  rewardNode.innerHTML='<div class="reward-sparks" aria-hidden="true">'+
    Array.from({length:10},(_,i)=>'<i style="--i:'+i+'"></i>').join('')+'</div>'+
    '<strong>✦ '+escapeText(title)+'</strong>'+chips;
  (document.querySelector('dialog[open]') || document.body).appendChild(rewardNode);
  for(const item of reward.items) {
    const target=item.key==='xp' ? $('xp') : $(item.key);
    const card=target?.closest('.metric,.profile');
    if(card){card.classList.remove('reward-pulse');void card.offsetWidth;card.classList.add('reward-pulse');}
  }
  rewardTimer=setTimeout(()=>{rewardNode?.remove();rewardNode=null;},3400);
}
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',()=>{
  if(rewardNode?.parentElement===d)document.body.appendChild(rewardNode);
}));
function clearTimer() { if(timer!==null) clearInterval(timer); timer=null; }
function show(title,kicker,html,handler) {
  clearTimer(); keys.clear(); path=[];
  $('modal-title').textContent=title; $('modal-kicker').textContent=kicker;
  $('modal-body').innerHTML=html; $('modal-body').onclick=handler || null;
  if (!$('modal').open) $('modal').showModal();
}
function close() { clearTimer(); if($('modal').open) $('modal').close(); }
$('modal-close').onclick=close;
$('modal').addEventListener('close',()=>{
  // A queued close event can arrive after another interaction reopened the dialog.
  if($('modal').open)return;
  clearTimer();pantryGames.stop();playgroundGames.stop();
  if(!$('creator').open)$('office').focus({preventScroll:true});
});
function countdown(seconds,expire) {
  const end=Date.now()+seconds*1000;
  const tick=()=>{
    const left=Math.max(0,Math.ceil((end-Date.now())/1000));
    if ($('clock')) $('clock').textContent='⏱ Còn '+left+' giây';
    if (!left) {clearTimer();expire();}
  };
  tick();timer=setInterval(tick,200);
}
function updateHUD() {
  const date=calendarDate(profile,config);
  $('day').textContent=(profile.displayName ? profile.displayName+' · ' : '')+date.label;
  $('rank').textContent=rankFor(profile,data).name;
  $('xp').textContent=fmt(profile.xp)+' XP';
  $('coins').textContent=fmt(profile.coins);
  $('cash').textContent=fmt(profile.cash)+' tr';
  for(const k of ['tax','boss','sanity']) { $(k).textContent=profile[k]+'/100'; $(k+'-bar').style.width=profile[k]+'%'; }
  const char=config.characters.find(c=>c.id===profile.avatar);
  $('portrait').src=config.assets.characters[char.asset].src;
  $('shift').textContent='Ca '+date.shift;
  $('click-move').textContent='Nhấp để đi: '+(profile.clickToMove ? 'Bật' : 'Tắt');
  $('click-move').setAttribute('aria-pressed',String(profile.clickToMove));
  $('penalty-panel').hidden=!profile.penalty;
  $('jail-status').hidden=!profile.jail;
  if(profile.jail)$('jail-clock').textContent=formatJailTime(jailRemaining(profile.jail));
  if(profile.penalty) {
    const rule=config.penalties.levels[String(profile.penalty.level)];
    $('penalty-name').textContent=rule.name;
    $('penalty-text').textContent=profile.penalty.line;
  }
  const notes=profile.notes.slice(0,4);
  $('log').innerHTML=notes.length ? notes.map(n=>'<div>'+escapeText(n.date || 'Ngày làm việc '+n.day)+' · '+(n.correct ? '✓ ' : '↺ ')+escapeText(n.lesson)+'</div>').join('') :
    '<div>Chào mừng đến Đại Việt! Hãy ghé một phòng để nhận việc đầu tiên.</div>';
}
let creatorAvatar=profile.avatar, creatorEditing=false;
let gameAssetsReady=false;
function updateCreator() {
  const person=config.characters.find(c=>c.id===creatorAvatar);
  $('creator-portrait').src=config.assets.characters[person.asset].src;
  for(const button of $('creator-avatars').querySelectorAll('button')) {
    const selected=button.dataset.avatar===creatorAvatar;
    button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));
  }
}
function openCreator(editing=false) {
  creatorEditing=editing;creatorAvatar=profile.avatar;
  $('creator-title').textContent=editing ? 'Đổi ngoại hình' : 'Chọn nhân vật';
  $('creator-cancel').hidden=!editing;
  $('creator-submit').disabled=!gameAssetsReady;
  $('creator-submit').textContent=gameAssetsReady ? (editing ? 'Lưu hồ sơ' : 'Vào văn phòng →') : 'Đang tải…';
  $('creator-avatars').innerHTML=config.characters.filter(c=>c.playable).map((c,index)=>
    '<button type="button" data-avatar="'+escapeText(c.id)+'" aria-label="Ngoại hình '+(index+1)+'"><img alt="" src="'+config.assets.characters[c.asset].src+'"></button>').join('');
  updateCreator();keys.clear();path=[];
  if(!$('creator').open)$('creator').showModal();
}
$('creator-avatars').onclick=e=>{
  const b=e.target.closest('[data-avatar]');if(!b)return;
  creatorAvatar=b.dataset.avatar;updateCreator();
};
$('creator-cancel').onclick=()=>{if(creatorEditing)$('creator').close();};
$('creator').addEventListener('cancel',e=>{if(!creatorEditing)e.preventDefault();});
$('creator-form').onsubmit=e=>{
  e.preventDefault();
  const accountName=window.GAME_ACCOUNT?.user?.displayName || window.GAME_ACCOUNT?.user?.username || '';
  const name=(profile.displayName || accountName).trim().slice(0,24);
  if(name.length<2) {toast('Không tìm thấy tên tài khoản. Hãy đăng nhập lại.');return;}
  profile.avatar=creatorAvatar;profile.displayName=name;profile.created=true;
  makePeople();save();$('creator').close();toast('Đã lưu hồ sơ của '+name+'.');
};
$('creator').addEventListener('close',()=>$('office').focus({preventScroll:true}));
function syncBadges() {
  const now=unlockedBadges(profile,data), fresh=now.filter(id=>!profile.badges.includes(id));
  profile.badges=now;
  return fresh;
}
function finish(result) {
  const before=rewardSnapshot(profile,data);
  const level=recordResult(profile,config,result);
  if(profile.penalty?.level===3) {
    beginJail(profile,config.exterior,{x:player.x,y:player.y});
    const spawn=config.exterior.prisonSpawn;
    profile.position=choosePrisonSpawn(config.exterior,window.remotePlayers || [],
      p=>validPosition(p) && (Math.hypot(p.x-spawn.x,p.y-spawn.y)<.01 || findPath(spawn,p,config.world,walls,config.furniture).length>0),
      window.getLocalPlayerId?.());
    clearMovement();Object.assign(player,profile.position);
  }
  const surprise=result.correct && result.kind!=='survival' && Math.random()<.22;
  const badges=syncBadges();save();
  const reward=describeRewards(before,profile,data,badges);
  const penalty=level ? config.penalties.levels[String(level)] : null;
  const effects=result.kind==='survival' && result.detail ? Object.entries(result.detail)
    .map(([k,v])=>({cash:'Quỹ',tax:'Uy tín',boss:'Sếp',sanity:'Năng lượng'}[k] || k)+' '+(v>0 ? '+' : '')+v).join(' · ') : '';
  const html='<div class="box"><strong>'+escapeText(result.correct ? 'Xử lý tốt!' : 'Một chút nhầm lẫn!')+'</strong>'+
    '<p>'+escapeText(result.lesson)+'</p></div><p><strong>Gợi ý đáp án</strong><br>'+escapeText(result.answer)+'</p>'+
    '<p class="muted">Lựa chọn của bạn · '+escapeText(result.submitted)+'</p>'+
    (effects ? '<p>'+escapeText(effects)+'</p>' : '')+
    (result.correct ? rewardMarkup(reward) :
      '<div class="notice"><strong>'+escapeText(penalty?.name || 'Nhắc nhở')+'</strong><br>'+escapeText(profile.jail ? 'Bạn phải ở nhà tù KPI trong 5 phút.' : profile.penalty?.line || 'Trang bị đã hỗ trợ bạn.')+'</div>')+
    '<div class="actions"><button class="primary" data-next>'+(profile.jail ? 'Đến nhà tù' : profile.penalty ? 'Xử lý án KPI' : 'Trở lại văn phòng')+'</button>'+
    (!profile.penalty && !profile.jail ? '<button data-again>Chơi lượt mới</button>' : '')+
    (surprise ? '<button data-surprise>📣 Tin khẩn từ văn phòng</button>' : '')+'</div>';
  show(result.correct ? 'Hoàn thành nghiệp vụ' : 'Kết quả lượt chơi','PHẢN HỒI HỌC TẬP',html,e=>{
    if(e.target.closest('[data-next]')) {if(profile.penalty) challenges.penalty();else close();}
    if(e.target.closest('[data-again]')) {
      if(result.kind==='quiz')quiz.start();else challenges.start(result.kind);
    }
    if(e.target.closest('[data-surprise]')) challenges.start('survival');
  });
  celebrate(reward,result.correct ? 'Hoàn thành nghiệp vụ' : 'Chỉ số thay đổi');
}
const ui={show,close,save,finish,countdown,byId:$,penalty:()=>challenges.penalty()};
const challenges=new OfficeChallenges(config,data,profile,ui);
const quiz=new OfficeQuiz(quizBank,()=>profile,ui);
const pantryGames=new PantryGames(config.leisure,{show,close,reward:rewardPantryGame});
const playgroundGames=new PlaygroundGames(config.playgroundGames,{show,close,complete:station=>{
  const before=rewardSnapshot(profile,data);
  if(profile.playgroundDay!==profile.day) {
    profile.sanity=Math.min(100,profile.sanity+config.playgroundGames.rewardEnergy);profile.playgroundDay=profile.day;save();
  }
  const reward=describeRewards(before,profile,data);
  show('Hoàn thành trò chơi','SÂN VUI CHƠI','<p>Bạn đã hoàn thành '+escapeText(station.title)+'.</p>'+
    '<div class="actions"><button class="primary" data-play-again>Chơi lại</button><button data-play-done>Trở lại công viên</button></div>',e=>{
      if(e.target.closest('[data-play-again]'))playgroundGames.start(station);
      if(e.target.closest('[data-play-done]'))close();
    });
  if(reward.items.length)celebrate(reward,'Vui chơi');
}});
function rewardPantryGame() {
  if(profile.leisureGameDay===profile.day)return;
  const before=rewardSnapshot(profile,data);
  profile.sanity=Math.min(100,profile.sanity+config.leisure.gameRewardEnergy);
  profile.leisureGameDay=profile.day;save();
  const reward=describeRewards(before,profile,data);
  if(reward.items.length)celebrate(reward,'Hoàn thành ván chơi');
}
function action(kind) {
  if(profile.jail)return toast('Bạn đang ở nhà tù KPI.');
  if(profile.penalty) return challenges.penalty();
  if(['invoice','journal','survival'].includes(kind)) return challenges.start(kind);
  if(['quests','shop'].includes(kind)) return menu(kind);
  if(kind==='game')return pantryGames.menu();
  if(kind==='rest') {
    const can=profile.restedDay!==profile.day;
    return show('Góc nghỉ ngơi','PANTRY · NHÂN SỰ','<p>Cà phê nóng, ghế êm và một phút không nhìn sổ cái.</p>'+
      '<p>'+ (can ? 'Hồi tối đa 20 năng lượng, một lần mỗi ngày.' : 'Bạn đã nghỉ trong ngày hôm nay.')+'</p>'+
      '<button class="primary" data-rest '+(can ? '' : 'disabled')+'>Nghỉ một chút</button>',e=>{
      if(e.target.closest('[data-rest]') && can) {
        const before=rewardSnapshot(profile,data);
        profile.sanity=Math.min(100,profile.sanity+20);profile.restedDay=profile.day;save();close();
        const reward=describeRewards(before,profile,data);
        if(reward.items.length)celebrate(reward,'Nghỉ ngơi');
        else toast('Năng lượng đã đầy.');
      }
    });
  }
}
function openNpcStory(person) {
  const chapter=hearNpcStory(profile,config.npcStories,person.id);
  if(!chapter)return;
  if(chapter.newChapter)save();
  const hint=chapter.complete ? 'Bạn đã nghe trọn câu chuyện này.' :
    chapter.newChapter ? 'Hãy quay lại vào một ngày làm việc khác để nghe tiếp.' : 'Hôm nay bạn đã nghe phần này rồi.';
  return show('NPC · '+person.name,'CÂU CHUYỆN · '+chapter.chapter+'/'+chapter.total,
    '<h3>'+escapeText(chapter.title)+'</h3><div class="box">'+escapeText(chapter.text)+'</div><p class="muted">'+hint+'</p>'+
    (person.activity ? '<div class="actions"><button class="primary" data-story-work>'+escapeText(labels[person.activity])+'</button></div>' : ''),
    e=>{if(e.target.closest('[data-story-work]'))action(person.activity);});
}
const activeCase=()=>config.caseScenarios?.find(c=>c.id===window.sharedCase?.id) || config.caseScenarios?.[0];
const activeCaseState=scenario=>window.sharedCase?.id===scenario?.id ? window.sharedCase.state :
  profile.caseProgress?.[scenario?.id] || {clues:[],attempts:[],completed:false};
function availableCaseSteps(target){
  const scenario=activeCase(),state=activeCaseState(scenario);
  return scenario && !state.completed ? scenario.steps.filter(step=>[step.target,...(step.alternates || [])].includes(target) &&
    !state.clues.includes(step.id) && step.requires.every(id=>state.clues.includes(id))) : [];
}
function caseStepLocation(step){
  const target=[step.target,...(step.alternates || [])].find(value=>{
    const [kind,id]=value.split(':');return kind==='npc' ? config.characters.some(p=>p.id===id) : config.furniture.some(f=>f.id===id);
  }) || step.target;
  const [kind,id]=target.split(':');
  if(kind==='npc'){const person=config.characters.find(p=>p.id===id);return person ? 'NPC · '+person.name : id;}
  const roomId=id.split('-').slice(0,-1).join('-');
  return config.world.rooms.find(room=>room.id===roomId)?.name || 'Thiết bị trong văn phòng';
}
function goToCaseStep(step){
  const target=[step.target,...(step.alternates || [])].find(value=>{
    const [kind,id]=value.split(':');return kind==='npc' ? npcs.some(p=>p.id===id) : config.furniture.some(f=>f.id===id);
  });
  if(!target)return toast('Địa điểm này đã bị thay đổi trên bản đồ.');
  const [kind,id]=target.split(':');
  if(kind==='npc'){
    const person=npcs.find(p=>p.id===id) || config.characters.find(p=>p.id===id);
    if(person){close();goTo({x:person.x,y:person.y});}return;
  }
  const item=config.furniture.find(f=>f.id===id);if(!item)return;
  const center={x:item.x+item.w/2,y:item.y+item.h/2},candidates=[];
  for(const radius of [1,1.35,1.7])for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,point={x:center.x+Math.cos(angle)*radius,y:center.y+Math.sin(angle)*radius};
    if(!blocked(point.x,point.y))candidates.push(point);
  }
  const route=candidates.map(point=>({point,route:routeToPoint(player,point,config.world,walls,config.furniture)}))
    .filter(item=>item.route.length).sort((a,b)=>a.route.length-b.route.length)[0];
  if(!route)return toast('Chưa tìm được đường đến thiết bị.');
  close();startRoute(route.route);toast('Đang đi đến '+caseStepLocation(step));
}
function openCaseFile(){
  const scenario=activeCase();if(!scenario)return;
  const state=activeCaseState(scenario);
  const target=nearest?.person && !nearest.person.meeting && !nearest.person.trip ? 'npc:'+nearest.person.id :
    nearest?.furnitureObject ? 'object:'+nearest.furnitureObject.id : '';
  const nearby=availableCaseSteps(target);
  const clues=scenario.steps.filter(step=>state.clues?.includes(step.id));
  const next=scenario.steps.filter(step=>!state.clues?.includes(step.id));
  const html='<p>'+escapeText(scenario.intro)+'</p><div class="box"><strong>Manh mối '+clues.length+'/'+scenario.steps.length+'</strong>'+
    (clues.length ? '<ul>'+clues.map(step=>'<li>'+escapeText(step.clue)+'</li>').join('')+'</ul>' : '<p>Hãy gặp đồng nghiệp và kiểm tra thiết bị.</p>')+'</div>'+
    (next.length ? '<p><strong>Cần tìm</strong></p><div class="options">'+next.map(step=>
      '<button data-case-go="'+step.id+'" '+(step.requires.every(id=>state.clues?.includes(id)) ? '' : 'disabled')+'>'+escapeText(step.label)+' · '+
      escapeText(caseStepLocation(step))+' ↗</button>').join('')+'</div>' : '')+
    (nearby.length ? '<div class="actions">'+nearby.map(step=>'<button class="primary" data-case-step="'+step.id+'">'+escapeText(step.label)+'</button>').join('')+'</div>' : '')+
    (state.completed ? '<div class="box">Đã hoàn thành. '+escapeText(scenario.lesson)+'</div>' :
      '<h3>Kết luận</h3><div class="options">'+scenario.choices.map(choice=>'<button data-case-choice="'+choice.id+'" '+
      (choice.requires.every(id=>state.clues?.includes(id)) ? '' : 'disabled')+'>'+escapeText(choice.label)+'</button>').join('')+'</div>');
  show(scenario.title,'HỒ SƠ SỐNG',html,e=>{
    const go=e.target.closest('[data-case-go]');if(go){const step=scenario.steps.find(item=>item.id===go.dataset.caseGo);if(step)goToCaseStep(step);return;}
    const step=e.target.closest('[data-case-step]'),choice=e.target.closest('[data-case-choice]');
    if(!step && !choice)return;
    if(!window.sendCaseAction?.(scenario.id,step ? 'clue' : 'choice',(step || choice).dataset[step ? 'caseStep' : 'caseChoice']))
      toast('Đang kết nối máy chủ. Hãy thử lại sau.');
    else (step || choice).disabled=true;
  });
}
window.handleCaseUpdate=outcome=>{
  if(!outcome.ok){toast(outcome.error);openCaseFile();return;}
  if(outcome.kind==='clue')renderer?.performAction?.('typing',1500);
  const before=rewardSnapshot(profile,data);
  profile.caseProgress=outcome.progress;profile.npcRelations=outcome.relations;
  profile.xp=outcome.xp;profile.coins=outcome.coins;save();
  show(outcome.completed ? 'Hồ sơ đã hoàn thành' : 'Đã cập nhật hồ sơ',outcome.completed ? 'KẾT QUẢ' : 'MANH MỐI',
    '<div class="box">'+escapeText(outcome.reply)+'</div>'+
    (outcome.clue ? '<p><strong>Ghi nhận</strong> · '+escapeText(outcome.clue)+'</p>' : '')+
    (outcome.lesson ? '<p><strong>Bài học</strong> · '+escapeText(outcome.lesson)+'</p>' : '')+
    '<div class="actions"><button class="primary" data-case-back>Mở hồ sơ</button></div>',
    e=>{if(e.target.closest('[data-case-back]'))openCaseFile();});
  if(outcome.reward)celebrate(describeRewards(before,profile,data),'Hồ sơ sống');
};
window.handleCaseReward=outcome=>{
  const before=rewardSnapshot(profile,data);
  profile.caseProgress=outcome.progress;profile.npcRelations=outcome.relations;
  profile.xp=outcome.xp;profile.coins=outcome.coins;save();
  if(outcome.reward)celebrate(describeRewards(before,profile,data),'Cùng hoàn thành hồ sơ');
};
window.notifyCaseEvent=message=>toast(message);
window.reactToCaseUpdate=message=>{
  const scenario=config.caseScenarios.find(item=>item.id===message.sharedCase?.id);
  const step=scenario?.steps.find(item=>item.id===message.stepId);
  if(!step?.target.startsWith('npc:'))return;
  const person=npcs.find(item=>item.id===step.target.slice(4));
  if(person && !person.meeting && !person.trip){person.bubble=message.reply;person.bubbleUntil=performance.now()+3600;}
};
$('case-open').onclick=openCaseFile;
function interact() {
  if(renderer?.getFurnitureState?.() || nearest?.furniture)return openFurniture();
  if(profile.jail)return toast('Bạn có thể đi lại trong nhà tù khi chờ hết giờ.');
  if(profile.penalty) return challenges.penalty();
  if(!nearest) return toast('Hãy đến gần đồng nghiệp hoặc bàn làm việc.');
  if(nearest.flower) {
    const flower=nearest.flower, tulip=flower.prop.asset==='tulip_bed';
    return show(tulip ? 'Vườn hoa tulip' : 'Bồn hoa','CHĂM SÓC CÂY',
      '<p>'+ (tulip ? 'Tưới nhẹ vào gốc tulip để hoa luôn tươi.' : 'Tưới nước cho bồn hoa trong khuôn viên.')+'</p>'+
      '<div class="actions"><button class="primary" data-water>Tưới hoa</button></div>',e=>{
        if(!e.target.closest('[data-water]'))return;
        if(nearestFlowerBed(player,config.exterior.props,config.game.interactionDistance)?.index!==flower.index) {
          close();toast('Hãy đến gần bồn hoa để tưới.');return;
        }
        const center={x:flower.prop.x+flower.prop.w/2,y:flower.prop.y+flower.prop.h/2};
        player.facing=directionFromWorld(center.x-player.x,center.y-player.y,renderer.tw,renderer.th) || player.facing;
        renderer?.waterFlowers?.(flower.prop,player);
        close();toast(tulip ? 'Bạn đã tưới vườn tulip.' : 'Bạn đã tưới bồn hoa.');
      });
  }
  if(nearest.station) {
    const station=nearest.station,seat=renderer?.nearbyFurniture?.(player);
    if(seat && ((station.id==='swing' && seat.id==='swings') || (station.id==='seesaw' && seat.id==='seesaw'))) {
      return show(station.title,'CÔNG VIÊN','<div class="actions"><button class="primary" data-ride>Ngồi chơi</button><button data-game>Chơi thử thách</button></div>',e=>{
        if(e.target.closest('[data-ride]')){const result=renderer.toggleFurniture(player);close();toast(result);}
        if(e.target.closest('[data-game]')){close();playgroundGames.start(station);}
      });
    }
    return playgroundGames.start(station);
  }
  if(nearest.person) {
    const p=nearest.person;
    if(!p.meeting && !p.trip && availableCaseSteps('npc:'+p.id).length)return openCaseFile();
    if(p.meeting) {
      const line=p.meeting.phase==='sit' ? config.npcStories[p.id]?.meetingLine || p.meeting.summary :
        p.meeting.phase==='back' ? 'Buổi họp vừa xong, mình về bàn làm việc đây.' : 'Mình đang đến phòng họp, lát nữa gặp nhé!';
      return show('NPC · '+p.name,p.meeting.phase==='sit' ? 'ĐANG HỌP · '+p.meeting.title : 'LỊCH PHÒNG HỌP',
        '<div class="box">'+escapeText(line)+'</div><p>'+escapeText(p.meeting.summary)+'</p>');
    }
    if(p.trip?.phase==='rest') {
      const activity=config.leisure.activities[p.trip.spot.activity];
      return show('NPC · '+p.name,activity.label,'<div class="box">'+escapeText(p.bubble || activity.bubbles[0])+
        '</div><p>Đồng nghiệp đang nghỉ. Bạn có thể quay lại trò chuyện sau.</p>');
    }
    if(p.trip)return show('NPC · '+p.name,'ĐANG ĐI NGHỈ','<div class="box">Mình đi nghỉ một chút nhé!</div>');
    const story=config.npcStories[p.id],heard=profile.npcStories?.[p.id]?.chapter || 0;
    const relation=profile.npcRelations?.[p.id] || 0;
    return show('NPC · '+p.name,p.role,'<div class="box">'+escapeText(p.dialogue)+'</div>'+
      '<p>Quan hệ · '+relation+'/100 · '+(relation>=60 ? 'Thân thiết' : relation>=30 ? 'Tin cậy' : 'Đang làm quen')+'</p>'+
      (story ? '<p>📖 '+escapeText(story.title)+' · '+heard+'/'+story.chapters.length+'</p>' : '')+
      '<div class="actions"><button class="primary" data-work>'+escapeText(labels[p.activity])+'</button>'+
      (story ? '<button data-story>Nghe chuyện</button>' : '')+'</div>',e=>{
        if(e.target.closest('[data-work]'))action(p.activity);
        if(e.target.closest('[data-story]'))openNpcStory(p);
      });
  }
  if(nearest.furnitureObject && availableCaseSteps('object:'+nearest.furnitureObject.id).length)return openCaseFile();
  action(nearest.kind);
}
function openFurniture() {
  if(!renderer?.toggleFurniture)return;
  if(renderer.getFurnitureState())return show('Đang ngồi','TƯƠNG TÁC',
    '<div class="actions"><button class="primary" data-stand>Đứng dậy</button><button data-pose="eat">Ăn</button><button data-pose="drink">Uống</button><button data-pose="typing">Gõ máy</button></div>',e=>{
      if(e.target.closest('[data-stand]')){renderer.leaveFurniture();close();}
      const pose=e.target.closest('[data-pose]');if(pose){renderer.seatedAction(pose.dataset.pose);close();}
    });
  const target=renderer.nearbyFurniture(player);if(!target)return toast('Hãy đến gần ghế hoặc đồ chơi.');
  show(target.label,'TƯƠNG TÁC','<div class="actions"><button class="primary" data-sit>Ngồi / Chơi</button></div>',e=>{
    if(e.target.closest('[data-sit]')){const result=renderer.toggleFurniture(player);close();toast(result);}
  });
}
$('interact').onclick=interact;
document.querySelector('.side-interact').onclick=interact;
$('penalty-open').onclick=()=>challenges.penalty();
function questCount(q) {return ({invoice:profile.invoiceCorrect,journal:profile.journalCorrect,survival:profile.survival})[q.type] || 0;}
function menu(name) {
  if(profile.jail && name!=='map' && name!=='settings')return toast('Hoạt động này tạm dừng trong nhà tù KPI.');
  if(name==='meeting') {
    const state=meetings.status(Date.now()),nextCycle=Math.floor(Date.now()/(config.officeMeetings.cycleSeconds*1000))+1;
    const next=config.officeMeetings.topics[nextCycle%config.officeMeetings.topics.length];
    const details=state.phase==='quiet' ? '<p>Cuộc họp tiếp theo: <strong>'+escapeText(next.title)+'</strong> sau khoảng '+
      Math.ceil(state.remaining/60)+' phút.</p>' : '<p>'+escapeText(state.summary)+'</p><div class="box">'+
      state.seated+'/'+state.invited+' đồng nghiệp đã vào chỗ · '+state.remaining+' giây còn lại.</div>';
    return show(state.title || 'Lịch phòng họp','ĐỒNG NGHIỆP & CÔNG VIỆC',details+
      '<div class="actions"><button class="primary" data-go-meeting>Đi đến phòng họp</button></div>',e=>{
        if(!e.target.closest('[data-go-meeting]'))return;
        const room=config.world.rooms.find(r=>r.id==='meeting');
        const dest={x:room.x+room.door.offset+room.door.size/2,y:room.door.side==='south'?room.y+room.h-.5:room.y+.5};
        const route=routeToPoint(player,dest,config.world,walls,config.furniture);
        if(!route.length)return toast('Chưa tìm được đường đến phòng họp.');
        close();startRoute(route);renderer.zoom=1;toast('Đang đi đến phòng họp.');
      });
  }
  if(name==='quiz') {
    const seen=new Set(profile.quizSeen || []);
    const html='<p>Chọn chủ đề và độ khó. Mỗi lượt có 4 đáp án và giải thích sau khi chốt.</p>'+
      '<div class="box"><strong>Đã gặp '+seen.size+' / '+quizBank.questions.length+' câu</strong></div>'+
      '<p><label>Loại câu hỏi <select id="quiz-type">'+Object.entries(quizTypes).map(([k,v])=>
        '<option value="'+k+'" '+(quiz.filter.type===k ? 'selected' : '')+'>'+v+'</option>').join('')+'</select></label></p>'+
      '<p><label>Độ khó <select id="quiz-level">'+Object.entries(quizLevels).map(([k,v])=>
        '<option value="'+k+'" '+(quiz.filter.level===k ? 'selected' : '')+'>'+v+'</option>').join('')+'</select></label></p>'+
      '<div class="actions"><button class="primary" data-quiz-start>Bắt đầu luyện</button><button data-quiz-sources>Nguồn tham khảo</button></div>';
    return show('Luyện tập kế toán','NGÂN HÀNG 1.000 CÂU',html,e=>{
      if(e.target.closest('[data-quiz-start]'))quiz.start({type:$('quiz-type').value,level:$('quiz-level').value});
      if(e.target.closest('[data-quiz-sources]'))menu('quiz-sources');
    });
  }
  if(name==='quiz-sources') {
    const html='<p>Nguồn tham khảo khái niệm. Các câu IFRS sử dụng khung quốc tế. Khi áp dụng tại Việt Nam, hãy đối chiếu chế độ và quy định hiện hành.</p>'+
      Object.values(quizBank.sources).map(s=>'<div class="box">'+(s.url ?
        '<a target="_blank" rel="noopener noreferrer" href="'+escapeText(s.url)+'">'+escapeText(s.title)+'</a>' :
        escapeText(s.title))+'</div>').join('')+'<button data-quiz-back>Quay lại luyện tập</button>';
    return show('Nguồn tham khảo','TÀI LIỆU',html,e=>{if(e.target.closest('[data-quiz-back]'))menu('quiz');});
  }
  if(name==='map') {
    if(profile.jail) return show('Nhà tù KPI','KHU VỰC HIỆN TẠI',
      '<div class="notice">Còn '+formatJailTime(jailRemaining(profile.jail))+' trong nhà tù.</div><p>Bạn có thể đi lại trong các buồng và sân chung.</p>');
    const html='<p>Chọn một khu vực để nhân vật tự đi đến cửa phòng.</p><div class="room-list">'+
      config.world.rooms.map(r=>'<button data-room="'+r.id+'">'+escapeText(r.name)+'<small>'+escapeText(labels[r.activity])+'</small></button>').join('')+
        config.exterior.areas.filter(a=>a.id!=='jail').map(a=>'<button data-area="'+a.id+'">'+escapeText(a.name)+'<small>Khu ngoài trời</small></button>').join('')+'</div>'+
        '<h3>Đồ chơi trong công viên</h3><div class="room-list">'+config.exterior.playStations.map((s,index)=>
          '<button data-station="'+index+'">'+escapeText(s.title)+'<small>Sân vui chơi</small></button>').join('')+'</div>';
    return show('Bản đồ trụ sở','VĂN PHÒNG & KHUÔN VIÊN',html,e=>{
        const stationButton=e.target.closest('[data-station]');
        if(stationButton) {
          const s=config.exterior.playStations[Number(stationButton.dataset.station)];
          if(!s)return;
          const dest={x:s.x+s.w/2,y:s.y+s.h+.65};
          const route=findPath(player,dest,config.world,walls,config.furniture);
          if(!route.length)return toast('Chưa tìm được đường đến đồ chơi.');
          close();startRoute(route);renderer.zoom=1;return toast('Đang đi đến '+s.title);
        }
      const areaButton=e.target.closest('[data-area]');
      if(areaButton) {
        const a=config.exterior.areas.find(a=>a.id===areaButton.dataset.area);
        const route=findPath(player,a.destination,config.world,walls,config.furniture);
        if(!route.length)return toast('Chưa tìm được đường đến khu vực.');
        close();startRoute(route);renderer.zoom=1;return toast('Đang đi đến '+a.name);
      }
      const b=e.target.closest('[data-room]');if(!b)return;
      const r=config.world.rooms.find(r=>r.id===b.dataset.room);
      const dest={x:r.x+r.door.offset+1.5,y:r.door.side==='south' ? r.y+r.h-.5 : r.y+.5};
      const route=findPath(player,dest,config.world,walls,config.furniture);
      if(!route.length) return toast('Chưa tìm được đường đến phòng.');
      close();startRoute(route);renderer.zoom=1;toast('Đang đi đến '+r.name);
    });
  }
  if(name==='quests') {
    const html=data.quests.map(q=>{
      const count=questCount(q), claimed=profile.claimed.includes(q.id);
      return '<div class="box"><strong>'+escapeText(q.title)+'</strong><p>'+Math.min(count,q.target)+' / '+q.target+
        ' · '+q.rewardXp+' XP · '+q.rewardCoins+' Xu</p><div class="progress"><b style="width:'+Math.min(100,count/q.target*100)+'%"></b></div>'+
        '<div class="actions"><button data-quest="'+q.id+'" '+(claimed || count<q.target ? 'disabled' : '')+'>'+(claimed ? 'Đã nhận thưởng' : 'Nhận thưởng')+'</button></div></div>';
    }).join('');
    return show('Bảng nhiệm vụ','CHỈ TIÊU KPI',html,e=>{
      const b=e.target.closest('[data-quest]');if(!b)return;
      const q=data.quests.find(q=>q.id===b.dataset.quest);
      if(q) {
        const before=rewardSnapshot(profile,data);
        if(claimQuest(profile,q)) {
          const badges=syncBadges();save();menu('quests');
          celebrate(describeRewards(before,profile,data,badges),'Thưởng nhiệm vụ');
        }
      }
    });
  }
  if(name==='shop') {
    const html='<p>Số dư '+fmt(profile.coins)+' Xu KPI.</p>'+data.shopItems.map(item=>'<div class="box"><strong>'+
      escapeText(item.icon+' '+item.name)+'</strong><p>'+escapeText(item.desc)+'</p><button data-buy="'+item.id+'" '+
      (profile.owned.includes(item.id) || profile.coins<item.price ? 'disabled' : '')+'>'+
      (profile.owned.includes(item.id) ? 'Đã sở hữu' : 'Mua · '+item.price+' Xu')+'</button></div>').join('');
    return show('Cửa hàng KPI','TRANG BỊ HỖ TRỢ',html,e=>{
      const b=e.target.closest('[data-buy]');if(!b)return;
      const item=data.shopItems.find(i=>i.id===b.dataset.buy);
      if(item && !profile.owned.includes(item.id) && profile.coins>=item.price) {
        const before=rewardSnapshot(profile,data);
        profile.coins-=item.price;profile.owned.push(item.id);
        const badges=syncBadges();save();menu('shop');
        const reward=describeRewards(before,profile,data,badges);reward.extras.push('Trang bị · '+item.name);
        celebrate(reward,'Đã nhận trang bị');
      }
    });
  }
  if(name==='notebook') {
    const html='<p>Ôn lại phản hồi của các lượt gần đây.</p>'+
      (profile.notes.length ? profile.notes.map(n=>'<div class="box"><small>'+escapeText(n.date || 'Ngày làm việc '+n.day)+' · '+escapeText(labels[n.kind] || n.kind)+
      '</small><p>'+escapeText(n.lesson)+'</p></div>').join('') : '<p>Chưa có ghi chú. Hãy hoàn thành một nghiệp vụ.</p>');
    return show('Sổ học tập','GHI NHỚ NGHIỆP VỤ',html);
  }
  if(name==='badges') {
    return show('Bộ sưu tập huy hiệu','THÀNH TÍCH',data.badges.map(b=>'<div class="box"><strong>'+
      escapeText(b.icon+' '+b.name)+'</strong><p>'+escapeText(b.desc)+' · '+(profile.badges.includes(b.id) ? 'Đã mở' : 'Chưa mở')+'</p></div>').join(''));
  }
  if(name==='settings') {
    const html='<p><button data-profile>Đổi ngoại hình</button></p>'+
      '<p><label><input type="checkbox" id="timed" '+(profile.timed ? 'checked' : '')+'> Bật thử thách đếm giờ</label></p>'+
      '<p><label><input type="checkbox" id="tet-decor" '+(profile.tetDecor ? 'checked' : '')+'> Trang trí Tết tại công viên</label></p>'+
      '<div class="actions"><button data-settings class="primary">Lưu cài đặt</button><button data-export>Xuất bản lưu</button>'+
      '<label class="chip">Nhập bản lưu <input type="file" id="import-file" accept=".json,application/json"></label>'+
      '<button data-badges>Huy hiệu</button><button class="danger" data-reset>Chơi lại từ đầu</button></div>';
    show('Cài đặt','HỒ SƠ NGƯỜI CHƠI',html,e=>{
      if(e.target.closest('[data-settings]')) {
        profile.timed=$('timed').checked;profile.tetDecor=$('tet-decor').checked;save();close();toast('Đã lưu cài đặt.');
      }
      if(e.target.closest('[data-profile]')) {
        profile.timed=$('timed').checked;profile.tetDecor=$('tet-decor').checked;save();close();openCreator(true);
      }
      if(e.target.closest('[data-export]')) {
        const blob=new Blob([JSON.stringify(profile,null,2)],{type:'application/json'});
        const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='office-save.json';a.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      }
      if(e.target.closest('[data-badges]')) menu('badges');
      if(e.target.closest('[data-reset]')) show('Bắt đầu lại?','XÁC NHẬN','<p>Tiến trình hiện tại sẽ được thay bằng hồ sơ mới.</p><button class="danger" data-confirm>Đặt lại</button>',ev=>{
        if(ev.target.closest('[data-confirm]')) {profile=newProfile(config);challenges.profile=profile;player={...profile.position};makePeople();save();close();openCreator();}
      });
    });
    $('import-file').onchange=async e=>{
      try {
        const file=e.target.files[0];if(!file)return;
        const loaded=restore(JSON.parse(await file.text()));
        profile=loaded;challenges.profile=profile;player={...profile.position};makePeople();save();close();
        if(!profile.created)openCreator();else toast('Đã nhập bản lưu.');
      } catch {toast('Không đọc được bản lưu.');}
    };
    return;
  }
  if(name==='help') return show('Hướng dẫn chơi','BẮT ĐẦU CA LÀM VIỆC',
    '<p>Di chuyển bằng WASD hoặc phím mũi tên. Bật Nhấp để đi trên thanh camera nếu muốn đi bằng chuột. M mở bản đồ, Q mở nhiệm vụ, E tương tác.</p>'+
    '<p>Đến gần đồng nghiệp hoặc bàn làm việc để soi hóa đơn, định khoản và xử lý sự kiện. Thu thập XP, Xu KPI và huy hiệu.</p>'+
    '<p>Bản đồ M có sân văn phòng và công viên. Đồng nghiệp cũng có thể ra ngoài nghỉ.</p>'+
    '<p>Sai nhẹ có thể bị cảnh cáo, sai vừa cần làm bài ôn công ích. Án mức 3 chuyển bạn đến nhà tù KPI trong 5 phút. Hết giờ bạn tự trở về vị trí cũ.</p>'+
    '<p>Tiến trình lưu trên trình duyệt. Có thể xuất bản lưu trong Cài đặt.</p>'+
    '<p class="muted">Đây là mô phỏng giải trí học tập. Dữ liệu nghiệp vụ cũ có thể dùng giả định lịch sử, hãy đối chiếu tài liệu hiện hành khi áp dụng thực tế.</p>');
}
document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>menu(b.dataset.menu));
document.querySelectorAll('.top-actions button').forEach(b=>b.setAttribute('aria-label',b.title));
function setSidebarOpen(open) {
  const sidebar=$('game-sidebar');
  if(!open && sidebar.contains(document.activeElement))document.activeElement.blur();
  document.querySelector('.layout').classList.toggle('hud-open',open);
  for(const id of ['hud-toggle','mobile-hud-open'])$(id).setAttribute('aria-expanded',String(open));
}
$('hud-toggle').onclick=()=>setSidebarOpen(!document.querySelector('.layout').classList.contains('hud-open'));
$('mobile-hud-open').onclick=()=>setSidebarOpen(true);
$('hud-close').onclick=()=>setSidebarOpen(false);
function openSheet() {
  if(profile.jail)return toast('Bảng tính tạm dừng trong nhà tù KPI.');
  keys.clear();path=[];
  const rows=[['','A','B','C','D'],['1','Chỉ tiêu','Giá trị','Đơn vị','Ghi chú'],
    ['2','Ngày hiện tại',calendarDate(profile,config).label,'Lịch','Ca '+calendarDate(profile,config).shift],
    ['3','Kinh nghiệm',profile.xp,'XP','Lũy kế'],
    ['4','Xu KPI',profile.coins,'Xu','Số dư'],
    ['5','Quỹ',profile.cash,'Triệu','Mô phỏng'],
    ['6','Hóa đơn đúng',profile.invoiceCorrect,'Tờ','Lũy kế'],
    ['7','Định khoản đúng',profile.journalCorrect,'Nghiệp vụ','Lũy kế'],
    ['8','Sự kiện đã xử lý',profile.survival,'Lượt','Lũy kế']];
  for(let i=9;i<35;i++)rows.push([String(i),'','','','']);
  $('sheet-grid').innerHTML=rows.map((row,i)=>row.map((v,j)=>'<div class="sheet-cell '+
    (i===0 || j===0 ? 'head' : i===1 ? 'column' : '')+'">'+escapeText(v)+'</div>').join('')).join('');
  $('sheet-view').hidden=false;
}
function closeSheet() { $('sheet-view').hidden=true;$('office').focus({preventScroll:true}); }
$('sheet-open').onclick=openSheet;
$('sheet-close').onclick=closeSheet;

const canvas=$('office');
function startRoute(route) {path=route;keys.clear();}
function stopRoute() {path=[];}
$('stop-route').onclick=stopRoute;
$('click-move').onclick=()=>{
  profile.clickToMove=!profile.clickToMove;
  if(!profile.clickToMove)stopRoute();
  save();
};
function goTo(dest) {
  if(!profile.jail && pondWaterDistance(dest.x,dest.y,config.exterior.koiPond)<pondRimWidth+.19 && insideRect(dest.x,dest.y,config.exterior.koiPond)) {
    const shore=routeToPondShore(player,dest,config.exterior.koiPond,config.world,walls,config.furniture);
    if(shore.length){startRoute(shore);canvas.focus({preventScroll:true});return;}
  }
  if(isPrisonPosition(dest,config.exterior)!==!!profile.jail)return toast('Bạn không thể rời khu vực hiện tại.');
  const route=routeToPoint(player,dest,config.world,walls,config.furniture);
  if(!route.length) return toast('Điểm này bị chắn. Hãy chọn một ô sàn khác.');
  startRoute(route);canvas.focus({preventScroll:true});
}
let pointerStart=null;
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0 || $('modal').open || $('creator').open)return;
  canvas.focus({preventScroll:true});stopRoute();
  pointerStart={id:e.pointerId,x:e.clientX,y:e.clientY};
});
canvas.addEventListener('pointerup',e=>{
  const start=pointerStart;pointerStart=null;
  if(!start || start.id!==e.pointerId || !profile.clickToMove || Math.hypot(e.clientX-start.x,e.clientY-start.y)>7)return;
  const rect=canvas.getBoundingClientRect();
  goTo(renderer.screenToWorld(e.clientX-rect.left,e.clientY-rect.top));
});
canvas.addEventListener('pointercancel',()=>{pointerStart=null;});
$('zoom-fit').onclick=()=>renderer.zoom=0;
$('zoom-follow').onclick=()=>renderer.zoom=1;
$('zoom-in').onclick=()=>renderer.zoom=Math.min(2,renderer.zoom ? renderer.zoom+.25 : 1);
$('zoom-out').onclick=()=>renderer.zoom=Math.max(.65,(renderer.zoom || 1)-.25);
$('pink-tone').onclick=async()=>{
  if(!developerTools)return;
  const button=$('pink-tone');button.disabled=true;
  try {
    const response=await fetch('/api/world/pink-tone',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({enabled:!pinkTone})});
    const result=await response.json();if(!response.ok)throw Error(result.error || 'Không đổi được tông màu.');
    window.applyWorldPinkTone(result.pinkTone);
  } catch(error){toast(error.message);} finally {button.disabled=false;}
};
setDeveloperTools(developerTools);
window.addEventListener('keydown',e=>{
  if($('creator').open)return;
  if(!$('sheet-view').hidden){if(e.key==='Escape')closeSheet();return;}
  if(e.key==='Escape' && !$('modal').open && (keys.active || path.length)) {
    e.preventDefault();clearMovement();return;
  }
  if(e.key==='Escape' && !$('modal').open){openSheet();return;}
  if($('modal').open || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
  if(e.ctrlKey || e.metaKey || e.altKey)return;
  const k=e.key.toLowerCase();
  if(movementKey(e)){
    e.preventDefault();
    if(keys.press(e,performance.now()))stopRoute();
    return;
  }
  if(e.repeat)return;
  if(k==='e')interact();
  if(k==='m')menu('map');
  if(k==='q')menu('quests');
},true);
window.addEventListener('keyup',e=>keys.release(e),true);
document.addEventListener('keyup',e=>keys.release(e),true);
document.addEventListener('focusin',e=>{
  if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable)keys.clear();
},true);
function clearMovement() {keys.clear();stopRoute();pointerStart=null;}
window.addEventListener('blur',()=>{clearMovement();save();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearMovement();save();}});
window.addEventListener('pagehide',save);
const mini=$('minimap'),mc=mini.getContext('2d');
function miniBounds() {return profile.jail ? config.exterior.prisonBounds : {x:0,y:0,w:config.world.width,h:config.world.height};}
mini.addEventListener('pointerdown',e=>{
  const r=mini.getBoundingClientRect(),b=miniBounds(),x=b.x+(e.clientX-r.left)/r.width*b.w;
  const y=b.y+(e.clientY-r.top)/r.height*b.h;
  if(profile.jail)return goTo({x,y});
  const room=roomAt(x,y,config.world.rooms);
  if(room) {
    const d={x:room.x+room.door.offset+1.5,y:room.door.side==='south' ? room.y+room.h-.5 : room.y+.5};
    goTo(d);toast('Đang đi đến '+room.name);
  } else goTo({x,y});
});
function drawMini() {
  const b=miniBounds(),sx=mini.width/b.w,sy=mini.height/b.h;
  const mx=x=>(x-b.x)*sx,my=y=>(y-b.y)*sy;
  mc.fillStyle='#c4d3c7';mc.fillRect(0,0,mini.width,mini.height);
  for(const a of config.exterior.areas.filter(a=>(a.id==='jail')===!!profile.jail)) {
    mc.fillStyle=a.color;mc.fillRect(mx(a.x),my(a.y),a.w*sx,a.h*sy);
    mc.strokeStyle='#6d8780';mc.lineWidth=1.5;mc.strokeRect(mx(a.x),my(a.y),a.w*sx,a.h*sy);
    mc.fillStyle='#294945';mc.font='bold 12px system-ui';mc.textAlign='left';mc.fillText(a.name,mx(a.x)+5,my(a.y)+14);
  }
  const rooms=profile.jail ? config.world.extraRooms.filter(r=>r.id!=='jail-shell') : config.world.rooms;
  rooms.forEach((r,i)=>{
    mc.fillStyle=r.floor || '#78868e';mc.fillRect(mx(r.x),my(r.y),r.w*sx,r.h*sy);
    mc.strokeStyle='#6d8780';mc.lineWidth=1.5;mc.strokeRect(mx(r.x),my(r.y),r.w*sx,r.h*sy);
    mc.fillStyle='#294945';mc.font='bold 12px system-ui';mc.textAlign='left';
    mc.fillText(String(i+1).padStart(2,'0'),mx(r.x)+5,my(r.y)+14);
  });
  if(!profile.jail)for(const s of config.exterior.playStations) {
    mc.beginPath();mc.arc(mx(s.x+s.w/2),my(s.y+s.h/2),3,0,Math.PI*2);
    mc.fillStyle='#b34f32';mc.fill();
  }
  if(!profile.jail)for(const p of npcs){mc.beginPath();mc.arc(mx(p.x),my(p.y),3,0,Math.PI*2);mc.fillStyle=p.meeting ? '#8a5ab7' : p.trip ? '#267f72' : '#9b653d';mc.fill();}
  for(const p of playersInSameArea(window.remotePlayers,!!profile.jail,config.exterior)) {
    mc.beginPath();mc.arc(mx(p.x),my(p.y),4,0,Math.PI*2);mc.fillStyle='#315db4';mc.fill();
  }
  if(path.length){const p=path.at(-1);mc.strokeStyle='#1a6b5d';mc.strokeRect(mx(p.x)-4,my(p.y)-4,8,8);}
  mc.beginPath();mc.arc(mx(player.x),my(player.y),6,0,Math.PI*2);mc.fillStyle='#117968';mc.fill();
  mc.strokeStyle='white';mc.lineWidth=2;mc.stroke();
}
function findNearest() {
  if(renderer?.getFurnitureState?.())return {furniture:{label:'Đang ngồi'}};
  let best=null,dist=config.game.interactionDistance;
  for(const p of npcs) {
    const d=Math.hypot(p.x-player.x,p.y-player.y);
    if(d<dist){dist=d;best={person:p};}
  }
  for(const f of config.furniture) {
    if(!f.interaction)continue;
    const d=distanceToRect(player.x,player.y,f);
    if(d<dist){dist=d;best={kind:f.interaction,furnitureObject:f};}
  }
  for(const station of config.exterior.playStations) {
    const d=distanceToRect(player.x,player.y,station);
    if(d<dist){dist=d;best={station};}
  }
  const flower=nearestFlowerBed(player,config.exterior.props,config.game.interactionDistance);
  if(flower && flower.distance<dist){dist=flower.distance;best={flower};}
  const seat=renderer?.nearbyFurniture?.(player,1.25);
  if(seat && seat.distance<dist && !best?.person?.meeting)best={furniture:seat};
  return best;
}
let nearKey='',miniAt=0,leisureAt=0;
const touchLayout=()=>matchMedia('(max-width: 760px), (max-width: 950px) and (max-height: 500px)').matches;
function defaultMovementHint(){return touchLayout() ? 'Chạm vào sàn để di chuyển' : 'WASD / ↑↓←→ di chuyển · E tương tác';}
$('movement-hint').textContent=defaultMovementHint();
window.addEventListener('resize',()=>{if(!path.length)$('movement-hint').textContent=defaultMovementHint();});
function updateLeisurePanel() {
  const scenario=activeCase(),progress=activeCaseState(scenario);
  const event=window.sharedCase,now=window.caseServerNow?.() || Date.now();
  const remaining=event ? Math.max(0,Math.ceil(((progress?.completed ? (event.completedAt || now)+90000 :
    event.startedAt+30*60*1000)-now)/60000)) : null;
  $('case-status').textContent=scenario ? scenario.title+' · '+(progress?.completed ? 'Đã hoàn thành' :
    (progress?.clues?.length || 0)+'/'+scenario.steps.length+' manh mối · '+
    (event?.contributors?.length || 0)+' người tham gia')+(remaining!==null ? ' · Đổi hồ sơ sau khoảng '+remaining+' phút' : '') : 'Chưa có hồ sơ.';
  const meeting=meetings.status(Date.now());
  $('meeting-status').textContent=meeting.phase==='quiet' ? 'Cuộc họp tiếp theo sau khoảng '+Math.ceil(meeting.remaining/60)+' phút.' :
    meeting.title+' · '+(meeting.phase==='gather' ? 'Đồng nghiệp đang đến' : 'Đang thảo luận')+
    ' · '+meeting.seated+'/'+meeting.invited+' người đã vào chỗ.';
  const visitors=leisure.visitors(npcs),resting=visitors.filter(v=>v.phase==='rest');
  const arriving=visitors.filter(v=>v.phase==='out');
  $('pantry-status').textContent=resting.length ? resting.map(v=>'NPC · '+v.name+' · '+v.activity).join(' / ')+
    (arriving.length ? ' · '+arriving.length+' đang đến' : '') :
    arriving.length ? arriving.map(v=>'NPC · '+v.name).join(', ')+' đang đến giờ nghỉ.' : 'Hiện chưa có khách nghỉ.';
}
function updateNear() {
  if(profile.jail) {
    const seat=renderer?.getFurnitureState?.() || renderer?.nearbyFurniture?.(player,1.25);
    nearest=seat ? {furniture:seat} : null;
    $('near-title').textContent=seat ? (renderer.getFurnitureState() ? 'Đang ngồi' : seat.label) : 'Nhà tù KPI';
    $('near-text').textContent=seat ? 'Nhấn E để tương tác.' : 'Đi lại trong khu nhà tù và chờ hết giờ.';
    $('interact').disabled=!seat;document.querySelector('.side-interact').disabled=!seat;nearKey='jail';return;
  }
  nearest=findNearest();
  const area=config.exterior.areas.findLast(a=>insideRect(player.x,player.y,a));
  const key=nearest ? (nearest.furniture ? 'seat-'+(nearest.furniture.key || 'active') : nearest.person ? nearest.person.id+':'+(nearest.person.meeting?.phase || '') : nearest.station ? 'play-'+nearest.station.id : nearest.flower ? 'flower-'+nearest.flower.index : nearest.kind) : (area?.id || 'hall');
  if(key===nearKey)return;
  nearKey=key;
  $('near-title').textContent=nearest ? (nearest.furniture ? nearest.furniture.label : nearest.person ? 'NPC · '+nearest.person.name : nearest.station ? nearest.station.title : nearest.flower ? (nearest.flower.prop.asset==='tulip_bed' ? 'Luống hoa tulip' : 'Bồn hoa') : labels[nearest.kind]) : (area?.name || 'Hành lang');
  $('near-text').textContent=nearest ? (nearest.person ? (nearest.person.meeting ? 'Đang tham gia cuộc họp · Nhấn E để xem nội dung.' : nearest.person.role+' · Nhấn E để trò chuyện.') : 'Nhấn E để mở hoạt động.') :
    (area ? 'Bạn có thể dạo quanh và gặp đồng nghiệp tại đây.' : 'Di chuyển đến gần đồng nghiệp hoặc bàn làm việc.');
  $('interact').disabled=!nearest && !profile.penalty;
  document.querySelector('.side-interact').disabled=!nearest && !profile.penalty;
}
function move(dx,dy) {
  const oldX=player.x,oldY=player.y;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.08));
  for(let i=0;i<steps;i++) {
    if(dx && !blocked(player.x+dx/steps,player.y))player.x+=dx/steps;
    if(dy && !blocked(player.x,player.y+dy/steps))player.y+=dy/steps;
  }
  const changed=Math.hypot(player.x-oldX,player.y-oldY)>1e-8;
  if(changed)player.facing=directionFromWorld(player.x-oldX,player.y-oldY,renderer.tw,renderer.th) || player.facing;
  return changed;
}
const ambientLines=['Đến hạn rồi!','Đối chiếu nhé…','Cà phê đâu?','Sổ cân rồi!','Còn một chứng từ…','KPI gọi kìa!'];
function tick(time) {
  if(profile.jail) {
    const left=jailRemaining(profile.jail);
    if(!left) {
      const position=releaseJail(profile,config.exterior,validPosition,config.world.spawn);
      clearMovement();Object.assign(player,position);save();close();toast('Hết án KPI. Bạn đã trở lại văn phòng.');
    } else $('jail-clock').textContent=formatJailTime(left);
  }
  const dt=Math.min(.1,lastTime ? (time-lastTime)/1000 : 0);lastTime=time;
  keys.expire(performance.now());
  const frameKeys=keys.takeFrame();
  const axis=mapMovement(frameKeys);
  moving=false;
  for(const p of npcs)p.moving=false;
  if(!$('modal').open && !$('creator').open && $('sheet-view').hidden) {
    if(axis.x || axis.y) {
      const quickTap=[...frameKeys].some(k=>!keys.has(k));
      const step=config.game.playerSpeed*(quickTap ? Math.max(dt,.06) : dt);
      moving=move(axis.x*step,axis.y*step);
    } else if(path.length) {
      const goal=path[0],dx=goal.x-player.x,dy=goal.y-player.y,d=Math.hypot(dx,dy);
      if(d<.035)path.shift();
      else {
        const ratio=Math.min(1,config.game.playerSpeed*dt/d);
        moving=move(dx*ratio,dy*ratio);
        if(!moving && dt>0)path=[];
      }
    }
    const previousMeeting=meetings.active?.cycle;
    const scenario=activeCase(),assigned=new Set(activeCaseState(scenario).completed ? [] : scenario?.npcs || []);
    for(const p of npcs){
      p.caseAssigned=assigned.has(p.id);
      if(p.caseAssigned && !p.meeting){p.trip=null;p.workMode='working';
        if(Math.hypot(p.x-p.homeX,p.y-p.homeY)>.12){p.tx=p.homeX;p.ty=p.homeY;}
        else {p.tx=undefined;p.ty=undefined;}
      }
    }
    meetings.update(dt,Date.now(),time,npcs,player);
    if(meetings.active && meetings.active.cycle!==previousMeeting && !profile.jail)
      toast('Phòng họp đang đón đồng nghiệp. Mở Lịch phòng họp để xem chủ đề.');
    leisure.update(dt,player,npcs);
    for(const p of npcs) {
      if(p.bubbleUntil && time>p.bubbleUntil)p.bubble=null;
      if(p.trip || p.meeting)continue;
      if(p.workSeat && !p.stationary) {
        p.workRemaining-=dt;
        if(p.workRemaining<=0) {
          p.workMode=p.workMode==='working' ? 'break' : 'working';
          const low=p.workMode==='working' ? config.officeBehavior.workSecondsMin : config.officeBehavior.breakSecondsMin;
          const high=p.workMode==='working' ? config.officeBehavior.workSecondsMax : config.officeBehavior.breakSecondsMax;
          p.workRemaining=low+Math.random()*(high-low);
          p.tx=p.workMode==='working' ? p.homeX : undefined;
          p.ty=p.workMode==='working' ? p.homeY : undefined;
          p.wait=0;
        }
      }
      if(p.workMode==='working') {
        if(p.tx===undefined && Math.hypot(p.x-p.homeX,p.y-p.homeY)>.12) {
          p.tx=p.homeX;p.ty=p.homeY;
        }
        if(p.tx===undefined)continue;
      } else {
        if(p.stationary)continue;
        p.wait-=dt;
        if(p.wait<=0) {
          const a=Math.random()*Math.PI*2,r=config.officeBehavior.wanderRadius;
          p.tx=p.homeX+Math.cos(a)*r;p.ty=p.homeY+Math.sin(a)*r;p.wait=5+Math.random()*9;
        }
      }
      if(p.tx!==undefined) {
        const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),step=Math.min(d,dt*.55);
        if(d<.04) p.tx=undefined;
        else {
          const nx=p.x+dx/d*step,ny=p.y+dy/d*step;
          if(!blocked(nx,ny) && Math.hypot(nx-player.x,ny-player.y)>.55 &&
            !npcs.some(other=>other!==p && Math.hypot(nx-other.x,ny-other.y)<.5)) {
            p.x=nx;p.y=ny;p.facing=directionFromWorld(dx,dy,renderer.tw,renderer.th) || p.facing;p.moving=true;
          }
          else p.tx=undefined;
        }
      }
    }
    ambient-=dt;
    if(ambient<=0) {
      ambient=8+Math.random()*8;
      const nearby=npcs.filter(p=>!p.trip && !p.meeting && Math.hypot(p.x-player.x,p.y-player.y)<5);
      if(nearby.length) {
        const p=nearby[Math.floor(Math.random()*nearby.length)];
        const scenario=activeCase(),involved=scenario?.npcs?.includes(p.id) && !activeCaseState(scenario).completed;
        const lines=involved ? ['Mình đang theo hồ sơ '+scenario.title+'.',scenario.summary] :
          p.id==='visitor' ? ['Mình đang chờ đến lượt.', 'Quầy lễ tân ở đây dễ tìm quá.'] : ambientLines;
        p.bubble=lines[Math.floor(Math.random()*lines.length)];p.bubbleUntil=time+2800;
      }
    }
  }
  profile.position={x:player.x,y:player.y};
  if(moving)dirty=true;
  else if(dirty){dirty=false;save();}
  const room=roomAt(player.x,player.y,config.world.rooms);
  const area=config.exterior.areas.findLast(a=>insideRect(player.x,player.y,a));
  const location=room?.name || area?.name || 'Hành lang văn phòng';
  if($('location').textContent!==location)$('location').textContent=location;
  updateNear();
  const navigating=path.length>0;
  if($('stop-route').hidden===navigating) {
    $('stop-route').hidden=!navigating;
    $('movement-hint').textContent=navigating ? 'Đang tự đi đến điểm đã chọn' : defaultMovementHint();
  }
  renderer.draw({player,npcs,moving,target:path.at(-1),jail:profile.jail,tetDecor:profile.tetDecor,
    remotePlayers:window.sampleRemotePlayers?.(time) || window.remotePlayers || [],localPlayerId:window.getLocalPlayerId?.(),getChatBubble:window.getChatBubble},time);
  if(time-miniAt>200){drawMini();miniAt=time;}
  if(time-leisureAt>700){updateLeisurePanel();leisureAt=time;}
  requestAnimationFrame(tick);
}
async function boot() {
  if(!profile.created)openCreator();
  const banner=$('loading-banner');
  const showLoading=text=>{banner.textContent=text;$('creator-loading').textContent=text;};
  if(config.originalAssets?.enabled && !sessionStorage.getItem('chill-fallback')) {
    showLoading('Đang dựng văn phòng Jade & Honey…');
    try {
      const {ChillRenderer}=await import(config.originalAssets.entry);
      renderer=new ChillRenderer(canvas,config,images,walls);applyPinkTone();await renderer.ready(player);
      gameAssetsReady=true;banner.hidden=true;$('creator-loading').hidden=true;
      $('creator-submit').disabled=false;$('creator-submit').textContent=creatorEditing ? 'Lưu hồ sơ' : 'Vào văn phòng →';
      updateHUD();requestAnimationFrame(tick);return;
    } catch(error) {
      console.warn('Dùng bộ ảnh dự phòng vì không khởi tạo được đồ họa 3D.',error);
      sessionStorage.setItem('chill-fallback','1');location.reload();return;
    }
  }
  const jobs=[];
  const add=(target,key,src)=>jobs.push(async()=>{
    const img=new Image();img.src=src;await img.decode();target[key]=img;
  });
  for(const [group,target] of Object.entries(images).filter(([name])=>name!=='cozy' && name!=='outdoors'))
    for(const [id,asset] of Object.entries(config.assets[group]))add(target,id,asset.src);
  for(const obj of config.cozy.objects)for(const view of Object.values(obj.views))add(images.cozy,view.file,view.src);
  for(const [id,asset] of Object.entries(config.outdoorAssets))add(images.outdoors,id,asset.src);
  images.sprites={};
  for(const [id,sprite] of Object.entries(config.sprites)) {
    images.sprites[id]={};
    for(const [clip,definition] of Object.entries(sprite.clips)) {
      if(clip==='idle')add(images.sprites[id],clip,definition.src);
    }
  }
  let completed=0;
  await Promise.all(jobs.map(async job=>{await job();completed++;showLoading('Đang chuẩn bị văn phòng… '+Math.round(completed/jobs.length*100)+'%');}));
  renderer=new OfficeRenderer(canvas,config,images,walls);
  applyPinkTone();
  gameAssetsReady=true;banner.hidden=true;$('creator-loading').hidden=true;
  $('creator-submit').disabled=false;
  $('creator-submit').textContent=creatorEditing ? 'Lưu hồ sơ' : 'Vào văn phòng →';
  updateHUD();requestAnimationFrame(tick);
}
boot().catch(error=>{console.error(error);const text='Không tải được hình ảnh. Hãy tải lại trang game.';$('loading-banner').textContent=text;$('creator-loading').textContent=text;toast(text);});
