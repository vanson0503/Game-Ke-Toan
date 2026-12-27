export const invoiceLabels = {
  valid:'Hợp lệ theo dữ liệu trò chơi', cash20:'Thanh toán tiền mặt cần rà soát',
  math:'Sai phép tính', mst:'Sai mã số thuế', signature:'Chữ ký không hợp lệ',
  personal:'Chi phí cá nhân', blacklist:'Nhà cung cấp trong danh sách cảnh báo'
};

export function newProfile(config) {
  return {...config.game.initial, day:1, turn:0, month:0, years:0, streak:0, bestStreak:0,
    invoiceCorrect:0, invoiceStreak:0, mstCaught:0, journalCorrect:0, survival:0, missStreak:0,
    owned:[], claimed:[], badges:[], penalty:null, jail:null, history:{}, notes:[], timed:false, restedDay:0,
    protectedDay:0, leisureGameDay:0, playgroundDay:0, quizSeen:[], npcStories:{}, caseProgress:{}, npcRelations:{}, position:{...config.world.spawn}, avatar:config.game.defaultAvatar, displayName:'', created:false, clickToMove:true, clickMoveVersion:1, tetDecor:true};
}

// day is the cumulative workday counter used by daily rewards and cooldowns.
export function calendarDate(profile,config) {
  const daysPerMonth=config.game.workdaysPerMonth || 20;
  const day=((Math.max(1,profile.day)-1)%daysPerMonth)+1;
  const month=profile.month+1, year=profile.years+1;
  const tasksPerDay=config.game.tasksPerDay || 3;
  const shift=profile.turn%tasksPerDay<Math.ceil(tasksPerDay/2) ? 'sáng' : 'chiều';
  return {day,month,year,shift,
    label:'Ngày '+String(day).padStart(2,'0')+'/'+String(month).padStart(2,'0')+' · Năm '+year};
}

function advanceWorkday(profile,config) {
  profile.day++;
  const daysPerMonth=config.game.workdaysPerMonth || 20;
  if ((profile.day-1)%daysPerMonth===0) {
    profile.month++;
    if (profile.month>=12) {profile.month=0;profile.years++;}
  }
}

export function rankFor(profile, data) {
  return [...data.ranks].reverse().find(r=>profile.xp>=r.minXp) || data.ranks[0];
}

const rewardKeys=['xp','coins','cash','tax','boss','sanity'];
export function rewardSnapshot(profile,data) {
  return {...Object.fromEntries(rewardKeys.map(k=>[k,profile[k]])),rank:rankFor(profile,data).name};
}

export function describeRewards(before,profile,data,badgeIds=[]) {
  const items=rewardKeys.filter(k=>profile[k]>before[k]).map(key=>({key,amount:profile[key]-before[key]}));
  const rank=profile.xp>before.xp && rankFor(profile,data).name!==before.rank ? rankFor(profile,data).name : null;
  const badges=badgeIds.map(id=>data.badges.find(b=>b.id===id)?.name).filter(Boolean);
  return {items,rank,badges,extras:[]};
}

export function shuffle(items, random=Math.random) {
  const out=[...items];
  for (let i=out.length-1;i>0;i--) { const j=Math.floor(random()*(i+1)); [out[i],out[j]]=[out[j],out[i]]; }
  return out;
}

export function drawCard(profile, kind, cards) {
  const recent=profile.history[kind] || [];
  let choices=cards.map((_,i)=>i).filter(i=>!recent.includes(i));
  if (!choices.length) choices=cards.map((_,i)=>i);
  const index=choices[Math.floor(Math.random()*choices.length)];
  profile.history[kind]=[...recent,index].slice(-Math.min(4,cards.length-1));
  return cards[index];
}

export function severityFor(kind, correct, detail, config, profile) {
  if (correct) return 0;
  if (kind==='invoice') return config.penalties.invoiceSeverity[detail] || 1;
  if (kind==='journal') return profile.streak===0 ? 2 : 1;
  const loss=Math.max(0,-(detail?.tax || 0),-(detail?.cash || 0),-(detail?.boss || 0));
  return loss>=15 ? 3 : loss>=6 ? 2 : 1;
}

export function recordResult(profile, config, {kind, correct, detail, lesson}) {
  let level=severityFor(kind,correct,detail,config,profile);
  if (!correct && (profile.missStreak || 0)>=2) level=Math.min(3,level+1);
  profile.turn++;
  if (profile.turn % config.game.tasksPerDay===0) advanceWorkday(profile,config);
  if (kind==='survival') {
    profile.survival++;
  }
  if (correct) {
    profile.missStreak=0;
    profile.streak++; profile.bestStreak=Math.max(profile.bestStreak,profile.streak);
    const reward=kind==='journal' ? 12 : 10;
    profile.xp+=reward;
    profile.coins+=Math.round(8*(profile.owned.includes('casio') ? 1.25 : 1));
    if (kind==='invoice') {
      profile.invoiceCorrect++; profile.invoiceStreak++;
      if (detail==='mst') profile.mstCaught++;
    }
    if (kind==='journal') profile.journalCorrect++;
  } else {
    profile.missStreak=(profile.missStreak || 0)+1;
    profile.streak=0;
    if (kind==='invoice') profile.invoiceStreak=0;
    profile.sanity=Math.max(0,profile.sanity-3);
    const rule=config.penalties.levels[String(level)];
    if (kind==='journal' && profile.owned.includes('aiSoftware') && profile.protectedDay!==profile.day) {
      profile.protectedDay=profile.day;
    } else {
      profile.coins=Math.max(0,profile.coins-rule.coins);
      const reactions=config.penalties.reactions[kind] || [];
      const reaction=reactions[Math.floor(Math.random()*reactions.length)] || '';
      profile.penalty={level,remaining:rule.rounds,total:rule.rounds,
        line:(reaction+' '+rule.lines[Math.floor(Math.random()*rule.lines.length)]).trim()};
    }
  }
  if (kind==='survival' && detail && typeof detail==='object') {
    for (const key of ['cash','tax','boss','sanity']) {
      profile[key]=Math.max(0,Math.min(key==='cash' ? 9999 : 100,profile[key]+(detail[key] || 0)));
    }
  }
  profile.notes.unshift({day:profile.day,date:calendarDate(profile,config).label,kind,correct,lesson});
  profile.notes=profile.notes.slice(0,100);
  return level;
}

export function unlockedBadges(p, data) {
  const tests={first_invoice:p.invoiceCorrect>=5,eagle_eye:p.invoiceStreak>=5,mst_master:p.mstCaught>=3,
    journal_novice:p.journalCorrect>=10,debit_god:p.journalCorrect>=30,survivor:p.years>=1,
    streak_10:p.bestStreak>=10,shopaholic:p.owned.length>=2,chief_rank:p.xp>=2000,cfo_rank:p.xp>=3500};
  return data.badges.filter(b=>tests[b.id]).map(b=>b.id);
}

export function claimQuest(p, quest) {
  const count={invoice:p.invoiceCorrect,journal:p.journalCorrect,survival:p.survival}[quest.type] || 0;
  if (count<quest.target || p.claimed.includes(quest.id)) return false;
  p.claimed.push(quest.id); p.xp+=quest.rewardXp; p.coins+=quest.rewardCoins;
  return true;
}
