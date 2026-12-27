// Loaded only by the multiplayer HTML served by the game server.
(() => {
  const panel=document.createElement('section');panel.className='panel multiplayer-panel';
  panel.innerHTML='<div class="panel-title"><small>PHÒNG NHIỀU NGƯỜI CHƠI</small></div>'+
    '<p id="multi-status" role="status" hidden></p>'+
    '<h3>Bảng xếp hạng XP</h3><ol id="multi-rank"></ol>'+
    '<h3>Trò chuyện</h3><div id="multi-chat" role="log" aria-live="polite"></div>'+
    '<form id="multi-form"><input id="multi-text" maxlength="300" placeholder="Nhập tin nhắn" aria-label="Tin nhắn" required>'+
    '<button class="primary" type="submit">Gửi</button></form>';
  const sidebar=document.querySelector('.layout aside');
  sidebar.insertBefore(panel,sidebar.querySelector('.sidebar-header')?.nextSibling || sidebar.firstChild);
  document.getElementById('logout-player').onclick=async()=>{await fetch('/api/auth/logout',{method:'POST'});location.assign('/auth');};
  const status=$('multi-status'),rank=$('multi-rank'),log=$('multi-chat'),form=$('multi-form'),input=$('multi-text');
  const setStatus=(message,visible=false)=>{status.textContent=message;status.hidden=!visible;};
  let socket=null,joined=null,joining=false,retry=null,saveTimer=null,lastMove='',pending=profile,revision=0,serverOffset=0;
  window.caseServerNow=()=>Date.now()+serverOffset;
  const chatBubbles=new Map();
  const remoteMotion=new RemoteMotion();
  window.sampleRemotePlayers=time=>remoteMotion.sample(time);
  const bubbleDuration=Math.max(1,Number(config.game.chatBubbleSeconds) || 5)*1000;
  window.getChatBubble=id=>{
    const bubble=chatBubbles.get(id);
    if(!bubble)return null;
    if(performance.now()>=bubble.until){chatBubbles.delete(id);return null;}
    return bubble.text;
  };
  window.getLocalPlayerId=()=>joined;
  window.remotePlayers=[];
  const send=data=>{if(socket?.readyState===WebSocket.OPEN){socket.send(JSON.stringify(data));return true;}return false;};
  window.sendCaseAction=(caseId,kind,id)=>joined && send({type:'case-action',caseId,kind,id});
  function drawRank(rows) {
    rank.replaceChildren();
    for(const row of rows) {
      const li=document.createElement('li');li.textContent=row.name+' · '+row.xp.toLocaleString('vi-VN')+' XP';rank.append(li);
    }
    if(!rows.length){const li=document.createElement('li');li.textContent='Chưa có người chơi.';rank.append(li);}
  }
  function addChat(message) {
    const at=Date.parse(message.at);
    if(!Number.isFinite(at) || Date.now()+serverOffset-at>=600000)return;
    const line=document.createElement('p'),name=document.createElement('strong');
    line.dataset.at=String(at);
    name.textContent=message.name+' · ';line.append(name,document.createTextNode(message.text));log.append(line);
    log.scrollTop=log.scrollHeight;
  }
  function expireChat() {
    const cutoff=Date.now()+serverOffset-600000;
    for(const line of [...log.children])if(Number(line.dataset.at)<=cutoff)line.remove();
  }
  setInterval(expireChat,1000);
  document.addEventListener('visibilitychange',expireChat);
  function join() {
    if(!pending.created || joined || joining || socket?.readyState!==WebSocket.OPEN)return;
    joining=send({type:'join',name:pending.displayName,profile:pending});
  }
  function connect() {
    if(location.protocol==='file:') {
      setStatus('Hãy mở game qua máy chủ bằng npm start.',true);return;
    }
    if(socket && [WebSocket.OPEN,WebSocket.CONNECTING].includes(socket.readyState))return;
    clearTimeout(retry);
    const protocol=location.protocol==='https:' ? 'wss:' : 'ws:';
    socket=new WebSocket(protocol+'//'+location.host);
    setStatus('Đang kết nối máy chủ…');
    socket.onopen=()=>{setStatus('Đã kết nối.');join();};
    socket.onmessage=e=>{
      let m;try{m=JSON.parse(e.data);}catch{return;}
      if(m.type==='map-updated') {
        setStatus('Bản đồ vừa được cập nhật. Tải lại trang để xem thay đổi.',true);
        const reload=document.createElement('button');reload.textContent='Tải bản đồ mới';
        reload.onclick=()=>location.reload();status.append(document.createTextNode(' '),reload);
      }
      if(m.type==='welcome'){serverOffset=Number.isFinite(m.serverNow) ? m.serverNow-Date.now() : 0;
        window.sharedCase=m.sharedCase;
        log.replaceChildren();m.chat.forEach(addChat);drawRank(m.ranking);
        window.applyWorldPinkTone?.(m.pinkTone);window.setDeveloperTools?.(m.developer);}
      if(m.type==='world-theme')window.applyWorldPinkTone?.(m.pinkTone);
      if(m.type==='developer-updated')window.setDeveloperTools?.(m.developer);
      if(m.type==='joined') {
        joined=m.id;joining=false;revision=m.revision;lastMove='';setStatus('Đang chơi · '+m.profile.displayName);
        clearTimeout(saveTimer);window.applyMultiplayerProfile(m.profile);
      }
      if(m.type==='join-error'){joining=false;setStatus(m.message,true);}
      if(m.type==='profile-updated') {
        clearTimeout(saveTimer);revision=m.revision;window.applyMultiplayerProfile(m.profile);
        setStatus('Hồ sơ đã được quản trị viên cập nhật.',true);
      }
      if(m.type==='ranking')drawRank(m.ranking);
      if(m.type==='chat') {
        addChat(m.message);
        if(m.message.playerId)chatBubbles.set(m.message.playerId,{text:m.message.text,until:performance.now()+bubbleDuration});
      }
      if(m.type==='case-updated')window.handleCaseUpdate?.(m);
      if(m.type==='case-reward')window.handleCaseReward?.(m);
      if(m.type==='case-shared'){
        const oldId=window.sharedCase?.id;window.sharedCase=m.sharedCase;
        if(m.stepId)window.reactToCaseUpdate?.(m);
        if(oldId && oldId!==m.sharedCase.id)window.notifyCaseEvent?.('Có hồ sơ mới trong văn phòng.');
        else if(m.actorId && m.actorId!==joined && m.clue)
          window.notifyCaseEvent?.(m.actorName+' vừa tìm thêm một manh mối.');
      }
      if(m.type==='presence') {
        window.remotePlayers=m.players.filter(p=>p.id!==joined && config.sprites[p.avatar])
          .map(p=>({...p,asset:p.avatar}));
        remoteMotion.receive(window.remotePlayers,performance.now());
      }
    };
    socket.onclose=event=>{
      joined=null;joining=false;chatBubbles.clear();remoteMotion.clear();window.remotePlayers=[];setStatus('Mất kết nối. Đang kết nối lại…',true);
      if(event.code===4003 || event.code===4004) {
        location.assign('/auth?reason='+(event.code===4003 ? 'locked' : 'password-reset'));
        return;
      }
      retry=setTimeout(connect,3000);
    };
    socket.onerror=()=>socket.close();
  }
  window.multiplayerSync=p=>{
    pending=p;
    if(!p.created)return;
    if(!socket)connect();
    if(joined) {
      clearTimeout(saveTimer);
      saveTimer=setTimeout(()=>send({type:'state',name:pending.displayName,profile:pending,revision}),200);
    } else join();
  };
  form.addEventListener('submit',e=>{
    e.preventDefault();const text=input.value.trim();
    if(text && joined && send({type:'chat',text}))input.value='';
  });
  setInterval(()=>{
    input.disabled=!joined;
    if(!joined || !renderer || socket?.bufferedAmount>65536)return;
    const current=JSON.stringify({type:'move',x:player.x,y:player.y,facing:player.facing,moving,
      interaction:renderer.getFurnitureState?.() || null,action:renderer.getActionState?.() || null});
    if(current!==lastMove && send(JSON.parse(current)))lastMove=current;
  },100);
  connect();
  if(profile.created)window.multiplayerSync(profile);
})();
