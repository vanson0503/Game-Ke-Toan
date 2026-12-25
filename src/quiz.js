import { shuffle } from './gameplay.js';

export const quizTypes={all:'Tất cả',theory:'Lý thuyết và bài tính',scenario:'Tình huống'};
export const quizLevels={all:'Tất cả',easy:'Dễ',medium:'Trung bình',hard:'Khó'};

export function quizPool(questions,{type='all',level='all'}={}) {
  return questions.filter(q=>(type==='all' || q.type===type) && (level==='all' || q.level===level));
}

export function pickQuiz(questions,filter,seen=[],random=Math.random) {
  const pool=quizPool(questions,filter);
  if(!pool.length)return null;
  let history=new Set(seen), available=pool.filter(q=>!history.has(q.id));
  if(!available.length) {
    for(const q of pool)history.delete(q.id);
    available=pool;
  }
  const question=available[Math.min(available.length-1,Math.floor(random()*available.length))];
  history.add(question.id);
  return {question,seen:[...history]};
}

export class OfficeQuiz {
  constructor(bank,getProfile,ui) {
    this.bank=bank;this.getProfile=getProfile;this.ui=ui;
    this.filter={type:'all',level:'all'};
  }
  start(filter=this.filter) {
    const profile=this.getProfile();
    if(profile.penalty)return this.ui.penalty();
    this.filter=filter;
    const pick=pickQuiz(this.bank.questions,filter,profile.quizSeen || []);
    if(!pick)return;
    const q=pick.question;
    const choices=shuffle(q.options.map((text,index)=>({text,index})));
    const html='<div class="box"><small>'+q.id+' · '+quizTypes[q.type]+' · '+quizLevels[q.level]+
      '</small><h3 id="quiz-question"></h3></div><div class="options">'+
      choices.map((_,i)=>'<button data-quiz-choice="'+i+'"></button>').join('')+
      '</div><p id="clock" class="timer"></p>';
    let done=false;
    const finish=index=>{
      if(done)return;
      done=true;profile.quizSeen=pick.seen;
      const chosen=index===null ? null : choices[index];
      this.ui.finish({kind:'quiz',correct:chosen?.index===q.answer,detail:null,
        lesson:q.explanation+' · Nguồn tham khảo: '+this.bank.sources[q.source].title,
        answer:q.options[q.answer],submitted:chosen?.text || 'Hết giờ'});
    };
    this.ui.show('Luyện tập kế toán','NGÂN HÀNG 1.000 CÂU',html,e=>{
      const b=e.target.closest('[data-quiz-choice]');
      if(b)finish(Number(b.dataset.quizChoice));
    });
    this.ui.byId('quiz-question').textContent=q.question;
    choices.forEach((c,i)=>{document.querySelector('[data-quiz-choice="'+i+'"]').textContent=c.text;});
    if(profile.timed)this.ui.countdown(45+(profile.owned.includes('coffee') ? 15 : 0),()=>finish(null));
  }
}
