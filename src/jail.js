import { insideRect } from './world.js';

export function isPrisonPosition(p,exterior) {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && insideRect(p.x,p.y,exterior.prisonBounds);
}

export function playersInSameArea(players,jailed,exterior) {
  return (players || []).filter(p=>isPrisonPosition(p,exterior)===!!jailed);
}

export function choosePrisonSpawn(exterior,players,valid,seed='') {
  const origin=exterior.prisonSpawn;
  let hash=0;for(const c of String(seed))hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
  const rings=[];
  for(let radius=1;radius<=5;radius++) {
    const ring=[];
    for(let x=-radius;x<=radius;x++)for(let y=-radius;y<=radius;y++)
      if(Math.max(Math.abs(x),Math.abs(y))===radius)ring.push([x*1.4,y*1.4]);
    rings.push(...ring.map((_,i)=>ring[(i+hash)%ring.length]));
    if(radius===1)rings.push([0,0]);
  }
  const candidates=rings.map(([dx,dy])=>({x:origin.x+dx,y:origin.y+dy}))
    .filter(p=>isPrisonPosition(p,exterior));
  const prisoners=playersInSameArea(players,true,exterior);
  return candidates.find(p=>prisoners.every(other=>Math.hypot(p.x-other.x,p.y-other.y)>=1.15) && valid(p)) ||
    candidates.find(valid) || {...origin};
}

export function beginJail(profile,exterior,position,now=Date.now()) {
  const from=isPrisonPosition(position,exterior) ? {x:7.5,y:7.8} : {x:position.x,y:position.y};
  profile.jail={until:now+exterior.jailSeconds*1000,returnPosition:from};
  profile.penalty=null;
  profile.position={...exterior.prisonSpawn};
  return profile.jail;
}

export function jailRemaining(jail,now=Date.now()) {
  return jail ? Math.max(0,Math.ceil((jail.until-now)/1000)) : 0;
}

export function formatJailTime(seconds) {
  return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}

export function releaseJail(profile,exterior,valid,fallback) {
  const p=profile.jail?.returnPosition;
  profile.position=p && !isPrisonPosition(p,exterior) && valid(p) ? {...p} : {...fallback};
  profile.jail=null;profile.penalty=null;
  return profile.position;
}

export function restoreJail(profile,raw,exterior,valid,fallback,now=Date.now()) {
  if(!raw?.jail || !Number.isFinite(raw.jail.until))return;
  const p=raw.jail.returnPosition;
  profile.jail={until:Math.min(raw.jail.until,now+exterior.jailSeconds*1000),
    returnPosition:p && !isPrisonPosition(p,exterior) && valid(p) ? {...p} : {...fallback}};
  profile.penalty=null;
  if(!jailRemaining(profile.jail,now)) {releaseJail(profile,exterior,valid,fallback);return;}
  // Older saves placed the prison beneath the pond at x=81.
  let position=raw.position;
  if(position && insideRect(position.x,position.y,{x:81,y:0,w:16,h:16}))position={x:position.x+exterior.prisonBounds.x-81,y:position.y};
  profile.position=isPrisonPosition(position,exterior) && valid(position) ? {...position} : {...exterior.prisonSpawn};
}
