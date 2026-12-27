import {readFile,writeFile,rename,mkdir,rm} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {dirname,resolve} from 'node:path';
import {mapEditorBase,mapEditorRooms,wallTransform} from '../src/map-layout.js';

export async function createMapEditor(root,dataDir) {
  const read=async path=>JSON.parse(await readFile(resolve(root,path),'utf8'));
  const [world,exterior,roomDecor,furniture,collection,tet,expansion,features,existing,game,characters,settings,manifest,officeBehavior]=await Promise.all(
    ['config/world.json','config/exterior.json','config/room-decor.json','config/furniture.json','asset-lab/config/collection.json',
      'asset-lab/config/tet-collection.json','asset-lab/config/expansion-collection.json','asset-lab/config/feature-collection.json','config/editor-library.json','config/game.json','config/characters.json','config/chill-assets.json',
      'assets/chill/manifest.json','config/office-behavior.json'].map(read));
  const rows=[...collection,...tet,...expansion,...features];
  const extraTop={extra_tea_station:.72,extra_chess_table:.85,extra_puzzle_table:.8,extra_tet_calligraphy:.75};
  const extraWall={extra_wall_clock:.33,extra_tet_scroll:.66,extra_tet_couplets:1.12};
  const assets=[...rows.map(([id,label,category,w,d,h,placement,top,anchor,pink])=>({id,label,category,w,d,h,
    placement:placement || (extraWall[id]?'wall':h<.6 && w<=1.1?'surface':'floor'),top:top ?? extraTop[id],anchor:anchor ?? extraWall[id],
    pink:Boolean(pink) || /^studio_.+_(blush|coral|rosewood|orchid|bloom)$/.test(id)})),
    ...existing.map(([id,label,w,d,h,placement,top,anchor])=>({id,label,category:'current',w,d,h,placement,top,anchor,existing:true}))];
  const base=mapEditorBase({exterior,roomDecor,furniture,originalAssets:settings});
  const hiddenIds=new Set([
    ...exterior.props.flatMap((p,i)=>p.hidden?['outdoor:'+i]:[]),
    ...(exterior.tetProps || []).flatMap((p,i)=>p.hidden?['seasonal:'+i]:[])
  ]);
  for(const o of base) {
    const spec=assets.find(a=>a.id===o.model);
    if(spec){o.placement=spec.placement;o.top=spec.top;o.anchor=spec.anchor;}
  }
  const baseRooms=mapEditorRooms(world),file=resolve(dataDir,'map-layout.json');
  const scene={world,exterior,roomDecor,furniture,game,characters,officeBehavior,
    originalAssets:{...settings,...Object.fromEntries(['entry','characters','actions','interactions'].map(k=>[k,manifest[k]]))}};
  let layout=null;
  try {layout=JSON.parse(await readFile(file,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  if(layout)layout.objects=layout.objects.filter(o=>!hiddenIds.has(o.id));
  if(layout && !layout.version) {
    // Earlier editors exposed only these outdoor objects. Preserve their deletions
    // while adding the newly editable objects to the existing saved map.
    const previouslyEditable=new Set(['park_tree','park_tree_warm','raised_planter_u','raised_planter_v',
      'koi_sign','koi_lantern','tulip_sign','yard_bollard','yard_bin','yard_bike_rack']);
    const ids=new Set(layout.objects.map(o=>o.id));
    for(const o of base)if(!ids.has(o.id) && (['seasonal','furniture','decor'].includes(o.source) ||
      (o.source==='outdoor' && !previouslyEditable.has(o.asset))))layout.objects.push(o);
    layout.version=2;
  }
  if(layout && layout.version<3) {
    const saved=new Map(layout.objects.map(o=>[o.id,o]));
    for(const o of base)if(o.source==='attachment' && !saved.has(o.id)) {
      const parent=saved.get(o.mount.target),original=base.find(b=>b.id===o.mount.target);
      if(parent && original)layout.objects.push({...o,x:o.x+parent.x+parent.w/2-original.x-original.w/2,
        y:o.y+parent.y+parent.h/2-original.y-original.h/2});
    }
    layout.version=3;
  }
  const kinds=['grass','path','courtyard','office','coral','blue'];
  const inside=(p,r)=>p.x>=r.x && p.y>=r.y && p.x<r.x+r.w && p.y<r.y+r.h;
  const overlap=(a,b)=>a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;
  const fail=(message='Bố cục có vị trí hoặc kích thước không hợp lệ.',details={})=>{
    throw Object.assign(new Error(message),{status:400,...details});
  };
  function validate(input) {
    if(!input || !Array.isArray(input.objects) || !Array.isArray(input.floors))fail('Dữ liệu bản đồ không đầy đủ.');
    if(input.objects.length>2000 || input.floors.length>500)fail('Bản đồ vượt giới hạn 2.000 đồ vật hoặc 500 vùng sàn.');
    const roomInput=input.rooms ?? baseRooms;
    if(!Array.isArray(roomInput) || roomInput.length!==baseRooms.length)fail('Danh sách phòng không đầy đủ.');
    const roomIds=new Set(),rooms=roomInput.map(r=>{
      const original=world.rooms.find(o=>o.id===r?.id);
      if(!original || roomIds.has(r.id))fail();roomIds.add(r.id);
      if(typeof r.name!=='string' || r.name.trim().length<2 || r.name.trim().length>40 ||
        !Number.isInteger(r.x) || !Number.isInteger(r.y) || r.x<0 || r.y<0 ||
        r.x+original.w>exterior.officeBounds.x+exterior.officeBounds.w ||
        r.y+original.h>exterior.officeBounds.y+exterior.officeBounds.h ||
        !['north','south'].includes(r.door?.side) || !Number.isInteger(r.door.offset) ||
        r.door.offset<1 || r.door.offset+original.door.size>original.w-1)fail('Tọa độ hoặc cửa phòng không hợp lệ.',{roomId:r?.id});
      return {id:r.id,name:r.name.trim(),x:r.x,y:r.y,w:original.w,h:original.h,
        door:{side:r.door.side,offset:r.door.offset,size:original.door.size}};
    });
    for(let i=0;i<rooms.length;i++) {
      const r=rooms[i];
      if(rooms.some((other,j)=>j!==i && overlap(r,other)))fail('Phòng đang chồng lên phòng khác.',{roomId:r.id});
      const doorArea={x:r.x+r.door.offset,y:r.door.side==='north'?r.y-.5:r.y+r.h,
        w:r.door.size,h:.5};
      if(doorArea.y<0 || doorArea.y+doorArea.h>world.height ||
        rooms.some((other,j)=>j!==i && overlap(doorArea,other)))fail('Cửa phòng bị chắn hoặc nằm ngoài bản đồ.',{roomId:r.id});
    }
    const ids=new Set(),objects=[];
    for(const p of input.objects) {
      if(hiddenIds.has(p?.id))continue;
      const invalid=message=>fail(message,{objectId:p?.id});
      if(!p || typeof p.id!=='string' || ids.has(p.id))fail();ids.add(p.id);
      const original=base.find(b=>b.id===p.id),asset=assets.find(a=>a.id===p.asset);
      if(original ? original.asset!==p.asset : !/^new_[a-zA-Z0-9-]{1,60}$/.test(p.id) || !asset)invalid('Không tìm thấy mẫu đồ vật này.');
      const w=original ? original.w : asset.w,d=original ? original.h : asset.d;
      const close=(a,b)=>Math.abs(a-b)<.001;
      if(![p.x,p.y,p.w,p.h,p.yaw].every(Number.isFinite) ||
        !((close(p.w,w)&&close(p.h,d)) || (close(p.w,d)&&close(p.h,w))))invalid('Kích thước đồ vật không hợp lệ.');
      const rect={x:p.x,y:p.y,w:p.w,h:p.h};
      if(overlap(rect,exterior.koiPond))invalid('Đồ vật đang nằm trong khu vực hồ koi. Hãy chuyển ra ngoài hồ.');
      if(p.x<-.00001 || p.y<-.00001 || p.x+p.w>world.width+.00001 || p.y+p.h>world.height+.00001 ||
        ![exterior.officeBounds,...exterior.campusAreas].some(r=>inside({x:p.x+p.w/2,y:p.y+p.h/2},r)))
        invalid('Đồ vật nằm ngoài khu vực có thể chỉnh.');
      const elevation=p.elevation ?? 0;
      if(!Number.isFinite(elevation) || elevation<0 || elevation>3 ||
        (p.block!==undefined && typeof p.block!=='boolean'))invalid('Độ cao đồ vật không hợp lệ.');
      const model=original?.model || p.asset;
      objects.push({...rect,id:p.id,asset:p.asset,label:original?.label || asset.label,
        source:original?.source || 'new',yaw:original?.source==='attachment' ? p.yaw : Math.round(p.yaw/(Math.PI/2))*Math.PI/2,
        model,elevation,block:p.block ?? original?.block ?? true,...(p.mount ? {mount:p.mount} : {})});
    }
    for(const o of objects)if(o.mount) {
      const spec=assets.find(a=>a.id===o.model);
      const invalid=message=>fail(message,{objectId:o.id});
      if(o.mount.type==='wall') {
        const room=rooms.find(r=>r.id===o.mount.room),side=o.mount.side,along=o.mount.along,height=o.mount.height;
        if(!room || !['north','south','west','east'].includes(side) || !Number.isFinite(along) ||
          !Number.isFinite(height) || height<.4 || height>2.3)invalid('Vị trí treo tường không hợp lệ.');
        const width=Math.max(o.w,o.h),depth=Math.min(o.w,o.h),length=['north','south'].includes(side)?room.w:room.h;
        if(along<width/2+.1 || along>length-width/2-.1)invalid('Đồ treo vượt khỏi mép tường.');
        if(room.door.side===side && along+width/2>room.door.offset && along-width/2<room.door.offset+room.door.size)
          invalid('Đồ treo đang che cửa phòng.');
        Object.assign(o,wallTransform(room,side,along,width,depth,height,spec?.anchor ?? (spec?.h || 1)/2));
        o.mount={type:'wall',room:room.id,side,along,height};o.block=false;
      } else if(o.mount.type==='surface') {
        const target=objects.find(p=>p.id===o.mount.target),targetSpec=assets.find(a=>a.id===target?.model);
        if(!target || target===o || target.mount || !Number.isFinite(targetSpec?.top) ||
          o.x<target.x-.01 || o.y<target.y-.01 || o.x+o.w>target.x+target.w+.01 ||
          o.y+o.h>target.y+target.h+.01)invalid('Đồ trên bàn đã lệch khỏi mặt bàn. Hãy đặt lại lên bàn hoặc chuyển xuống sàn.');
        o.elevation=(target.elevation || 0)+targetSpec.top;o.block=false;
        o.mount={type:'surface',target:target.id};
      } else invalid('Kiểu đặt đồ không hợp lệ.');
    }
    const floors=input.floors.map(p=>{
      if(!p || ![p.x,p.y,p.w,p.h].every(Number.isFinite) || !kinds.includes(p.kind) ||
        p.x<0 || p.y<0 || p.w<1 || p.h<1 || p.x+p.w>world.width || p.y+p.h>world.height ||
        overlap(p,exterior.koiPond))fail('Vùng sàn không hợp lệ hoặc chồng lên hồ koi.');
      return {x:p.x,y:p.y,w:p.w,h:p.h,kind:p.kind};
    });
    return {version:3,objects,floors,rooms:rooms.map(({id,name,x,y,door})=>({id,name,x,y,door})),updatedAt:new Date().toISOString()};
  }
  return {
    current:()=>layout,
    snapshot:()=>({layout,base,baseRooms,assets,kinds,scene,world:{width:world.width,height:world.height,rooms:world.rooms},
      exterior:{walkableAreas:exterior.walkableAreas,campusAreas:exterior.campusAreas,
        groundAreas:exterior.groundAreas,koiPond:exterior.koiPond,props:exterior.props.filter(p=>p.x<104)},
      furniture}),
    async save(input) {
      const next=validate(input),temporary=file+'.'+randomUUID()+'.tmp';
      try {
        await mkdir(dataDir,{recursive:true});
        await writeFile(temporary,JSON.stringify(next,null,2),'utf8');await rename(temporary,file);
      } catch(error) {
        await rm(temporary,{force:true}).catch(()=>{});
        throw Object.assign(new Error('Không ghi được tệp bản đồ trên máy chủ.'),{status:500,publicMessage:'Không ghi được bản đồ trên máy chủ. Bản nháp vẫn được giữ trên trang.',cause:error});
      }
      layout=next;return next;
    }
  };
}
