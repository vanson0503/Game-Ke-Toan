// Room dimensions and play stations stay fixed. Rooms can be moved and doors repositioned.
const furnitureNames={counter:'Quầy',desk:'Bàn làm việc',chair:'Ghế',sofa:'Ghế sofa',
  table:'Bàn',shelf:'Kệ',cabinet:'Tủ',plant:'Cây trong phòng',bed:'Giường'};
const scenery={
  park_tree:'Cây bóng mát',park_tree_warm:'Cây hoa',raised_planter_u:'Bồn hoa ngang',
  raised_planter_v:'Bồn hoa dọc',koi_sign:'Biển hồ koi',koi_lantern:'Đèn đá',
  tulip_sign:'Biển tulip',yard_bollard:'Đèn lối đi',yard_bin:'Thùng rác',yard_bike_rack:'Giá xe đạp',
  courtyard_bench_u:'Ghế công viên',courtyard_bench_v:'Ghế công viên',park_fountain:'Đài phun nước',
  tulip_bed:'Luống tulip',play_slide:'Cầu trượt',play_swing:'Xích đu',play_sandbox:'Bãi cát',
  play_climbing:'Khung leo',play_seesaw:'Bập bênh',play_roundabout:'Mâm xoay',play_picnic:'Bàn dã ngoại',play_pavilion:'Giàn nghỉ',
  tet_mai:'Mai vàng',tet_dao:'Đào hồng',tet_kumquat:'Quất cảnh',tet_lantern:'Đèn lồng',tet_table:'Bàn ngày Tết',tet_gate:'Cổng Tết'
};
export function furnitureModel(p,settings={}) {
  let id=settings.furniture?.[p.asset],key=p.id;
  if(p.asset==='chair') {
    if(key==='reception-6' || key==='director-5' || key.startsWith('tax-'))id='executive_chair';
    else if(key.startsWith('director-'))id='lounge_chair';
    else if(key.startsWith('meeting-'))id='conference_chair';
    else if(key.startsWith('reception-'))id='lounge_chair';
    else if(key.startsWith('pantry-'))id='visitor_chair';
  }
  if(p.asset==='sofa' && /^(reception|director)-/.test(key))id='lounge_sofa';
  if(key.startsWith('director-'))id=({executive:'executive_desk',roundtable:'executive_coffee_table',
    cabinet:'executive_credenza',shelf:'executive_bookcase'})[p.asset] || id;
  if(key==='director-11')id='executive_floor_lamp';
  if(key==='director-12')id='executive_globe';
  return id;
}
export function wallTransform(room,side,along,width,depth,height,anchor=0) {
  const horizontal=side==='north'||side==='south',inset=.09;
  const cx=horizontal ? room.x+along : side==='west' ? room.x+inset : room.x+room.w+inset;
  const cy=!horizontal ? room.y+along : side==='north' ? room.y+inset : room.y+room.h+inset;
  const w=horizontal?width:depth,h=horizontal?depth:width;
  return {x:cx-w/2,y:cy-h/2,w,h,yaw:({north:0,south:0,west:Math.PI/2,east:Math.PI/2})[side],
    elevation:Math.max(0,height-anchor)};
}
export function mapEditorRooms(world) {
  return world.rooms.map(({id,name,x,y,door})=>({id,name,x,y,door:{...door}}));
}
// The desktop props used to be part of the desk mesh. Give each one an ID so
// the editor can move or remove it independently.
function desktopObjects(furniture,settings) {
  const sizes={computer:[.65,.42],documents:[.48,.35],desk_lamp:[.34,.3],
    pen_cup:[.16,.16],calculator:[.18,.25],coffee_machine:[.48,.4],mug:[.17,.17]};
  const result=[];
  for(const p of furniture) {
    if(!['desk','executive','counter','coffee'].includes(p.asset))continue;
    const model=furnitureModel(p,settings),executive=model==='executive_desk',counter=p.asset==='counter';
    let yaw=p.facing==='north'?Math.PI:0;
    if(['desk','executive'].includes(p.asset)) {
      const chairs=furniture.filter(c=>{
        if(c.asset!=='chair' || c.id.split('-')[0]!==p.id.split('-')[0])return false;
        const x=c.x+c.w/2,y=c.y+c.h/2;
        return Math.hypot(Math.max(p.x-x,0,x-p.x-p.w),Math.max(p.y-y,0,y-p.y-p.h))<3;
      }).sort((a,b)=>Math.hypot(a.x+a.w/2-p.x-p.w/2,a.y+a.h/2-p.y-p.h/2)-
        Math.hypot(b.x+b.w/2-p.x-p.w/2,b.y+b.h/2-p.y-p.h/2));
      if(chairs.length)yaw=Math.atan2(chairs[0].x+chairs[0].w/2-p.x-p.w/2,
        chairs[0].y+chairs[0].h/2-p.y-p.h/2);
    }
    const sx=counter?2.5:executive?p.w/3.25:p.asset==='coffee'?1:1.35;
    const sz=executive?p.h/1.2:1;
    const top=p.asset==='coffee' ? .9 : counter ? 1.07 : executive ? .96 : .93;
    const items=p.asset==='coffee'?[['coffee_machine',-.25,0],['mug',.4,.1]]:
      [['computer',0,0],['documents',-.5,.1],...(p.id==='shop-1'?[['computer',.56,0,'second']]:[]),
        ...(executive?[['desk_lamp',-1.3,-.34],['pen_cup',1.19,-.25],['calculator',1.1,.27]]:[])];
    for(const [asset,lx,lz,suffix] of items) {
      const [w,h]=sizes[asset],dx=Math.cos(yaw)*lx*sx+Math.sin(yaw)*lz*sz,
        dy=-Math.sin(yaw)*lx*sx+Math.cos(yaw)*lz*sz;
      const x=Math.max(p.x,Math.min(p.x+p.w-w,p.x+p.w/2+dx-w/2));
      const y=Math.max(p.y,Math.min(p.y+p.h-h,p.y+p.h/2+dy-h/2));
      result.push({id:'attachment:'+p.id+':'+asset+(suffix?'-'+suffix:''),asset,model:asset,
        label:({computer:'Máy tính',documents:'Chứng từ',desk_lamp:'Đèn bàn',pen_cup:'Hộp bút',
          calculator:'Máy tính cầm tay',coffee_machine:'Máy cà phê',mug:'Cốc'})[asset]+' · '+p.id,
        x,y,w,h,yaw:yaw+(counter && asset==='computer'?Math.PI:0),elevation:top,block:false,
        mount:{type:'surface',target:'furniture:'+p.id},source:'attachment'});
    }
  }
  return result;
}
export function mapEditorBase(config) {
  const objects=[];
  for(const [index,p] of config.exterior.props.entries())if(!p.hidden && p.x<104 && !/^(office_facade_|park_fence_|garden_gate)/.test(p.asset)) {
    objects.push({id:'outdoor:'+index,asset:p.asset,model:config.originalAssets?.outdoors?.[p.asset],
      label:scenery[p.asset] || p.asset,x:p.x,y:p.y,w:p.w,h:p.h,block:p.block,
      yaw:p.yaw ?? (p.asset.endsWith('_v') ? Math.PI/2 : 0),source:'outdoor'});
  }
  for(const [index,p] of (config.exterior.tetProps || []).entries())if(!p.hidden && p.x<104)objects.push({
    id:'seasonal:'+index,asset:p.asset,model:config.originalAssets?.outdoors?.[p.asset],label:scenery[p.asset] || p.asset,
    x:p.x,y:p.y,w:p.w,h:p.h,block:p.block,yaw:p.yaw || 0,source:'seasonal'});
  for(const p of config.roomDecor || [])objects.push({...p,id:'decor:'+p.id,model:p.asset,label:p.asset.replaceAll('_',' '),
    yaw:p.yaw || 0,source:'decor'});
  for(const p of config.furniture || [])objects.push({id:'furniture:'+p.id,asset:p.asset,
    model:furnitureModel(p,config.originalAssets),label:(furnitureNames[p.asset] || p.asset)+' · '+p.id,
    x:p.x,y:p.y,w:p.w,h:p.h,yaw:0,source:'furniture'});
  objects.push(...desktopObjects(config.furniture || [],config.originalAssets));
  return objects;
}
export function applyMapLayout(config,layout) {
  if(!layout || !Array.isArray(layout.objects))return config;
  const base=mapEditorBase(config),byId=new Map(layout.objects.map(p=>[p.id,p]));
  config.mapAttachments=layout.objects.filter(p=>p.source==='attachment').map(p=>({...p}));
  const roomDeltas=new Map();
  if(config.world && Array.isArray(layout.rooms)) {
    const edits=new Map(layout.rooms.map(r=>[r.id,r]));
    for(const room of config.world.rooms) {
      const edit=edits.get(room.id);if(!edit)continue;
      roomDeltas.set(room.id,{x:edit.x-room.x,y:edit.y-room.y});
      Object.assign(room,{name:edit.name,x:edit.x,y:edit.y,door:{...edit.door}});
    }
    for(const person of config.characters || []) {
      const delta=roomDeltas.get(person.roomId);if(delta){person.x+=delta.x;person.y+=delta.y;}
    }
  }
  const editableOutdoor=new Map(base.filter(p=>p.source==='outdoor').map(p=>[Number(p.id.split(':')[1]),p]));
  config.exterior={...config.exterior,props:config.exterior.props.flatMap((p,index)=>{
    const original=editableOutdoor.get(index);if(!original)return [p];
    const edit=byId.get(original.id);return edit ? [{...p,x:edit.x,y:edit.y,w:edit.w,h:edit.h,yaw:edit.yaw,
      elevation:edit.elevation || 0,block:edit.block ?? p.block}] : [];
  })};
  config.exterior.tetProps=(config.exterior.tetProps || []).flatMap((p,index)=>{
    if(p.hidden)return [];
    const edit=byId.get('seasonal:'+index);
    return edit ? [{...p,x:edit.x,y:edit.y,w:edit.w,h:edit.h,yaw:edit.yaw,elevation:edit.elevation || 0,block:edit.block ?? p.block}] : [];
  });
  const stations=config.exterior.playStations || [];
  config.exterior.playStations=stations.flatMap(station=>{
    const original=base.find(o=>o.source==='outdoor' && o.asset.startsWith('play_') &&
      Math.abs(o.x-station.x)<.01 && Math.abs(o.y-station.y)<.01);
    if(!original)return [station];
    const edit=byId.get(original.id);return edit ? [{...station,x:edit.x,y:edit.y,w:edit.w,h:edit.h}] : [];
  });
  config.roomDecor=(config.roomDecor || []).flatMap(p=>{
    const edit=byId.get('decor:'+p.id);
    return edit ? [{...p,x:edit.x,y:edit.y,w:edit.w,h:edit.h,yaw:edit.yaw,elevation:edit.elevation || 0}] : [];
  });
  config.furniture=(config.furniture || []).flatMap(p=>{
    const edit=byId.get('furniture:'+p.id);
    if(!edit){for(const person of config.characters || [])if(person.workSeat===p.id){delete person.workSeat;delete person.workAction;}return [];}
    const dx=edit.x+edit.w/2-p.x-p.w/2,dy=edit.y+edit.h/2-p.y-p.h/2;
    if(p.asset==='chair')for(const person of config.characters || [])if(person.workSeat===p.id){
      const delta=roomDeltas.get(person.roomId) || {x:0,y:0};
      person.x+=dx-delta.x;person.y+=dy-delta.y;
    }
    return [{...p,x:edit.x,y:edit.y,w:edit.w,h:edit.h,editorYaw:edit.yaw,elevation:edit.elevation || 0,
      passable:!!edit.mount,editorAbsoluteYaw:edit.mount?.type==='wall' ? edit.yaw : undefined}];
  });
  for(const p of layout.objects)if(p.source==='new')config.exterior.props.push({
    asset:p.asset,x:p.x,y:p.y,w:p.w,h:p.h,yaw:p.yaw,elevation:p.elevation || 0,
    anchor:'point',block:p.block!==false,custom:true,mapId:p.id
  });
  const games={slide:'Cầu trượt',swings:'Xích đu',sandbox:'Bãi cát',climbing_frame:'Khung leo',seesaw:'Bập bênh',roundabout:'Mâm xoay'};
  const gameIds={swings:'swing',climbing_frame:'climbing'};
  for(const p of layout.objects)if(p.source==='new' && games[p.asset])config.exterior.playStations.push({
    id:gameIds[p.asset] || p.asset,title:games[p.asset],x:p.x,y:p.y,w:p.w,h:p.h});
  config.mapLayout=layout;return config;
}
