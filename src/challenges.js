import { invoiceLabels, shuffle, drawCard } from './gameplay.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => Number(n || 0).toLocaleString('vi-VN')+' đ';

export class OfficeChallenges {
  constructor(config,data,profile,ui) {
    this.config=config; this.data=data; this.profile=profile; this.ui=ui;
  }
  start(kind) {
    if (this.profile.penalty) return this.ui.penalty();
    if (kind==='invoice') return this.invoice();
    if (kind==='journal') return this.journal();
    if (kind==='survival') return this.survival();
  }
  timed(onExpire) {
    if (!this.profile.timed) return;
    const seconds=this.config.game.challengeSeconds+(this.profile.owned.includes('coffee') ? 15 : 0);
    this.ui.countdown(seconds,onExpire);
  }
  invoice() {
    const card=drawCard(this.profile,'invoice',this.data.invoices);
    const fields=[['Bên bán',card.seller],['MST bên bán',card.sellerMst],['Bên mua',card.buyer],
      ['MST bên mua',card.buyerMst],['Ngày lập',card.date],['Ngày ký',card.sigDate],
      ['Chữ ký',card.sigValid ? 'Đã xác thực' : 'Không xác thực'],['Thanh toán',card.payment]];
    const rows=card.items.map(i=>'<tr><td>'+esc(i.name)+'</td><td>'+esc(i.qty)+'</td><td>'+money(i.price)+'</td><td>'+money(i.total)+'</td></tr>').join('');
    const options=shuffle(Object.entries(invoiceLabels)).map(([key,label])=>'<button data-choice="'+key+'">'+esc(label)+'</button>').join('');
    const html='<p>Đối chiếu chứng từ và chọn kết luận phù hợp với dữ liệu mô phỏng.</p>'+
      '<div class="field-grid">'+fields.map(([k,v])=>'<div><small>'+esc(k)+'</small>'+esc(v)+'</div>').join('')+'</div>'+
      '<details class="box"><summary>Hồ sơ đối chiếu trong game</summary><p>'+esc(this.config.game.companyName)+
      ' · MST '+esc(this.config.game.companyMst)+'</p><p>Danh sách cảnh báo: '+this.data.blacklistMsts.map(x=>esc(x.name)+' ('+esc(x.mst)+')').join('; ')+'</p></details>'+
      '<table class="data-table"><thead><tr><th>Hàng hóa</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>'+rows+
      '</tbody></table><p>Tạm tính '+money(card.subtotal)+' · Thuế '+esc(card.vatRate)+'%: '+money(card.vat)+'<br><strong>Tổng thanh toán '+money(card.total)+'</strong></p>'+
      '<div class="options">'+options+'</div><div class="actions">'+
      (this.profile.owned.includes('magnifier') ? '<button data-hint>🔎 Gợi ý</button>' : '')+'</div><p id="hint" class="muted"></p><p id="clock" class="timer"></p>';
    let done=false;
    const finish=(choice)=>{ if(done)return; done=true;
      const answer=card.valid ? 'valid' : card.errorType;
      this.ui.finish({kind:'invoice',correct:choice===answer,detail:answer,lesson:card.explain,
        answer:invoiceLabels[answer] || 'Xem phần giải thích',submitted:choice ? invoiceLabels[choice] : 'Hết giờ'}); };
    this.ui.show('Soi hóa đơn GTGT','PHÒNG HÓA ĐƠN',html,e=>{
      const b=e.target.closest('button'); if(!b)return;
      if(b.hasAttribute('data-choice')) finish(b.dataset.choice);
      if(b.hasAttribute('data-hint')) {
        const hints={math:'Hãy nhân số lượng với đơn giá và cộng lại.',mst:'Đối chiếu thông tin nhận diện hai bên.',
          signature:'Kiểm tra trạng thái chữ ký và ngày ký.',personal:'Xem mục đích sử dụng hàng hóa.',
          blacklist:'Đối chiếu bên bán với danh sách cảnh báo của game.',cash20:'Xem phương thức thanh toán theo quy tắc mô phỏng.',
          valid:'Kiểm tra lần lượt thông tin, chữ ký và phép tính.'};
        this.ui.byId('hint').textContent=hints[card.errorType || 'valid'] || 'Rà soát từng trường thông tin.';
        b.disabled=true;
      }
    });
    this.timed(()=>finish(null));
  }
  journal() {
    const card=drawCard(this.profile,'journal',this.data.journalQuestions);
    const codes=[...new Set([...card.debit,...card.credit,...card.distractors])];
    const accounts=this.data.accountsDb, selected={debit:new Set(),credit:new Set()};
    const picker=side=>shuffle(codes).map(code=>'<button data-side="'+side+'" data-code="'+esc(code)+'">'+esc(code)+' · '+esc(accounts[code]?.name || '')+'</button>').join('');
    const html='<div class="box"><strong>Nghiệp vụ · '+esc(card.level)+'</strong><p>'+esc(card.q)+'</p></div>'+
      '<p>Chọn tất cả tài khoản cần ghi ở mỗi bên, sau đó xác nhận.</p><div class="account-picker">'+
      '<section><strong>Nợ</strong><div class="options">'+picker('debit')+'</div></section>'+
      '<section><strong>Có</strong><div class="options">'+picker('credit')+'</div></section></div>'+
      '<div class="actions"><button class="primary" data-submit>Chốt định khoản</button></div><p id="clock" class="timer"></p>';
    let done=false;
    const finish=timeout=>{
      if(done)return; done=true;
      const same=(set,arr)=>set.size===arr.length && arr.every(c=>set.has(c));
      const correct=!timeout && same(selected.debit,card.debit) && same(selected.credit,card.credit);
      this.ui.finish({kind:'journal',correct,detail:null,lesson:card.explain,
        answer:'Nợ '+card.debit.join(', ')+' · Có '+card.credit.join(', '),submitted:timeout ? 'Hết giờ' : 'Đã chốt bút toán'});
    };
    this.ui.show('Định khoản nghiệp vụ','KẾ TOÁN TỔNG HỢP',html,e=>{
      const b=e.target.closest('button'); if(!b)return;
      if(b.hasAttribute('data-code')) {
        const set=selected[b.dataset.side], code=b.dataset.code;
        if(set.has(code))set.delete(code);else set.add(code);
        b.classList.toggle('selected',set.has(code));
      }
      if(b.hasAttribute('data-submit') && selected.debit.size && selected.credit.size) finish(false);
    });
    this.timed(()=>finish(true));
  }
  survival() {
    const card=drawCard(this.profile,'survival',[...this.data.survivalEvents,...this.config.events]);
    const score=c=>{const e=c.effects; return (e.tax||0)*3+(e.boss||0)+(e.cash||0)*.5+(e.sanity||0)*.2;};
    const best=card.choices.reduce((a,b)=>score(a)>=score(b) ? a : b);
    const choices=shuffle(card.choices);
    const html='<div class="box"><strong>'+esc(card.actor)+'</strong><p>'+esc(card.desc)+'</p></div>'+
      '<p>Quyết định của bạn sẽ ảnh hưởng đến quỹ, uy tín và năng lượng.</p><div class="options">'+
      choices.map((c,i)=>'<button data-choice="'+i+'">'+esc(c.text)+'</button>').join('')+'</div>';
    let done=false;
    this.ui.show(card.title,'SỰ KIỆN VĂN PHÒNG',html,e=>{
      const b=e.target.closest('[data-choice]'); if(!b || done)return;
      done=true; const c=choices[Number(b.dataset.choice)];
      this.ui.finish({kind:'survival',correct:c===best,detail:c.effects,lesson:c.lesson,
        answer:'Phương án cân bằng chỉ số tốt nhất: '+best.text,submitted:c.text});
    });
  }
  penalty() {
    const p=this.profile.penalty;
    if(!p)return this.ui.menu('quests');
    const rule=this.config.penalties.levels[String(p.level)];
    const intro='<div class="notice">'+esc(p.line)+'</div><p>Án KPI chỉ là cơ chế hài hước trong game. Bạn có thể tiếp tục sau khi hoàn thành phần ôn.</p>';
    if(p.remaining===0) {
      this.ui.show(rule.name,'HỘI ĐỒNG KPI',intro+'<button class="primary" data-done>Nhận nhắc nhở</button>',e=>{
        if(e.target.closest('[data-done]')) {this.profile.penalty=null;this.ui.save();this.ui.close();}
      });
      return;
    }
    const index=(p.total-p.remaining+this.profile.turn)%this.config.penalties.review.length;
    const q=this.config.penalties.review[index], choices=shuffle(q.options.map((text,i)=>({text,i})));
    const html=intro+'<p>Lượt ôn còn lại '+p.remaining+' / '+p.total+'</p><div class="progress"><b style="width:'+((p.total-p.remaining)/p.total*100)+'%"></b></div>'+
      '<h3>'+esc(q.q)+'</h3><div class="options">'+choices.map((c,i)=>'<button data-choice="'+i+'">'+esc(c.text)+'</button>').join('')+
      '</div><p id="review-feedback"></p>';
    let finished=false;
    this.ui.show(rule.name,'LAO ĐỘNG & ÔN TẬP',html,e=>{
      const b=e.target.closest('[data-choice]'); if(!b || finished)return;
      const choice=choices[Number(b.dataset.choice)];
      if(choice.i!==q.answer) {this.ui.byId('review-feedback').textContent='Chưa đúng. '+q.why;return;}
      finished=true; p.remaining--; this.ui.save();
      this.ui.show('Đã hoàn thành một lượt','HỘI ĐỒNG KPI','<div class="box">'+esc(q.why)+'</div>'+
        '<p>'+(p.remaining ? 'Còn '+p.remaining+' lượt ôn.' : 'Cửa phòng KPI đã mở. Bạn được trở lại công việc!')+'</p><button class="primary" data-next>Tiếp tục</button>',ev=>{
          if(!ev.target.closest('[data-next]'))return;
          if(!p.remaining){this.profile.penalty=null;this.ui.save();this.ui.close();}
          else this.penalty();
        });
    });
  }
}
