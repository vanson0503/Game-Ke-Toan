// Render remote players on a short delayed timeline to absorb network jitter.
export class RemoteMotion {
  constructor(delay=150){this.delay=delay;this.tracks=new Map();}
  clear(){this.tracks.clear();}
  receive(players,now){
    const present=new Set();
    for(const player of players){
      present.add(player.id);
      let track=this.tracks.get(player.id);
      if(!track){track=[];this.tracks.set(player.id,track);}
      const last=track.at(-1);
      // Respawns and area changes should appear immediately.
      if(last && Math.hypot(player.x-last.player.x,player.y-last.player.y)>5)track.length=0;
      else if(last && now-last.time>400)last.time=now-100;
      const snapshot={time:now,player:{...player}};
      if(track.at(-1)?.time===now)track[track.length-1]=snapshot;
      else track.push(snapshot);
      if(track.length>12)track.shift();
    }
    for(const id of this.tracks.keys())if(!present.has(id))this.tracks.delete(id);
  }
  sample(now){
    const time=now-this.delay,players=[];
    for(const track of this.tracks.values()){
      while(track.length>2 && track[1].time<=time)track.shift();
      const a=track[0],b=track[1];
      if(!b || time<=a.time){players.push({...a.player,moving:a.player.moving && now-a.time<this.delay+400});continue;}
      if(time>=b.time){players.push({...b.player,moving:b.player.moving && time-b.time<400});continue;}
      const t=Math.max(0,Math.min(1,(time-a.time)/(b.time-a.time)));
      const dx=b.player.x-a.player.x,dy=b.player.y-a.player.y;
      players.push({...a.player,x:a.player.x+dx*t,y:a.player.y+dy*t,
        facing:b.player.facing,moving:Math.hypot(dx,dy)>.001 || (a.player.moving && b.player.moving)});
    }
    return players;
  }
}
