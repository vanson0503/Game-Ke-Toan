import { findPath, isBlocked } from './world.js';
import { directionFromWorld } from './character-sprites.js';

export class OfficeLeisure {
  constructor(settings,world,walls,furniture,random=Math.random) {
    this.settings=settings;this.world=world;this.walls=walls;this.furniture=furniture;
    this.random=random;this.clock=settings.firstDelay;
  }
  between(min,max) {return min+this.random()*(max-min);}
  pick(items) {return items[Math.floor(this.random()*items.length)];}
  clearLine(a,b) {
    const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.1));
    for(let i=1;i<=steps;i++){
      const t=i/steps;
      if(isBlocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,this.world,this.walls,this.furniture))return false;
    }
    return true;
  }
  nearbyCenters(p) {
    const out=[];
    for(let x=Math.floor(p.x)-1;x<=Math.floor(p.x)+1;x++)
      for(let y=Math.floor(p.y)-1;y<=Math.floor(p.y)+1;y++){
        const q={x:x+.5,y:y+.5};
        if(this.clearLine(p,q))out.push(q);
      }
    return out.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  }
  route(a,b) {
    const starts=this.nearbyCenters(a),ends=this.nearbyCenters(b);
    for(const start of starts.slice(0,3))for(const end of ends.slice(0,3)){
      const path=findPath(start,end,this.world,this.walls,this.furniture);
      if(path.length)return [...path,{x:b.x,y:b.y}];
    }
    return [];
  }
  startTrip(person,spot) {
    const route=this.route(person,spot);
    if(!route.length)return false;
    person.trip={phase:'out',spot,route,index:0,wait:0};
    person.bubble=null;person.bubbleUntil=0;person.tx=undefined;person.ty=undefined;
    return true;
  }
  advance(person,dt,player,people) {
    const trip=person.trip;
    if(!trip)return;
    if(trip.phase==='rest'){
      trip.remaining-=dt;
      if(trip.remaining>0)return;
      const route=this.route(person,{x:person.homeX,y:person.homeY});
      if(!route.length){trip.remaining=2;return;}
      Object.assign(trip,{phase:'back',route,index:0,wait:0});
      person.bubble=null;return;
    }
    const goal=trip.route[trip.index];
    if(!goal){
      if(trip.phase==='out'){
        trip.phase='rest';trip.remaining=this.between(this.settings.restMin,this.settings.restMax);
        const activity=this.settings.activities[trip.spot.activity];
        person.bubble=this.pick(activity.bubbles);person.leisureLabel=activity.label;person.facing='south';
      }else{
        person.facing=person.homeFacing || 'south';person.bubble=null;person.leisureLabel=null;person.trip=null;
      }
      return;
    }
    const dx=goal.x-person.x,dy=goal.y-person.y,d=Math.hypot(dx,dy);
    if(d<.025){trip.index++;return;}
    const step=Math.min(d,this.settings.speed*dt,.12),nx=person.x+dx/d*step,ny=person.y+dy/d*step;
    const near=(p)=>Math.hypot(p.x-nx,p.y-ny)<.5 && Math.hypot(p.x-nx,p.y-ny)<=Math.hypot(p.x-person.x,p.y-person.y);
    if(isBlocked(nx,ny,this.world,this.walls,this.furniture) || near(player) || people.some(p=>p!==person && near(p))){
      trip.wait+=dt;
      if(trip.wait>2) {
        const destination=trip.phase==='out' ? trip.spot : {x:person.homeX,y:person.homeY};
        const obstacles=[player,...people.filter(p=>p!==person)].map(p=>({x:p.x-.35,y:p.y-.35,w:.7,h:.7}));
        const starts=this.nearbyCenters(person),ends=this.nearbyCenters(destination);
        for(const a of starts.slice(0,2)) {
          const route=findPath(a,ends[0] || destination,this.world,this.walls,[...this.furniture,...obstacles]);
          if(route.length){trip.route=[...route,{x:destination.x,y:destination.y}];trip.index=0;break;}
        }
        trip.wait=0;
      }
      return;
    }
    trip.wait=0;person.x=nx;person.y=ny;person.facing=directionFromWorld(dx,dy) || person.facing;person.moving=true;
  }
  update(dt,player,people) {
    if(!this.settings.enabled)return;
    for(const p of people)if(p.trip && !p.meeting)this.advance(p,dt,player,people);
    this.clock-=dt;
    if(this.clock>0)return;
    this.clock=this.between(this.settings.intervalMin,this.settings.intervalMax);
    const visitors=people.filter(p=>p.trip);
    if(visitors.length>=this.settings.maxVisitors)return;
    const free=this.settings.spots.filter(s=>!visitors.some(p=>p.trip.spot===s) &&
      Math.hypot(s.x-player.x,s.y-player.y)>.7);
    const candidates=people.filter(p=>!p.trip && !p.meeting && !p.caseAssigned && this.settings.eligible.includes(p.id));
    if(!free.length || !candidates.length)return;
    const person=this.pick(candidates),spot=this.pick(free);
    this.startTrip(person,spot);
  }
  visitors(people) {
    return people.filter(p=>p.trip).map(p=>({name:p.name,phase:p.trip.phase,
      activity:this.settings.activities[p.trip.spot.activity].label}));
  }
}

export function boardWinner(board) {
  for(const [a,b,c] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])
    if(board[a] && board[a]===board[b] && board[a]===board[c])return board[a];
  return board.every(Boolean) ? 'draw' : null;
}

export function chooseBoardMove(board,random=Math.random) {
  const free=board.map((v,i)=>v ? -1 : i).filter(i=>i>=0);
  if(!free.length)return -1;
  for(const mark of ['O','X']){
    const winning=free.find(i=>{const copy=[...board];copy[i]=mark;return boardWinner(copy)===mark;});
    if(winning!==undefined)return winning;
  }
  return free.includes(4) ? 4 : free[Math.floor(random()*free.length)];
}
