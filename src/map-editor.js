import {wallTransform} from './layout.js';
const $=id=>document.getElementById(id),canvas=$('map'),ctx=canvas.getContext('2d');
const response=await fetch('/api/admin/map'),data=await response.json();
if(!response.ok)throw Error(data.error || 'Không tải được bản đồ.');
const copy=value=>structuredClone(value),initial=()=>copy({objects:data.layout?.objects || data.base,
  floors:data.layout?.floors || [],rooms:data.layout?.rooms || data.baseRooms});
let layout=initial(),history=[],mode='select',selected=null,asset=data.assets[0],dirty=false;
let roomId=data.baseRooms[0].id;
let scale=1,offset={x:0,y:0},drag=null,ghost=null;
let preview=null,previewTimer=null,previewInterval=null,relocating=false;
const draftKey='chill-map-draft-v1';let draftTimer=null,baseUpdatedAt=data.layout?.updatedAt || '';
try {
  const draft=JSON.parse(sessionStorage.getItem(draftKey) || 'null');
  if(draft?.layout?.objects && draft.layout.rooms &&
    (draft.baseUpdatedAt===baseUpdatedAt || confirm('Có bản nháp từ phiên trước. Bạn muốn khôi phục bản nháp?'))) {
    layout=draft.layout;dirty=true;
  } else if(draft)sessionStorage.removeItem(draftKey);
} catch {}
function persistDraft() {
  try {if(dirty)sessionStorage.setItem(draftKey,JSON.stringify({layout,baseUpdatedAt}));}catch {}
}
function keepDraft() {
  clearTimeout(draftTimer);draftTimer=setTimeout(persistDraft,150);
  $('save').dataset.dirty=String(dirty);
}
function saveFeedback(message,state) {
  const el=$('save-feedback');el.textContent=message;el.dataset.state=state;el.hidden=false;
}
const thumbnails=new Map();
const colors={grass:'#98b783',path:'#d5cfb9',courtyard:'#c8c6b5',office:'#ded0b4',coral:'#c89077',blue:'#91aeb0'};
const names={current:'Đồ hiện có',office:'Văn phòng',pantry:'Pantry',plants:'Cây cảnh',garden:'Sân vườn',playground:'Sân vui chơi',festival:'Lễ hội',tet:'Tết Việt',leisure:'Giải trí',service:'Dịch vụ',decor:'Trang trí',
  grass:'Cỏ',path:'Lối đi',courtyard:'Sân lát đá',coral:'Sàn màu đất',blue:'Sàn xanh'};
const snap=n=>Math.round(n*4)/4,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const project=(x,y,z=0)=>({x:offset.x+(x-y)*scale,y:offset.y+(x+y)*scale*.5-z*scale*Math.sqrt(1.5)});
const unproject=(x,y)=>({x:((x-offset.x)/scale+(y-offset.y)*2/scale)/2,
  y:((y-offset.y)*2/scale-(x-offset.x)/scale)/2});
const position=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
function polygon(points,color,stroke='#667b6855') {
  ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
  ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
}
const corners=(r,z=0)=>[project(r.x,r.y,z),project(r.x+r.w,r.y,z),project(r.x+r.w,r.y+r.h,z),project(r.x,r.y+r.h,z)];
const rooms=()=>layout.rooms.map(r=>({...data.world.rooms.find(o=>o.id===r.id),...r}));
const activeRoom=()=>rooms().find(r=>r.id===roomId);
const inRoom=(p,r)=>p.x+p.w/2>=r.x && p.x+p.w/2<r.x+r.w && p.y+p.h/2>=r.y && p.y+p.h/2<r.y+r.h;
const specFor=o=>data.assets.find(a=>a.id===(o?.model || data.base.find(b=>b.id===o?.id)?.model || o?.asset || o?.id));
const objectHeight=o=>specFor(o)?.h || .95;
function inPolygon(p,points) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i],b=points[j];
    if((a.y>p.y)!==(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }return inside;
}
function childrenOf(id){return layout.objects.filter(o=>o.mount?.type==='surface' && o.mount.target===id);}
function moveObject(o,next) {
  const dx=next.x-o.x,dy=next.y-o.y;
  for(const child of childrenOf(o.id)){child.x+=dx;child.y+=dy;}
  Object.assign(o,next);
  if(!next.mount)delete o.mount;
}
function distanceOnSegment(p,a,b) {
  const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy || 1),0,1);
  return {t,d:Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)};
}
function placementAt(o,p,floorPoint) {
  const spec=specFor(o),choice=$('placement').value;
  const kind=choice==='auto' ? o.mount?.type || spec?.placement || 'floor' : choice;
  const floor={x:clamp(snap(floorPoint.x),0,data.world.width-o.w),
    y:clamp(snap(floorPoint.y),0,data.world.height-o.h),elevation:0,mount:null,
    block:kind==='surface' || spec?.placement==='surface' ? false : true};
  if(kind==='surface' && !childrenOf(o.id).length) {
    const targets=layout.objects.filter(t=>t.id!==o.id && !t.mount && Number.isFinite(specFor(t)?.top));
    const candidates=targets.filter(t=>{
      const top=(t.elevation || 0)+specFor(t).top;
      return inPolygon(p,corners(t,top)) && o.w<=t.w+.01 && o.h<=t.h+.01;
    }).sort((a,b)=>(b.elevation || 0)+specFor(b).top-(a.elevation || 0)-specFor(a).top);
    const t=candidates[0];
    if(t) {
      const top=(t.elevation || 0)+specFor(t).top,point=unproject(p.x,p.y+top*scale*Math.sqrt(1.5));
      return {x:clamp(snap(point.x-o.w/2),t.x,t.x+t.w-o.w),y:clamp(snap(point.y-o.h/2),t.y,t.y+t.h-o.h),
        elevation:top,block:false,mount:{type:'surface',target:t.id}};
    }
  }
  if(kind==='wall' && !childrenOf(o.id).length) {
    const height=clamp(Number($('wall-height').value) || 1.55,.4,2.3),width=Math.max(o.w,o.h),depth=Math.min(o.w,o.h);
    let best=null;
    for(const room of rooms())for(const side of ['north','south','west','east']) {
      const horizontal=side==='north'||side==='south',length=horizontal?room.w:room.h;
      if(width+.2>length)continue;
      const a=horizontal?project(room.x,room.y+(side==='south'?room.h:0),height):
        project(room.x+(side==='east'?room.w:0),room.y,height);
      const b=horizontal?project(room.x+room.w,room.y+(side==='south'?room.h:0),height):
        project(room.x+(side==='east'?room.w:0),room.y+room.h,height);
      const hit=distanceOnSegment(p,a,b);
      if(hit.d<Math.max(18,scale*1.05) && (!best || hit.d<best.d)) {
        const along=clamp(snap(hit.t*length),width/2+.1,length-width/2-.1);
        if(room.door?.side===side && along+width/2>room.door.offset && along-width/2<room.door.offset+room.door.size)continue;
        best={room,side,along,d:hit.d};
      }
    }
    if(best) {
      const transform=wallTransform(best.room,best.side,best.along,width,depth,height,spec?.anchor ?? objectHeight(o)/2);
      return {...transform,block:false,mount:{type:'wall',room:best.room.id,side:best.side,along:best.along,height}};
    }
  }
  if(choice==='surface' || choice==='wall')return null;
  return floor;
}
function block(r,height,color) {
  const a=corners(r),b=corners(r,height);
  polygon([a[1],a[2],b[2],b[1]],'#8b957e');polygon([a[2],a[3],b[3],b[2]],'#a0a58e');polygon(b,color);
}
function fit() {
  const r=canvas.getBoundingClientRect();
  scale=Math.max(1,Math.min((r.width-35)/(data.world.width+data.world.height),(r.height-45)/((data.world.width+data.world.height)*.5)));
  offset={x:(r.width-(data.world.width-data.world.height)*scale)/2,y:(r.height-(data.world.width+data.world.height)*scale*.5)/2};
  draw();
}
function focusDefault() {
  const r=canvas.getBoundingClientRect();scale=Math.max(8,Math.min(20,r.width/48,r.height/28));
  offset={x:r.width/2-(35-10)*scale,y:r.height/2-(35+10)*scale*.5};draw();
}
function refreshPreview() {
  if(!preview)return;
  clearTimeout(previewTimer);
  previewTimer=setTimeout(()=>{
    if(drag?.type==='object'){refreshPreview();return;}
    try{preview.update(layout);$('scene-status').dataset.revision=String(Number($('scene-status').dataset.revision || 0)+1);draw();}
    catch(error){console.error(error);$('scene-status').textContent='Không cập nhật được cảnh 3D.';}
  },180);
}
function draw() {
  const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  if(!r.width || !r.height)return;
  canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  if(preview) {
    const previewGhost=(mode==='add' || relocating) && ghost ? ghost :
      drag?.type==='object' && drag.moved ? current() : null;
    preview.render({width:r.width,height:r.height,scale,center:unproject(r.width/2,r.height/2),ghost:previewGhost});
    const o=current();
    if(mode==='select' && o)polygon(corners(o,(o.elevation || 0)+.025),'#efbc5766','#a45c25');
    if(mode==='rooms' && activeRoom())polygon(corners(activeRoom(),.025),'#efbc5744','#a45c25');
    if(ghost)polygon(corners(ghost,.025),'#efbc5766','#a45c25');
    return;
  }
  ctx.fillStyle='#dbe4d5';ctx.fillRect(0,0,r.width,r.height);
  for(const a of data.exterior.walkableAreas)if(a.x<data.world.width)polygon(corners(a),a.x===0?colors.office:colors.grass);
  for(const a of data.exterior.groundAreas)polygon(corners(a),({garden_path:colors.path,garden_plaza:colors.courtyard,
    garden_lawn:colors.grass,garden_rubber_coral:colors.coral,garden_rubber_blue:colors.blue})[a.asset] || colors.path);
  for(const a of rooms())polygon(corners(a),a.floor || colors.office);
  if(mode==='rooms')polygon(corners(activeRoom()),'#e8c46888','#a76432');
  for(const a of layout.floors)polygon(corners(a),colors[a.kind]);
  const p=data.exterior.koiPond;
  polygon(corners(p),colors.grass);
  const ellipse=(rx,ry,color)=>polygon(Array.from({length:64},(_,i)=>{
    const t=i*Math.PI*2/64;return project(p.center.x+rx*Math.cos(t),p.center.y+ry*Math.sin(t));
  }),color);
  ellipse(p.outerRadius.x,p.outerRadius.y,'#d6c8a7');ellipse(p.waterRadius.x,p.waterRadius.y,'#65aeb0');
  for(const a of rooms())for(const side of ['north','west','south','east']) {
    const horizontal=side==='north'||side==='south',length=horizontal?a.w:a.h,t=.10;
    const segments=a.door?.side===side ? [[0,a.door.offset],[a.door.offset+a.door.size,length]] : [[0,length]];
    for(const [start,end] of segments)if(end>start) {
      const rect=horizontal ? {x:a.x+start,y:a.y+(side==='south'?a.h:0),w:end-start,h:t} :
        {x:a.x+(side==='east'?a.w:0),y:a.y+start,w:t,h:end-start};
      block(rect,side==='north'||side==='west'?1.4:.24,'#bcb69d');
    }
  }
  const baseIds=new Set(data.base.map(b=>b.id));
  for(const [i,p] of data.exterior.props.entries())if(!baseIds.has('outdoor:'+i) &&
    !p.asset.startsWith('office_facade_') && !p.asset.startsWith('park_fence_'))block(p,.45,'#9caa85');
  const objects=[...layout.objects].sort((a,b)=>a.x+a.y+a.w+a.h-b.x-b.y-b.w-b.h);
  for(const o of objects) {
    block(o,Math.min(1.8,(data.assets.find(a=>a.id===o.asset)?.h || .9)*.65),o.source==='new'?'#b98d57':'#779b78');
    if(o.source==='new') {
      if(!thumbnails.has(o.asset)){
        const image=new Image();image.onload=()=>draw();image.src='/assets/chill/previews/'+o.asset+'.png';thumbnails.set(o.asset,image);
      }
      const image=thumbnails.get(o.asset),p=project(o.x+o.w/2,o.y+o.h/2);
      const width=(o.w+o.h)*scale*.85,height=Math.max(width*.83,(data.assets.find(a=>a.id===o.asset)?.h || 1)*scale*1.2);
      if(image.complete && image.naturalWidth)ctx.drawImage(image,p.x-width/2,p.y-height*.8-(o.elevation || 0)*scale*.85,width,height);
    }
    if(o.id===selected)polygon(corners(o,.03),'#f2ca6966','#9e4f26');
  }
  if(scale>=4) {
    ctx.font=Math.min(13,Math.max(9,scale*.9))+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    for(const a of rooms()) {
      const p=project(a.x+a.w/2,a.y+a.h/2,1.65),width=ctx.measureText(a.name).width+10;
      ctx.fillStyle='#36574be8';ctx.beginPath();ctx.roundRect(p.x-width/2,p.y-8,width,16,5);ctx.fill();
      ctx.fillStyle='#f8f1df';ctx.fillText(a.name,p.x,p.y);
    }
  }
  if(ghost)polygon(corners(ghost),'#f2ca6966','#9e4f26');
}
function remember(){history.push(copy(layout));if(history.length>60)history.shift();dirty=true;keepDraft();
  $('save-feedback').hidden=true;status('Có thay đổi chưa lưu.');refreshPreview();}
function listFloors(){
  $('floor-list').replaceChildren();
  layout.floors.forEach((f,i)=>{
    const b=document.createElement('button');b.textContent='Xóa '+(names[f.kind] || f.kind)+' ('+f.x+', '+f.y+')';
    b.onclick=()=>{remember();layout.floors.splice(i,1);listFloors();draw();};$('floor-list').append(b);
  });
}
function status(message){$('status').textContent=message;}
const current=()=>layout.objects.find(o=>o.id===selected);
function inspect() {
  const o=current();$('selected-name').textContent=o?.label || 'Chưa chọn';
  $('pos-x').value=o?.x ?? '';$('pos-y').value=o?.y ?? '';
  $('new-options').hidden=o?.source!=='new';$('elevation').value=o?.elevation || 0;$('blocks').checked=o?.block!==false;
  for(const id of ['pos-x','pos-y','rotate','remove'])$(id).disabled=!o;
  $('relocate').disabled=!o;$('duplicate').disabled=!o || !specFor(o);$('remove').disabled=!o;
  if(o?.mount?.type==='wall')$('wall-height').value=o.mount.height;
  updatePlacementControls();draw();
}
function updatePlacementControls(){
  const o=current(),spec=mode==='add'?asset:specFor(o);
  $('placement-section').hidden=!['select','add'].includes(mode);
  $('wall-height-label').hidden=!($('placement').value==='wall' ||
    ($('placement').value==='auto' && (o?.mount?.type==='wall' || spec?.placement==='wall')));
}
$('placement').onchange=()=>{updatePlacementControls();draw();};
$('wall-height').onchange=()=>{if(ghost){ghost=null;draw();}};
function setMode(next) {
  mode=next;ghost=null;relocating=false;$('relocate').textContent='Đặt vào vị trí';
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  $('selection').hidden=mode!=='select';$('asset-section').hidden=mode!=='add';$('floor-section').hidden=mode!=='floor';$('room-section').hidden=mode!=='rooms';
  $('hint').textContent=mode==='select'?'Chọn đồ rồi kéo để di chuyển. Chuột phải hoặc Shift để kéo bản đồ.':mode==='add'?'Chọn mẫu rồi nhấp vị trí muốn đặt.':mode==='floor'?'Kéo để tô một vùng sàn.':'Chọn phòng trên bản đồ hoặc trong danh sách để chỉnh.';
  if(mode==='rooms')inspectRoom();
  updatePlacementControls();
  if(mode==='floor')listFloors();draw();
}
function listAssets() {
  const category=$('category').value,search=$('asset-search').value.trim().toLocaleLowerCase('vi');$('asset-list').replaceChildren();
  for(const a of data.assets.filter(a=>(category==='all' || (category==='pink' ? a.pink : category==='feature' ? a.id.startsWith('feature_') : a.category===category)) &&
    (!search || a.label.toLocaleLowerCase('vi').includes(search)))) {
    const b=document.createElement('button'),img=document.createElement('img'),label=document.createElement('span');
    img.src='/assets/chill/previews/'+a.id+'.png';img.alt='';img.loading='lazy';img.decoding='async';label.textContent=a.label;b.append(img,label);
    b.setAttribute('aria-pressed',String(a.id===asset.id));b.onclick=()=>{asset=a;listAssets();updatePlacementControls();};
    $('asset-list').append(b);
  }
}
function hit(p) {
  return [...layout.objects].sort((a,b)=>(b.elevation || 0)-(a.elevation || 0) ||
    b.x+b.y+b.w+b.h-a.x-a.y-a.w-a.h).find(o=>{
    const z=o.elevation || 0,base=corners(o,z),top=corners(o,z+objectHeight(o));
    const xs=[...base,...top].map(q=>q.x),ys=[...base,...top].map(q=>q.y);
    return p.x>=Math.min(...xs)-3 && p.x<=Math.max(...xs)+3 && p.y>=Math.min(...ys)-3 && p.y<=Math.max(...ys)+3;
  });
}
function addPlacement(a,p,point) {
  return placementAt({id:'',asset:a.id,model:a.id,w:a.w,h:a.d},p,{x:point.x-a.w/2,y:point.y-a.d/2});
}
function place(a,point,p) {
  const at=addPlacement(a,p,point);if(!at){status('Chưa tìm thấy mặt bàn hoặc tường phù hợp.');return;}
  remember();const id='new_'+crypto.randomUUID();
  layout.objects.push({id,asset:a.id,model:a.id,label:a.label,source:'new',w:a.w,h:a.d,yaw:0,...at});
  selected=id;setMode('select');inspect();
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  const p=position(e),world=unproject(p.x,p.y);canvas.setPointerCapture(e.pointerId);
  if(e.button===2 || e.button===1 || e.shiftKey){drag={type:'pan',p,offset:{...offset}};return;}
  if(mode==='add'){place(asset,world,p);return;}
  if(mode==='floor'){drag={type:'floor',start:world};return;}
  if(mode==='rooms'){
    const r=rooms().find(r=>world.x>=r.x && world.x<r.x+r.w && world.y>=r.y && world.y<r.y+r.h);
    if(r){roomId=r.id;inspectRoom();draw();}return;
  }
  if(relocating && current()) {
    const o=current(),at=placementAt(o,p,{x:world.x-o.w/2,y:world.y-o.h/2});
    if(!at){status('Chưa tìm thấy mặt bàn hoặc tường phù hợp.');return;}
    remember();moveObject(o,at);relocating=false;ghost=null;$('relocate').textContent='Đặt vào vị trí';inspect();return;
  }
  const o=hit(p);selected=o?.id || null;inspect();
  if(o)drag={type:'object',start:world,original:copy(o),moved:false};
});
canvas.addEventListener('pointermove',e=>{
  if(!drag) {
    if(mode==='add' || relocating) {const p=position(e),world=unproject(p.x,p.y);
      if(mode==='add') {const at=addPlacement(asset,p,world);
        ghost=at?{id:'',asset:asset.id,model:asset.id,source:'new',w:asset.w,h:asset.d,yaw:0,...at}:null;
      } else if(current()) {const o=current(),at=placementAt(o,p,{x:world.x-o.w/2,y:world.y-o.h/2});ghost=at?{...o,...at}:null;}
      draw();}
    return;
  }
  const p=position(e),world=unproject(p.x,p.y);
  if(drag.type==='pan'){offset={x:drag.offset.x+p.x-drag.p.x,y:drag.offset.y+p.y-drag.p.y};draw();return;}
  if(drag.type==='object'){
    const o=current();if(!o)return;
    const at=placementAt(drag.original,p,{x:drag.original.x+world.x-drag.start.x,y:drag.original.y+world.y-drag.start.y});
    if(at && (at.x!==o.x || at.y!==o.y || JSON.stringify(at.mount || null)!==JSON.stringify(o.mount || null))) {
      if(!drag.moved){remember();drag.moved=true;}moveObject(o,at);
      $('pos-x').value=o.x;$('pos-y').value=o.y;draw();
    }
  }else if(drag.type==='floor'){ghost=rectBetween(drag.start,world);draw();}
});
function rectBetween(a,b){const x=Math.max(0,snap(Math.min(a.x,b.x))),y=Math.max(0,snap(Math.min(a.y,b.y)));
  return {x,y,w:Math.max(0,Math.min(data.world.width,snap(Math.max(a.x,b.x)))-x),
    h:Math.max(0,Math.min(data.world.height,snap(Math.max(a.y,b.y)))-y)};}
function end(e){
  if(drag?.type==='floor' && ghost && ghost.w>=1 && ghost.h>=1){remember();layout.floors.push({...ghost,kind:$('floor-kind').value});listFloors();}
  if(drag?.type==='object' && drag.moved){refreshPreview();keepDraft();}
  drag=null;ghost=null;draw();
}
canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',()=>{drag=null;ghost=null;draw();});
canvas.addEventListener('pointerleave',()=>{if(!drag && ghost){ghost=null;draw();}});
function zoom(factor,p={x:canvas.clientWidth/2,y:canvas.clientHeight/2}) {
  const world=unproject(p.x,p.y);scale=clamp(scale*factor,.7,100);
  offset={x:p.x-(world.x-world.y)*scale,y:p.y-(world.x+world.y)*scale*.5};draw();
}
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2,position(e));},{passive:false});
$('zoom-in').onclick=()=>zoom(1.3);$('zoom-out').onclick=()=>zoom(1/1.3);$('fit').onclick=fit;
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('rotate').onclick=()=>{const o=current();if(!o)return;
  if(o.mount?.type==='wall'){status('Đổi phía tường bằng cách đặt lại đồ.');return;}
  remember();const children=childrenOf(o.id),cx=o.x+o.w/2,cy=o.y+o.h/2;
  [o.w,o.h]=[o.h,o.w];o.x=clamp(cx-o.w/2,0,data.world.width-o.w);
  o.y=clamp(cy-o.h/2,0,data.world.height-o.h);o.yaw=(o.yaw+Math.PI/2)%(Math.PI*2);
  for(const c of children){const x=c.x+c.w/2-cx,y=c.y+c.h/2-cy;
    [c.w,c.h]=[c.h,c.w];c.x=cx+y-c.w/2;c.y=cy-x-c.h/2;c.yaw=(c.yaw+Math.PI/2)%(Math.PI*2);}
  inspect();};
$('remove').onclick=()=>{
  const o=current();if(!o)return;const children=childrenOf(o.id);
  if(children.length && !confirm('Xóa cả '+children.length+' đồ đang đặt trên vật này?'))return;
  remember();const removed=new Set([o.id,...children.map(c=>c.id)]);
  layout.objects=layout.objects.filter(p=>!removed.has(p.id));selected=null;relocating=false;inspect();
};
$('duplicate').onclick=()=>{
  const o=current(),spec=specFor(o);if(!o || !spec)return;remember();
  const next={id:'new_'+crypto.randomUUID(),asset:spec.id,model:spec.id,label:spec.label,source:'new',
    x:clamp(o.x+o.w+.25,0,data.world.width-spec.w),y:clamp(o.y,0,data.world.height-spec.d),
    w:spec.w,h:spec.d,yaw:0,elevation:0,block:spec.placement!=='surface' && spec.placement!=='wall'};
  layout.objects.push(next);selected=next.id;inspect();
};
$('relocate').onclick=()=>{
  if(!current())return;relocating=!relocating;ghost=null;
  $('relocate').textContent=relocating?'Hủy đặt':'Đặt vào vị trí';
  status(relocating?'Chọn kiểu đặt rồi nhấp vào vị trí trên cảnh.':'Đã hủy đặt.');draw();
};
for(const [id,key] of [['pos-x','x'],['pos-y','y']])$(id).onchange=()=>{const o=current(),v=Number($(id).value);if(!o || !Number.isFinite(v))return;
  remember();const next={x:o.x,y:o.y,elevation:0,mount:null};next[key]=clamp(v,0,key==='x'?data.world.width-o.w:data.world.height-o.h);
  moveObject(o,next);inspect();};
$('elevation').onchange=()=>{const o=current(),v=Number($('elevation').value);if(o?.source!=='new' || !Number.isFinite(v))return;
  remember();o.elevation=clamp(v,0,3);inspect();};
$('blocks').onchange=()=>{const o=current();if(o?.source!=='new')return;remember();o.block=$('blocks').checked;};
$('undo').onclick=()=>{if(!history.length)return;layout=history.pop();selected=null;dirty=true;keepDraft();status('Đã hoàn tác.');inspectRoom();inspect();refreshPreview();};
$('reset').onclick=()=>{if(!confirm('Khôi phục toàn bộ phòng, đồ trang trí và sàn gốc?'))return;remember();
  layout={objects:copy(data.base),floors:[],rooms:copy(data.baseRooms)};selected=null;inspectRoom();inspect();};
function inspectRoom(){
  const r=activeRoom();if(!r)return;
  $('room-select').replaceChildren(...rooms().map(room=>new Option(room.name,room.id)));
  $('room-select').value=r.id;$('room-name').value=r.name;$('room-x').value=r.x;$('room-y').value=r.y;
  $('door-side').value=r.door.side;$('door-offset').value=r.door.offset;
}
$('room-select').onchange=()=>{roomId=$('room-select').value;inspectRoom();draw();};
$('apply-room').onclick=()=>{
  const r=activeRoom(),edit=layout.rooms.find(o=>o.id===roomId),x=Number($('room-x').value),y=Number($('room-y').value);
  const name=$('room-name').value.trim(),side=$('door-side').value,offset=Number($('door-offset').value);
  if(!Number.isInteger(x) || !Number.isInteger(y) || x<0 || y<0 || x+r.w>44 || y+r.h>60 ||
    name.length<2 || name.length>40 || !Number.isInteger(offset) || offset<1 || offset+r.door.size>r.w-1){
    status('Tên, tọa độ hoặc vị trí cửa chưa hợp lệ.');return;
  }
  if(rooms().some(o=>o.id!==r.id && x<o.x+o.w && x+r.w>o.x && y<o.y+o.h && y+r.h>o.y)){
    status('Phòng mới đang chồng lên phòng khác.');return;
  }
  remember();const dx=x-r.x,dy=y-r.y;
  const moving=new Set(layout.objects.filter(o=>o.mount?.type==='wall' ? o.mount.room===r.id : inRoom(o,r)).map(o=>o.id));
  for(const o of layout.objects)if(o.mount?.type==='surface' && moving.has(o.mount.target))moving.add(o.id);
  for(const o of layout.objects)if(moving.has(o.id)){o.x+=dx;o.y+=dy;}
  Object.assign(edit,{x,y,name,door:{side,offset,size:r.door.size}});
  inspectRoom();inspect();status('Đã chỉnh phòng. Bấm Lưu bản đồ để áp dụng.');
};
$('save').onclick=async()=>{status('Đang lưu…');saveFeedback('Đang lưu bản đồ…','saving');$('save').disabled=true;
  try{const r=await fetch('/api/admin/map',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(layout)});
    const result=await r.json();if(!r.ok){const error=Error(result.error || 'Không thể lưu.');Object.assign(error,result);throw error;}
    layout=result.layout;baseUpdatedAt=layout.updatedAt || '';dirty=false;history=[];clearTimeout(draftTimer);
    try{sessionStorage.removeItem(draftKey);}catch{}
    $('save').dataset.dirty='false';status('Đã lưu. Người chơi tải lại trang để nhận bản đồ mới.');
    saveFeedback('Đã lưu bản đồ trên máy chủ.','success');inspect();refreshPreview();
  }catch(error){
    const message=error.message==='Failed to fetch'?'Mất kết nối với máy chủ. Bản nháp vẫn được giữ.':error.message;
    const object=layout.objects.find(o=>o.id===error.objectId),room=rooms().find(r=>r.id===error.roomId);
    if(object || room) {
      const target=object || room,r=canvas.getBoundingClientRect();
      offset={x:r.width/2-(target.x+target.w/2-target.y-target.h/2)*scale,
        y:r.height/2-(target.x+target.w/2+target.y+target.h/2)*scale*.5};
      if(object){selected=object.id;setMode('select');inspect();}
      else {roomId=room.id;setMode('rooms');inspectRoom();}
    }
    const detail=object?' Đã chọn '+(object.label || object.asset)+'.':room?' Phòng '+room.name+'.':'';
    saveFeedback('Chưa lưu được. '+message+detail,'error');status(message);keepDraft();
  }finally{$('save').disabled=false;}};
window.addEventListener('beforeunload',e=>{if(dirty){persistDraft();e.preventDefault();e.returnValue='';}});
$('category').add(new Option('Tất cả nhóm','all'));
$('category').add(new Option('Đồ đặc sắc','feature'));
$('category').add(new Option('Tông hồng','pink'));
for(const id of new Set(data.assets.map(a=>a.category)))$('category').add(new Option(names[id] || id,id));
$('category').onchange=()=>{
  const first=data.assets.find(a=>$('category').value==='all' || ($('category').value==='pink' ? a.pink : $('category').value==='feature' ? a.id.startsWith('feature_') : a.category===$('category').value));
  if(first)asset=first;listAssets();updatePlacementControls();
};
$('asset-search').oninput=listAssets;
for(const id of data.kinds)$('floor-kind').add(new Option(names[id] || id,id));
listAssets();inspectRoom();inspect();setMode('select');focusDefault();new ResizeObserver(draw).observe(canvas);
status('Đã tải bản đồ hiện tại.');
if(dirty){$('save').dataset.dirty='true';saveFeedback('Đã khôi phục bản nháp chưa lưu.','saving');}
try {
  const {MapScenePreview}=await import('./scene.js');
  preview=new MapScenePreview($('scene'),data.scene,layout);
  $('scene-status').textContent='Cảnh 2.5D của game';draw();
  previewInterval=setInterval(()=>{if(!document.hidden)draw();},200);
}catch(error) {
  console.warn('Không khởi tạo được cảnh 3D',error);
  $('scene-status').textContent='Không mở được WebGL · đang dùng sơ đồ';fit();
}
