(() => {
  const $=id=>document.getElementById(id);
  let data=JSON.parse($('snapshot').textContent),live=!!data,editing=null,selectedPlayer=null;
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
  const kinds={join:'Vào phòng',leave:'Rời phòng',chat:'Chat',progress:'Cập nhật XP',result:'Kết quả nghiệp vụ','admin-edit':'Quản trị chỉnh sửa'};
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
      cell(row,event.text ?? (event.type==='result' ? (event.correct ? 'Đúng · ' : 'Sai · ')+event.lesson :
        event.xp!==undefined ? event.xp+' XP' : ''));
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
    $('download').disabled=!data || live;renderPlayers();logs();
  }
  $('mode').textContent=live ? 'Báo cáo máy chủ, tự tải lại mỗi 10 giây. Dữ liệu phản ánh lần lưu gần nhất.' :
    'Mở game.json để xem và chỉnh sửa bản dữ liệu khi máy chủ đã dừng.';
  $('logout').onclick=async()=>{try{await fetch('/api/auth/logout',{method:'POST'});}finally{location.assign('/auth');}};
  $('import-area').hidden=live;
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
  if(window.ADMIN_ONLINE)setInterval(()=>{if(!editing)location.reload();},10000);
})();
