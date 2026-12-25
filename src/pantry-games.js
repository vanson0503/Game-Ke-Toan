import { shuffle } from './gameplay.js';
import { boardWinner, chooseBoardMove } from './leisure.js';

export const memorySymbols=['☕','🍋','🍩','🍵','🍪','🍓'];
export const sequenceSymbols=['●','▲','■','◆'];
export const handChoices=['✊','✋','✌️'];

export function makeMemoryDeck(random=Math.random) {
  return shuffle([...memorySymbols,...memorySymbols],random);
}
export function slideNeighbors(index) {
  const row=Math.floor(index/3),col=index%3;
  return [row>0 ? index-3 : -1,row<2 ? index+3 : -1,
    col>0 ? index-1 : -1,col<2 ? index+1 : -1].filter(i=>i>=0);
}
export function slideMove(board,index) {
  const blank=board.indexOf(0);
  if(!slideNeighbors(blank).includes(index))return false;
  [board[index],board[blank]]=[board[blank],board[index]];return true;
}
export function slideSolved(board) {
  return board.every((v,i)=>v===(i+1)%9);
}
export function makeSlideBoard(random=Math.random) {
  const board=[1,2,3,4,5,6,7,8,0];let previous=-1;
  for(let i=0;i<60;i++) {
    const blank=board.indexOf(0),moves=slideNeighbors(blank).filter(n=>n!==previous);
    slideMove(board,moves[Math.floor(random()*moves.length)]);previous=blank;
  }
  if(slideSolved(board))slideMove(board,7);
  return board;
}
export function handResult(player,opponent) {
  if(player===opponent)return 'draw';
  return (player-opponent+3)%3===1 ? 'player' : 'opponent';
}
export function makeSequence(length,random=Math.random) {
  return Array.from({length},()=>Math.floor(random()*sequenceSymbols.length));
}
const safe=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export class PantryGames {
  constructor(settings,ui,random=Math.random) {
    this.settings=settings;this.ui=ui;this.random=random;this.timer=null;this.session=0;
  }
  stop() {
    clearTimeout(this.timer);this.timer=null;this.session++;
  }
  later(fn,delay) {
    const session=this.session;
    this.timer=setTimeout(()=>{if(this.session===session){this.timer=null;fn();}},delay);
  }
  paint(title,body,handler,focus='') {
    const active=document.activeElement;
    const attr=active?.getAttributeNames().find(name=>name.startsWith('data-'));
    const value=attr ? active.getAttribute(attr) : null;
    this.ui.show(title,'GIẢI TRÍ · PANTRY',body,e=>{
      if(e.target.closest('[data-pantry-back]'))return this.menu();
      if(e.target.closest('[data-pantry-exit]')){this.stop();return this.ui.close();}
      handler?.(e);
    });
    if(!focus && attr)focus='['+attr+'="'+CSS.escape(value)+'"]';
    if(focus) {
      const target=document.querySelector(focus);
      (target && !target.disabled ? target : document.querySelector('#modal-body button:not(:disabled)'))?.focus({preventScroll:true});
    }
  }
  footer(replay=true) {
    return '<div class="actions pantry-actions">'+
      (replay ? '<button data-pantry-replay>Chơi lại</button>' : '')+
      '<button data-pantry-back>Danh sách trò chơi</button><button data-pantry-exit>Rời bàn</button></div>';
  }
  menu() {
    this.stop();
    const body='<p>Chọn một trò chơi tại bàn giải trí. Hoàn thành một ván nhận tối đa '+
      this.settings.gameRewardEnergy+' năng lượng, một lần mỗi ngày dùng chung cho mọi trò.</p>'+
      '<div class="pantry-game-list">'+this.settings.games.map(g=>
        '<button class="pantry-game-card" data-pantry-game="'+safe(g.id)+'"><b>'+safe(g.icon)+
        '</b><span><strong>'+safe(g.name)+'</strong><small>'+safe(g.description)+'</small></span></button>').join('')+
      '</div><div class="actions"><button data-pantry-exit>Rời bàn</button></div>';
    this.paint('Bàn giải trí',body,e=>{
      const b=e.target.closest('[data-pantry-game]');if(b)this.start(b.dataset.pantryGame);
    });
  }
  start(id) {
    this.stop();
    if(id==='tic')return this.tic();
    if(id==='memory')return this.memory();
    if(id==='slide')return this.slide();
    if(id==='rps')return this.rps();
    if(id==='sequence')return this.sequence();
  }
  tic() {
    const board=Array(9).fill('');let outcome=null;
    const draw=()=>{
      const text=outcome==='X' ? 'Bạn thắng!' : outcome==='O' ? 'Đồng nghiệp thắng.' :
        outcome==='draw' ? 'Hòa nhau!' : 'Bạn cầm X. Đồng nghiệp cầm O.';
      const body='<p>'+text+'</p><div class="leisure-board">'+board.map((v,i)=>
        '<button data-cell="'+i+'" aria-label="Ô '+(i+1)+(v ? ' '+v : '')+'" '+(v || outcome ? 'disabled' : '')+'>'+v+'</button>').join('')+
        '</div>'+this.footer();
      this.paint('Cờ ba ô',body,e=>{
        if(e.target.closest('[data-pantry-replay]'))return this.start('tic');
        const b=e.target.closest('[data-cell]');if(!b || outcome)return;
        const i=Number(b.dataset.cell);if(board[i])return;
        board[i]='X';outcome=boardWinner(board);
        if(!outcome){const move=chooseBoardMove(board,this.random);if(move>=0)board[move]='O';outcome=boardWinner(board);}
        if(outcome)this.ui.reward();
        draw();
      });
    };draw();
  }
  memory() {
    const deck=makeMemoryDeck(this.random),matched=new Set();
    let flipped=[],locked=false,turns=0;
    const draw=()=>{
      const body='<p>Ghép đủ 6 cặp. Lượt lật đôi · '+turns+' · Đã ghép '+matched.size/2+'/6</p>'+
        (matched.size===deck.length ? '<p class="pantry-result">Đã ghép hết các cặp!</p>' : '')+
        '<div class="pantry-memory">'+deck.map((v,i)=>{
          const open=matched.has(i) || flipped.includes(i);
          return '<button class="'+(matched.has(i) ? 'matched' : open ? 'revealed' : '')+
            '" data-card="'+i+'" aria-label="Thẻ '+(i+1)+(open ? ' '+v : '')+'" '+
            (matched.has(i) || open || locked ? 'disabled' : '')+'>'+(open ? v : '?')+'</button>';
        }).join('')+'</div>'+this.footer();
      this.paint('Lật thẻ tìm đôi',body,e=>{
        if(e.target.closest('[data-pantry-replay]'))return this.start('memory');
        const b=e.target.closest('[data-card]');if(!b || locked)return;
        const i=Number(b.dataset.card);if(matched.has(i) || flipped.includes(i))return;
        flipped.push(i);
        if(flipped.length===2) {
          turns++;const [a,c]=flipped;
          if(deck[a]===deck[c]) {
            matched.add(a);matched.add(c);flipped=[];
            if(matched.size===deck.length)this.ui.reward();
          } else {
            locked=true;this.later(()=>{flipped=[];locked=false;draw();},850);
          }
        }
        draw();
      });
    };draw();
  }
  slide() {
    const board=makeSlideBoard(this.random);let moves=0;
    const draw=()=>{
      const solved=slideSolved(board);
      const body='<p>Trượt ô cạnh ô trống để xếp 1–8 theo thứ tự. Số bước · '+moves+'</p>'+
        (solved ? '<p class="pantry-result">Xếp đúng rồi!</p>' : '')+
        '<div class="leisure-board pantry-slide">'+board.map((v,i)=>
          '<button data-slide="'+i+'" aria-label="'+(v ? 'Ô '+v : 'Ô trống')+'" '+
          (!v || solved || !slideNeighbors(board.indexOf(0)).includes(i) ? 'disabled' : '')+' class="'+(!v ? 'blank' : '')+'">'+(v || '')+'</button>').join('')+
        '</div>'+this.footer();
      this.paint('Xếp số',body,e=>{
        if(e.target.closest('[data-pantry-replay]'))return this.start('slide');
        const b=e.target.closest('[data-slide]');if(!b || solved)return;
        if(slideMove(board,Number(b.dataset.slide))) {
          moves++;if(slideSolved(board))this.ui.reward();draw();
        }
      });
    };draw();
  }
  rps() {
    let player=0,opponent=0,last='',finished=false;
    const draw=()=>{
      const body='<p>Thắng 3 hiệp trước sẽ thắng ván. Hòa không tính điểm.</p>'+
        '<div class="pantry-score"><span>Bạn <b>'+player+'</b></span><span>Đồng nghiệp <b>'+opponent+'</b></span></div>'+
        '<p class="pantry-result" aria-live="polite">'+(last || 'Chọn tay của bạn để bắt đầu.')+'</p>'+
        '<div class="pantry-hands">'+handChoices.map((v,i)=>
          '<button data-hand="'+i+'" '+(finished ? 'disabled' : '')+'>'+v+' '+['Búa','Bao','Kéo'][i]+'</button>').join('')+
        '</div>'+this.footer();
      this.paint('Oẳn tù tì',body,e=>{
        if(e.target.closest('[data-pantry-replay]'))return this.start('rps');
        const b=e.target.closest('[data-hand]');if(!b || finished)return;
        const p=Number(b.dataset.hand),o=Math.floor(this.random()*3),result=handResult(p,o);
        if(result==='player')player++;if(result==='opponent')opponent++;
        last='Bạn '+handChoices[p]+' · Đồng nghiệp '+handChoices[o]+' · '+
          (result==='draw' ? 'Hòa hiệp' : result==='player' ? 'Thắng hiệp' : 'Thua hiệp');
        finished=player===3 || opponent===3;
        if(finished){last+=' · '+(player===3 ? 'Bạn thắng ván!' : 'Đồng nghiệp thắng ván.');this.ui.reward();}
        draw();
      });
    };draw();
  }
  sequence() {
    let round=0,sequence=[],index=0,revealing=false,finished=false,message='';
    const draw=()=>{
      const body='<p>Ghi nhớ chuỗi rồi chọn ký hiệu theo đúng thứ tự. Có thể xem lại bất cứ lúc nào.</p>'+
        '<div class="pantry-score"><span>Vòng <b>'+Math.min(round+1,3)+'/3</b></span>'+
        '<span>Đã nhập <b>'+index+'/'+sequence.length+'</b></span></div>'+
        '<div class="pantry-sequence" aria-live="polite">'+(revealing ? sequence.map(i=>sequenceSymbols[i]).join('  ') :
          finished ? 'Hoàn thành cả 3 vòng!' : message || 'Nhập chuỗi đã nhớ')+'</div>'+
        '<div class="pantry-hands">'+sequenceSymbols.map((v,i)=>
          '<button data-symbol="'+i+'" aria-label="Ký hiệu '+v+'" '+(revealing || finished ? 'disabled' : '')+'>'+v+'</button>').join('')+
        '</div><div class="actions"><button data-sequence-reveal '+(revealing || finished ? 'disabled' : '')+'>Xem lại chuỗi</button></div>'+
        this.footer();
      this.paint('Nhớ chuỗi',body,e=>{
        if(e.target.closest('[data-pantry-replay]'))return this.start('sequence');
        if(e.target.closest('[data-sequence-reveal]') && !revealing && !finished)return reveal();
        const b=e.target.closest('[data-symbol]');if(!b || revealing || finished)return;
        if(Number(b.dataset.symbol)!==sequence[index]) {
          index=0;message='Chưa đúng. Hãy thử lại vòng này.';return draw();
        }
        index++;message='Đúng rồi, tiếp tục!';
        if(index===sequence.length) {
          round++;
          if(round===3){finished=true;this.ui.reward();return draw();}
          return nextRound();
        }
        draw();
      });
    };
    const reveal=()=>{
      revealing=true;draw();
      this.later(()=>{revealing=false;message='';draw();},Math.max(2500,sequence.length*650));
    };
    const nextRound=()=>{
      sequence=makeSequence(3+round,this.random);index=0;message='';reveal();
    };
    nextRound();
  }
}
