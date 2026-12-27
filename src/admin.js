(() => {
  const $=id=>document.getElementById(id);
  let data=JSON.parse($('snapshot').textContent),live=!!data,editing=null,selectedPlayer=null,selectedAccount=null,accountBusy=false;
  const preferencesKey='admin-view:'+location.pathname;
  let preferences={};
  try {preferences=JSON.parse(sessionStorage.getItem(preferencesKey) || '{}');}catch {}
  const searchText=v=>String(v || '').toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
  const preferenceFields=['player-search','player-status','filter','event-type','log-search'];
  for(const id of preferenceFields)if(id!=='filter' && typeof preferences[id]==='string')$(id).value=preferences[id];
  function rememberView() {
    preferences=Object.fromEntries(preferenceFields.map(id=>[id,$(id).value]));
    try {sessionStorage.setItem(preferencesKey,JSON.stringify(preferences));}catch {}
  }
  function downloadJson(value,name) {
    const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const date=v=>v && Number.isFinite(Date.parse(v)) ? new Date(v).toLocaleString('vi-VN') : '—';
  const kinds={join:'Vào phòng',leave:'Rời phòng',chat:'Chat',progress:'Cập nhật XP',result:'Kết quả nghiệp vụ','admin-edit':'Quản trị chỉnh sửa',
    'account-lock':'Khóa tài khoản','account-unlock':'Mở khóa tài khoản','password-reset':'Cấp lại mật khẩu',
    'developer-access':'Quyền nhà phát triển'};
  const cell=(row,value)=>{const td=document.createElement('td');td.textContent=String(value ?? '');row.append(td);return td;};
  function filteredLogs() {
    const selected=$('filter').value,type=$('event-type').value,query=searchText($('log-search').value);
    return [...(data?.activity || [])].reverse().filter(event=>(!selected || event.playerId===selected) &&
      (!type || event.type===type) && (!query || searchText([event.name,event.text,event.xp,event.lesson].join(' ')).includes(query)));
  }
  function logs() {
    const rows=filteredLogs();$('logs').replaceChildren();$('log-count').textContent=rows.length+' hoạt động';
    $('export-logs').disabled=!rows.length;
    for(const event of rows) {
      const row=document.createElement('tr');cell(row,date(event.at));cell(row,event.name);
      cell(row,kinds[event.type] || event.type);
      const detail=event.text ?? (event.type==='result' ? (event.correct ? 'Đúng · ' : 'Sai · ')+event.lesson :
        event.xp!==undefined ? event.xp+' XP' : '');
      cell(row,[detail,event.actor ? 'Quản trị viên: '+event.actor : ''].filter(Boolean).join(' · '));
      $('logs').append(row);
    }
  }
  function showDetail(p) {
    selectedPlayer=p.id;const fields=$('detail-fields');fields.replaceChildren();
    for(const [label,value] of [['Tên',p.name],['Mã lượt',p.id],['XP',p.progress?.xp || 0],
      ['Ngày làm việc',p.progress?.day ?? '—'],['Hóa đơn đúng',p.progress?.invoiceCorrect || 0],
      ['Định khoản đúng',p.progress?.journalCorrect || 0],['Cập nhật',date(p.updatedAt)]]) {
      const term=document.createElement('dt'),description=document.createElement('dd');
      term.textContent=label;description.textContent=String(value);fields.append(term,description);
    }
    $('detail').hidden=false;
  }
  function renderPlayers() {
    const players=data?.players || [],ids=new Set(data?.online?.playerIds || []);
    const query=searchText($('player-search').value),status=$('player-status').value;
    const visible=players.filter(p=>(!query || searchText(p.name+' '+p.id).includes(query)) &&
      (!status || (status==='online')===ids.has(p.id)));
    $('players').replaceChildren();$('player-count').textContent=visible.length+' / '+players.length+' lượt';
    for(const p of visible) {
      const row=document.createElement('tr');cell(row,p.name);cell(row,ids.has(p.id) ? 'Đang chơi' : 'Ngoại tuyến');
      cell(row,p.progress?.xp || 0);cell(row,date(p.updatedAt));const action=cell(row,'');
      const detail=document.createElement('button');detail.textContent='Chi tiết';detail.onclick=()=>showDetail(p);action.append(detail);
      if(!live || window.ADMIN_ONLINE){const b=document.createElement('button');b.textContent='Sửa';b.onclick=()=>{
        editing=p.id;$('edit-name').value=p.name;$('edit-xp').value=p.progress?.xp || 0;$('editor').hidden=false;
      };action.append(b);}
      $('players').append(row);
    }
  }
  function renderAccounts() {
    if(!window.ADMIN_ONLINE)return;
    const accounts=data?.accounts || [],online=new Set(data?.onlineAccounts || []),query=searchText($('account-search').value);
    const visible=accounts.filter(account=>!query || searchText(account.username+' '+account.displayName).includes(query));
    $('accounts').replaceChildren();$('account-count').textContent=visible.length+' / '+accounts.length+' tài khoản';
    for(const account of visible) {
      const row=document.createElement('tr');row.dataset.accountId=account.id;
      cell(row,account.username);cell(row,account.displayName);
      cell(row,account.locked ? 'Đã khóa' : online.has(account.id) ? 'Đang chơi' : 'Ngoại tuyến');
      cell(row,account.developer ? 'Nhà phát triển' : 'Người chơi');
      const action=cell(row,''),reset=document.createElement('button'),lock=document.createElement('button'),developer=document.createElement('button');
      developer.type='button';developer.textContent=account.developer ? 'Thu hồi quyền' : 'Cấp quyền nhà phát triển';
      developer.onclick=async()=>{
        developer.disabled=true;
        try {
          const response=await fetch('/api/admin/accounts/'+encodeURIComponent(account.id)+'/developer',{
            method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({developer:!account.developer})});
          const result=await response.json();if(!response.ok)throw Error(result.error || 'Không thể đổi quyền.');
          account.developer=!account.developer;$('message').textContent=(account.developer ? 'Đã cấp' : 'Đã thu hồi')+
            ' quyền nhà phát triển cho '+account.username+'.';renderAccounts();
        } catch(error){$('message').textContent=error.message;developer.disabled=false;}
      };
      reset.type='button';reset.textContent='Cấp lại mật khẩu';reset.dataset.action='password';
      reset.onclick=()=>{selectedAccount=account; $('password-form').reset();$('password-error').textContent='';
        $('password-account').textContent='Tài khoản '+account.username;$('password-dialog').showModal();};
      lock.type='button';lock.textContent=account.locked ? 'Mở khóa' : 'Khóa';lock.dataset.action='lock';
      lock.onclick=async()=>{
        const locked=!account.locked;
        if(!confirm((locked ? 'Khóa' : 'Mở khóa')+' tài khoản '+account.username+'?'))return;
        accountBusy=true;lock.disabled=true;
        try {
          const response=await fetch('/api/admin/accounts/'+encodeURIComponent(account.id)+'/lock',{
            method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({locked})});
          const result=await response.json();if(!response.ok)throw Error(result.error || 'Không thể cập nhật tài khoản.');
          account.locked=locked;if(locked)data.onlineAccounts=(data.onlineAccounts || []).filter(id=>id!==account.id);
          $('message').textContent=(locked ? 'Đã khóa ' : 'Đã mở khóa ')+account.username+'.';renderAccounts();
        } catch(error){$('message').textContent=error.message;lock.disabled=false;}
        finally {accountBusy=false;}
      };
      action.append(developer,reset,lock);$('accounts').append(row);
    }
  }
  function render() {
    const players=data?.players || [];
    $('online').textContent=data ? String(data.online?.count ?? 0) : '—';
    $('total').textContent=data ? String(players.length) : '—';$('updated').textContent=date(data?.online?.at);
    const filter=$('filter').value || preferences.filter || '';
    $('filter').replaceChildren(new Option('Tất cả',''));
    for(const p of players) {
      $('filter').append(new Option(p.name,p.id));
    }
    $('filter').value=filter;
    $('download').disabled=!data || live;renderPlayers();renderAccounts();logs();
  }
  $('mode').textContent=live ? 'Báo cáo máy chủ, tự tải lại mỗi 10 giây. Dữ liệu phản ánh lần lưu gần nhất.' :
    'Mở game.json để xem và chỉnh sửa bản dữ liệu khi máy chủ đã dừng.';
  $('logout').onclick=async()=>{try{await fetch('/api/auth/logout',{method:'POST'});}finally{location.assign('/auth');}};
  $('import-area').hidden=live;
  $('accounts-section').hidden=!window.ADMIN_ONLINE;
  $('map-section').hidden=!window.ADMIN_ONLINE;
  $('account-search').oninput=renderAccounts;
  $('password-cancel').onclick=()=>{selectedAccount=null;$('password-form').reset();$('password-dialog').close();};
  $('password-dialog').addEventListener('close',()=>{selectedAccount=null;$('password-form').reset();$('password-error').textContent='';});
  $('password-form').onsubmit=async event=>{
    event.preventDefault();if(!selectedAccount)return;
    const account=selectedAccount,password=$('new-password').value;
    if(password!==$('confirm-password').value){$('password-error').textContent='Mật khẩu nhập lại chưa khớp.';return;}
    accountBusy=true;$('password-submit').disabled=true;$('password-error').textContent='';
    try {
      const response=await fetch('/api/admin/accounts/'+encodeURIComponent(account.id)+'/password',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});
      const result=await response.json();if(!response.ok)throw Error(result.error || 'Không thể cấp lại mật khẩu.');
      data.onlineAccounts=(data.onlineAccounts || []).filter(id=>id!==account.id);
      if($('password-dialog').open)$('password-dialog').close();
      $('message').textContent='Đã cấp lại mật khẩu cho '+account.username+'.';renderAccounts();
    } catch(error){$('password-error').textContent=error.message;}
    finally {accountBusy=false;$('password-submit').disabled=false;}
  };
  $('file').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try {const parsed=JSON.parse(await f.text());if(!Array.isArray(parsed.players))throw Error('Thiếu danh sách người chơi.');
      data=parsed;editing=null;$('editor').hidden=true;$('message').textContent='Đã mở '+f.name;render();
    }catch(error){$('message').textContent='Không mở được file: '+error.message;}
  };
  for(const id of preferenceFields)$(id).addEventListener('input',()=>{
    rememberView();if(id==='player-search' || id==='player-status')renderPlayers();else logs();
  });
  $('close-detail').onclick=()=>{$('detail').hidden=true;selectedPlayer=null;};
  $('export-player').onclick=()=>{
    const p=data?.players.find(p=>p.id===selectedPlayer);
    if(p)downloadJson({...p.progress,displayName:p.name,created:true},'player-'+p.id+'.json');
  };
  $('export-logs').onclick=()=>downloadJson(filteredLogs(),'player-activity.json');
  $('edit-form').onsubmit=async e=>{
    e.preventDefault();const p=data?.players.find(p=>p.id===editing),name=$('edit-name').value.trim(),xp=Number($('edit-xp').value);
    if(!p || name.length<2 || !Number.isSafeInteger(xp) || xp<0)return;
    if(window.ADMIN_ONLINE) {
      try {
        const response=await fetch('/api/admin/players/'+encodeURIComponent(p.id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,xp})});
        const result=await response.json();if(!response.ok)throw Error(result.error || 'Không thể lưu.');
        Object.assign(p,result.player);$('message').textContent='Đã lưu trực tiếp trên máy chủ.';
      } catch(error){$('message').textContent=error.message;return;}
    } else {p.name=name;p.progress={...p.progress,xp};p.updatedAt=new Date().toISOString();$('message').textContent='Đã sửa bản dữ liệu trong trang. Hãy xuất để lưu.';}
    editing=null;$('editor').hidden=true;render();
  };
  $('cancel-edit').onclick=()=>{editing=null;$('editor').hidden=true;};
  $('download').onclick=()=>{
    if(!data || live)return;
    const output={...data,online:{count:0,playerIds:[],at:new Date().toISOString()}};
    downloadJson(output,'game.json');
  };
  render();
  if(window.ADMIN_ONLINE)setInterval(()=>{if(!editing && !accountBusy && !$('password-dialog').open)location.reload();},10000);
})();
