import { insideRect } from './world.js';

export function isPrisonPosition(p,exterior) {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && insideRect(p.x,p.y,exterior.prisonBounds);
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
  profile.position=isPrisonPosition(raw.position,exterior) && valid(raw.position) ? {...raw.position} : {...exterior.prisonSpawn};
}
