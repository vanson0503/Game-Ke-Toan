import { spriteFrame } from './character-sprites.js';
import { buildDoorways, distanceToDoor } from './world.js';
import { isPrisonPosition, playersInSameArea } from './jail.js';
import { foregroundOpacity, proximityOpacity } from './visibility.js';

export class OfficeRenderer {
  constructor(canvas, config, images, walls) {
    this.canvas=canvas; this.ctx=canvas.getContext('2d');
    this.config=config; this.images=images; this.walls=walls;
    this.tw=config.game.tileWidth/2; this.th=config.game.tileHeight/2;
    this.zoom=1; this.scale=1; this.offset={x:0,y:0};
    this.floor=null;this.wallSprites=new Map();
    this.cozyObjects=new Map((config.cozy?.objects || []).map(o=>[o.id,o]));
    this.doorways=buildDoorways(config.world?.rooms || []);this.doorOpen=new Map();this.doorTime=null;
  }
  setPinkTone(enabled) {
    if(this.pinkTone===enabled)return;
    this.pinkTone=enabled;this.floor=null;
  }
  project(x,y,z=0) { return {x:(x-y)*this.tw,y:(x+y)*this.th-z}; }
  unproject(x,y) { return {x:(x/this.tw+y/this.th)/2,y:(y/this.th-x/this.tw)/2}; }
  screenToWorld(x,y) { return this.unproject((x-this.offset.x)/this.scale,(y-this.offset.y)/this.scale); }
  polygon(points,fill,stroke) {
    const c=this.ctx; c.beginPath();
    points.forEach((p,i)=>i ? c.lineTo(p.x,p.y) : c.moveTo(p.x,p.y));
    c.closePath(); c.fillStyle=fill; c.fill();
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=.8; c.stroke(); }
  }
  tile(x,y,w,h,fill,stroke) {
    this.polygon([this.project(x,y),this.project(x+w,y),this.project(x+w,y+h),this.project(x,y+h)],fill,stroke);
  }
  label(text,x,y,fill='#314b50',color='#f7f1df',size=13) {
    const c=this.ctx; c.font=`600 ${size}px system-ui, sans-serif`;
    const w=c.measureText(text).width+18;
    c.fillStyle=fill; c.beginPath(); c.roundRect(x-w/2,y-15,w,23,6); c.fill();
    c.fillStyle=color; c.textAlign='center'; c.textBaseline='middle'; c.fillText(text,x,y-3);
  }
  chatBubble(text,x,y) {
    const c=this.ctx,lines=[];
    c.save();c.font='600 12px system-ui, sans-serif';
    let line='';
    for(const word of text.replace(/\s+/g,' ').trim().split(' ')) {
      let pending=word;
      if(line && c.measureText(line+' '+pending).width<=210){line+=' '+pending;continue;}
      if(line){lines.push(line);line='';}
      for(const char of pending) {
        if(line && c.measureText(line+char).width>210){lines.push(line);line='';}
        line+=char;
      }
    }
    if(line)lines.push(line);
    if(!lines.length){c.restore();return;}
    const width=Math.max(...lines.map(part=>c.measureText(part).width))+20,height=lines.length*16+12;
    c.fillStyle='#fff8e4';c.beginPath();c.roundRect(x-width/2,y-height,width,height,7);c.fill();
    c.fillStyle='#51452e';c.textAlign='center';c.textBaseline='middle';
    lines.forEach((part,i)=>c.fillText(part,x,y-height+14+i*16));c.restore();
  }
  // The pack anchors each image at the nearest corner of its footprint.
  drawCozy(id,view,x,y,lift=0) {
    const v=this.cozyObjects.get(id)?.views[view];
    if(!v || !this.images.cozy?.[v.file]) return false;
    const [left,right]=v.footprint_cm;
    const p=this.project(x+left/100,y+right/100);
    const c=this.ctx, smoothing=c.imageSmoothingEnabled;
    c.imageSmoothingEnabled=false;
    c.drawImage(this.images.cozy[v.file],Math.round(p.x-v.anchor_x),Math.round(p.y-v.anchor_y-lift));
    c.imageSmoothingEnabled=smoothing;
    return true;
  }
  drawCozyCentered(id,view,cx,cy,lift=0) {
    const v=this.cozyObjects.get(id)?.views[view];
    if(!v)return false;
    return this.drawCozy(id,view,cx-v.footprint_cm[0]/200,cy-v.footprint_cm[1]/200,lift);
  }
  drawCozyWall(w) {
    const alongX=w.y===w.y2, view=alongX ? 'sw' : 'se';
    const index=Math.abs(Math.round(alongX ? w.x : w.y));
    const kind=index%4===1 ? 'office-wall-white-window' : 'office-wall-white-plain';
    const x=alongX ? w.x : w.x-.15, y=alongX ? w.y-.15 : w.y;
    this.drawCozy(kind,view,x,y);
    if(kind==='office-wall-white-plain' && index%6===3)
      this.drawCozy(Math.floor(index/6)%2 ? 'wall-picture-landscape' : 'wall-clock',view,x,y);
  }
  drawDoor(door,open) {
    if(open<.025 && door.width!==3) {
      for(let i=0;i<door.width;i++)this.drawCozy('office-wall-white-door','sw',door.x+i,door.y-.15);
      return;
    }
    const face=(a,b,low,high,color,stroke)=>this.polygon([
      this.project(a.x,a.y,low),this.project(b.x,b.y,low),
      this.project(b.x,b.y,high),this.project(a.x,a.y,high)
    ],color,stroke);
    // Swing the two leaves into the room while keeping the doorway clear.
    const leaves=door.width>=2 ? 2 : 1;
    for(let i=0;i<leaves;i++) {
      const direction=i===0 ? 1 : -1;
      const hinge={x:door.x+(i===0 ? .07 : door.width-.07),y:door.y};
      const angle=open*Math.PI*.46, length=door.width/leaves-.12;
      const tip={x:hinge.x+direction*Math.cos(angle)*length,y:hinge.y+door.inward*Math.sin(angle)*length};
      face(hinge,tip,2,91,'#c39b6e','#745c46');
      const point=t=>({x:hinge.x+(tip.x-hinge.x)*t,y:hinge.y+(tip.y-hinge.y)*t});
      face(point(.18),point(.37),38,78,'#9bc6d3','#82664c');
      face(point(.76),point(.9),34,37,'#e5d6ac');
    }
    const a={x:door.x,y:door.y},b={x:door.x+door.width,y:door.y};
    face(a,{x:a.x+.07,y:a.y},0,105,'#dfd9ca','#998d7b');
    face({x:b.x-.07,y:b.y},b,0,105,'#dfd9ca','#998d7b');
    face(a,b,94,105,'#e5dfd1','#998d7b');
  }
  cozyFurniture(item) {
    if(!this.config.cozyStyle?.enabled || this.config.cozyStyle.legacyRooms.some(r=>item.id.startsWith(r+'-'))) return false;
    const spec=this.config.cozyStyle.furniture[item.asset];
    if(!spec || !this.cozyObjects.has(spec.id))return false;
    const count=spec.repeat || 1, cx=item.x+item.w/2,cy=item.y+item.h/2;
    const views=this.cozyObjects.get(spec.id).views;
    const view=item.facing==='north' && views.ne ? 'ne' : spec.view;
    const v=views[view];
    const spacing=count>1 ? Math.min(v.footprint_cm[0]/100,item.w/count) : 0;
    const rows=spec.rows || 1, rowSpacing=v.footprint_cm[1]/100;
    for(let row=0;row<rows;row++) for(let i=0;i<count;i++) {
      const px=cx+(i-(count-1)/2)*spacing, py=cy+(row-(rows-1)/2)*rowSpacing;
      this.drawCozyCentered(spec.id,view,px,py);
      if(spec.onTop)this.drawCozyCentered(spec.onTop,'sw',px,py,31);
    }
    return true;
  }
  drawWall(w) {
    if(w.roomId?.startsWith('jail-')) {this.drawJailWall(w);return;}
    if(this.config.cozyStyle?.enabled && (w.side==='north' || w.side==='west')) {
      this.drawCozyWall(w);return;
    }
    const horizontal=w.y===w.y2;
    const variant=Math.floor(horizontal ? w.x : w.y)%4;
    const key=[horizontal,w.height,w.color,variant].join('|');
    let sprite=this.wallSprites.get(key);
    if(!sprite) {
      sprite=document.createElement('canvas');sprite.width=88;sprite.height=w.height+32;
      const original=this.ctx;this.ctx=sprite.getContext('2d');
      this.ctx.translate(44,w.height+7);
      this.paintWall({...w,variant,x:0,y:0,x2:horizontal ? 1 : 0,y2:horizontal ? 0 : 1});
      this.ctx=original;this.wallSprites.set(key,sprite);
    }
    const p=this.project(w.x,w.y);
    this.ctx.drawImage(sprite,p.x-44,p.y-w.height-7);
  }
  drawJailWall(w) {
    const height=w.side==='north' || w.side==='west' ? 94 : 19;
    const p=(t,z)=>this.project(w.x+(w.x2-w.x)*t,w.y+(w.y2-w.y)*t,z);
    this.polygon([p(0,0),p(1,0),p(1,height),p(0,height)],'#77858d','#465760');
    for(let z=12;z<height;z+=13) {
      this.polygon([p(0,z),p(1,z),p(1,z+1),p(0,z+1)],'#56666e');
      const t=(Math.floor(z/13)%2 ? .5 : .25);
      this.polygon([p(t,z),p(t+.015,z),p(t+.015,Math.min(z+12,height)),p(t,Math.min(z+12,height))],'#5d6d75');
    }
    if(height>30 && Math.round(w.x+w.y)%3===1) {
      this.polygon([p(.17,42),p(.83,42),p(.83,77),p(.17,77)],'#34474f','#53636a');
      for(const t of [.29,.49,.69])this.polygon([p(t,44),p(t+.035,44),p(t+.035,75),p(t,75)],'#a0adb0');
    }
    const dx=w.x===w.x2 ? .08 : 0,dy=w.y===w.y2 ? .08 : 0;
    this.polygon([p(0,height),p(1,height),this.project(w.x2+dx,w.y2+dy,height),this.project(w.x+dx,w.y+dy,height)],'#a6b0b3');
  }
  drawOutdoorFloor() {
    const c=this.ctx,assets=this.images.outdoors || {},exterior=this.config.exterior;
    for(let i=0;i<40;i++)for(let j=0;j<40;j++) {
      const x=44+i*1.5,y=j*1.5,p=this.project(x,y);
      const cx=x+.75,cy=y+.75;
      if(!exterior.campusAreas.some(r=>cx>=r.x && cx<r.x+r.w && cy>=r.y && cy<r.y+r.h))continue;
      let id=cx>=44 ? 'garden_lawn' :
        (i===0 || i===8 || j===0 || j===19 ? 'clay_paving' : 'courtyard_limestone');
      for(const r of exterior.groundAreas || [])
        if(cx>=r.x && cx<r.x+r.w && cy>=r.y && cy<r.y+r.h)id=r.asset;
      if(assets[id]) {
        c.save();if(this.pinkTone && id!=='garden_lawn')c.filter='grayscale(.35) sepia(.55) hue-rotate(289deg) saturate(.85)';
        c.drawImage(assets[id],p.x-60,p.y,120,60);c.restore();
      }
    }
    const r=this.config.exterior?.prisonBounds;
    if(r)for(let x=r.x;x<r.x+r.w;x++)for(let y=r.y;y<r.y+r.h;y++) {
      const p=this.project(x,y);
      if(assets.jail_concrete)c.drawImage(assets.jail_concrete,p.x-40,p.y,80,40);
    }
  }
  drawOfficeFacade(prop,player) {
    const x=prop.x,y=prop.y,h=prop.h,entry=prop.asset==='office_facade_entry';
    const q=(u,v,z)=>this.project(x+u,y+v,z);
    const face=(a,b,z0,z1,color,stroke)=>this.polygon([q(.12,a,z0),q(.12,b,z0),q(.12,b,z1),q(.12,a,z1)],color,stroke);
    if(!entry) {
      face(0,h,0,94,'#d5c9af','#8c897a');
      face(0,h,0,12,'#87918a','#66776f');
      face(0,h,85,94,'#e4dac4','#a49b88');
      face(0,.10,12,85,'#b4aa95');
      if(Math.round(y/1.5)%4!==3) {
        face(.18,h-.12,23,79,'#586e70','#717c75');
        face(.25,h-.19,27,75,'#83a9ae');
        face(.27,h*.52,29,73,'#a6c1c0');
        this.polygon([q(.13,.28,34),q(.13,.42,34),q(.13,h*.58,72),q(.13,h*.43,72)],'#c6d9d4');
        face(h*.52,h*.52+.045,27,75,'#526e70');
        face(.15,h-.08,20,24,'#b0b6a8');
      }
    } else {
      // Recessed sliding glass leaves leave the threshold clear when approached.
      face(0,.14,0,94,'#a79c86');face(h-.14,h,0,94,'#a79c86');
      face(0,h,83,94,'#c9bda2','#8a8270');
      const distance=Math.hypot(player.x-x,Math.max(y-player.y,0,player.y-y-h));
      const open=Math.max(0,Math.min(1,(2.2-distance)/1.3));
      const width=(h-.28)/2*(1-open*.91);
      for(const [a,b] of [[.14,.14+width],[h-.14-width,h-.14]]) {
        face(a,b,3,83,'#628d96a0','#526b70');
        face(a,b,4,8,'#668187');face(a,b,79,83,'#668187');
        if(width>.25)face(a+.04,a+.085,31,48,'#d2c4a0');
      }
      this.polygon([q(0,0,88),q(1.1,0,88),q(1.1,h,88),q(0,h,88)],'#aeb5a6','#77877c');
      this.polygon([q(1.1,0,81),q(1.1,h,81),q(1.1,h,88),q(1.1,0,88)],'#718780','#53675f');
      this.polygon([q(0,0,81),q(1.1,0,81),q(1.1,0,88),q(0,0,88)],'#8c9b8c');
      this.polygon([q(0,h,81),q(1.1,h,81),q(1.1,h,88),q(0,h,88)],'#839186');
      const sign=q(.14,h/2,89),c=this.ctx;
      c.save();c.transform(1,-.5,0,1,sign.x,sign.y);
      c.fillStyle='#394e49';c.font='600 8px system-ui';c.textAlign='center';
      c.fillText(y===9 ? 'SẢNH CHÍNH' : 'LỐI PHỤ',0,1);c.restore();
    }
  }
  facadeBounds(prop) {
    const a=this.project(prop.x,prop.y),b=this.project(prop.x+1.1,prop.y+prop.h);
    return {x:Math.min(a.x,b.x)-8,y:Math.min(a.y,b.y)-100,
      w:Math.abs(a.x-b.x)+16,h:Math.abs(a.y-b.y)+108};
  }
  drawGardenGate(prop) {
    const x=prop.x,y=prop.y,h=prop.h,q=(v,z)=>this.project(x,y+v,z);
    const strip=(a,b,low,high,color)=>this.polygon([q(a,low),q(b,low),q(b,high),q(a,high)],color,'#526459');
    for(const a of [0,h-.28]) {
      strip(a,a+.28,0,103,'#d5c4a3');strip(a-.07,a+.35,98,108,'#bf9b5f');
    }
    strip(0,h,95,103,'#31594a');strip(.38,h-.38,103,108,'#c5a367');
    const sign=q(h/2,106);this.label('CÔNG VIÊN KẾ TOÁN CHILL',sign.x,sign.y,'#31594a','#fff0d5',11);
  }
  drawTulipBed(prop) {
    const {x,y,w,h}=prop;
    this.tile(x,y,w,h,'#e5d2ae','#9f8561');
    this.tile(x+.09,y+.09,w-.18,h-.18,'#76634b');
    for(let row=0;row<5;row++)for(let col=0;col<3;col++) {
      const p=this.project(x+.24+col*.45,y+.29+row*.48,17+(row+col)%3*3);
      const c=this.ctx;c.strokeStyle='#56865e';c.lineWidth=2;c.beginPath();c.moveTo(p.x,p.y+12);c.lineTo(p.x,p.y);c.stroke();
      c.fillStyle=['#e75f71','#f2bd5e','#eaa9b9','#d96c59'][(row*3+col)%4];
      c.beginPath();c.ellipse(p.x,p.y,4.6,7,0,0,Math.PI*2);c.fill();
    }
  }
  drawTulipSign(prop) {
    const p=this.project(prop.x+prop.w/2,prop.y+prop.h/2,52);
    this.label('VƯỜN TULIP',p.x,p.y,'#315b4b','#fff1d6',10);
  }
  drawKoiPond(time) {
    const pond=this.config.exterior?.koiPond;if(!pond)return;
    const c=this.ctx,{x:cx,y:cy}=pond.center;
    this.tile(pond.x,pond.y,pond.w,pond.h,'#98b783');
    const oval=(rx,ry,height,color)=>{
      const points=Array.from({length:64},(_,i)=>{
        const a=i*Math.PI*2/64,edge=1+.022*Math.sin(a*5)+.013*Math.cos(a*9);
        return this.project(cx+rx*Math.cos(a)*edge,cy+ry*Math.sin(a)*edge,height);
      });
      this.polygon(points,color);
    };
    oval(pond.outerRadius.x,pond.outerRadius.y,1,'#acae99');
    oval(pond.outerRadius.x-.34,pond.outerRadius.y-.34,2,'#ded1b1');
    oval(pond.waterRadius.x,pond.waterRadius.y,3,'#387c80');
    oval(pond.waterRadius.x-.14,pond.waterRadius.y-.14,4,'#62a7a8');
    for(let i=0;i<56;i++){
      const a=i*Math.PI*2/56,edge=1+.022*Math.sin(a*5)+.013*Math.cos(a*9),p=this.project(cx+(pond.waterRadius.x+.22)*Math.cos(a)*edge,cy+(pond.waterRadius.y+.22)*Math.sin(a)*edge,4);
      c.beginPath();c.ellipse(p.x,p.y,6+i%3,3,0,0,Math.PI*2);c.fillStyle=['#c9c1a7','#aeb39f','#ded1b1'][i%3];c.fill();
    }
    for(const [i,[u,v]] of [[-.64,-.37],[-.34,.61],[.18,-.68],[.67,.36],[.54,-.31],[-.72,.13],[.01,.70]].entries()){
      const p=this.project(cx+u*pond.waterRadius.x,cy+v*pond.waterRadius.y,6);
      c.beginPath();c.ellipse(p.x,p.y,10,5,0,0,Math.PI*2);c.fillStyle=i%2 ? '#4c845e' : '#649967';c.fill();
      c.beginPath();c.arc(p.x+2,p.y-2,2.8,0,Math.PI*2);c.fillStyle='#f7e2c9';c.fill();
    }
    for(let i=0;i<pond.fishCount;i++){
      const a=i*Math.PI*2/pond.fishCount+time/1000*(.16+i%4*.025);
      const rx=2.9+i%3*1.15,ry=2.65+i%3*1.1;
      const p=this.project(cx+rx*Math.cos(a),cy+ry*Math.sin(a),7);
      c.save();c.translate(p.x,p.y);c.rotate(a+.7);c.fillStyle=i%3 ? '#f6e3c5' : '#e8e8da';
      c.beginPath();c.ellipse(0,0,9,4,0,0,Math.PI*2);c.fill();
      c.fillStyle=i%4 ? '#d9895d' : '#45554d';c.beginPath();c.ellipse(1,-1,3,2,0,0,Math.PI*2);c.fill();
      c.beginPath();c.moveTo(-9,0);c.lineTo(-15,-4);c.lineTo(-15,4);c.closePath();c.fill();c.restore();
    }
  }
  drawOutdoorProp(prop,player) {
    if(prop.custom) {
      const p=this.project(prop.x+prop.w/2,prop.y+prop.h/2,(prop.elevation || 0)*44);
      this.collectionImages ||= new Map();
      if(!this.collectionImages.has(prop.asset)){
        const image=new Image();image.src='/assets/chill/previews/'+prop.asset+'.png';this.collectionImages.set(prop.asset,image);
      }
      const image=this.collectionImages.get(prop.asset),spec=this.config.collectionCatalog.find(s=>s.id===prop.asset);
      const width=Math.max(28,(prop.w+prop.h)*this.tw*1.15),height=Math.max(24,(prop.w+prop.h)*this.th+(spec?.h || 1)*44);
      if(image.complete && image.naturalWidth)this.ctx.drawImage(image,p.x-width/2,p.y-height*.82,width,height);
      return;
    }
    if(prop.asset.startsWith('office_facade_')) {this.drawOfficeFacade(prop,player);return;}
    if(prop.asset==='garden_gate') {this.drawGardenGate(prop);return;}
    if(prop.asset==='tulip_bed') {this.drawTulipBed(prop);return;}
    if(prop.asset==='tulip_sign') {this.drawTulipSign(prop);return;}
    if(prop.asset==='koi_sign') {const p=this.project(prop.x+prop.w/2,prop.y+prop.h/2,55);this.label('HỒ CÁ KOI',p.x,p.y,'#315b4b','#fff1d6',10);return;}
    if(prop.asset==='koi_lantern') {
      const p=this.project(prop.x+prop.w/2,prop.y+prop.h/2);
      this.polygon([{x:p.x-7,y:p.y},{x:p.x+7,y:p.y},{x:p.x+5,y:p.y-19},{x:p.x-5,y:p.y-19}],'#bcb8a5','#7a806f');
      this.polygon([{x:p.x-10,y:p.y-19},{x:p.x+10,y:p.y-19},{x:p.x+7,y:p.y-23},{x:p.x-7,y:p.y-23}],'#717d71');return;
    }
    if(prop.anchor==='bed') {this.drawJailBed(prop);return;}
    const a=this.config.outdoorAssets?.[prop.asset],img=this.images.outdoors?.[prop.asset];
    if(!a || !img)return;
    const p=prop.anchor==='point' ? this.project(prop.x+prop.w/2,prop.y+prop.h/2) : this.project(prop.x,prop.y);
    const c=this.ctx,smoothing=c.imageSmoothingEnabled;c.imageSmoothingEnabled=false;
    c.drawImage(img,Math.round(p.x-a.anchorX),Math.round(p.y-a.anchorY));c.imageSmoothingEnabled=smoothing;
  }
  outdoorBounds(prop) {
    if(prop.custom){const p=this.project(prop.x+prop.w/2,prop.y+prop.h/2);return {x:p.x-60,y:p.y-90,w:120,h:110};}
    if(prop.asset.startsWith('office_facade_'))return this.facadeBounds(prop);
    if(prop.asset==='garden_gate')return this.facadeBounds(prop);
    if(['tulip_bed','tulip_sign','koi_sign','koi_lantern'].includes(prop.asset)) {
      const a=this.project(prop.x,prop.y),b=this.project(prop.x+prop.w,prop.y+prop.h);
      return {x:Math.min(a.x,b.x)-30,y:Math.min(a.y,b.y)-70,w:Math.abs(a.x-b.x)+60,h:Math.abs(a.y-b.y)+100};
    }
    const a=this.config.outdoorAssets?.[prop.asset];
    if(!a)return null;
    const p=prop.anchor==='point' ? this.project(prop.x+prop.w/2,prop.y+prop.h/2) : this.project(prop.x,prop.y);
    return {x:p.x-a.anchorX,y:p.y-a.anchorY,w:a.width,h:a.height};
  }
  drawOfficeFixture(item) {
    const names={coffee:'fixture_coffee',fridge:'fixture_fridge',game_table:'fixture_game',display:'fixture_display'};
    const id=names[item.asset],a=this.config.outdoorAssets?.[id],img=this.images.outdoors?.[id];
    if(!a || !img)return false;
    const p=this.project(item.x+item.w/2,item.y+item.h/2),c=this.ctx,smooth=c.imageSmoothingEnabled;
    c.imageSmoothingEnabled=false;
    c.drawImage(img,Math.round(p.x-a.anchorX),Math.round(p.y-a.anchorY));
    c.imageSmoothingEnabled=smooth;return true;
  }
  wallBounds(w) {
    if(this.config.cozyStyle?.enabled && !w.roomId?.startsWith('jail-') && (w.side==='north' || w.side==='west')) {
      const alongX=w.y===w.y2,view=alongX ? 'sw' : 'se';
      const v=this.cozyObjects.get('office-wall-white-plain')?.views[view];
      if(v) {
        const x=alongX ? w.x : w.x-.15,y=alongX ? w.y-.15 : w.y;
        const p=this.project(x+v.footprint_cm[0]/100,y+v.footprint_cm[1]/100);
        return {x:p.x-v.anchor_x,y:p.y-v.anchor_y,w:v.w,h:v.h};
      }
    }
    const a=this.project(w.x,w.y),b=this.project(w.x2,w.y2),height=w.height;
    return {x:Math.min(a.x,b.x)-4,y:Math.min(a.y,b.y)-height-4,
      w:Math.abs(a.x-b.x)+8,h:Math.abs(a.y-b.y)+height+8};
  }
  drawJailBed(b) {
    const {x,y,w,h}=b;
    const q=(u,v,z)=>this.project(x+u*w,y+v*h,z);
    const slab=(z,col,side)=>{
      this.polygon([q(0,1,0),q(1,1,0),q(1,1,z),q(0,1,z)],side,'#46565c');
      this.polygon([q(1,0,0),q(1,1,0),q(1,1,z),q(1,0,z)],'#596c72','#46565c');
      this.polygon([q(0,0,z),q(1,0,z),q(1,1,z),q(0,1,z)],col,'#46565c');
    };
    slab(22,'#a1b2b2','#697f84');
    this.polygon([q(.08,.08,26),q(.92,.08,26),q(.92,.93,26),q(.08,.93,26)],'#879f9d','#627b7b');
    this.polygon([q(.13,.12,29),q(.87,.12,29),q(.87,.32,29),q(.13,.32,29)],'#d5d5c2','#8c9b94');
  }
  paintWall(w) {
    const a=this.project(w.x,w.y), b=this.project(w.x2,w.y2);
    const at=this.project(w.x,w.y,w.height), bt=this.project(w.x2,w.y2,w.height);
    const c=this.ctx, gradient=c.createLinearGradient(at.x,at.y,a.x,a.y+10);
    gradient.addColorStop(0,w.color);gradient.addColorStop(1,'#718b8c');
    this.polygon([a,b,bt,at],gradient,'#647c80');
    const p=(t,z)=>this.project(w.x+(w.x2-w.x)*t,w.y+(w.y2-w.y)*t,z);
    this.polygon([p(0,0),p(1,0),p(1,4),p(0,4)],'#536f70');
    if(w.height>30 && w.variant!==0) {
      const glass=c.createLinearGradient(at.x,at.y,bt.x,bt.y+45);
      glass.addColorStop(0,'#bcd9d7');glass.addColorStop(.5,'#83afb1');glass.addColorStop(1,'#678e97');
      this.polygon([p(.06,13),p(.94,13),p(.94,51),p(.06,51)],'#526d73');
      this.polygon([p(.11,17),p(.89,17),p(.89,48),p(.11,48)],glass);
      this.polygon([p(.19,18),p(.29,18),p(.59,47),p(.49,47)],'#ffffff35');
      this.polygon([p(.49,17),p(.53,17),p(.53,48),p(.49,48)],'#627d81');
      this.polygon([p(.02,10),p(.98,10),p(.98,13),p(.02,13)],'#c8d8d0');
    } else if(w.height>30) {
      this.polygon([p(.13,18),p(.87,18),p(.87,49),p(.13,49)],'#826d50','#a9936c');
      this.polygon([p(.18,21),p(.82,21),p(.82,46),p(.18,46)],'#d9c9a1');
      this.polygon([p(.22,24),p(.72,24),p(.50,40)],'#668f87');
      this.polygon([p(.48,24),p(.77,24),p(.70,34)],'#ac8055');
      this.polygon([p(.02,8),p(.98,8),p(.98,11),p(.02,11)],'#a7bcb2');
    }
    const dx=w.x===w.x2 ? .09 : 0, dy=w.y===w.y2 ? .09 : 0;
    this.polygon([at,bt,this.project(w.x2+dx,w.y2+dy,w.height),this.project(w.x+dx,w.y+dy,w.height)],'#d7e1dd');
  }
  cacheFloor() {
    const world=this.config.world, minX=-world.height*this.tw, right=Math.max(world.width,this.config.exterior?.prisonBounds.x+this.config.exterior?.prisonBounds.w || 0), maxX=right*this.tw;
    const floor=document.createElement('canvas'), pad=36;
    floor.width=Math.ceil(maxX-minX+pad*2);
    floor.height=Math.ceil((right+world.height)*this.th+pad*2);
    const original=this.ctx; this.ctx=floor.getContext('2d');
    const c=this.ctx; c.translate(-minX+pad,pad);
    const office=this.config.exterior?.officeBounds || {w:world.width,h:world.height};
    const a=this.project(0,office.h), b=this.project(office.w,office.h), e=this.project(office.w,0);
    const down=p=>({x:p.x,y:p.y+14});
    this.polygon([a,b,down(b),down(a)],'#6e8585');
    this.polygon([b,e,down(e),down(b)],'#566d70');
    for (let x=0;x<office.w;x++) for (let y=0;y<office.h;y++) {
      const r=world.rooms.find(r=>x>=r.x && x<r.x+r.w && y>=r.y && y<r.y+r.h);
      if(this.config.cozyStyle?.enabled) {
        const oak=!r || this.config.cozyStyle.oakRooms.includes(r.id);
        this.drawCozy(oak ? 'office-floor-oak-laminate' : 'office-floor-blue-carpet-tiles','sw',x,y);
      } else if (r && this.images.rooms[r.id]) {
        const p=this.project(x,y);
        c.drawImage(this.images.rooms[r.id],p.x-this.tw,p.y,this.tw*2,this.th*2);
      } else this.tile(x,y,1,1,r ? r.floor : ((x+y)%2 ? '#c9d3cf' : '#d0d9d4'),r ? r.line : '#b7c5c0');
    }
    if(world.officeZones) {
      for(const r of world.rooms) {
        this.tile(r.x+.05,r.y+.05,r.w-.1,r.h-.1,r.floor+'35');
      }
      this.tile(20.5,.5,3,59,'#718e862b');
      this.tile(20.5,.5,.07,59,'#6a89826b');
      this.tile(23.43,.5,.07,59,'#6a89826b');
      for(const r of world.rooms) {
        const y=r.y+(r.door.side==='south' ? r.h : 0);
        this.tile(r.x+r.door.offset-.2,y-.14,r.door.size+.4,.28,'#a3976a9c');
      }
    }
    if(this.config.exterior)this.drawOutdoorFloor();
    for(const r of this.config.mapLayout?.floors || []) {
      const colors={grass:'#98b783',path:'#d5cfb9',courtyard:'#c8c6b5',office:'#ded0b4',coral:'#c89077',blue:'#91aeb0'};
      if(colors[r.kind])this.tile(r.x,r.y,r.w,r.h,colors[r.kind]);
    }
    if(this.config.cozyStyle?.enabled) {
      for(const r of world.rooms.filter(r=>['reception','meeting','director','hr'].includes(r.id)))
        this.drawCozy('rug-office-warmgrey-2x3','sw',r.x+3,r.y+1.5);
    } else for(const r of world.rooms.filter(r=>['reception','meeting','director','tax'].includes(r.id))) {
      const x=r.x+3,y=r.y+2.2,w=6,h=3;
      this.tile(x,y,w,h,'#314f5724','#e3d5ad');
      this.polygon([this.project(x+.14,y+.14),this.project(x+w-.14,y+.14),
        this.project(x+w-.14,y+h-.14),this.project(x+.14,y+h-.14)],'#567a791c','#ffffff55');
    }
    this.ctx=original; this.floor={canvas:floor,x:minX-pad,y:-pad};
  }
  drawCharacter(p,player,moving,time,isNpc=false) {
    const c=this.ctx, q=this.project(p.x,p.y);
    if (player) {
      c.beginPath(); c.ellipse(q.x,q.y,22,10,0,0,Math.PI*2);
      c.fillStyle='#31b7a65c'; c.fill(); c.strokeStyle='#087e76'; c.lineWidth=2.5; c.stroke();
    }
    const definition=this.config.sprites?.[p.asset];
    if(definition && this.images.sprites?.[p.asset]) {
      const activity=p.trip?.phase==='rest' ? p.trip.spot.activity : null;
      const clip=moving ? 'walk' : activity==='coffee' ? 'drinking' : activity==='chat' ? 'waving' : 'idle';
      if(clip!=='idle' && !this.images.sprites[p.asset][clip])globalThis.ensureCharacterAnimation?.(p.asset,clip);
      const actualClip=this.images.sprites[p.asset][clip] ? clip : 'idle';
      const sheet=this.images.sprites[p.asset][actualClip];
      const offset=player ? 0 : (p.id?.charCodeAt(0) || 0)%7;
      const f=spriteFrame(definition,actualClip,p.facing,time,offset),s=definition.scale;
      const smoothing=c.imageSmoothingEnabled;c.imageSmoothingEnabled=false;
      c.drawImage(sheet,f.x,f.y,f.w,f.h,q.x-definition.anchor.x*s,q.y-definition.anchor.y*s,f.w*s,f.h*s);
      c.imageSmoothingEnabled=smoothing;
    } else {
      const sprite=p.facing==='north' ? (this.images.characters[p.asset+'_north'] || this.images.characters[p.asset]) : this.images.characters[p.asset];
      c.drawImage(sprite,q.x-34,q.y-84,68,92);
    }
    const label=player ? p.name+' · Bạn' : isNpc ? 'NPC · '+p.name : p.name;
    this.label(label,q.x,q.y-(player ? 91 : 87),
      player ? '#176c66' : isNpc ? '#82623b' : '#f7f1df',player || isNpc ? '#fff' : '#34474d',player ? 12 : 11);
    if(p.bubble && !player)this.label(p.bubble,q.x,q.y-111,'#fff8e4','#51452e',11);
  }
  draw(state,time) {
    const canvas=this.canvas,c=this.ctx,rect=canvas.getBoundingClientRect();
    const w=rect.width,h=rect.height,dpr=Math.min(window.devicePixelRatio||1,2);
    if (!w || !h) return;
    const bw=Math.round(w*dpr),bh=Math.round(h*dpr);
    if (canvas.width!==bw || canvas.height!==bh) {canvas.width=bw;canvas.height=bh;}
    c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,w,h);
    const world=this.config.world,exterior=this.config.exterior,jailed=!!state.jail;
    const bounds=jailed && exterior ? exterior.prisonBounds : {x:0,y:0,w:world.width,h:world.height};
    const minX=(bounds.x-bounds.y-bounds.h)*this.tw,maxX=(bounds.x+bounds.w-bounds.y)*this.tw;
    const minY=(bounds.x+bounds.y)*this.th,maxY=(bounds.x+bounds.y+bounds.w+bounds.h)*this.th;
    const fit=Math.min((w-32)/(maxX-minX),(h-36)/(maxY-minY));
    this.scale=this.zoom===0 ? Math.max(.08,fit) : Math.max(.45,Math.min(w/850,h/510))*this.zoom;
    const focus=this.zoom===0 ? {x:(minX+maxX)/2,y:(minY+maxY)/2} : this.project(state.player.x,state.player.y);
    this.offset={x:w/2-focus.x*this.scale,y:h/2+15-focus.y*this.scale};
    c.translate(this.offset.x,this.offset.y); c.scale(this.scale,this.scale);
    if (!this.floor) this.cacheFloor();
    if(exterior) {
      c.save();c.beginPath();
      for(const r of exterior.walkableAreas.filter(r=>isPrisonPosition({x:r.x+.1,y:r.y+.1},exterior)===jailed)) {
        const pts=[this.project(r.x,r.y),this.project(r.x+r.w,r.y),this.project(r.x+r.w,r.y+r.h),this.project(r.x,r.y+r.h)];
        pts.forEach((p,i)=>i ? c.lineTo(p.x,p.y) : c.moveTo(p.x,p.y));c.closePath();
      }
      c.clip();c.drawImage(this.floor.canvas,this.floor.x,this.floor.y);c.restore();
    } else c.drawImage(this.floor.canvas,this.floor.x,this.floor.y);
    if(!jailed)this.drawKoiPond(time);
    const visible=(p,left=110,top=140,right=110,bottom=40)=>{
      const x=p.x*this.scale+this.offset.x,y=p.y*this.scale+this.offset.y;
      return x-left*this.scale<w && x+right*this.scale>0 &&
        y-top*this.scale<h && y+bottom*this.scale>0;
    };
    if (state.target) {
      const p=this.project(state.target.x,state.target.y);
      c.beginPath();c.ellipse(p.x,p.y,13,6,0,0,Math.PI*2);c.strokeStyle='#087e76';c.lineWidth=2;c.stroke();
    }
    const draws=[];
    const playerScreen=this.project(state.player.x,state.player.y);
    const actor={x:playerScreen.x-22,y:playerScreen.y-102,w:44,h:106,depth:state.player.x+state.player.y};
    if(this.config.cozyStyle?.enabled && !jailed) {
      const dt=this.doorTime===null ? 1 : Math.min(.1,Math.max(0,(time-this.doorTime)/1000));
      this.doorTime=time;
      for(const door of this.doorways) {
        const near=[state.player,...state.npcs].some(p=>distanceToDoor(p.x,p.y,door)<1.25);
        const previous=this.doorOpen.get(door.id) || 0;
        const open=Math.max(0,Math.min(1,previous+(near ? 1 : -1)*dt*4));
        this.doorOpen.set(door.id,open);
        const p=this.project(door.x+door.width/2,door.y);
        if(!visible(p,100,140,100,50))continue;
        draws.push({depth:door.x+door.width/2+door.y,draw:()=>{
          const foreground=door.x+door.width/2+door.y>state.player.x+state.player.y;
          const q=this.project(state.player.x,state.player.y);
          const overlap=foreground && p.y>q.y-90 && p.y-125<q.y && Math.abs(p.x-q.x)<85;
          c.save();if(overlap)c.globalAlpha=.3;
          this.drawDoor(door,open);c.restore();
        }});
      }
    }
    for (const wall of this.walls) {
      if(!!wall.roomId?.startsWith('jail-')!==jailed)continue;
      const p=this.project(wall.x,wall.y);
      if (visible(p,50,Math.max(140,wall.height+7),50,25)) draws.push({depth:(wall.x+wall.y+wall.x2+wall.y2)/2,draw:()=>{
        const depth=(wall.x+wall.y+wall.x2+wall.y2)/2;
        const alpha=foregroundOpacity(this.wallBounds(wall),actor,depth);
        c.save();c.globalAlpha=alpha;this.drawWall(wall);c.restore();
      }});
    }
    if(!jailed) for (const item of this.config.furniture) {
      const p=this.project(item.x+item.w/2,item.y+item.h/2);
      const asset=this.config.assets.furniture[item.asset];
      if (!visible(p,asset.anchorX,asset.anchorY,asset.width-asset.anchorX,asset.height-asset.anchorY)) continue;
      draws.push({depth:item.x+item.y+(item.w+item.h)/2,draw:()=>{
        c.save();c.translate(0,-(item.elevation || 0)*44);
        if(this.pinkTone)c.filter='grayscale(.3) sepia(.55) hue-rotate(289deg) saturate(.9)';
        if(this.drawOfficeFixture(item) || this.cozyFurniture(item)){c.restore();return;}
        const id=item.facing==='north' && this.config.assets.furniture[item.asset+'_north'] ? item.asset+'_north' : item.asset;
        const a=this.config.assets.furniture[id];
        c.drawImage(this.images.furniture[id],p.x-a.anchorX,p.y-a.anchorY,a.width,a.height);
        c.restore();
      }});
    }
    if(!jailed)for(const item of [...(this.config.roomDecor || []),...(this.config.mapAttachments || [])]) {
      const p=this.project(item.x+item.w/2,item.y+item.h/2);
      if(visible(p,120,150,120,60))draws.push({depth:item.x+item.y+(item.w+item.h)/2+.01,
        draw:()=>{c.save();if(this.pinkTone)c.filter='grayscale(.3) sepia(.55) hue-rotate(289deg) saturate(.9)';
          this.drawOutdoorProp({...item,custom:true},state.player);c.restore();}});
    }
    for(const prop of [...(exterior?.props || []),...(state.tetDecor ? exterior?.tetProps || [] : [])]) {
      if(prop.hidden)continue;
      if(isPrisonPosition(prop,exterior)!==jailed)continue;
      const p=this.project(prop.x+prop.w/2,prop.y+prop.h/2);
      const depth=prop.x+prop.y+(prop.w+prop.h)/2+(prop.layer || 0)*.01;
      if(visible(p,220,260,220,80))draws.push({depth,draw:()=>{
        let alpha=foregroundOpacity(this.outdoorBounds(prop),actor,depth,prop.anchor==='point' ? .18 : .06);
        if(prop.asset.startsWith('park_fence_'))alpha=Math.min(alpha,proximityOpacity(prop,state.player));
        if(prop.asset==='tet_gate') {
          const gate={x:prop.x+prop.w/2-.3,y:prop.y+prop.h/2-1.9,w:.6,h:3.8};
          alpha=Math.min(alpha,proximityOpacity(gate,state.player));
        }
        c.save();c.globalAlpha=alpha;
        if(this.pinkTone && !['park_tree','park_tree_warm','koi_sign'].includes(prop.asset))
          c.filter='grayscale(.3) sepia(.55) hue-rotate(289deg) saturate(.9)';
        this.drawOutdoorProp(prop,state.player);c.restore();
      }});
    }
    if(!jailed)for (const p of state.npcs) if (visible(this.project(p.x,p.y)))
      draws.push({depth:p.x+p.y,draw:()=>this.drawCharacter(p,false,p.moving,time,true)});
    const nearbyPlayers=playersInSameArea(state.remotePlayers,jailed,exterior);
    for(const p of nearbyPlayers)if(visible(this.project(p.x,p.y)))
      draws.push({depth:p.x+p.y,draw:()=>this.drawCharacter(p,false,p.moving,time)});
    draws.push({depth:state.player.x+state.player.y,draw:()=>this.drawCharacter(state.player,true,state.moving,time)});
    draws.sort((a,b)=>a.depth-b.depth).forEach(d=>d.draw());
    if(state.getChatBubble) {
      const people=[{...state.player,id:state.localPlayerId},...nearbyPlayers];
      for(const person of people) {
        const text=state.getChatBubble(person.id),p=this.project(person.x,person.y);
        if(text && visible(p))this.chatBubble(text,p.x,p.y-105);
      }
    }
    if(!jailed)for (const r of world.rooms) {
      const x=r.x+r.door.offset+r.door.size/2;
      const y=r.y+(r.door.side==='south' ? r.h : 0);
      const p=this.project(x,y,68);
      if (visible(p)) this.label(r.name,p.x,p.y);
    }
    for(const area of exterior?.areas || []) {
      if((area.id==='jail')!==jailed)continue;
      const p=this.project(area.labelAt.x,area.labelAt.y);
      if(visible(p))this.label(area.name,p.x,p.y-24,area.id==='jail' ? '#48565f' : '#336449');
    }
  }
}
