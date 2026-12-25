import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { buildWalls, isBlocked, findPath, roomAt } from '../src/world.js';
import { OfficeRenderer } from '../src/renderer.js';
import { newProfile, recordResult, claimQuest, unlockedBadges, rankFor, rewardSnapshot, describeRewards, calendarDate } from '../src/gameplay.js';
import { OfficeLeisure, boardWinner, chooseBoardMove } from '../src/leisure.js';

const root=new URL('../',import.meta.url);
const read=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const config=Object.fromEntries(await Promise.all(['game','world','characters','furniture','assets','events','penalties','leisure']
  .map(async k=>[k,await read('config/'+k+'.json')])));
const data=Object.fromEntries(await Promise.all(['ranks','quests','badges','invoices','journalQuestions','survivalEvents','shopItems']
  .map(async k=>[k,await read('data/legacy/'+k+'.json')])));
const walls=buildWalls(config.world.rooms);

test('room and asset references are complete',async()=>{
  assert.equal(config.world.rooms.length,12);
  for(const room of config.world.rooms)assert.ok(config.assets.rooms[room.id]);
  for(const p of config.characters)assert.ok(config.assets.characters[p.asset]);
  for(const f of config.furniture)assert.ok(config.assets.furniture[f.asset]);
  for(const group of Object.values(config.assets))for(const asset of Object.values(group))await access(new URL(asset.src,root));
});
test('spawn and staff positions are walkable',()=>{
  for(const p of [config.world.spawn,...config.characters])
    assert.equal(isBlocked(p.x,p.y,config.world,walls,config.furniture),false,p.id);
});
test('all rooms can be reached from spawn',()=>{
  for(const r of config.world.rooms){
    const dest={x:r.x+r.door.offset+1.5,y:r.door.side==='south' ? r.y+r.h-.5 : r.y+.5};
    const path=findPath(config.world.spawn,dest,config.world,walls,config.furniture);
    assert.ok(path.length,r.id);
    assert.equal(roomAt(path.at(-1).x,path.at(-1).y,config.world.rooms).id,r.id);
    for(const p of path)assert.equal(isBlocked(p.x,p.y,config.world,walls,config.furniture),false);
  }
});
test('rooms 10–12 face their north entrances and staff remain accessible',()=>{
  for(const r of config.world.rooms.slice(9)){
    const staff=config.characters.find(p=>roomAt(p.x,p.y,config.world.rooms)?.id===r.id);
    assert.equal(r.door.side,'north');
    assert.equal(staff.facing,'north');
    assert.ok(staff.y>r.y+r.h/2);
    assert.ok(config.assets.characters[staff.asset+'_north']);
    const route=findPath(config.world.spawn,staff,config.world,walls,config.furniture);
    assert.ok(route.length,r.id+' staff must be reachable');
    for(const f of config.furniture.filter(f=>f.id.startsWith(r.id+'-') && f.asset.endsWith('_north'))){
      assert.ok(f.y>=r.y+r.h/2,r.id+' furniture should be behind the entrance');
    }
  }
});
test('pantry visits reach a leisure spot and return home without moving the player',()=>{
  const npc={...config.characters.find(c=>c.id==='ha')};
  npc.homeX=npc.x;npc.homeY=npc.y;npc.homeFacing=npc.facing;
  const player={...config.world.spawn},start={...player};
  const settings={...config.leisure,restMin:.1,restMax:.1,speed:5};
  const leisure=new OfficeLeisure(settings,config.world,walls,config.furniture,()=>.5);
  const spot=settings.spots[0];
  assert.equal(isBlocked(spot.x,spot.y,config.world,walls,config.furniture),false);
  assert.ok(leisure.startTrip(npc,spot));
  let rested=false;
  for(let i=0;i<5000 && npc.trip;i++){
    leisure.advance(npc,.04,player,[npc]);
    if(npc.trip?.phase==='rest')rested=true;
  }
  assert.ok(rested);assert.equal(npc.trip,null);
  assert.ok(Math.hypot(npc.x-npc.homeX,npc.y-npc.homeY)<.03);
  assert.deepEqual(player,start);
});
test('pantry board game detects wins and blocks a threat',()=>{
  assert.equal(boardWinner(['X','X','X','','','','','','']),'X');
  assert.equal(chooseBoardMove(['X','X','','','O','','','','']),2);
  assert.equal(chooseBoardMove(['O','O','','X','X','','','','']),2);
});
test('projection round trip',()=>{
  const r=new OfficeRenderer({getContext:()=>({})},config,{},[]);
  const p=r.project(7.3,4.8),q=r.unproject(p.x,p.y);
  assert.ok(Math.abs(q.x-7.3)<1e-8 && Math.abs(q.y-4.8)<1e-8);
});
test('correct answers reward progress and quests can be claimed once',()=>{
  const p=newProfile(config);
  for(let i=0;i<3;i++)recordResult(p,config,{kind:'invoice',correct:true,detail:'mst',lesson:'Ôn tập'});
  assert.equal(p.invoiceCorrect,3);assert.equal(p.mstCaught,3);assert.ok(p.xp>0);
  assert.equal(claimQuest(p,data.quests[0]),true);
  assert.equal(claimQuest(p,data.quests[0]),false);
  assert.ok(unlockedBadges(p,data).includes('mst_master'));
  assert.ok(rankFor(p,data).name);
});
test('reward display uses actual gains, including equipment, caps, rank and badges',()=>{
  const p=newProfile(config);p.xp=199;p.sanity=98;p.owned=['casio'];
  const before=rewardSnapshot(p,data);
  recordResult(p,config,{kind:'journal',correct:true,lesson:'Định khoản'});
  p.sanity=Math.min(100,p.sanity+20);
  const reward=describeRewards(before,p,data,['first_invoice']);
  assert.equal(reward.items.find(i=>i.key==='xp').amount,12);
  assert.equal(reward.items.find(i=>i.key==='coins').amount,10);
  assert.equal(reward.items.find(i=>i.key==='sanity').amount,2);
  assert.equal(reward.rank,'Kế toán viên');
  assert.equal(reward.badges.length,1);
});
test('new profiles start with character creation pending',()=>{
  const p=newProfile(config);
  assert.equal(p.created,false);
  assert.equal(p.displayName,'');
  assert.equal(p.clickToMove,true);
  assert.ok(config.characters.some(c=>c.id===p.avatar && c.playable));
});
test('furniture polygon faces fit inside their SVG viewports',async()=>{
  for(const asset of Object.values(config.assets.furniture)){
    const svg=await readFile(new URL(asset.src,root),'utf8');
    const [x,y,w,h]=svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    for(const match of svg.matchAll(/<polygon[^>]*points="([^"]+)"/g)){
      for(const pair of match[1].split(/\s+/)){
        const [px,py]=pair.split(',').map(Number);
        assert.ok(px>=x && px<=x+w && py>=y && py<=y+h,asset.src);
      }
    }
  }
});
test('penalties escalate with severity and repeated mistakes',()=>{
  const p=newProfile(config);
  assert.equal(recordResult(p,config,{kind:'invoice',correct:false,detail:'math',lesson:'Sai số'}),1);
  assert.equal(p.penalty.remaining,0);
  p.penalty=null;
  recordResult(p,config,{kind:'invoice',correct:false,detail:'blacklist',lesson:'Đối chiếu'});
  assert.equal(p.penalty.level,3);assert.equal(p.penalty.remaining,4);
  p.penalty=null;
  recordResult(p,config,{kind:'journal',correct:false,lesson:'Nợ Có'});
  assert.equal(p.penalty.level,3);
});
test('survival applies effects without independently advancing the month',()=>{
  const p=newProfile(config);
  recordResult(p,config,{kind:'survival',correct:false,detail:{cash:-10,tax:-20,boss:-2,sanity:-5},lesson:'Đối chiếu'});
  assert.equal(p.penalty.level,3);assert.equal(p.month,0);assert.equal(p.cash,90);
});

test('calendar advances shifts, workdays, months and years consistently',()=>{
  const p=newProfile(config);
  const complete=()=>recordResult(p,config,{kind:'journal',correct:true,lesson:'Nợ Có'});
  assert.equal(calendarDate(p,config).label,'Ngày 01/01 · Năm 1');
  assert.equal(calendarDate(p,config).shift,'sáng');
  complete();complete();
  assert.equal(calendarDate(p,config).shift,'chiều');
  complete();
  assert.equal(calendarDate(p,config).label,'Ngày 02/01 · Năm 1');
  for(let i=3;i<config.game.tasksPerDay*config.game.workdaysPerMonth;i++)complete();
  assert.equal(calendarDate(p,config).label,'Ngày 01/02 · Năm 1');
  p.month=11;p.day=config.game.workdaysPerMonth;p.turn=config.game.tasksPerDay-1;
  complete();
  assert.equal(calendarDate(p,config).label,'Ngày 01/01 · Năm 2');
  assert.equal(p.notes[0].date,'Ngày 01/01 · Năm 2');
});
test('multiplayer output contains the game assets and scripts',async()=>{
  const html=await readFile(new URL('multiplayer.html',root),'utf8');
  assert.ok(html.includes('data:image/svg+xml;base64,'));
  assert.ok(!/<script[^>]+src=/i.test(html));
  assert.ok(html.includes('new WebSocket('));
  assert.ok(!/<link[^>]+href=["']https?:/i.test(html));
  const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  assert.doesNotThrow(()=>new Function(script));
});
test('game, login and source data use the current game name',async()=>{
  assert.equal(config.game.title,'Kế toán chill');
  const html=await readFile(new URL('multiplayer.html',root),'utf8');
  const login=await readFile(new URL('src/auth.html',root),'utf8');
  const meta=JSON.parse(await readFile(new URL('data/legacy/meta.json',root),'utf8'));
  assert.equal(meta.title,'Kế toán chill');
  assert.ok(html.includes('<strong>Kế toán chill</strong>'));
  assert.ok(login.includes('Tài khoản · Kế toán chill'));
  assert.ok(!html.includes('Kế Toán Trưởng Đại Chiến'));
});
test('scenario and review data are usable',()=>{
  assert.ok(config.events.length>=18);
  for(const e of [...config.events,...data.survivalEvents]) {
    assert.ok(e.title && e.desc && e.choices.length>=2);
    for(const c of e.choices)assert.ok(c.lesson && c.effects);
  }
  for(const q of config.penalties.review)assert.ok(q.options[q.answer] && q.why);
  for(const q of data.journalQuestions)assert.ok(q.debit.length && q.credit.length && q.explain);
  for(const q of data.invoices)assert.ok(q.valid || q.errorType);
});
