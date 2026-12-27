import * as THREE from './vendor/three.module.js?v=03f74957bb058a72';
import {createCharacter} from './lib/characters.js?v=03f74957bb058a72';
import {createProp} from './lib/props.js?v=03f74957bb058a72';
import {pose} from './lib/animations.js?v=03f74957bb058a72';
import {configureFurniture,FurnitureController,furnitureProfile} from './lib/furniture.js?v=03f74957bb058a72';
import {shadow} from './lib/shapes.js?v=03f74957bb058a72';
import {floorRegions,partitionFloor} from './chill-floor.js?v=03f74957bb058a72';
import {chairTarget,roomDoorLabel} from './chill-layout.js?v=03f74957bb058a72';

const PPU=40*Math.SQRT2;
const facingYaw={S:Math.PI/4,SW:0,W:-Math.PI/4,NW:-Math.PI/2,N:-3*Math.PI/4,NE:Math.PI,E:3*Math.PI/4,SE:Math.PI/2,
  south:Math.PI/4,north:-3*Math.PI/4,east:3*Math.PI/4,west:-Math.PI/4};
const unit=new THREE.BoxGeometry(1,1,1),matrix=new THREE.Matrix4();
const colorMaterial=new Map();
const mat=color=>{if(!colorMaterial.has(color))colorMaterial.set(color,new THREE.MeshStandardMaterial({color,roughness:.9}));return colorMaterial.get(color);};
const inside=(p,r)=>p.x>=r.x && p.x<r.x+r.w && p.y>=r.y && p.y<r.y+r.h;
const prison=(p,config)=>inside(p,config.exterior.prisonBounds);
const rectDistance=(p,r)=>Math.hypot(Math.max(r.x-p.x,0,p.x-r.x-r.w),Math.max(r.y-p.y,0,p.y-r.y-r.h));
const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(resolve));

function roseColor(source) {
  const {h,s,l}=source.getHSL({},THREE.SRGBColorSpace);
  if(l<.13 || (h>.47 && h<.58 && s>.32))return source.clone();
  const hue=h<.13 || h>.89 ? .965 : h<.48 ? .935 : .905;
  return new THREE.Color().setHSL(hue,Math.min(.55,Math.max(.19,s*.67)),
    Math.min(.9,Math.max(.19,l)),THREE.SRGBColorSpace);
}

function floorMaterial(kind) {
  const colors={office:['#ded0b4','#c5b79e','#e8dcc6'],courtyard:['#c8c6b5','#adae9e','#d3d1c1'],
    grass:['#83a86f','#72965d','#94b87d'],path:['#d5cfb9','#bbb7a6','#ddd7c3'],
    coral:['#c89077','#b97f69','#d29982'],blue:['#91aeb0','#809d9f','#9bb9ba'],prison:['#aeb3a7','#989f94','#b8bdb1']};
  const [base,seam,light]=colors[kind],canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');c.fillStyle=base;c.fillRect(0,0,256,256);
  if(kind==='grass') {
    // Seeded scatter keeps the lawn natural and stable between frames.
    let seed=9173;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<75;i++) {
      const x=20+random()*216,y=20+random()*216,r=5+random()*15;
      const tint=c.createRadialGradient(x,y,0,x,y,r);tint.addColorStop(0,i%2 ? seam+'55' : light+'55');
      tint.addColorStop(1,i%2 ? seam+'00' : light+'00');c.fillStyle=tint;c.fillRect(x-r,y-r,2*r,2*r);
    }
    c.globalAlpha=.55;
    for(let i=0;i<1100;i++) {
      const x=3+random()*250,y=5+random()*248,s=.5+random()*.7;
      c.strokeStyle=i%3 ? seam : light;c.lineWidth=.65;c.beginPath();
      c.moveTo(x-1.4*s,y-2.3*s);c.quadraticCurveTo(x,y-1.3*s,x,y);
      c.moveTo(x+1.7*s,y-3*s);c.quadraticCurveTo(x+.2*s,y-1.4*s,x,y);c.stroke();
    }
    c.globalAlpha=1;
  } else if(kind==='coral' || kind==='blue') {
    for(let i=0;i<650;i++){const x=(i*73+19)%256,y=(i*151+37)%256;c.fillStyle=i%2 ? seam : light;c.fillRect(x,y,kind==='grass' ? 2 : 1,2);}
  } else {
    for(let row=0;row<4;row++)for(let col=-1;col<4;col++) {
      const x=col*64+(row%2)*32,y=row*64;
      c.fillStyle=(row+col+8)%3===0 ? light : base;c.fillRect(x+1,y+1,62,62);
      c.fillStyle=seam;c.fillRect(x,y,64,1);c.fillRect(x,y,1,64);
    }
    c.globalAlpha=.22;for(let i=0;i<900;i++){c.fillStyle=i%2 ? seam : light;c.fillRect((i*67)%256,(i*137)%256,2,1);}c.globalAlpha=1;
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;
  const material=new THREE.MeshStandardMaterial({map:texture,roughness:1});
  material.userData.floorKind=kind;return material;
}

function buildFloorSurface(parent,regions) {
  const groups=new Map();
  for(const cell of regions) {
    if(!groups.has(cell.kind))groups.set(cell.kind,{positions:[],uv:[],indices:[]});
    const g=groups.get(cell.kind),n=g.positions.length/3,{x,y,w,h}=cell;
    for(const [a,b] of [[x,y],[x,y+h],[x+w,y+h],[x+w,y]]){g.positions.push(a,0,b);g.uv.push(a/4,b/4);}
    g.indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  for(const [kind,g] of groups) {
    const geometry=new THREE.BufferGeometry();geometry.setIndex(g.indices);
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(g.positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(g.uv,2));geometry.computeVertexNormals();
    parent.add(new THREE.Mesh(geometry,floorMaterial(kind)));
  }
}

// GPU instances share the source geometry; chunks preserve frustum culling on the large map.
function instanceStatic(root,source) {
  source.updateMatrixWorld(true);const batches=new Map();
  source.traverse(node=>{
    if(!node.isMesh || node.isSkinnedMesh || Array.isArray(node.material))return;
    const point=new THREE.Vector3().setFromMatrixPosition(node.matrixWorld);
    const key=[Math.floor(point.x/8),Math.floor(point.z/8),node.geometry.uuid,node.material.uuid].join(':');
    if(!batches.has(key))batches.set(key,{geometry:node.geometry,material:node.material,transforms:[]});
    batches.get(key).transforms.push(node.matrixWorld.clone());
  });
  for(const batch of batches.values()) {
    const mesh=new THREE.InstancedMesh(batch.geometry,batch.material,batch.transforms.length);
    batch.transforms.forEach((transform,index)=>mesh.setMatrixAt(index,transform));
    mesh.computeBoundingSphere();root.add(mesh);
  }
  source.clear();
}

export class ChillRenderer {
  constructor(canvas,config,images,walls) {
    this.canvas=canvas;this.config=config;this.settings=config.originalAssets;this.images=images;
    this.tw=config.game.tileWidth/2;this.th=config.game.tileHeight/2;this.zoom=1;this.scale=1;this.offset={x:0,y:0};
    configureFurniture(this.settings.interactions);
    this.gpu=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    this.gpu.outputColorSpace=THREE.SRGBColorSpace;this.gpu.toneMapping=THREE.ACESFilmicToneMapping;this.gpu.toneMappingExposure=1.05;
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#dce5d5');
    this.scene.add(new THREE.HemisphereLight('#fff2d6','#a5b69c',1.8));
    this.sun=new THREE.DirectionalLight('#fff0d2',3.6);this.sun.position.set(-8,15,7);this.scene.add(this.sun);
    const fill=new THREE.DirectionalLight('#d5e6db',.65);fill.position.set(8,7,-6);this.scene.add(fill);
    this.scene.add(new THREE.AmbientLight('#f8ebd7',.25));
    this.camera=new THREE.OrthographicCamera(-10,10,10,-10,.1,500);
    this.worldRoot=new THREE.Group();this.jailRoot=new THREE.Group();this.tetRoot=new THREE.Group();
    this.scene.add(this.worldRoot,this.jailRoot,this.tetRoot);
    this.actorRoot=new THREE.Group();this.scene.add(this.actorRoot);
    this.waterRoot=new THREE.Group();this.worldRoot.add(this.waterRoot);
    const dropShape=new THREE.SphereGeometry(.045,8,6),dropMaterial=new THREE.MeshStandardMaterial({color:'#8fd8e5',emissive:'#368f9e',emissiveIntensity:.35});
    this.waterDrops=Array.from({length:18},()=>{const drop=new THREE.Mesh(dropShape,dropMaterial);drop.visible=false;this.waterRoot.add(drop);return drop;});
    this.overlay=document.createElement('canvas');this.overlay.className='chill-labels';this.overlay.setAttribute('aria-hidden','true');canvas.after(this.overlay);
    this.ctx=this.overlay.getContext('2d');this.actors=new Map();this.templates=new Map();this.seats=new Map();this.doorLeaves=[];this.slidingDoors=[];this.occluders=[];
    this.koiFish=[];this.koiRipples=[];
    this.controller=new FurnitureController([],this.actorRoot,this.settings.actions);
    this.ray=new THREE.Raycaster();this.plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);this.frame=0;
    this.selection=new THREE.Mesh(new THREE.RingGeometry(.31,.36,48),new THREE.MeshBasicMaterial({color:'#258f7b',side:THREE.DoubleSide,transparent:true,opacity:.85}));
    this.selection.rotation.x=-Math.PI/2;this.selection.position.y=.025;this.scene.add(this.selection);
    this.destination=this.selection.clone();this.destination.material=this.selection.material.clone();this.destination.scale.setScalar(.6);this.scene.add(this.destination);
    this.buildWorld(walls);
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.contextLost=true;document.getElementById('loading-banner').hidden=false;document.getElementById('loading-banner').textContent='Đồ họa đang khôi phục…';});
    canvas.addEventListener('webglcontextrestored',()=>{this.contextLost=false;document.getElementById('loading-banner').hidden=true;});
  }
  project(x,y,z=0){return {x:(x-y)*this.tw,y:(x+y)*this.th-z};}
  unproject(x,y){return {x:(x/this.tw+y/this.th)/2,y:(y/this.th-x/this.tw)/2};}
  screenToWorld(x,y) {
    const rect=this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(x/rect.width*2-1,1-y/rect.height*2),this.camera);
    const hit=this.ray.ray.intersectPlane(this.plane,new THREE.Vector3());return hit ? {x:hit.x,y:hit.z} : {x:0,y:0};
  }
  template(id){if(!this.templates.has(id))this.templates.set(id,createProp(id));return this.templates.get(id).clone(true);}
  setPinkTone(enabled) {
    if(this.pinkTone===enabled)return;
    this.pinkTone=enabled;
    const replacements=new Map(),created=new Set();
    const swap=material=>{
      if(!material?.color || material.transparent && material.opacity<.8)return material;
      if(material.map && !material.userData.floorKind)return material;
      if(!replacements.has(material)) {
        const themed=material.clone();
        if(material.userData.floorKind) {
          if(!['grass','prison'].includes(material.userData.floorKind))
            themed.color.set(({office:'#ffe0ea',courtyard:'#f5d6e1',path:'#ffe3e9',
              coral:'#f3c5d7',blue:'#e4c2de'})[material.userData.floorKind]);
        } else themed.color.copy(roseColor(material.color));
        replacements.set(material,themed);created.add(themed);
      }
      return replacements.get(material);
    };
    for(const root of [this.worldRoot,this.jailRoot,this.tetRoot])root.traverse(node=>{
      if(!node.isMesh)return;
      if(enabled) {
        node.userData.originalThemeMaterial=node.material;
        node.material=Array.isArray(node.material)?node.material.map(swap):swap(node.material);
      } else if(node.userData.originalThemeMaterial) {
        node.material=node.userData.originalThemeMaterial;
        delete node.userData.originalThemeMaterial;
      }
    });
    for(const wall of this.occluders) {
      if(enabled){wall.originalThemeMaterials=wall.materials;wall.materials=wall.materials.map(swap);}
      else if(wall.originalThemeMaterials){wall.materials=wall.originalThemeMaterials;delete wall.originalThemeMaterials;}
    }
    if(!enabled){for(const material of this.pinkThemeMaterials || [])material.dispose();this.pinkThemeMaterials=null;}
    else this.pinkThemeMaterials=created;
    this.scene.background.set(enabled?'#eddee5':'#dce5d5');
  }
  slab(parent,x,y,w,h,color,height=.08,elevation=-.04) {
    const node=new THREE.Mesh(unit,mat(color));node.position.set(x+w/2,elevation,y+h/2);node.scale.set(w,height,h);parent.add(node);return node;
  }
  sign(parent,text,x,y,z,width,color='#315b4b') {
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
    const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,512,96);
    ctx.strokeStyle='#d6b87b';ctx.lineWidth=6;ctx.strokeRect(5,5,502,86);
    ctx.fillStyle='#fff3d8';ctx.font='bold 43px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,49,472);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,.62),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
    mesh.rotation.y=Math.PI/2;mesh.position.set(x,y,z);parent.add(mesh);
  }
  roomPlaque(room,parent) {
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=100;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#315b4b';ctx.beginPath();ctx.roundRect(3,3,506,94,15);ctx.fill();
    ctx.strokeStyle='#d5b678';ctx.lineWidth=5;ctx.stroke();
    ctx.fillStyle='#fff1d6';ctx.font='bold 40px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(room.name,256,51,478);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const at=roomDoorLabel(room),width=Math.min(room.door.size-.28,2.65);
    this.slab(parent,at.x-width/2,at.y-.065,width,.13,'#315b4b',.48,2.47);
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(width-.08,.40),
      new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
    plaque.position.set(at.x,2.47,at.y+.073);parent.add(plaque);
  }
  buildFacade(props) {
    const segments=props.filter(p=>p.asset.startsWith('office_facade_'));
    const root=new THREE.Group();this.worldRoot.add(root);
    const glass=new THREE.MeshStandardMaterial({color:'#a8d1c8',roughness:.12,metalness:.04,transparent:true,opacity:.43,side:THREE.DoubleSide,depthWrite:false});
    const frame='#365d52',stone='#e9ddc6',base='#a9a991',trim='#caa477';
    for(const part of segments) {
      const y=part.y,h=part.h;
      if(part.asset==='office_facade_entry') {
        // The collision gap stays six units wide while the glass leaves slide sideways.
        this.slab(root,43.94,y,.18,.17,stone,2.75,1.375);
        this.slab(root,43.94,y+h-.17,.18,.17,stone,2.75,1.375);
        this.slab(root,43.91,y,.23,h,frame,.17,2.7);
        this.slab(root,43.91,y,.23,h,trim,.12,.12);
        for(const side of [-1,1]) {
          const width=h/2-.16;
          const leaf=new THREE.Group();this.worldRoot.add(leaf);
          const z=side<0 ? y+.12+width/2 : y+h-.12-width/2;
          leaf.position.set(44.04,0,z);
          const panel=new THREE.Mesh(unit,glass);panel.scale.set(.055,2.36,width);panel.position.y=1.4;leaf.add(panel);
          this.slab(leaf,-.04,-width/2,.08,width,frame,.07,.25);
          this.slab(leaf,-.04,-width/2,.08,width,frame,.07,2.54);
          this.slab(leaf,-.04,side<0 ? width/2-.055 : -width/2,.08,.055,frame,2.34,1.4);
          this.slab(leaf,.005,side<0 ? width/2-.36 : -width/2+.30,.035,.07,trim,.34,1.2);
          this.slidingDoors.push({leaf,x:44,y:y+h/2,side,closed:z,range:width-.28,open:0});
        }
        this.slab(root,43.68,y-.2,.65,h+.4,base,.07,.03);
        this.sign(this.worldRoot,'SẢNH · SÂN VĂN PHÒNG',44.27,2.66,y+h/2,3.7);
      } else {
        this.slab(root,43.93,y,.18,h,stone,2.5,1.25);
        this.slab(root,43.84,y,.35,h,base,.24,.12);
        this.slab(root,43.83,y,.36,h,trim,.1,2.52);
        if(Math.round(y/1.5)%4!==3) {
          const pane=new THREE.Mesh(unit,glass);pane.position.set(44.055,1.48,y+h/2);pane.scale.set(.025,1.28,h-.34);root.add(pane);
          this.slab(root,44.058,y+.14,.025,h-.28,frame,.07,.82);
          this.slab(root,44.058,y+.14,.025,h-.28,frame,.07,2.12);
          this.slab(root,44.058,y+.14,.025,.06,frame,1.35,1.47);
          this.slab(root,44.058,y+h-.2,.025,.06,frame,1.35,1.47);
        }
      }
    }
    instanceStatic(this.worldRoot,root);
  }
  buildGardenBoundary(props) {
    const root=new THREE.Group();this.worldRoot.add(root);
    const fenceParts=props.filter(p=>p.asset.startsWith('park_fence_'));
    for(const p of fenceParts) {
      const alongX=p.asset.endsWith('_x'),length=1.5;
      const x=p.x+(alongX ? .75 : .07),z=p.y+(alongX ? .07 : .75);
      this.slab(root,x-(alongX ? length/2 : .12),z-(alongX ? .12 : length/2),alongX ? length : .24,alongX ? .24 : length,'#b8ae96',.33,.15);
      for(const level of [.68,1.16])this.slab(root,x-(alongX ? length/2 : .035),z-(alongX ? .035 : length/2),alongX ? length : .07,alongX ? .07 : length,'#31594a',.09,level);
      for(let i=0;i<=4;i++) {
        const offset=-.71+i*.355,px=x+(alongX ? offset : 0),pz=z+(alongX ? 0 : offset);
        this.slab(root,px-.027,pz-.027,.054,.054,'#31594a',1.32,.85);
      }
      for(const offset of [-.72,.72]) {
        const px=x+(alongX ? offset : 0),pz=z+(alongX ? 0 : offset);
        this.slab(root,px-.10,pz-.10,.2,.2,'#3a6653',1.5,.75);
        this.slab(root,px-.13,pz-.13,.26,.26,'#d6b372',.14,1.55);
      }
    }
    instanceStatic(this.worldRoot,root);
    const gate=props.find(p=>p.asset==='garden_gate');if(!gate)return;
    const y=gate.y,end=y+gate.h,x=gate.x+.07;
    for(const z of [y,end]) {
      this.slab(this.worldRoot,x-.36,z-.36,.72,.72,'#d9ccb0',2.55,1.275);
      this.slab(this.worldRoot,x-.43,z-.43,.86,.86,'#77917b',.22,2.62);
      this.slab(this.worldRoot,x-.3,z-.3,.6,.6,'#c6a267',.18,2.82);
    }
    this.slab(this.worldRoot,x-.19,y,.38,gate.h,'#31594a',.24,2.52);
    this.slab(this.worldRoot,x-.24,y+.45,.48,gate.h-.9,'#c6a267',.08,2.73);
    this.sign(this.worldRoot,'CÔNG VIÊN KẾ TOÁN CHILL',x+.28,2.38,y+gate.h/2,4.1);
    this.slab(this.worldRoot,x-.25,y+gate.h/2-.37,.5,.74,'#3f6f59',.14,3.04);
  }
  buildKoiGarden() {
    const pond=this.config.exterior.koiPond,{x:cx,y:cz}=pond.center;
    const {x:outerX,y:outerZ}=pond.outerRadius,{x:waterX,y:waterZ}=pond.waterRadius;
    const shape=(rx,rz)=>{
      const path=new THREE.Shape();
      for(let i=0;i<=64;i++){
        const a=i*Math.PI*2/64,edge=1+.022*Math.sin(a*5)+.013*Math.cos(a*9);
        const x=rx*Math.cos(a)*edge,z=-rz*Math.sin(a)*edge;
        if(i===0)path.moveTo(x,z);else path.lineTo(x,z);
      }
      path.closePath();return path;
    };
    const surface=(rx,rz,color,height,options={})=>{
      const geometry=new THREE.ShapeGeometry(shape(rx,rz));geometry.rotateX(-Math.PI/2);
      const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.42,side:THREE.DoubleSide,...options}));
      mesh.position.set(cx,height,cz);this.worldRoot.add(mesh);return mesh;
    };
    surface(outerX+.58,outerZ+.58,'#c9bea4',.012);
    surface(outerX,outerZ,'#b8ae92',.015);
    surface(outerX-.32,outerZ-.32,'#ded1b1',.025);
    surface(waterX,waterZ,'#367c80',.037);
    surface(waterX-.13,waterZ-.13,'#65aeb0',.047,{metalness:.08,roughness:.23});
    const rockShape=new THREE.DodecahedronGeometry(1,0),rockColors=['#c9c1a7','#aeb39f','#ddd1b1','#9ba99b'];
    for(let i=0;i<70;i++){
      const a=i*Math.PI*2/70,edge=1+.022*Math.sin(a*5)+.013*Math.cos(a*9);
      const rock=new THREE.Mesh(rockShape,mat(rockColors[i%rockColors.length]));
      rock.position.set(cx+(waterX+.22)*Math.cos(a)*edge,.055,cz+(waterZ+.22)*Math.sin(a)*edge);
      rock.rotation.y=a*3;rock.scale.set(.34+(i%4)*.055,.10+(i%3)*.02,.28+(i%5)*.035);
      this.staticGroup.add(rock);
    }
    const lilyShape=new THREE.CylinderGeometry(.27,.29,.025,18);
    for(const [i,[u,v]] of [[-.64,-.37],[-.34,.61],[.18,-.68],[.67,.36],[.54,-.31],[-.72,.13],[.01,.70]].entries()){
      const lily=new THREE.Group();lily.position.set(cx+u*waterX,.07,cz+v*waterZ);
      const pad=new THREE.Mesh(lilyShape,mat(i%2 ? '#4c845e' : '#649967'));pad.rotation.y=i*.8;lily.add(pad);
      for(let petal=0;petal<5;petal++){
        const a=petal*Math.PI*2/5,mesh=new THREE.Mesh(new THREE.SphereGeometry(.065,8,6),mat(i%2 ? '#f1d3c7' : '#f7e2c9'));
        mesh.position.set(Math.cos(a)*.065,.055,Math.sin(a)*.065);mesh.scale.y=.52;lily.add(mesh);
      }
      this.staticGroup.add(lily);
    }
    const reedStem=new THREE.CylinderGeometry(.013,.018,.60,6),reedHead=new THREE.SphereGeometry(.075,8,6);
    for(const a of [.28,1.10,2.1,3.38,4.2,5.34])for(let i=0;i<5;i++){
      const x=cx+(waterX+.10)*Math.cos(a)+(i-2)*.12,z=cz+(waterZ+.10)*Math.sin(a)+(i%2)*.11;
      const stem=new THREE.Mesh(reedStem,mat('#6d986d'));stem.position.set(x,.34,z);stem.rotation.z=(i-2)*.11;this.staticGroup.add(stem);
      const head=new THREE.Mesh(reedHead,mat(i%2 ? '#9d815d' : '#7f7951'));head.position.set(x,.66+(i%3)*.04,z);head.scale.set(.6,1.4,.6);this.staticGroup.add(head);
    }
    const bodyShape=new THREE.SphereGeometry(1,12,8),eyeShape=new THREE.SphereGeometry(.018,6,5),tailShape=new THREE.ConeGeometry(.16,.28,3);
    const colors=['#f5e7cd','#f1cf9b','#f5e7cd','#e7e3d8','#f6d9ad','#eae9db','#eee0cb','#f7ead6'];
    for(let i=0;i<pond.fishCount;i++){
      const fish=new THREE.Group(),body=new THREE.Mesh(bodyShape,mat(colors[i%colors.length]));body.scale.set(.19,.075,.43);fish.add(body);
      for(const [j,z] of [.16,-.13].entries()){
        const patch=new THREE.Mesh(bodyShape,mat((i+j)%4===0 ? '#3d4e49' : '#d9895d'));
        patch.position.set((j ? -.04 : .04),.065,z);patch.scale.set(.10,.018,.105);fish.add(patch);
      }
      const tail=new THREE.Mesh(tailShape,mat(i%3===0 ? '#d9895d' : colors[i%colors.length]));
      tail.position.z=-.48;tail.rotation.x=-Math.PI/2;fish.add(tail);
      for(const side of [-1,1]){const eye=new THREE.Mesh(eyeShape,mat('#334947'));eye.position.set(side*.13,.035,.31);fish.add(eye);}
      this.worldRoot.add(fish);this.koiFish.push({fish,tail,phase:i*Math.PI*2/pond.fishCount,
        rx:2.9+(i%3)*1.15,rz:2.65+(i%3)*1.10,speed:.16+(i%4)*.025,cx,cz});
    }
    for(const [i,[u,v]] of [[-.31,-.30],[.38,.34],[-.52,.47],[.55,-.44]].entries()){
      const ring=new THREE.Mesh(new THREE.RingGeometry(.29,.31,32),
        new THREE.MeshBasicMaterial({color:'#e8f8e8',transparent:true,opacity:.25,side:THREE.DoubleSide,depthWrite:false}));
      ring.rotation.x=-Math.PI/2;ring.position.set(cx+u*waterX,.065,cz+v*waterZ);this.worldRoot.add(ring);
      this.koiRipples.push({ring,phase:i*1.45});
    }
  }
  prop(parent,source,id,key,{yaw=0,scale=1,seat=false}={}) {
    const node=this.template(id);node.position.set(source.x+source.w/2,source.elevation || 0,source.y+source.h/2);node.rotation.y=yaw;node.scale.setScalar(scale);
    const target=seat ? parent : this.staticGroup;target.add(node);
    if(seat && node.userData.interactionProfile) {
      node.userData.gameId=key;this.seats.set(key,{prop:node,source,id,key,label:furnitureProfile(id).label});this.controller.props.push(node);
    }
    return node;
  }
  buildWorld(walls) {
    const config=this.config,exterior=config.exterior;
    const cells=partitionFloor(floorRegions(config));
    buildFloorSurface(this.worldRoot,cells.filter(c=>c.kind!=='prison'));
    buildFloorSurface(this.jailRoot,cells.filter(c=>c.kind==='prison'));
    this.staticGroup=new THREE.Group();
    for(const item of config.roomDecor || []) {
      const node=this.prop(this.worldRoot,item,item.asset,item.id,{yaw:item.yaw || 0});
      if(item.asset==='executive_rug'){node.scale.x=item.w/4.4;node.scale.z=item.h/2.8;}
    }
    for(const item of config.furniture) {
      let id=this.settings.furniture[item.asset];
      if(item.asset==='chair') {
        if(item.id==='reception-6' || item.id==='director-5' || item.id.startsWith('tax-'))id='executive_chair';
        else if(item.id.startsWith('director-'))id='lounge_chair';
        else if(item.id.startsWith('meeting-'))id='conference_chair';
        else if(item.id.startsWith('reception-'))id='lounge_chair';
        else if(item.id.startsWith('pantry-'))id='visitor_chair';
      }
      if(item.asset==='sofa' && /^(reception|director)-/.test(item.id))id='lounge_sofa';
      if(item.id.startsWith('director-'))id=({executive:'executive_desk',roundtable:'executive_coffee_table',
        cabinet:'executive_credenza',shelf:'executive_bookcase'})[item.asset] || id;
      if(item.id==='director-11')id='executive_floor_lamp';
      if(item.id==='director-12')id='executive_globe';
      if(!id)throw Error('Unmapped office asset '+item.asset);
      const target=item.asset==='chair' ? chairTarget(item,config.furniture) : null;
      let yaw=target ? target.yaw : item.facing==='north' ? Math.PI : 0;
      if(item.id.startsWith('director-') && ['shelf','cabinet'].includes(item.asset))yaw=0;
      if(['desk','executive'].includes(item.asset)) {
        const chair=config.furniture.filter(c=>c.asset==='chair' && chairTarget(c,[item])?.item===item)
          .sort((a,b)=>Math.hypot(a.x+a.w/2-item.x-item.w/2,a.y+a.h/2-item.y-item.h/2)-Math.hypot(b.x+b.w/2-item.x-item.w/2,b.y+b.h/2-item.y-item.h/2))[0];
        if(chair)yaw=Math.atan2(chair.x+chair.w/2-item.x-item.w/2,chair.y+chair.h/2-item.y-item.h/2);
      }
      yaw=item.editorAbsoluteYaw ?? (yaw+(item.editorYaw || 0));
      const interactive=!!furnitureProfile(id);
      const node=this.prop(this.worldRoot,item,id,item.id,{yaw,seat:interactive});
      if(item.asset==='conference'){node.scale.x=item.w/2.5;node.scale.z=item.h/1.1;}
      if(item.id.startsWith('director-')) {
        const source={executive_desk:[3.25,1.2],executive_coffee_table:[1.7,.96],
          executive_credenza:[2.3,.68],executive_bookcase:[1.65,.55],lounge_sofa:[1.9,.76]}[id];
        if(source){node.scale.x=item.w/source[0];node.scale.z=item.h/source[1];}
      }
      if(['desk','executive','counter'].includes(item.asset)) {
        if(!config.mapAttachments) {
          const computer=this.template('computer');computer.position.set(0,item.asset==='counter' ? 1.08 : id==='executive_desk' ? .96 : .93,0);node.add(computer);
          if(item.asset==='counter')computer.rotation.y=Math.PI;
          if(item.id==='shop-1') {
            const second=this.template('computer');second.position.set(.56,1.08,0);
            second.rotation.y=Math.PI;node.add(second);
          }
          const documents=this.template('documents');documents.position.set(-.50,item.asset==='counter' ? 1.08 : .93,.1);node.add(documents);
          if(item.asset==='counter') {computer.scale.x=.4;documents.scale.x=.4;}
          else if(id==='executive_desk') {
            documents.position.y=.96;
            for(const [asset,x,z] of [['desk_lamp',-1.30,-.34],['pen_cup',1.19,-.25],['calculator',1.10,.27]]) {
              const detail=this.template(asset);detail.position.set(x,.96,z);node.add(detail);
            }
          }
        }
        if(item.asset==='counter')node.scale.x=2.5;
        else if(id!=='executive_desk')node.scale.x=1.35;
      }
      if((item.asset==='printer' || item.asset==='scanner') && !item.elevation) {
        node.position.y=.86;const pedestal=this.template('cabinet');pedestal.position.copy(node.position);pedestal.position.y=0;this.staticGroup.add(pedestal);
      }
      if(item.asset==='coffee' && !config.mapAttachments) {
        const machine=this.template('coffee_machine');machine.position.set(-.25,.87,0);node.add(machine);
        const mug=this.template('mug');mug.position.set(.40,.87,.1);node.add(mug);
      }
    }
    for(const item of config.mapAttachments || [])
      this.prop(this.worldRoot,item,item.asset,item.id,{yaw:item.yaw || 0});
    // Replace every outdoor object; original footprints remain the pathfinding source.
    for(const [index,item] of exterior.props.entries()) {
      if(item.hidden)continue;
      if(item.asset.startsWith('office_facade_') || item.asset.startsWith('park_fence_') || item.asset==='garden_gate')continue;
      const id=item.custom ? item.asset : this.settings.outdoors[item.asset];if(!id)throw Error('Unmapped outdoor asset '+item.asset);
      const jail=prison(item,config),parent=jail ? this.jailRoot : this.worldRoot;
      if(jail)continue;
      const yaw=item.yaw ?? (/_v$|fence_y$/.test(item.asset) ? Math.PI/2 : 0);
      this.prop(parent,item,id,'outdoor-'+index,{yaw,scale:id.startsWith('tree_') ? 1.25 : 1,seat:!!furnitureProfile(id)});
    }
    instanceStatic(this.worldRoot,this.staticGroup);
    this.buildFacade(exterior.props);
    this.buildGardenBoundary(exterior.props);
    this.buildKoiGarden();
    instanceStatic(this.worldRoot,this.staticGroup);
    this.buildWalls(walls.filter(w=>!w.roomId?.startsWith('jail-')),this.worldRoot);
    this.buildDoors(config.world.rooms,this.worldRoot);
    this.buildJail(walls);
    this.staticGroup=new THREE.Group();
    for(const [index,item] of exterior.tetProps.entries()) {
      if(item.hidden)continue;
      const id=this.settings.outdoors[item.asset];this.prop(this.tetRoot,item,id,'tet-'+index);
    }
    instanceStatic(this.tetRoot,this.staticGroup);
    this.staticGroup=null;
  }
  buildWalls(walls,parent) {
    const sides=new Map();
    for(const wall of walls) {
      const key=wall.roomId+':'+wall.side;
      if(!sides.has(key))sides.set(key,[]);
      sides.get(key).push(wall);
    }
    const glass=new THREE.MeshStandardMaterial({color:'#a9d4ca',roughness:.2,metalness:.06,
      transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide});
    for(const segments of sides.values()) {
      const first=segments[0],horizontal=first.y===first.y2,front=first.side==='south' || first.side==='east';
      const jail=first.roomId.startsWith('jail-'),director=first.roomId==='director';
      const axis=horizontal ? 'x' : 'y',line=horizontal ? first.y : first.x;
      segments.sort((a,b)=>a[axis]-b[axis]);
      const runs=[];
      for(const wall of segments) {
        const start=wall[axis],end=start+1,last=runs.at(-1);
        if(last && Math.abs(last.end-start)<1e-6)last.end=end;
        else runs.push({start,end});
      }
      for(const run of runs) {
        const group=new THREE.Group(),length=run.end-run.start;
        const beam=(start,span,height,elevation,color,thickness=.15)=>{
          if(span<=.001)return;
          this.slab(group,horizontal ? start : line-thickness/2,horizontal ? line-thickness/2 : start,
            horizontal ? span : thickness,horizontal ? thickness : span,color,height,elevation);
        };
        if(front) {
          beam(run.start,length,.30,.15,jail ? '#91a09c' : director ? '#d9c49f' : '#e8dfcc');
          beam(run.start,length,.09,.34,jail ? '#637a7c' : director ? '#ad8355' : '#d3af75',.19);
          beam(run.start,length,.085,.045,jail ? '#677b7d' : '#81917a',.18);
          // Cutaway walls need a solid backing where the editor mounts artwork.
          const mounted=(this.config.mapLayout?.objects || []).filter(o=>o.mount?.type==='wall' &&
            o.mount.room===first.roomId && o.mount.side===first.side);
          const spans=mounted.map(o=>{
            const room=this.config.world.rooms.find(r=>r.id===first.roomId);
            const center=(horizontal?room.x:room.y)+o.mount.along,half=Math.max(o.w,o.h)/2+.14;
            return [Math.max(run.start,center-half),Math.min(run.end,center+half)];
          }).filter(([a,b])=>b>a);
          for(const [a,b] of spans) {
            beam(a,b-a,2.04,1.40,director ? '#d9c49f' : '#e8dfcc');
            beam(a,b-a,.09,2.42,director ? '#ad8355' : '#d3af75',.19);
          }
        } else {
          const panel=jail ? '#879590' : director ? '#d9c49f' : '#eee8d9';
          beam(run.start,length,.84,.42,panel);
          beam(run.start,length,.31,2.23,jail ? panel : '#eee8d9');
          beam(run.start,length,.10,.06,jail ? '#627779' : '#aab4a0',.19);
          beam(run.start,length,.09,2.42,jail ? '#627779' : director ? '#ad8355' : '#d4b583',.19);
          const count=!jail && length>=2.8 ? Math.max(1,Math.floor(length/3.5)) : 0;
          const module=length/Math.max(1,count),windowWidth=Math.min(2.35,module-.64);
          let cursor=run.start;
          for(let i=0;i<count;i++) {
            const left=run.start+i*module+(module-windowWidth)/2,right=left+windowWidth;
            beam(cursor,left-cursor,1.34,1.51,director ? '#eee4d0' : '#eee8d9');
            const pane=new THREE.Mesh(unit,glass);
            pane.position.set(horizontal ? (left+right)/2 : line,1.49,horizontal ? line : (left+right)/2);
            pane.scale.set(horizontal ? windowWidth-.12 : .035,1.27,horizontal ? .035 : windowWidth-.12);group.add(pane);
            beam(left,windowWidth,.055,.85,'#c8ac7d',.18);
            beam(left,windowWidth,.055,2.12,'#c8ac7d',.18);
            for(const edge of [left,right-.055])beam(edge,.055,1.28,1.49,'#c8ac7d',.18);
            cursor=right;
          }
          beam(cursor,run.end-cursor,1.34,1.51,jail ? panel : director ? '#eee4d0' : '#eee8d9');
        }
        // Fade a complete wall run as one piece, without alternating tile seams.
        const materials=new Map();group.traverse(node=>{if(node.isMesh){if(!materials.has(node.material))materials.set(node.material,node.material.clone());node.material=materials.get(node.material);}});
        const batch=new THREE.Group();parent.add(batch);instanceStatic(batch,group);
        this.occluders.push({root:batch,materials:[...materials.values()],front,opacity:1,
          horizontal,line,start:run.start,end:run.end});
      }
    }
  }
  buildDoors(rooms,parent) {
    for(const room of rooms) {
      if(!room.door)continue;
      if(parent===this.worldRoot)this.roomPlaque(room,parent);
      const x=room.x+room.door.offset,y=room.y+(room.door.side==='south' ? room.h : 0),width=room.door.size;
      this.slab(parent,x,y-.055,width,.11,'#bca98a',.025,.055);
      for(const jamb of [x-.07,x+width-.07])this.slab(parent,jamb,y-.09,.14,.18,'#e8dfcc',2.29,1.145);
      this.slab(parent,x,y-.09,width,.18,'#e8dfcc',.13,2.34);
      if(room.door.side==='south' && parent===this.worldRoot) {
        // Glass panels slide beside the wall, keeping the chairs just inside clear.
        for(const sign of [-1,1]) {
          const leaf=this.template('glass_door');
          const closed=x+(sign<0 ? width/4 : width*3/4);
          leaf.position.set(closed,0,y);leaf.scale.x=width/2/.92;parent.add(leaf);
          this.doorLeaves.push({leaf,closed,range:width/2-.12,roomId:room.id,side:'south',
            x:x+width/2,y,sign,slide:true,open:0});
        }
        continue;
      }
      // Hinged leaves pivot from the jambs at north-facing entrances.
      for(const sign of [1,-1]) {
        const pivot=new THREE.Group();pivot.position.set(sign===1 ? x : x+width,0,y);parent.add(pivot);
        const leaf=this.template('door');
        leaf.position.x=sign*width/4;leaf.scale.x=width/2/.92;pivot.add(leaf);
        this.doorLeaves.push({pivot,roomId:room.id,side:room.door.side,x:x+width/2,y,
          sign,inward:room.door.side==='south' ? -1 : 1,open:0});
      }
    }
  }
  buildJail(walls) {
    const bounds=this.config.exterior.prisonBounds;this.staticGroup=new THREE.Group();
    for(const [index,item] of this.config.exterior.props.entries())if(prison(item,this.config)) {
      const id=this.settings.outdoors[item.asset];this.prop(this.jailRoot,item,id,'outdoor-'+index,{yaw:0,seat:!!furnitureProfile(id)});
    }
    for(const [index,x] of [bounds.x+3,bounds.x+8,bounds.x+13].entries()) {
      this.prop(this.jailRoot,{x:x-.5,y:3.8,w:1,h:1},'prison_stool','jail-stool-'+index,{seat:true});
      this.prop(this.jailRoot,{x:x+.7,y:1.5,w:1,h:1},'prison_toilet','jail-toilet-'+index);
    }
    this.prop(this.jailRoot,{x:bounds.x+14,y:12,w:1,h:1},'prison_sink','jail-sink');
    this.prop(this.jailRoot,{x:bounds.x+13,y:13,w:1,h:1},'broom','jail-broom');
    instanceStatic(this.jailRoot,this.staticGroup);
    this.buildWalls(walls.filter(w=>w.roomId?.startsWith('jail-')),this.jailRoot);
    this.buildDoors(this.config.exterior.extraRooms,this.jailRoot);
  }
  actor(key,asset) {
    const alias=this.settings.avatarAliases[asset] || asset;
    let actor=this.actors.get(key);
    if(actor?.spec.id!==alias) {if(actor)this.dropActor(key);actor=null;}
    if(!actor) {
      const spec=this.settings.characters.find(c=>c.id===alias) || this.settings.characters[0];actor=createCharacter(spec);
      actor.root.userData.gameKey=key;this.actorRoot.add(actor.root);actor.shadow=shadow(this.actorRoot,.46,.22);this.actors.set(key,actor);
    }
    actor.lastSeen=performance.now();return actor;
  }
  dropActor(key) {
    const actor=this.actors.get(key);if(!actor)return;
    this.controller.leave(actor,{exit:false});actor.root.removeFromParent();actor.shadow.removeFromParent();
    // Only actor-owned geometry is released; shared source primitive meshes remain cached.
    actor.root.traverse(node=>{if(node.isMesh && (node.isSkinnedMesh || node.geometry.userData.generatedBatch))node.geometry.dispose();});
    actor.shadow.geometry.dispose();actor.shadow.material.map.dispose();actor.shadow.material.dispose();this.actors.delete(key);
  }
  async ready(player) {this.actor('local',player.asset);await nextPaint();}
  getFurnitureState() {return this.localSeat ? {id:this.localSeat.key,index:this.localSeat.index,action:this.localSeat.action} : null;}
  nearbyFurniture(player,range=2) {
    let best=null;
    for(const seat of this.seats.values()) {
      if(prison(seat.source,this.config)!==prison(player,this.config))continue;
      const distance=rectDistance(player,seat.source),index=this.controller.freeSeat(seat.prop);
      if(index>=0 && distance<=range && (!best || distance<best.distance))best={...seat,index,distance};
    }
    return best;
  }
  toggleFurniture(player) {
    if(this.localSeat){this.leaveFurniture();return 'Đã đứng dậy.';}
    const target=this.nearbyFurniture(player);if(!target)return 'Hãy đến gần một chiếc ghế hoặc đồ chơi.';
    const actor=this.actor('local',player.asset);
    if(!this.controller.mount(actor,target.prop,target.index))return 'Chỗ này đang có người ngồi.';
    this.localSeat={...target,anchor:{x:player.x,y:player.y},action:furnitureProfile(target.id).action};return target.label;
  }
  leaveFurniture(){
    const actor=this.actors.get('local');
    if(actor){this.controller.leave(actor,{exit:false});actor.poseAt=-Infinity;}
    this.localSeat=null;
  }
  seatedAction(action) {
    if(!this.localSeat)return;
    const allowed=['typing','eat','drink','sleep','sit_office','sit_dining','sit_bench','sit_sofa','sit_stool','sit_picnic'];
    if(!allowed.includes(action) || ['swings','seesaw'].includes(this.localSeat.id))return;
    const actor=this.actors.get('local'),binding=this.controller.bindings.get(actor);if(binding){binding.action=action;this.localSeat.action=action;}
  }
  performAction(action,duration=2400){this.localAction={action,until:performance.now()+duration};}
  getActionState(){return this.localAction?.action==='water' && this.localAction.until>performance.now() ? 'water' : null;}
  waterFlowers(source,player) {
    const started=performance.now(),duration=3400;
    this.performAction('water',duration);
    this.waterEffect={started,duration,from:{x:player.x,y:player.y},
      to:{x:source.x+source.w/2,y:source.y+source.h/2}};
  }
  screenPoint(point) {const p=point.clone().project(this.camera);return {x:(p.x+1)*this.width/2,y:(1-p.y)*this.height/2};}
  label(text,x,y,{npc=false,local=false,bubble=false}={}) {
    const c=this.ctx,size=bubble ? 12 : 11;c.font=`600 ${size}px system-ui`;const width=Math.min(280,c.measureText(text).width+16);
    c.fillStyle=bubble ? '#fff8e4' : local ? '#176c66' : npc ? '#82623b' : '#fff5df';c.beginPath();c.roundRect(x-width/2,y-19,width,23,7);c.fill();
    c.fillStyle=local || npc ? '#fff' : '#34474d';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y-7,width-10);
  }
  labelFits(text,x,y) {
    const c=this.ctx;c.font='600 11px system-ui';
    const width=Math.min(280,c.measureText(text).width+16);
    const box={left:x-width/2,right:x+width/2,top:y-19,bottom:y+4};
    if(box.left<4 || box.right>this.width-4 || box.top<4 || box.bottom>this.height-4)return false;
    if(this.labelBoxes.some(b=>box.left<b.right && box.right>b.left && box.top<b.bottom && box.bottom>b.top))return false;
    this.labelBoxes.push(box);return true;
  }
  bubble(text,x,y) {
    const c=this.ctx;c.font='600 12px system-ui';const lines=[];let line='';
    for(const word of String(text).split(/\s+/)) {for(const character of word+' '){if(c.measureText(line+character).width>220){lines.push(line);line='';}line+=character;}}
    if(line)lines.push(line);const width=Math.max(...lines.map(v=>c.measureText(v).width),30)+18,height=lines.length*16+12;
    c.fillStyle='#fff8e4';c.beginPath();c.roundRect(x-width/2,y-height,width,height,8);c.fill();c.fillStyle='#34474d';c.textAlign='center';
    lines.forEach((part,index)=>c.fillText(part,x,y-height+15+index*16));
  }
  draw(state,time) {
    if(this.contextLost)return;
    const rect=this.canvas.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w || !h)return;
    const dpr=Math.min(window.devicePixelRatio||1,this.settings.pixelRatio || 1.5);
    if(this.width!==w || this.height!==h || this.dpr!==dpr) {
      this.width=w;this.height=h;this.dpr=dpr;this.gpu.setPixelRatio(dpr);this.gpu.setSize(w,h,false);
      this.overlay.width=Math.round(w*dpr);this.overlay.height=Math.round(h*dpr);
    }
    const bounds=state.jail ? this.config.exterior.prisonBounds : {x:0,y:0,w:this.config.world.width,h:this.config.world.height};
    const fit=Math.min((w-32)/((bounds.w+bounds.h)*this.tw),(h-36)/((bounds.w+bounds.h)*this.th));
    this.scale=this.zoom===0 ? Math.max(.08,fit) : Math.max(.45,Math.min(w/850,h/510))*this.zoom;
    const focus=this.zoom===0 ? {x:bounds.x+bounds.w/2,y:bounds.y+bounds.h/2} : state.player;
    const q=this.project(focus.x,focus.y);this.offset={x:w/2-q.x*this.scale,y:h/2+15-q.y*this.scale};
    this.camera.left=-w/2/(PPU*this.scale);this.camera.right=w/2/(PPU*this.scale);this.camera.top=(h/2+15)/(PPU*this.scale);this.camera.bottom=-(h/2-15)/(PPU*this.scale);
    const target=new THREE.Vector3(focus.x,0,focus.y);this.camera.position.set(86.6025,70.7107,86.6025).add(target);this.camera.lookAt(target);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
    this.worldRoot.visible=!state.jail;this.jailRoot.visible=!!state.jail;this.tetRoot.visible=!state.jail && !!state.tetDecor;
    const dt=Math.min(.1,this.time ? (time-this.time)/1000 : 0);this.time=time;
    for(const door of this.doorLeaves) {
      const near=[state.player,...state.npcs,...state.remotePlayers].some(p=>Math.hypot(p.x-door.x,p.y-door.y)<2.3);
      door.open=THREE.MathUtils.damp(door.open,near ? 1 : 0,9,dt);
      if(door.slide)door.leaf.position.x=door.closed+door.sign*door.open*door.range;
      else door.pivot.rotation.y=-door.sign*door.inward*door.open*Math.PI*.47;
    }
    for(const door of this.slidingDoors) {
      const near=[state.player,...state.npcs,...state.remotePlayers].some(p=>
        Math.hypot(p.x-door.x,Math.max(Math.abs(p.y-door.y)-3,0))<2.6);
      door.open=THREE.MathUtils.damp(door.open,near ? 1 : 0,8,dt);
      door.leaf.position.z=door.closed+door.side*door.open*door.range;
    }
    // Only the short wall run immediately in front of the player needs to fade.
    for(const wall of this.occluders) {
      if(wall.front)continue;
      const along=wall.horizontal ? state.player.x : state.player.y;
      const across=wall.horizontal ? state.player.y : state.player.x;
      const gap=Math.max(wall.start-along,0,along-wall.end);
      const outside=across<wall.line;
      const crossing=outside && Math.hypot(gap,across-wall.line)<2.1;
      wall.opacity=THREE.MathUtils.damp(wall.opacity,crossing ? .12 : 1,14,dt);
      if(wall.opacity>.995)wall.opacity=1;
      for(const material of wall.materials){
        const base=material.userData.baseOpacity ??= material.opacity;
        const transparent=base<1 || wall.opacity<1;
        if(material.transparent!==transparent){material.transparent=transparent;material.needsUpdate=true;}
        material.opacity=base*wall.opacity;material.depthWrite=!transparent;
      }
    }
    if(this.waterEffect) {
      const {started,duration,from,to}=this.waterEffect,elapsed=(time-started)/1000;
      if(elapsed>duration/1000){this.waterEffect=null;for(const drop of this.waterDrops)drop.visible=false;}
      else for(const [index,drop] of this.waterDrops.entries()) {
        const phase=elapsed*.95-index*.055;
        drop.visible=phase>=0 && phase<=1;
        if(!drop.visible)continue;
        drop.position.set(from.x+(to.x-from.x)*phase,1.12*(1-phase)+.34*phase+.32*Math.sin(Math.PI*phase),
          from.y+(to.y-from.y)*phase+(index%3-1)*.035);
        drop.scale.setScalar(.75+(index%3)*.17);
      }
    }
    if(!state.jail) {
      const seconds=time/1000;
      for(const {fish,tail,phase,rx,rz,speed,cx,cz} of this.koiFish) {
        const angle=phase+seconds*speed;
        fish.position.set(cx+rx*Math.cos(angle),.11+.008*Math.sin(seconds*2+phase),cz+rz*Math.sin(angle));
        fish.rotation.y=Math.atan2(-rx*Math.sin(angle),rz*Math.cos(angle));
        tail.rotation.y=.23*Math.sin(seconds*5+phase);
      }
      for(const {ring,phase} of this.koiRipples) {
        const cycle=(seconds*.37+phase)%1;
        ring.scale.setScalar(.75+cycle*1.8);
        ring.material.opacity=.25*(1-cycle);
      }
    }
    if(this.localSeat && (state.moving || prison(this.localSeat.source,this.config)!==!!state.jail ||
      Math.hypot(state.player.x-this.localSeat.anchor.x,state.player.y-this.localSeat.anchor.y)>.1))this.leaveFurniture();
    const visible=p=>{const q=this.project(p.x,p.y),x=q.x*this.scale+this.offset.x,y=q.y*this.scale+this.offset.y;return x>-180 && x<w+180 && y>-80 && y<h+180;};
    const people=[{...state.player,key:'local',local:true,moving:state.moving},
      ...(!state.jail ? state.npcs.filter(visible).map(p=>({...p,key:'npc:'+p.id,npc:true})) : []),
      ...state.remotePlayers.filter(p=>prison(p,this.config)===!!state.jail && visible(p)).map(p=>({...p,key:'remote:'+p.id}))];
    people.sort((a,b)=>Number(b.local)-Number(a.local) || Math.hypot(a.x-state.player.x,a.y-state.player.y)-Math.hypot(b.x-state.player.x,b.y-state.player.y));
    const shown=new Set();
    for(const person of people.slice(0,this.settings.maxVisibleActors || 18)) {
      const actor=this.actor(person.key,person.asset);shown.add(person.key);actor.root.visible=true;actor.shadow.visible=true;
      let binding=this.controller.bindings.get(actor);
      let wanted=person.local ? this.getFurnitureState() : person.interaction;
      if(person.npc && !person.moving && !person.trip && person.workSeat && person.workMode==='working') {
        const seat=this.seats.get(person.workSeat);
        if(seat && Math.hypot(person.x-seat.source.x-seat.source.w/2,person.y-seat.source.y-seat.source.h/2)<=this.config.officeBehavior.seatReach &&
          (!this.controller.occupant(seat.prop,0) || this.controller.occupant(seat.prop,0)?.actor===actor))
          wanted={id:seat.key,index:0,action:person.workAction || 'typing'};
      } else if(person.npc && !person.moving && !person.trip && !person.workSeat) {
        let distance=1.4;
        for(const seat of this.seats.values()) {
          if(seat.id!=='office_chair' && seat.id!=='visitor_chair')continue;
          const d=Math.hypot(person.x-seat.source.x-seat.source.w/2,person.y-seat.source.y-seat.source.h/2);
          if(d<distance && (!this.controller.occupant(seat.prop,0) || this.controller.occupant(seat.prop,0)?.actor===actor)) {
            distance=d;wanted={id:seat.key,index:0,action:seat.id==='office_chair' ? 'typing' : 'sit_dining'};
          }
        }
      }
      if(binding && (person.moving || (!person.local && (!wanted || binding.prop.userData.gameId!==wanted.id || binding.index!==wanted.index)))) {
        this.controller.leave(actor,{exit:false});actor.poseAt=-Infinity;
      }
      if(wanted && !person.moving) {
        const seat=this.seats.get(wanted.id);
        if(seat && !this.controller.bindings.has(actor))this.controller.mount(actor,seat.prop,wanted.index,{action:wanted.action});
        binding=this.controller.bindings.get(actor);if(binding && wanted.action)binding.action=wanted.action;
      }
      binding=this.controller.bindings.get(actor);
      if(!binding) {
        actor.root.position.set(person.x,0,person.y);actor.root.rotation.y=facingYaw[person.facing] ?? Math.PI/4;
        const activity=person.trip?.phase==='rest' ? person.trip.spot.activity : null;
        const action=person.moving ? 'walk' : person.local && this.localAction?.until>performance.now() ? this.localAction.action :
          !person.local && !person.npc && person.action==='water' ? 'water' :
          activity==='coffee' ? 'drink' : activity==='reading' ? 'carry' : activity==='chat' ? 'wave' : 'idle';
        if(time-(actor.poseAt ?? -1000)>1000/24){pose(actor,action,time/1000+(person.npc ? person.x*.1 : 0),this.settings.actions.find(a=>a.id===action)?.duration || 3.2);actor.poseAt=time;}
      }
      const position=actor.root.getWorldPosition(new THREE.Vector3());actor.shadow.position.set(position.x,.03,position.z);
    }
    for(const [key,actor] of this.actors)if(!shown.has(key)) {
      actor.root.visible=false;actor.shadow.visible=false;if(performance.now()-actor.lastSeen>15000)this.dropActor(key);
    }
    this.controller.update(time/1000);
    this.selection.position.set(state.player.x,.027,state.player.y);this.selection.visible=!this.localSeat;
    this.destination.visible=!!state.target;if(state.target)this.destination.position.set(state.target.x,.028,state.target.y);
    this.gpu.render(this.scene,this.camera);this.frame++;
    const c=this.ctx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);this.labelBoxes=[];
    if(this.zoom!==0)for(const person of people) {
      const actor=this.actors.get(person.key);if(!shown.has(person.key) || !actor)continue;
      const point=actor.root.getWorldPosition(new THREE.Vector3());point.y+=1.88;const screen=this.screenPoint(point);
      const name=person.local ? person.name+' · Bạn' : person.npc ? 'NPC · '+person.name : person.name;
      if(this.labelFits(name,screen.x,screen.y))this.label(name,screen.x,screen.y,{npc:person.npc,local:person.local});
      const chat=state.getChatBubble?.(person.local ? state.localPlayerId : person.id) || person.bubble;
      if(chat)this.bubble(chat,screen.x,screen.y-26);
    }
  }
  stats(){return {pack:this.settings.name,hairStyle:this.settings.hairStyle,frame:this.frame,calls:this.gpu.info.render.calls,triangles:this.gpu.info.render.triangles,actors:this.actors.size,seats:this.seats.size,localSeat:this.getFurnitureState(),memory:this.gpu.info.memory};}
}
