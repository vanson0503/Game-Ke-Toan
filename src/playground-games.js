export const playgroundPrompts={
  slide:'Canh lúc nhân vật chạm cuối cầu trượt.',
  swing:'Canh nhịp xích đu ở điểm cao nhất.',
  sandbox:'Dừng đúng vạch để đặt khuôn cát.',
  climbing:'Canh nhịp chuyển tay lên bậc tiếp theo.',
  seesaw:'Canh lúc bập bênh cân bằng.',
  roundabout:'Dừng vòng quay khi mũi tên vào vùng sáng.'
};

export function playheadAt(elapsed) {
  const phase=((elapsed%1600)+1600)%1600/800;
  return phase<=1 ? phase : 2-phase;
}

export function playTarget(round) {return [.68,.36,.76][round] ?? .68;}
export function inPlayTarget(position,round) {return Math.abs(position-playTarget(round))<=.12;}

export class PlaygroundGames {
  constructor(ui) {this.ui=ui;this.frame=null;}
  stop() {if(this.frame!==null)cancelAnimationFrame(this.frame);this.frame=null;}
  start(station) {
    this.stop();
    let round=0,started=performance.now(),position=0;
    const render=()=>{
      const target=playTarget(round);
      this.ui.show(station.title,'SÂN VUI CHƠI',
        '<p>'+playgroundPrompts[station.id]+'</p><p>Nhấn nút khi dấu chạy nằm trong vùng màu xanh. Hoàn thành 3 lượt để nhận năng lượng.</p>'+
        '<div class="play-meter" aria-label="Thanh canh nhịp"><i class="play-target" style="left:'+(target-.12)*100+'%"></i><b class="play-head"></b></div>'+
        '<p id="play-feedback" role="status">Lượt '+(round+1)+' / 3</p>'+
        '<div class="actions"><button class="primary" data-play-hit>Dừng lại</button><button data-play-exit>Rời khu chơi</button></div>',e=>{
          if(e.target.closest('[data-play-exit]')){this.stop();return this.ui.close();}
          if(!e.target.closest('[data-play-hit]'))return;
          position=playheadAt(performance.now()-started);
          if(!inPlayTarget(position,round)) {
            document.getElementById('play-feedback').textContent='Chưa trúng, thử lại lượt '+(round+1)+'.';return;
          }
          round++;
          if(round===3){this.stop();this.ui.complete(station);return;}
          render();
        });
      document.querySelector('[data-play-hit]')?.focus({preventScroll:true});
    };
    const tick=now=>{
      position=playheadAt(now-started);
      const head=document.querySelector('.play-head');
      if(!head){this.stop();return;}
      head.style.left=position*100+'%';this.frame=requestAnimationFrame(tick);
    };
    render();this.frame=requestAnimationFrame(tick);
  }
}
