import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {createCharacter} from './src/characters.js';
import {pose,bakeAnimations,seatedActions,actionFurniture} from './src/animations.js';
import {configureFurniture,furnitureProfile} from './src/furniture.js';
import {createInteractionPreview,bakeInteraction} from './src/interaction-preview.js';
import {catalog,createProp} from './src/props.js';
import {createEnvironment} from './src/scenes.js';
import {frameCamera,makeRenderer,makeStage,isWalkable,findRoute} from './src/rendering.js';
import {group,cylinder,shadow} from './src/shapes.js';
import {SpriteAtlasBuilder,atlasKey,disposeOwned} from './src/sprite-atlas.js';

const $=id=>document.getElementById(id);
const [characters,actions,scenes,palette,interactions,spriteSettings]=await Promise.all(['characters','actions','scenes','palette','interactions','sprites'].map(name=>fetch('config/'+name+'.json').then(response=>response.json())));
configureFurniture(interactions);
const canvas=$('stage'),viewport=$('viewport'),renderer=makeRenderer(canvas),stage=makeStage(),content=group(stage.scene,'previewContent');
const sceneCache=new Map(),keys=new Set(),clock=new THREE.Clock();
let mode='scene',sceneId='office',characterId='minh',actionId='idle',propId='reception_desk',paused=false,speed=1,time=0,actionTime=0,azimuth=Math.PI/4,zoom=1;
let actor,environment,contextRoot,route=[],walking=false,viewSize=12.8,target=[0,.7,0],direction=1,frame=0,ready=false;
let studioPreview=null,furnitureId='office_chair',pendingUse=null;
const studioGround=group(null,'studioGround');cylinder(studioGround,1.8,1.84,.12,'#d4c8a8',0,-.09,0,64);cylinder(studioGround,1.77,1.77,.018,'#e9e3cf',0,-.022,0,64);
const raycaster=new THREE.Raycaster(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),point=new THREE.Vector3();
const spriteView=$('sprite-view'),spriteContext=spriteView.getContext('2d'),atlasBuilder=new SpriteAtlasBuilder(characters,actions,spriteSettings);
let spriteFrame=0,activeAtlas=null,spriteRequestKey=null,spritePromise=Promise.resolve(),spriteDpr=1,spriteBackdrop=null,spriteDrawMs=0,nativeRatio=0;
const actionIcons={idle:'♧',walk:'↟',run:'»',sit:'▱',typing:'⌨',eat:'♧',drink:'☕',wave:'✋',cheer:'✦',think:'?',sweep:'⌁',carry:'▤',phone:'◩',sleep:'☾'};
const directionNames=['S','SW','W','NW','N','NE','E','SE'];
const categories={architecture:'Sàn, tường & cửa',office:'Văn phòng',decor:'Trang trí',pantry:'Pantry',garden:'Sân vườn',playground:'Sân vui chơi',tet:'Trang trí Tết',prison:'Nhà tù & công ích',plants:'Cây cảnh',festival:'Lễ hội',leisure:'Giải trí',service:'Dịch vụ'};
const currentAction=()=>actions.find(action=>action.id===actionId);

function resize() {
  const width=viewport.clientWidth,height=viewport.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(width,height,false);
  spriteDpr=Math.min(devicePixelRatio || 1,1.5);spriteView.width=Math.round(width*spriteDpr);spriteView.height=Math.round(height*spriteDpr);spriteBackdrop=null;
  frameCamera(stage.camera,viewSize/zoom,width/height,target,azimuth);
  if(mode==='sprite')ensureHD();
}
new ResizeObserver(resize).observe(viewport);
function clearContent(){
  if(actor && studioPreview?.controller.bindings.has(actor))studioPreview.controller.leave(actor,{exit:false,parent:content});
  if(actor && environment?.controller.bindings.has(actor))environment.controller.leave(actor,{exit:false,parent:content});
  if(actor)disposeOwned(actor.root);if(studioPreview)disposeOwned(studioPreview.root);
  content.clear();contextRoot=null;studioPreview=null;route=[];pendingUse=null;keys.clear();walking=false;
}
function placePlayer() {
  actor=createCharacter(characters.find(value=>value.id===characterId));
  actor.root.rotation.y=Math.PI/4-direction*Math.PI/4;content.add(actor.root);
  if(environment && mode==='scene')actor.root.position.set(environment.spec.spawn[0],0,environment.spec.spawn[1]);
}
function contextForAction() {
  if(studioPreview){studioPreview.controller.leave(actor,{exit:false,parent:content});content.remove(studioPreview.root);disposeOwned(studioPreview.root);studioPreview=null;actor.root.position.set(0,0,0);actor.root.rotation.set(0,Math.PI/4-direction*Math.PI/4,0);}
  if(contextRoot)content.remove(contextRoot);contextRoot=null;
  if(mode!=='character' || !seatedActions.has(actionId))return;
  studioPreview=createInteractionPreview(actionFurniture[actionId],actor.spec,characters,actions,{actor,action:actionId});
  contextRoot=studioPreview.root;contextRoot.rotation.y=Math.PI/4-direction*Math.PI/4;content.add(contextRoot);
  viewSize=studioPreview.profile.viewSize+(actionId==='typing' || actionId==='eat' ? .3 : 0);target=[0,.96,0];resize();
}
function setMode(value) {
  atlasBuilder.cancel();spriteRequestKey=null;activeAtlas=null;$('sprite-progress').hidden=true;
  azimuth=Math.PI/4;zoom=1;clearContent();mode=value;environment=null;
  $('concept-image').hidden=mode!=='concept';$('prop-library').hidden=mode!=='prop';canvas.hidden=['concept','sprite'].includes(mode);spriteView.hidden=mode!=='sprite';
  document.querySelectorAll('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
  $('scene-tabs').hidden=mode!=='scene';
  $('interaction-toolbar').hidden=mode!=='interaction';$('nearby-interact').hidden=mode!=='scene';
  if(mode==='scene') {
    const spec=scenes.find(s=>s.id===sceneId);
    if(!sceneCache.has(sceneId))sceneCache.set(sceneId,createEnvironment(spec,characters,{actions}));
    environment=sceneCache.get(sceneId);environment.controller.canExit=p=>isWalkable(p.x,p.z,environment);content.add(environment.root);viewSize=spec.viewSize;target=[0,.65,0];placePlayer();
    $('stage-kicker').textContent=spec.label.toLocaleUpperCase('vi')+' · BỘ ASSET MỚI';
    $('stage-title').textContent={office:'Một ngày thật chill.',pantry:'Nghỉ một chút nhé.',courtyard:'Bước ra đón nắng.',park:'Ra công viên chơi nào.',prison:'KPI cũng cần suy ngẫm.'}[sceneId];
    $('stage-subtitle').textContent=spec.subtitle;
  }else if(mode==='character') {
    content.add(studioGround);viewSize=3.7;target=[0,.98,0];placePlayer();contextForAction();
    $('stage-kicker').textContent='NHÂN VẬT · TÓC V1 · '+actions.length+' HÀNH ĐỘNG';$('stage-title').textContent='Nhân vật và biểu cảm.';$('stage-subtitle').textContent='Kiểu tóc của bản demo đầu tiên, cùng khuôn mặt đã chỉnh.';
  }else if(mode==='interaction') {
    studioPreview=createInteractionPreview(furnitureId,characters.find(c=>c.id===characterId),characters,actions);actor=studioPreview.actor;actionId=studioPreview.profile.action;
    content.add(studioGround);content.add(studioPreview.root);studioPreview.root.rotation.y=Math.PI/4-direction*Math.PI/4;viewSize=studioPreview.profile.viewSize;target=[0,1,0];
    $('stage-kicker').textContent='TƯƠNG TÁC THẬT · NHÂN VẬT & ĐỒ VẬT';$('stage-title').textContent=studioPreview.profile.label;$('stage-subtitle').textContent=studioPreview.profile.note;
    $('furniture-select').value=furnitureId;
  }else if(mode==='sprite') {
    $('stage-kicker').textContent='SPRITE HD · 24 FPS · 8 HƯỚNG';$('stage-title').textContent='Ảnh nét, chuyển động mượt.';$('stage-subtitle').textContent='Ảnh HD riêng cho hướng và hành động đang chọn.';
  }else if(mode==='prop') {
    showProp();
  }else{
    $('stage-kicker').textContent='ART DIRECTION · CONCEPT V1';$('stage-title').textContent='Jade & Honey.';$('stage-subtitle').textContent='Mẫu hình ảnh định hướng, tách riêng với bản dựng 3D tương tác.';
  }
  $('movement-hint').innerHTML=mode==='scene' ? '<kbd>W A S D</kbd> di chuyển · Nhấp ghế để đến ngồi · <kbd>E</kbd> ngồi / đứng dậy' : mode==='interaction' ? 'Chọn đồ vật · Đổi chỗ / Rời chỗ · Tải GLB gồm người, đồ vật và chuyển động đồng bộ' : mode==='character' ? 'Chọn hành động bên dưới · 8 hướng nhìn · Xuất GLB có đầy đủ clip hoạt ảnh' : mode==='sprite' ? 'Ảnh HD nền trong suốt · 24 FPS · Chọn hướng và hành động để xem' : mode==='prop' ? 'Chọn đồ vật trong thư viện bên dưới · Xoay để kiểm tra từ mọi phía' : 'Mẫu hình ảnh được tạo bằng imagegen · Bản dựng tương tác ở các thẻ còn lại';
  document.querySelectorAll('[data-action]').forEach(button=>button.disabled=!['scene','character','sprite'].includes(mode));
  actionTime=0;resize();updateUi();if(mode==='sprite')ensureHD();
  $('render-info').textContent=mode==='sprite' ? 'HD · 24 FPS' : '2:1 · ORTHOGRAPHIC';
}
function setScene(id) {
  sceneId=id;actionId='idle';setMode('scene');
  document.querySelectorAll('[data-scene]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.scene===id)));
}
function setCharacter(id) {
  if(mode==='interaction'){characterId=id;setMode('interaction');return;}
  characterId=id;const position=actor?.root.position.clone(),yaw=actor?.root.rotation.y;
  if(['scene','character'].includes(mode)){if(actor){if(environment?.controller.bindings.has(actor))environment.controller.leave(actor);if(studioPreview)studioPreview.controller.leave(actor,{exit:false,parent:content});actor.root.removeFromParent();disposeOwned(actor.root);}placePlayer();if(position && !studioPreview)actor.root.position.copy(position);if(yaw!==undefined && !studioPreview)actor.root.rotation.y=yaw;contextForAction();}
  actionTime=0;updateUi();if(mode==='sprite')ensureHD();
}
function setAction(id) {
  if(mode==='interaction'){setMode('character');}
  actionId=id;actionTime=0;route=[];walking=false;
  if(mode==='scene') {
    if(environment.controller.bindings.has(actor))environment.controller.leave(actor);
    if(seatedActions.has(id)) {
      const seat=environment.controller.nearest(actor.root.getWorldPosition(new THREE.Vector3()),100,{profileId:actionFurniture[id]});
      if(seat)environment.controller.mount(actor,seat.prop,seat.index,{action:id});else setMode('character');
    }
  }
  if(mode==='character' && !seatedActions.has(id)){viewSize=3.7;target=[0,.98,0];resize();}
  contextForAction();updateUi();if(mode==='sprite')ensureHD();
}
function showProp() {
  clearContent();const prop=createProp(propId),bounds=new THREE.Box3().setFromObject(prop),size=bounds.getSize(new THREE.Vector3());content.add(prop);
  const plinth=studioGround.clone(true);const scale=Math.max(1,Math.max(size.x,size.z)/2);plinth.scale.set(scale,1,scale);content.add(plinth);
  viewSize=Math.max(2.4,size.y*1.8,(size.x+size.z)*.9);target=[0,size.y*.44,0];
  $('stage-kicker').textContent='THƯ VIỆN · '+categories[catalog.find(p=>p.id===propId).category].toLocaleUpperCase('vi');$('stage-title').textContent=catalog.find(p=>p.id===propId).label;
  $('stage-subtitle').textContent='Mô hình nguyên bản · cùng tỷ lệ, ánh sáng và bảng màu.';
}
function updateUi() {
  const spec=characters.find(value=>value.id===characterId),action=currentAction(),prop=catalog.find(value=>value.id===propId);
  $('selected-name').textContent=mode==='prop' ? prop.label : spec.name;
  $('selected-role').textContent=mode==='prop' ? categories[prop.category] : mode==='interaction' ? studioPreview.profile.label : spec.role;
  $('action-name').textContent=action.label;$('action-note').textContent=action.note;$('clip-duration').textContent=action.duration+' giây / vòng';
  $('scene-status').textContent=mode==='scene' ? (environment.actors.length+1)+' đồng nghiệp · '+scenes.find(s=>s.id===sceneId).label : ['character','sprite'].includes(mode) ? spec.name+' · '+action.label+(mode==='sprite' ? ' · PNG' : '') : mode==='prop' ? 'Asset 3D · '+prop.id : 'Bản mẫu định hướng';
  if(mode==='interaction'){$('scene-status').textContent=spec.name+' · '+(studioPreview.controller.bindings.has(actor) ? 'Chỗ '+(studioPreview.controller.bindings.get(actor).index+1)+'/'+studioPreview.profile.seats.length : 'Đã rời chỗ');$('action-note').textContent=studioPreview.profile.note;}
  $('export-model').textContent=mode==='prop' ? '↓ Tải đồ vật GLB' : mode==='interaction' ? '↓ Tải tương tác GLB' : '↓ Tải nhân vật GLB';
  $('leave-furniture').disabled=mode!=='interaction' || !studioPreview?.controller.bindings.has(actor);
  $('use-furniture').disabled=mode!=='interaction' || !!studioPreview?.controller.bindings.has(actor);
  $('swap-seat').disabled=mode!=='interaction' || studioPreview?.profile.seats.length<2;
  document.querySelectorAll('[data-character]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.character===characterId)));
  document.querySelectorAll('[data-action]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.action===actionId)));
  document.querySelectorAll('[data-direction]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.direction)===direction)));
  document.querySelectorAll('[data-prop]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.prop===propId)));
}
function setDirection(index) {direction=index;if(studioPreview)studioPreview.root.rotation.y=Math.PI/4-index*Math.PI/4;else if(actor)actor.root.rotation.y=Math.PI/4-index*Math.PI/4;updateUi();if(mode==='sprite')ensureHD();}
function step(delta) {
  if(paused)return;const elapsed=delta*speed;time+=elapsed;actionTime+=elapsed;
  if(mode==='scene' && actor) {
    let dx=0,dz=0;if(keys.has('KeyW') || keys.has('ArrowUp'))dz--;if(keys.has('KeyS') || keys.has('ArrowDown'))dz++;if(keys.has('KeyA') || keys.has('ArrowLeft'))dx--;if(keys.has('KeyD') || keys.has('ArrowRight'))dx++;
    if(dx || dz){if(environment.controller.bindings.has(actor)){environment.controller.leave(actor);actionId='idle';updateUi();}route=[];pendingUse=null;const length=Math.hypot(dx,dz);dx/=length;dz/=length;}
    else if(route.length){const next=route[0],x=next.x-actor.root.position.x,z=next.z-actor.root.position.z,length=Math.hypot(x,z);if(length<.075)route.shift();else{dx=x/length;dz=z/length;}}
    if(dx || dz) {
      const distance=(actionId==='run' ? 2.5 : 1.6)*elapsed,x=actor.root.position.x+dx*distance,z=actor.root.position.z+dz*distance;
      const canMove=isWalkable(x,z,environment);
      if(canMove){actor.root.position.x=x;actor.root.position.z=z;actor.root.rotation.y=Math.atan2(dx,dz);}
      else if(!isWalkable(actor.root.position.x,actor.root.position.z,environment)){
        // A seated character may start inside a chair footprint; let it step away.
        actor.root.position.x=x;actor.root.position.z=z;
      }
      walking=true;
    }else walking=false;
    if(!route.length && pendingUse){environment.controller.mount(actor,pendingUse.prop,pendingUse.index);actionId=pendingUse.profile.action;pendingUse=null;walking=false;updateUi();}
  }
  animateActors();
  if(mode==='scene' && frame%8===0){const bound=environment.controller.bindings.has(actor),near=environment.controller.nearest(actor.root.getWorldPosition(new THREE.Vector3()),1.8);$('nearby-interact').hidden=!bound && !near;$('nearby-interact').textContent=bound ? 'Đứng dậy / Rời chỗ' : near ? 'Ngồi / Chơi · '+near.profile.label : '';}
  $('timeline').style.width=(actionTime%currentAction().duration)/currentAction().duration*100+'%';
}
function animateActors() {
  if(mode==='scene' && actor) {
    if(!environment.controller.bindings.has(actor)){const clip=walking ? actionId==='run' ? 'run' : actionId==='carry' ? 'carry' : 'walk' : actionId;pose(actor,clip,actionTime,actions.find(a=>a.id===clip).duration);}
    for(const colleague of environment.actors)if(!environment.controller.bindings.has(colleague))pose(colleague,colleague.action,time+colleague.phase,actions.find(a=>a.id===colleague.action).duration);
    environment.controller.update(time);
  }else if(['character','interaction'].includes(mode)) {
    if(studioPreview)studioPreview.controller.update(actionTime);
    if(!studioPreview?.controller.bindings.has(actor))pose(actor,actionId,actionTime,currentAction().duration);
  }
}
function interactScene() {
  if(mode!=='scene')return;
  if(environment.controller.bindings.has(actor)){environment.controller.leave(actor);actionId='idle';}
  else {const near=environment.controller.nearest(actor.root.getWorldPosition(new THREE.Vector3()),1.8);if(!near)return;environment.controller.mount(actor,near.prop,near.index);actionId=near.profile.action;}
  route=[];pendingUse=null;walking=false;actionTime=0;updateUi();
}
function setFurniture(id){furnitureId=id;actionTime=0;setMode('interaction');}
function leaveFurniture(){
  if(mode==='scene')return interactScene();
  if(studioPreview?.controller.bindings.has(actor)){studioPreview.controller.leave(actor);actionId='idle';actionTime=0;updateUi();}
}
function swapSeat(){
  if(!studioPreview)return;const {controller,prop,profile}=studioPreview,binding=controller.bindings.get(actor),old=binding?.index || 0,next=(old+1)%profile.seats.length,other=controller.occupant(prop,next);
  controller.leave(actor,{exit:false});
  if(other){controller.leave(other.actor,{exit:false});controller.mount(other.actor,prop,old);}
  controller.mount(actor,prop,next);actionId=profile.action;updateUi();
}
function spriteLayout(){const width=viewport.clientWidth,height=viewport.clientHeight,view=3.7/zoom;return {width,height,scale:height/(view*spriteSettings.pixelsPerUnit),x:width/2,y:height/2+.98*Math.sqrt(3)/2*height/view};}
function ensureHD() {
  const layout=spriteLayout(),scale=Math.max(spriteSettings.minScale,Math.min(spriteSettings.maxScale,Math.ceil(layout.scale*spriteDpr))),options={character:characterId,action:actionId,direction,scale},key=atlasKey(options);
  if(spriteRequestKey===key)return spritePromise;spriteRequestKey=key;activeAtlas=null;$('sprite-progress').hidden=false;$('sprite-progress-text').textContent='Đang chuẩn bị ảnh HD…';
  spritePromise=atlasBuilder.request(options,progress=>{if(mode==='sprite' && key===spriteRequestKey)$('sprite-progress-text').textContent='Đang chuẩn bị ảnh HD… '+Math.round(progress.done/progress.total*100)+'%';}).then(atlas=>{
    if(mode!=='sprite' || key!==spriteRequestKey)return null;
    activeAtlas=atlas;actionTime=0;spriteFrame=0;$('sprite-progress').hidden=true;$('stage-subtitle').textContent=atlas.meta.frame.w+' × '+atlas.meta.frame.h+' px · '+Math.round(atlas.meta.fps)+' FPS · '+directionNames[direction];return atlas;
  }).catch(error=>{if(error.name!=='AbortError' && mode==='sprite' && key===spriteRequestKey)$('sprite-progress-text').textContent='Không chuẩn bị được sprite. Hãy chọn lại hành động.';return null;});return spritePromise;
}
function renderSprite() {
  const started=performance.now(),{width,height,scale,x,y}=spriteLayout(),ctx=spriteContext;
  if(!spriteBackdrop){
    spriteBackdrop=document.createElement('canvas');spriteBackdrop.width=spriteView.width;spriteBackdrop.height=spriteView.height;const bg=spriteBackdrop.getContext('2d');bg.scale(spriteDpr,spriteDpr);bg.fillStyle='#eee7d8';bg.fillRect(0,0,width,height);bg.lineWidth=1;
    const project=(a,b)=>[x+(a-b)*36*scale,y+(a+b)*18*scale];
    for(let a=-2;a<2;a++)for(let b=-2;b<2;b++){const points=[project(a,b),project(a+1,b),project(a+1,b+1),project(a,b+1)];bg.beginPath();points.forEach(([px,py],i)=>i ? bg.lineTo(px,py) : bg.moveTo(px,py));bg.closePath();bg.fillStyle=(a+b)%2 ? '#e0e4d3' : '#e6e8d9';bg.fill();bg.strokeStyle='#cad2bd';bg.stroke();}
  }
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(spriteBackdrop,0,0);ctx.setTransform(spriteDpr,0,0,spriteDpr,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(activeAtlas){const sample=activeAtlas.frame(actionTime),meta=activeAtlas.meta;if(sample){spriteFrame=sample.index;const logical=meta.logicalFrame;ctx.drawImage(sample.bitmap,sample.x,sample.y,meta.frame.w,meta.frame.h,x-spriteSettings.logicalAnchor.x*scale,y-spriteSettings.logicalAnchor.y*scale,logical.w*scale,logical.h*scale);nativeRatio=logical.w*scale*spriteDpr/meta.frame.w;}}
  ctx.fillStyle='#87967b';ctx.textAlign='center';ctx.font='11px Segoe UI';ctx.fillText(activeAtlas ? directionNames[direction]+' · HD '+activeAtlas.meta.frame.w+' × '+activeAtlas.meta.frame.h+' · '+Math.round(activeAtlas.meta.fps)+' FPS' : 'Ảnh HD sẽ phát khi chuẩn bị xong',x,height-24);spriteDrawMs=performance.now()-started;
}
function tick(){requestAnimationFrame(tick);const delta=Math.min(clock.getDelta(),.05);step(delta);if(mode==='sprite')renderSprite();else if(mode!=='concept')renderer.render(stage.scene,stage.camera);frame++;}
function floorClick(event) {
  if(mode!=='scene')return;const rect=canvas.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),stage.camera);
  const hits=raycaster.intersectObjects(environment.furniture,true);
  if(hits.length) {
    let prop=hits[0].object;while(prop && !environment.furniture.includes(prop))prop=prop.parent;
    if(prop){const index=environment.controller.freeSeat(prop);if(index<0)return;if(environment.controller.bindings.has(actor)){environment.controller.leave(actor);actionId='idle';}
      const profile=furnitureProfile(prop.userData.interactionProfile);route=[];
      for(const dest of environment.controller.exitPositions(prop)){route=findRoute({x:actor.root.position.x,z:actor.root.position.z},{x:dest.x,z:dest.z},environment);if(route.length)break;}
      if(route.length)pendingUse={prop,index,profile};else if(environment.controller.nearest(actor.root.getWorldPosition(new THREE.Vector3()),1.8)?.prop===prop){environment.controller.mount(actor,prop,index);actionId=profile.action;updateUi();}return;}
  }
  if(!raycaster.ray.intersectPlane(groundPlane,point))return;
  if(environment.controller.bindings.has(actor)){environment.controller.leave(actor);actionId='idle';updateUi();}
  pendingUse=null;
  const target={x:point.x,z:point.z};route=findRoute({x:actor.root.position.x,z:actor.root.position.z},target,environment);
  if(route.length){if(seatedActions.has(actionId))setAction('idle');route=findRoute({x:actor.root.position.x,z:actor.root.position.z},target,environment);const node=$('destination');node.style.left=event.clientX-rect.left+'px';node.style.top=event.clientY-rect.top+'px';node.hidden=false;setTimeout(()=>node.hidden=true,800);}
  canvas.focus({preventScroll:true});
}
canvas.addEventListener('pointerdown',floorClick);
window.addEventListener('keydown',event=>{
  if(['INPUT','SELECT','TEXTAREA'].includes(event.target.tagName))return;
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)){event.preventDefault();keys.add(event.code);if(seatedActions.has(actionId))setAction('idle');}
  if(event.code==='KeyE' && !event.repeat && mode==='scene'){event.preventDefault();interactScene();}
});
window.addEventListener('keyup',event=>keys.delete(event.code));window.addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear();});

// A second renderer produces portable sprites and GLB files from exactly the same source models.
const spriteCanvas=document.createElement('canvas'),spriteRenderer=makeRenderer(spriteCanvas,96,128,{transparent:true}),spriteStage=makeStage();
spriteStage.sun.shadow.mapSize.set(1024,1024);Object.assign(spriteStage.sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3});spriteStage.sun.shadow.camera.updateProjectionMatrix();
const spriteContent=group(spriteStage.scene,'exportContent');shadow(spriteStage.scene,.48,.24);
function clearSpriteContent(){disposeOwned(spriteContent);spriteContent.clear();}
const bytesToBase64=buffer=>{const bytes=new Uint8Array(buffer);let result='';for(let offset=0;offset<bytes.length;offset+=16384)result+=String.fromCharCode(...bytes.subarray(offset,offset+16384));return btoa(result);};
const exporter=new GLTFExporter();
async function exportCharacter(id) {
  const model=createCharacter(characters.find(c=>c.id===id)),clips=bakeAnimations(model,actions,24);
  return bytesToBase64(await exporter.parseAsync(model.root,{binary:true,animations:clips,onlyVisible:false,copyright:'Original Kế toán chill asset collection. Source in asset-lab.'}));
}
async function exportProp(id) {return bytesToBase64(await exporter.parseAsync(createProp(id),{binary:true,copyright:'Original Kế toán chill asset collection.'}));}
async function exportEnvironment(id) {const env=createEnvironment(scenes.find(s=>s.id===id),characters,{optimize:false,npcs:false});return bytesToBase64(await exporter.parseAsync(env.root,{binary:true,copyright:'Original Kế toán chill scene collection.'}));}
async function exportInteraction(id,character=characterId) {
  const preview=createInteractionPreview(id,characters.find(c=>c.id===character),characters,actions),clip=bakeInteraction(preview);
  return bytesToBase64(await exporter.parseAsync(preview.root,{binary:true,animations:[clip],onlyVisible:false,copyright:'Kế toán chill · coupled furniture and skinned character animation v2'}));
}
function renderInteractionSheet(id,character=characterId) {
  clearSpriteContent();const preview=createInteractionPreview(id,characters.find(c=>c.id===character),characters,actions);spriteContent.add(preview.root);
  const sheet=document.createElement('canvas'),size=256,frames=16;sheet.width=size*frames;sheet.height=size*8;const ctx=sheet.getContext('2d');
  spriteRenderer.setSize(size,size,false);frameCamera(spriteStage.camera,preview.profile.viewSize,1,[0,1,0]);
  for(let row=0;row<8;row++)for(let frame=0;frame<frames;frame++){
    preview.root.rotation.y=Math.PI/4-row*Math.PI/4;preview.controller.update(frame/frames*preview.profile.duration);spriteRenderer.render(spriteStage.scene,spriteStage.camera);ctx.drawImage(spriteCanvas,frame*size,row*size);
  }
  return {png:sheet.toDataURL('image/png'),frame:{w:size,h:size},frames,rows:directionNames,duration:preview.profile.duration};
}
function renderPortrait(id) {
  clearSpriteContent();const model=createCharacter(characters.find(c=>c.id===id));spriteContent.add(model.root);model.root.rotation.y=Math.PI/4;pose(model,'idle',.4,3.2);
  spriteRenderer.setSize(192,240,false);frameCamera(spriteStage.camera,2.6,192/240,[0,.94,0]);spriteRenderer.render(spriteStage.scene,spriteStage.camera);return spriteCanvas.toDataURL('image/png');
}
function renderCharacterSheet(id,clipId) {
  const spec=characters.find(c=>c.id===id),clip=actions.find(a=>a.id===clipId),model=createCharacter(spec),sheet=document.createElement('canvas');
  sheet.width=96*8;sheet.height=144*8;const ctx=sheet.getContext('2d');clearSpriteContent();spriteContent.add(model.root);
  spriteRenderer.setSize(96,144,false);frameCamera(spriteStage.camera,144/50.911688,96/144,[0,1.1795,0]);
  for(let row=0;row<8;row++)for(let column=0;column<8;column++) {
    model.root.rotation.y=Math.PI/4-row*Math.PI/4;pose(model,clipId,column/8*clip.duration,clip.duration);
    spriteRenderer.render(spriteStage.scene,spriteStage.camera);ctx.drawImage(spriteCanvas,column*96,row*144);
  }
  return sheet.toDataURL('image/png');
}
function renderProp(id,{sheet=true}={}) {
  clearSpriteContent();const model=createProp(id),bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),ppu=50.911688;
  spriteContent.add(model);const w=Math.ceil(((size.x+size.z)*Math.SQRT1_2*ppu+22)/8)*8,h=Math.ceil(((size.x+size.z)*Math.SQRT1_2*.5*ppu+size.y*.866*ppu+22)/8)*8;
  const width=sheet ? Math.max(48,w) : 192,height=sheet ? Math.max(48,h) : 160,atlas=document.createElement('canvas');atlas.width=width*(sheet ? 4 : 1);atlas.height=height;
  const ctx=atlas.getContext('2d');spriteRenderer.setSize(width,height,false);
  frameCamera(spriteStage.camera,sheet ? height/ppu : Math.max(size.y*1.65,(size.x+size.z)*.78,1.4),width/height,[0,(bounds.min.y+bounds.max.y)/2,0]);
  const anchor=new THREE.Vector3(0,0,0).project(spriteStage.camera);
  for(let index=0;index<(sheet ? 4 : 1);index++){model.rotation.y=index*Math.PI/2;spriteRenderer.render(spriteStage.scene,spriteStage.camera);ctx.drawImage(spriteCanvas,index*width,0);}
  return {png:atlas.toDataURL('image/png'),frame:{w:width,h:height},anchor:{x:Math.round((anchor.x*.5+.5)*width),y:Math.round((-.5*anchor.y+.5)*height)},dimensions:size.toArray()};
}
function renderScene(id) {
  const oldMode=mode,oldScene=sceneId,oldAction=actionId;setScene(id);pose(actor,'wave',.5,2);renderer.render(stage.scene,stage.camera);const png=canvas.toDataURL('image/png');sceneId=oldScene;actionId=oldAction;setMode(oldMode);return png;
}
function download(data,name,type) {
  const blob=typeof data==='string' ? new Blob([Uint8Array.from(atob(data),char=>char.charCodeAt(0))],{type}) : new Blob([data],{type});
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function exportHDAtlas(options) {
  const request={character:options.character,action:options.action,direction:typeof options.direction==='string' ? directionNames.indexOf(options.direction) : options.direction,scale:options.scale || 4};
  const atlas=await atlasBuilder.request(request),pages=[];
  for(const page of atlas.pages){const blob=page.blob || await fetch(page.url).then(r=>r.blob());pages.push(bytesToBase64(await blob.arrayBuffer()));}
  return {meta:atlas.meta,pages};
}
$('export-model').onclick=async()=>{
  $('export-model').disabled=true;$('export-status').textContent='Đang đóng gói mô hình và hoạt ảnh…';
  try{const id=mode==='prop' ? propId : mode==='interaction' ? furnitureId+'-'+characterId : characterId,data=mode==='prop' ? await exportProp(id) : mode==='interaction' ? await exportInteraction(furnitureId) : await exportCharacter(id);download(data,'chill-'+id+'.glb','model/gltf-binary');$('export-status').textContent=mode==='prop' ? 'Đã xuất đồ vật GLB.' : mode==='interaction' ? 'Đã xuất người và đồ vật với chuyển động đồng bộ.' : 'Đã xuất nhân vật với '+actions.length+' clip hoạt ảnh.';}
  catch(error){$('export-status').textContent='Không xuất được: '+error.message;console.error(error);}
  finally{$('export-model').disabled=false;}
};
$('export-png').onclick=async()=>{
  if(mode==='concept')return download(await fetch('docs/concept-v1.png').then(response=>response.arrayBuffer()),'chill-concept-v1.png','image/png');
  if(mode==='sprite')renderSprite();else renderer.render(stage.scene,stage.camera);
  download((mode==='sprite' ? spriteView : canvas).toDataURL('image/png').split(',')[1],'chill-preview.png','image/png');
};
$('characters').innerHTML=characters.map(character=>'<button class="character-card" data-character="'+character.id+'" aria-pressed="false" title="'+character.role+'"><img src="output/portraits/'+character.id+'.png" alt="'+character.name+'"><span>'+character.name+'</span></button>').join('');
$('scene-tabs').innerHTML=scenes.map(scene=>'<button data-scene="'+scene.id+'" aria-pressed="'+(scene.id===sceneId)+'">'+scene.label+'</button>').join('');
$('actions').innerHTML=actions.map(action=>'<button data-action="'+action.id+'" aria-pressed="false"><span class="action-icon" aria-hidden="true">'+(actionIcons[action.id] || '▱')+'</span>'+action.label+'</button>').join('');
$('directions').innerHTML=directionNames.map((name,index)=>'<button data-direction="'+index+'" aria-pressed="false">'+['↓','↙','←','↖','↑','↗','→','↘'][index]+' '+name+'</button>').join('');
$('stat-props').textContent=catalog.length;
$('stat-actions').textContent=actions.length;
for(const profile of interactions)$('furniture-select').add(new Option(profile.label,profile.id));
$('furniture-select').onchange=event=>setFurniture(event.target.value);
$('use-furniture').onclick=()=>{if(studioPreview){const index=studioPreview.controller.freeSeat(studioPreview.prop);if(index>=0 && studioPreview.controller.mount(actor,studioPreview.prop,index))actionId=studioPreview.profile.action;updateUi();}};
$('leave-furniture').onclick=leaveFurniture;$('swap-seat').onclick=swapSeat;$('nearby-interact').onclick=interactScene;
for(const [id,name] of Object.entries(categories)){$('prop-category').add(new Option(name,id));}
function listProps(){const category=$('prop-category').value,search=$('prop-search').value.trim().toLocaleLowerCase('vi');$('props').innerHTML=catalog.filter(prop=>(category==='all' || (category==='pink' ? prop.pink : category==='feature' ? prop.id.startsWith('feature_') : prop.category===category)) && (!search || prop.label.toLocaleLowerCase('vi').includes(search))).map(prop=>'<button class="prop-card" data-prop="'+prop.id+'" aria-pressed="false"><img loading="lazy" src="'+(/^(extra_|studio_|feature_)/.test(prop.id)?'collection-previews/':'output/thumbnails/')+prop.id+'.png" alt="'+prop.label+'"><span>'+prop.label+'</span></button>').join('');updateUi();}
$('prop-category').onchange=listProps;
$('prop-search').oninput=listProps;
document.addEventListener('click',event=>{
  const node=event.target.closest('button');if(!node)return;
  if(node.dataset.mode)setMode(node.dataset.mode);
  if(node.dataset.scene)setScene(node.dataset.scene);
  if(node.dataset.character)setCharacter(node.dataset.character);
  if(node.dataset.action)setAction(node.dataset.action);
  if(node.dataset.direction!==undefined)setDirection(Number(node.dataset.direction));
  if(innerWidth<=650 && (node.dataset.character || node.dataset.action || node.dataset.direction!==undefined))viewport.scrollIntoView({block:'center',behavior:'smooth'});
  if(node.dataset.prop){propId=node.dataset.prop;if(mode!=='prop')setMode('prop');else{showProp();resize();updateUi();}$('viewport').scrollIntoView({block:'center',behavior:'smooth'});}
});
$('rotate-left').onclick=()=>{if(mode==='sprite')setDirection((direction+1)%8);else azimuth-=Math.PI/4;resize();};$('rotate-right').onclick=()=>{if(mode==='sprite')setDirection((direction+7)%8);else azimuth+=Math.PI/4;resize();};$('reset-view').onclick=()=>{azimuth=Math.PI/4;zoom=1;resize();};$('zoom-in').onclick=()=>{zoom=Math.min(mode==='sprite' ? 1.4 : 2.3,zoom+.15);resize();};$('zoom-out').onclick=()=>{zoom=Math.max(.7,zoom-.15);resize();};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused ? '▶ Tiếp tục' : 'Ⅱ Tạm dừng';$('pause').setAttribute('aria-pressed',String(paused));};
$('speed').oninput=event=>{speed=Number(event.target.value);$('speed-value').textContent=speed+'×';};
const startParams=new URLSearchParams(location.search);if(furnitureProfile(startParams.get('furniture')))furnitureId=startParams.get('furniture');
if(characters.some(c=>c.id===startParams.get('character')))characterId=startParams.get('character');if(actions.some(a=>a.id===startParams.get('action')))actionId=startParams.get('action');if(directionNames.includes(startParams.get('direction')))direction=directionNames.indexOf(startParams.get('direction'));
setMode(startParams.get('mode') || 'character');listProps();ready=true;$('loading').hidden=true;tick();
window.assetLab={
  ready,characters,actions,scenes,palette,catalog,interactions,spriteSettings,setMode,setScene,setCharacter,setAction,setDirection,setFurniture,leaveFurniture,swapSeat,
  renderPortrait,renderCharacterSheet,renderProp,renderScene,exportCharacter,exportProp,exportEnvironment,exportInteraction,renderInteractionSheet,exportHDAtlas,
  waitForSprite:()=>spritePromise.then(()=>!!activeAtlas),spriteStats:()=>({ready:!!activeAtlas,...atlasBuilder.stats,decodedPages:activeAtlas?.decoded.size || 0,drawMs:spriteDrawMs,nativeUpscaleRatio:nativeRatio,cacheEntries:atlasBuilder.cache.size}),
  state:()=>({mode,sceneId,characterId,actionId,propId,frame,spriteFrame,mainRenderFrame:renderer.info.render.frame,paused,position:actor?.root.position.toArray(),yaw:actor?.root.rotation.y,actorCount:environment?.actors.length+1,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
  poseSnapshot:()=>Object.fromEntries(Object.entries(actor.parts).map(([name,node])=>[name,{position:node.position.toArray(),rotation:node.quaternion.toArray(),scale:node.scale.toArray()}])),
  setPaused:value=>{paused=value;},advance:seconds=>{actionTime+=seconds;time+=seconds;animateActors();renderer.render(stage.scene,stage.camera);},
  interactionState:()=>{const controller=studioPreview?.controller || environment?.controller;return controller ? {player:controller.snapshot(actor),companions:studioPreview?.companions.map(a=>controller.snapshot(a)),occupied:controller.bindings.size} : null;},
  inspectScene:id=>createEnvironment(scenes.find(s=>s.id===id),characters,{optimize:false,npcs:false}).root.userData,
  projectGround:(x,z,y=0)=>{const p=new THREE.Vector3(x,y,z).project(stage.camera),r=canvas.getBoundingClientRect();return {x:r.left+(p.x*.5+.5)*r.width,y:r.top+(-p.y*.5+.5)*r.height};},
  sceneInteractionState:()=>environment ? [...environment.controller.bindings.keys()].map(a=>({id:a.spec.id,...environment.controller.snapshot(a)})) : [],
  exportInfo:()=>({frame:{w:96,h:144},anchor:{x:48,y:124},rows:directionNames,framesPerClip:8,pixelsPerUnit:50.911688})
};

