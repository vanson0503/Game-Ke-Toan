export const playgroundPrompts={
  slide:'Đổi làn để né vật cản và gom sao trên cầu trượt.',
  swing:'Nhớ chuỗi chuyển động rồi lặp lại đúng nhịp xích đu.',
  sandbox:'Chọn khối cát và xây lâu đài giống bản mẫu.',
  climbing:'Chọn các mấu bám liền kề để leo đến lá cờ.',
  seesaw:'Chọn khối lượng và vị trí để cân bằng bập bênh.',
  roundabout:'Dừng kim quay trong vùng màu xanh.'
};

export function makeSlideCourse(length,random=Math.random) {
  return Array.from({length},()=>{
    const obstacle=Math.floor(random()*3),star=(obstacle+1+Math.floor(random()*2))%3;
    return {obstacle,star};
  });
}
export function slideGateOutcome(lane,gate) {return lane===gate.obstacle ? 'hit' : lane===gate.star ? 'star' : 'safe';}
export function makeSwingSequence(length,random=Math.random) {return Array.from({length},()=>Math.floor(random()*3));}
export function sandboxSolved(board,target) {return board.length===target.length && board.every((value,index)=>value===target[index]);}
export function climbNeighbors(index,size) {
  const row=Math.floor(index/size),col=index%size;
  return [row>0 ? index-size : -1,row<size-1 ? index+size : -1,col>0 ? index-1 : -1,col<size-1 ? index+1 : -1].filter(i=>i>=0);
}
export function canClimb(from,to,holds,size) {return holds.includes(to) && climbNeighbors(from,size).includes(to);}
export function makeClimbingBoard(size=5,random=Math.random) {
  let row=size-1,col=Math.floor(size/2);const start=row*size+col,holds=new Set([start]);
  while(row>0) {
    const next=Math.max(0,Math.min(size-1,col+Math.floor(random()*3)-1));
    while(col!==next){col+=Math.sign(next-col);holds.add(row*size+col);}
    row--;holds.add(row*size+col);
  }
  const goal=col;
  for(let i=0;i<size*size;i++)if(random()<.2)holds.add(i);
  return {size,start,goal,holds:[...holds]};
}
export function seesawBalanced(weight,distance,target) {return weight>0 && distance>0 && weight*distance===target.weight*target.distance;}
export function rotationAt(elapsed,period=2400) {return ((elapsed%period)+period)%period/period;}
export function inRotationTarget(position,target,tolerance=.08) {
  const delta=Math.abs(position-target);return Math.min(delta,1-delta)<=tolerance;
}

const parkEscape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const swingSymbols=['←','●','→'];
const sandSymbols=['·','▰','▥','▲'];
const sandNames=['Tẩy ô','Khối nền','Tháp cát','Mái nhọn'];

export class PlaygroundGames {
  constructor(settings,ui,random=Math.random) {
    this.settings=settings;this.ui=ui;this.random=random;this.frame=null;this.timers=new Set();this.session=0;
  }
  stop() {
    if(this.frame!==null)cancelAnimationFrame(this.frame);this.frame=null;
    for(const timer of this.timers)clearTimeout(timer);this.timers.clear();this.session++;
  }
  later(fn,delay) {
    const session=this.session,timer=setTimeout(()=>{this.timers.delete(timer);if(this.session===session)fn();},delay);
    this.timers.add(timer);
  }
  animate(fn) {
    const session=this.session;
    const tick=time=>{if(session!==this.session)return;fn(time);if(session===this.session)this.frame=requestAnimationFrame(tick);};
    this.frame=requestAnimationFrame(tick);
  }
  paint(station,title,body,handler) {
    this.ui.show(title,'CÔNG VIÊN · '+station.title,
      '<div class="park-game" data-park-game="'+parkEscape(station.id)+'"><p class="park-intro">'+playgroundPrompts[station.id]+'</p>'+body+
      '<div class="actions park-footer"><button data-play-replay>Chơi lại</button><button data-play-exit>Rời khu chơi</button></div></div>',event=>{
        if(event.target.closest('[data-play-exit]')){this.stop();return this.ui.close();}
        if(event.target.closest('[data-play-replay]'))return this.start(station);
        handler?.(event);
      });
  }
  complete(station){this.stop();this.ui.complete(station);}
  start(station) {
    this.stop();
    if(typeof this[station.id]==='function')this[station.id](station);
    document.getElementById('modal')?.scrollTo(0,0);
  }
  slide(station) {
    const settings=this.settings.slide,course=makeSlideCourse(settings.gates,this.random);
    let lane=1,gate=0,lives=settings.lives,stars=0,started=0,running=false;
    const draw=()=>{
      this.paint(station,'Trượt gom sao',
        '<p>Vượt qua '+settings.gates+' đoạn dốc. Tránh khối đỏ, chọn làn có sao nếu có thể. Bạn có '+settings.lives+' lượt va chạm.</p>'+
        '<div class="park-slide-track"><i class="park-slide-divider first"></i><i class="park-slide-divider second"></i>'+
        '<span class="park-slide-obstacle" data-slide-obstacle>▧</span><span class="park-slide-star" data-slide-star>★</span>'+
        '<span class="park-slide-rider" data-slide-rider>●</span></div>'+
        '<p class="park-status" id="play-feedback" role="status">Dốc 1 / '+course.length+' · Còn '+lives+' lượt · 0 sao</p>'+
        '<div class="park-lanes">'+[0,1,2].map(i=>'<button data-slide-lane="'+i+'" aria-pressed="'+(i===lane)+'">Làn '+(i+1)+'</button>').join('')+'</div>'+
        '<button class="primary park-start" data-slide-start>Bắt đầu trượt</button>',event=>{
          const choice=event.target.closest('[data-slide-lane]');
          if(choice){lane=Number(choice.dataset.slideLane);update(running ? Math.min(1,(performance.now()-started)/settings.gateMs) : 0);}
          if(event.target.closest('[data-slide-start]') && !running){running=true;started=performance.now();event.target.hidden=true;this.animate(tick);}
        });
      update(0);
    };
    const update=progress=>{
      const obstacle=document.querySelector('[data-slide-obstacle]'),star=document.querySelector('[data-slide-star]'),rider=document.querySelector('[data-slide-rider]');
      if(!obstacle || !course[gate])return;
      const left=i=>(i+.5)/3*100+'%';
      obstacle.dataset.lane=course[gate].obstacle;obstacle.style.left=left(course[gate].obstacle);obstacle.style.top=12+progress*70+'%';
      star.dataset.lane=course[gate].star;star.style.left=left(course[gate].star);star.style.top=12+progress*70+'%';
      rider.style.left=left(lane);
      document.querySelectorAll('[data-slide-lane]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.slideLane)===lane)));
    };
    const tick=now=>{
      const progress=Math.min(1,(now-started)/settings.gateMs);update(progress);
      if(progress<1)return;
      const result=slideGateOutcome(lane,course[gate]);if(result==='hit')lives--;if(result==='star')stars++;
      gate++;
      if(lives<=0) {
        this.stop();this.paint(station,'Thử lại đường trượt','<div class="park-result">Bạn đã chạm vật cản '+settings.lives+' lần.</div><p>Chọn làn khác trước khi khối đỏ đến cuối đường.</p>');return;
      }
      if(gate===course.length)return this.complete(station);
      started=now;
      document.getElementById('play-feedback').textContent='Dốc '+(gate+1)+' / '+course.length+' · Còn '+lives+' lượt · '+stars+' sao';
    };
    draw();
  }
  swing(station) {
    const settings=this.settings.swing;let round=0,sequence=[],matched=0,ready=false,showing=false,feedback='';
    const draw=()=>this.paint(station,'Nhớ nhịp xích đu',
      '<p>Vòng '+(round+1)+' / '+settings.rounds+'. Xem chuỗi rồi bấm lại các hướng theo đúng thứ tự. Dấu ● là đứng giữa.</p>'+
      '<div class="park-swing-stage"><div class="park-swing-rope" data-swing-rope><span>●</span></div></div>'+
      '<div class="park-swing-pulse" data-swing-pulse data-index="-1" data-value="-1" role="status">'+(showing ? 'Quan sát…' : ready ? 'Đến lượt bạn' : 'Nhấn Xem nhịp')+'</div>'+
      '<p class="park-status" id="play-feedback">'+parkEscape(feedback || 'Đã nhớ '+matched+' / '+sequence.length+' bước')+'</p>'+
      '<div class="park-swing-controls">'+swingSymbols.map((symbol,i)=>'<button data-swing-input="'+i+'" '+(!ready ? 'disabled' : '')+' aria-label="'+['Sang trái','Ở giữa','Sang phải'][i]+'">'+symbol+'</button>').join('')+'</div>'+
      '<button class="primary park-start" data-swing-watch '+(showing ? 'disabled' : '')+'>Xem nhịp</button>',event=>{
        if(event.target.closest('[data-swing-watch]') && !showing)return watch();
        const button=event.target.closest('[data-swing-input]');if(!button || !ready)return;
        if(Number(button.dataset.swingInput)!==sequence[matched]){ready=false;feedback='Chưa đúng. Xem lại nhịp rồi thử tiếp nhé!';draw();return;}
        matched++;
        if(matched===sequence.length){round++;if(round===settings.rounds)return this.complete(station);newRound();return;}
        feedback='Đúng rồi! Còn '+(sequence.length-matched)+' bước.';draw();
      });
    const watch=()=>{
      matched=0;ready=false;showing=true;feedback='Quan sát hướng chuyển động.';draw();
      let index=0;
      const pulse=()=>{
        if(index===sequence.length){showing=false;ready=true;feedback='Bấm lại chuỗi vừa xem.';draw();return;}
        const value=sequence[index],node=document.querySelector('[data-swing-pulse]'),rope=document.querySelector('[data-swing-rope]');
        if(!node)return;
        node.dataset.index=index;node.dataset.value=value;node.textContent=swingSymbols[value]+' · '+(index+1)+' / '+sequence.length;
        rope.style.transform='rotate('+((value-1)*-24)+'deg)';index++;
        this.later(pulse,settings.stepMs);
      };
      pulse();
    };
    const newRound=()=>{sequence=makeSwingSequence(settings.firstLength+round,this.random);matched=0;ready=false;showing=false;feedback='';draw();};
    newRound();
  }
  sandbox(station) {
    const settings=this.settings.sandbox,target=[...settings.patterns[Math.floor(this.random()*settings.patterns.length)]];
    const board=Array(target.length).fill(0);let tool=1,feedback='';
    const tile=(value,index,editable)=>editable ? '<button data-sand-cell="'+index+'" class="sand-'+value+'" aria-label="Ô '+(index+1)+': '+sandNames[value]+'">'+sandSymbols[value]+'</button>' :
      '<span data-sand-target="'+value+'" class="sand-'+value+'" aria-label="'+sandNames[value]+'">'+sandSymbols[value]+'</span>';
    const draw=()=>this.paint(station,'Kiến trúc sư bãi cát',
      '<div class="park-sand-layout"><div><h3>Bản mẫu</h3><div class="park-sand-grid preview" style="--columns:'+settings.columns+'">'+target.map((v,i)=>tile(v,i,false)).join('')+'</div></div>'+
      '<div><h3>Công trình của bạn</h3><div class="park-sand-grid" style="--columns:'+settings.columns+'">'+board.map((v,i)=>tile(v,i,true)).join('')+'</div></div></div>'+
      '<div class="park-sand-tools">'+sandSymbols.map((symbol,i)=>'<button data-sand-tool="'+i+'" aria-pressed="'+(tool===i)+'">'+symbol+' '+sandNames[i]+'</button>').join('')+'</div>'+
      '<p id="play-feedback" class="park-status" role="status">'+parkEscape(feedback || 'Chọn một khối bên dưới rồi chạm vào ô để đặt.')+'</p>'+
      '<button class="primary park-start" data-sand-check>Kiểm tra công trình</button>',event=>{
        const palette=event.target.closest('[data-sand-tool]'),cell=event.target.closest('[data-sand-cell]');
        if(palette){tool=Number(palette.dataset.sandTool);draw();}
        if(cell){board[Number(cell.dataset.sandCell)]=tool;feedback='';draw();}
        if(event.target.closest('[data-sand-check]')) {
          if(sandboxSolved(board,target))return this.complete(station);
          feedback='Đã đúng '+board.filter((v,i)=>v===target[i]).length+' / '+target.length+' ô. Hãy nhìn lại bản mẫu.';draw();
        }
      });
    draw();
  }
  climbing(station) {
    const board=makeClimbingBoard(this.settings.climbing.size,this.random);let position=board.start,moves=0;
    const visited=new Set([position]);
    const draw=()=>this.paint(station,'Đường leo đến lá cờ',
      '<p>Chỉ đi lên, xuống, trái hoặc phải đến mấu bám liền kề. Có thể quay lại để đổi đường đi.</p>'+
      '<div class="park-climb-grid" style="--columns:'+board.size+'">'+Array.from({length:board.size*board.size},(_,index)=>{
        const hold=board.holds.includes(index),current=index===position,goal=index===board.goal;
        return '<button data-climb-cell="'+index+'" data-hold="'+hold+'" class="'+(hold ? 'hold ' : '')+(visited.has(index) ? 'visited ' : '')+(current ? 'current' : '')+'" '+
          (!canClimb(position,index,board.holds,board.size) ? 'disabled' : '')+' aria-label="'+(goal ? 'Lá cờ' : current ? 'Vị trí hiện tại' : 'Mấu bám '+(index+1))+'">'+(current ? '●' : goal ? '⚑' : hold ? '◆' : '')+'</button>';
      }).join('')+'</div><p id="play-feedback" class="park-status" role="status">Đã leo '+moves+' bước. Đích là lá cờ ở hàng trên cùng.</p>',event=>{
        const button=event.target.closest('[data-climb-cell]');if(!button)return;
        const next=Number(button.dataset.climbCell);if(!canClimb(position,next,board.holds,board.size))return;
        position=next;visited.add(next);moves++;
        if(next===board.goal)return this.complete(station);draw();
      });
    draw();
  }
  seesaw(station) {
    const settings=this.settings.seesaw;let round=0,weight=1,distance=1,feedback='';
    const draw=()=>{
      const target=settings.targets[round],tilt=Math.max(-20,Math.min(20,(target.weight*target.distance-weight*distance)*3));
      this.paint(station,'Thử thách cân bằng',
        '<p>Vòng '+(round+1)+' / '+settings.targets.length+'. Hai bên cân bằng khi khối lượng × khoảng cách bằng nhau.</p>'+
        '<div class="park-seesaw"><div class="park-seesaw-beam" style="transform:rotate('+tilt+'deg)"><span style="left:'+(50-distance*12)+'%">'+weight+' kg</span><span style="left:'+(50+target.distance*12)+'%">'+target.weight+' kg</span></div><i></i></div>'+
        '<p class="park-equation">Bên bạn '+weight+' × '+distance+' = '+(weight*distance)+'<br>Bên phải '+target.weight+' × '+target.distance+' = '+(target.weight*target.distance)+'</p>'+
        '<h3>Khối lượng bên trái</h3><div class="park-choice-row">'+settings.weights.map(v=>'<button data-seesaw-weight="'+v+'" aria-pressed="'+(v===weight)+'">'+v+' kg</button>').join('')+'</div>'+
        '<h3>Khoảng cách tới điểm tựa</h3><div class="park-choice-row">'+settings.distances.map(v=>'<button data-seesaw-distance="'+v+'" aria-pressed="'+(v===distance)+'">Vạch '+v+'</button>').join('')+'</div>'+
        '<p id="play-feedback" class="park-status" role="status">'+parkEscape(feedback || 'Chọn khối lượng và vị trí bên trái.')+'</p><button class="primary park-start" data-seesaw-check>Thử cân bằng</button>',event=>{
          const w=event.target.closest('[data-seesaw-weight]'),d=event.target.closest('[data-seesaw-distance]');
          if(w){weight=Number(w.dataset.seesawWeight);feedback='';draw();}
          if(d){distance=Number(d.dataset.seesawDistance);feedback='';draw();}
          if(event.target.closest('[data-seesaw-check]')) {
            if(!seesawBalanced(weight,distance,target)){feedback='Chưa cân bằng. Thử đổi khối lượng hoặc vị trí nhé.';draw();return;}
            round++;if(round===settings.targets.length)return this.complete(station);
            weight=1;distance=1;feedback='Cân bằng rồi! Tiếp tục vòng tiếp theo.';draw();
          }
        });
    };
    draw();
  }
  roundabout(station) {
    const settings=this.settings.roundabout;let round=0,started=performance.now();
    const draw=()=>{
      const target=settings.targets[round];started=performance.now();
      this.paint(station,'Vòng quay sắc màu',
        '<p>Vòng '+(round+1)+' / '+settings.targets.length+'. Dừng kim trong vùng xanh để qua vòng.</p>'+
        '<div class="park-spinner" style="--target-start:'+((target-settings.tolerance)*360)+'deg;--target-end:'+((target+settings.tolerance)*360)+'deg"><div class="park-spinner-needle" data-spin-needle></div><span>●</span></div>'+
        '<p id="play-feedback" class="park-status" role="status">Quan sát kim rồi nhấn Dừng vòng quay.</p>'+
        '<button class="primary park-start" data-spin-stop>Dừng vòng quay</button>',event=>{
          if(!event.target.closest('[data-spin-stop]'))return;
          if(!inRotationTarget(rotationAt(performance.now()-started,settings.periodMs),settings.targets[round],settings.tolerance)) {
            document.getElementById('play-feedback').textContent='Chưa vào vùng xanh. Thử lại nhé!';return;
          }
          round++;if(round===settings.targets.length)return this.complete(station);draw();
        });
    };
    draw();
    this.animate(now=>{const needle=document.querySelector('[data-spin-needle]');if(needle)needle.style.transform='rotate('+(rotationAt(now-started,settings.periodMs)*360)+'deg)';});
  }
}
