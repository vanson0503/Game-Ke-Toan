import {isBlocked,routeToPoint} from './world.js';
import {directionFromWorld} from './character-sprites.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

// The real-time cycle makes the agenda and discussion window line up for players
// who join the same multiplayer world at different times.
export class OfficeMeetings {
  constructor(settings,world,walls,furniture,stories={}) {
    this.settings=settings;this.world=world;this.walls=walls;this.furniture=furniture;this.stories=stories;
    this.active=null;this.lastCycle=null;
  }
  reset(){this.active=null;this.lastCycle=null;}
  slot(now) {
    const length=this.settings.cycleSeconds*1000,cycle=Math.floor(now/length),elapsed=(now-cycle*length)/1000;
    const gather=this.settings.gatherSeconds,discussion=gather+this.settings.discussionSeconds;
    return {cycle,elapsed,phase:elapsed<gather?'gather':elapsed<discussion?'discuss':'quiet',
      remaining:elapsed<gather?gather-elapsed:elapsed<discussion?discussion-elapsed:this.settings.cycleSeconds-elapsed};
  }
  seatTarget(person,seat) {
    const center={x:seat.x+seat.w/2,y:seat.y+seat.h/2},candidates=[];
    const table=this.furniture.find(item=>item.asset==='conference' && item.id.startsWith('meeting-'));
    if(table){
      const outward={...center};
      if(seat.y+seat.h<=table.y)outward.y-=.82;
      else if(seat.y>=table.y+table.h)outward.y+=.82;
      else if(seat.x+seat.w<=table.x)outward.x-=.82;
      else if(seat.x>=table.x+table.w)outward.x+=.82;
      if(!isBlocked(outward.x,outward.y,this.world,this.walls,this.furniture)){
        const route=routeToPoint(person,outward,this.world,this.walls,this.furniture);
        if(route.length)return {target:outward,route};
      }
    }
    for(const radius of [.82,1.05,1.24])for(let i=0;i<8;i++){
      const angle=i*Math.PI/4,p={x:center.x+Math.cos(angle)*radius,y:center.y+Math.sin(angle)*radius};
      if(!isBlocked(p.x,p.y,this.world,this.walls,this.furniture))candidates.push(p);
    }
    candidates.sort((a,b)=>distance(person,a)-distance(person,b));
    for(const target of candidates){
      const route=routeToPoint(person,target,this.world,this.walls,this.furniture);
      if(route.length)return {target,route};
    }
    return null;
  }
  begin(slot,people) {
    const topics=this.settings.topics;if(!topics?.length)return;
    const topic=topics[((slot.cycle%topics.length)+topics.length)%topics.length],members=[];
    for(const [id,seatId] of topic.participants){
      const person=people.find(p=>p.id===id),seat=this.furniture.find(f=>f.id===seatId && f.asset==='chair');
      if(!person || person.caseAssigned || !seat)continue;
      const approach=this.seatTarget(person,seat);
      if(approach)members.push({person,seatId,...approach});
    }
    if(members.length<3)return;
    this.active={cycle:slot.cycle,topic,members,lastSpeech:-1};
    for(const member of members){
      const p=member.person;p.trip=null;p.tx=undefined;p.ty=undefined;p.interaction=null;
      p.workMode='meeting';p.bubble=null;p.bubbleUntil=0;
      p.meeting={topicId:topic.id,title:topic.title,summary:topic.summary,seatId:member.seatId,
        phase:'out',target:member.target,route:member.route,index:0,wait:0};
      // A player joining halfway through a meeting sees the group already there.
      if(slot.phase==='discuss' || slot.elapsed>this.settings.gatherSeconds*.7){
        p.x=member.target.x;p.y=member.target.y;p.meeting.phase='sit';p.meeting.route=[];
        p.interaction={id:member.seatId,index:0,action:'sit_office'};
      }
    }
  }
  end(people) {
    if(!this.active)return;
    for(const {person:p} of this.active.members){
      if(!p.meeting)continue;
      p.interaction=null;p.bubble=null;
      const home={x:p.homeX,y:p.homeY},route=routeToPoint(p,home,this.world,this.walls,this.furniture);
      p.meeting.phase='back';p.meeting.target=home;p.meeting.route=route;p.meeting.index=0;p.meeting.wait=0;
      if(!route.length)this.finishReturn(p);
    }
    this.active=null;
  }
  finishReturn(person) {
    person.meeting=null;person.interaction=null;person.workMode=person.workSeat?'working':null;
    person.facing=person.homeFacing || 'south';person.workRemaining=Math.max(10,person.workRemaining || 0);
  }
  advance(person,dt,player,people) {
    const meeting=person.meeting;if(!meeting || meeting.phase==='sit')return;
    const goal=meeting.route[meeting.index];
    if(!goal){
      if(meeting.phase==='back')this.finishReturn(person);
      else {meeting.phase='sit';person.interaction={id:meeting.seatId,index:0,action:'sit_office'};}
      return;
    }
    const dx=goal.x-person.x,dy=goal.y-person.y,d=Math.hypot(dx,dy);
    if(d<.045){meeting.index++;return;}
    const step=Math.min(d,this.settings.speed*dt,.12),nx=person.x+dx/d*step,ny=person.y+dy/d*step;
    const crowded=p=>p && Math.hypot(p.x-nx,p.y-ny)<.48 && Math.hypot(p.x-nx,p.y-ny)<=Math.hypot(p.x-person.x,p.y-person.y);
    if(isBlocked(nx,ny,this.world,this.walls,this.furniture) || crowded(player) || people.some(p=>p!==person && crowded(p))){
      meeting.wait+=dt;
      if(meeting.wait>2){
        const route=routeToPoint(person,meeting.target,this.world,this.walls,this.furniture);
        if(route.length){meeting.route=route;meeting.index=0;}
        meeting.wait=0;
      }
      return;
    }
    meeting.wait=0;person.x=nx;person.y=ny;
    person.facing=directionFromWorld(dx,dy) || person.facing;person.moving=true;
  }
  update(dt,now,visualTime,people,player) {
    if(!this.settings?.enabled)return;
    const slot=this.slot(now);
    if(this.active && (slot.cycle!==this.active.cycle || slot.phase==='quiet'))this.end(people);
    if(slot.phase!=='quiet' && this.lastCycle!==slot.cycle){
      this.lastCycle=slot.cycle;this.begin(slot,people);
    }
    for(const person of people)if(person.meeting)this.advance(person,dt,player,people);
    if(this.active && slot.phase==='discuss'){
      const line=Math.floor((slot.elapsed-this.settings.gatherSeconds)/this.settings.speechSeconds);
      if(line!==this.active.lastSpeech){
        this.active.lastSpeech=line;
        const sitting=this.active.members.filter(({person})=>person.meeting?.phase==='sit');
        if(sitting.length){
          const person=sitting[line%sitting.length].person;
          person.bubble=this.stories[person.id]?.meetingLine || this.active.topic.summary;
          person.bubbleUntil=visualTime+3800;
        }
      }
    }
  }
  status(now) {
    const slot=this.slot(now);
    if(!this.active)return {phase:'quiet',remaining:Math.ceil(this.settings.cycleSeconds-slot.elapsed)};
    return {phase:slot.phase,title:this.active.topic.title,summary:this.active.topic.summary,
      seated:this.active.members.filter(({person})=>person.meeting?.phase==='sit').length,
      invited:this.active.members.length,remaining:Math.ceil(slot.remaining)};
  }
}
