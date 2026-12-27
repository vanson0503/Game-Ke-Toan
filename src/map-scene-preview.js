import {ChillRenderer} from '/assets/chill/renderer.js';
import {pose} from '/assets/chill/lib/animations.js';
import {applyMapLayout} from './layout.js';
import {buildWalls} from './world.js';

// Reuse the game's 3D scene, materials, furniture and camera projection.
export class MapScenePreview {
  constructor(canvas,source,layout) {
    this.source=source;this.config=this.makeConfig(layout);
    this.renderer=new ChillRenderer(canvas,this.config,{},this.walls(this.config));
    this.renderer.overlay.remove();
    this.renderer.selection.visible=false;this.renderer.destination.visible=false;
    this.width=0;this.height=0;this.lastPose=-Infinity;
  }
  makeConfig(layout) {return applyMapLayout(structuredClone(this.source),structuredClone(layout));}
  walls(config) {return buildWalls([...config.world.rooms,...config.exterior.extraRooms]);}
  update(layout) {
    const r=this.renderer,config=this.makeConfig(layout);
    this.clearGhost();
    for(const {actor} of [...r.controller.bindings.values()])r.controller.leave(actor,{exit:false});
    // Keep shared model resources alive while releasing the previous map's geometry.
    const keepGeometry=new Set(),keepMaterial=new Set(),geometries=new Set(),materials=new Set();
    for(const template of r.templates.values())template.traverse(node=>{
      if(node.geometry)keepGeometry.add(node.geometry);
      for(const m of [node.material].flat().filter(Boolean))keepMaterial.add(m);
    });
    r.waterRoot.removeFromParent();
    for(const root of [r.worldRoot,r.jailRoot,r.tetRoot]) {
      root.traverse(node=>{
        if(node.geometry && !keepGeometry.has(node.geometry))geometries.add(node.geometry);
        for(const m of [node.material].flat().filter(Boolean))if(!keepMaterial.has(m))materials.add(m);
        if(node.isInstancedMesh)node.dispose();
      });
      root.clear();
    }
    for(const geometry of geometries)geometry.dispose();
    for(const material of materials){material.map?.dispose();material.dispose();}
    r.worldRoot.add(r.waterRoot);r.seats.clear();r.controller.props=[];
    r.doorLeaves=[];r.slidingDoors=[];r.occluders=[];r.koiFish=[];r.koiRipples=[];
    this.config=config;r.config=config;r.buildWorld(this.walls(config));
  }
  clearGhost() {
    if(!this.ghost)return;
    this.ghost.node.removeFromParent();
    for(const material of this.ghost.materials)material.dispose();
    this.ghost=null;
  }
  showGhost(item) {
    if(!item){this.clearGhost();return;}
    const r=this.renderer;
    let id=item.asset;
    if(item.source==='outdoor' || item.source==='seasonal')id=item.model || r.settings.outdoors[id];
    if(item.source==='furniture') {
      const key=item.id.slice('furniture:'.length);
      id=r.settings.furniture[id];
      if(item.asset==='chair') {
        if(key==='reception-6' || key==='director-5' || key.startsWith('tax-'))id='executive_chair';
        else if(key.startsWith('director-'))id='lounge_chair';
        else if(key.startsWith('meeting-'))id='conference_chair';
        else if(key.startsWith('reception-'))id='lounge_chair';
        else if(key.startsWith('pantry-'))id='visitor_chair';
      }
      if(item.asset==='sofa' && /^(reception|director)-/.test(key))id='lounge_sofa';
      if(key.startsWith('director-'))id=({executive:'executive_desk',roundtable:'executive_coffee_table',
        cabinet:'executive_credenza',shelf:'executive_bookcase'})[item.asset] || id;
    }
    if(!id)return;
    if(this.ghost?.id!==id) {
      this.clearGhost();
      let node;try{node=r.template(id);}catch{return;}
      const clones=new Map();
      node.traverse(part=>{
        if(!part.isMesh)return;
        const translucent=m=>{
          if(!clones.has(m)){const copy=m.clone();copy.transparent=true;copy.opacity=.64;copy.depthWrite=false;clones.set(m,copy);}
          return clones.get(m);
        };
        part.material=Array.isArray(part.material) ? part.material.map(translucent) : translucent(part.material);
      });
      r.worldRoot.add(node);this.ghost={id,node,materials:[...clones.values()]};
    }
    this.ghost.node.position.set(item.x+item.w/2,item.elevation || 0,item.y+item.h/2);
    this.ghost.node.rotation.y=item.yaw || 0;
  }
  render({width,height,scale,center,ghost}) {
    if(!width || !height || !scale)return;
    const r=this.renderer,dpr=Math.min(devicePixelRatio || 1,1.5);
    if(width!==this.width || height!==this.height || dpr!==this.dpr) {
      this.width=width;this.height=height;this.dpr=dpr;
      r.gpu.setPixelRatio(dpr);r.gpu.setSize(width,height,false);
    }
    const span=scale*Math.SQRT2,camera=r.camera;
    camera.left=-width/(2*span);camera.right=width/(2*span);
    camera.top=height/(2*span);camera.bottom=-height/(2*span);
    camera.position.set(center.x+86.6025,70.7107,center.y+86.6025);
    camera.lookAt(center.x,0,center.y);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    r.worldRoot.visible=true;r.jailRoot.visible=false;r.tetRoot.visible=true;
    this.showGhost(ghost);
    const now=performance.now(),animate=now-this.lastPose>120;
    if(animate)this.lastPose=now;
    const visible=new Set();
    if(scale>=4)for(const person of this.config.characters) {
      const dx=(person.x-center.x)-(person.y-center.y),dy=((person.x-center.x)+(person.y-center.y))*.5;
      if(Math.abs(dx*scale)>width/2+60 || Math.abs(dy*scale)>height/2+80 || visible.size>=18)continue;
      const key='editor:'+person.id,actor=r.actor(key,person.asset);visible.add(key);
      actor.root.visible=true;actor.shadow.visible=true;
      const seat=r.seats.get(person.workSeat);
      const canSit=seat && Math.hypot(person.x-seat.source.x-seat.source.w/2,person.y-seat.source.y-seat.source.h/2)
        <=this.config.officeBehavior.seatReach;
      if(canSit && !r.controller.bindings.has(actor))r.controller.mount(actor,seat.prop,0,{action:person.workAction || 'typing'});
      if(!r.controller.bindings.has(actor)) {
        actor.root.position.set(person.x,0,person.y);actor.root.rotation.y=Math.PI/4;
        if(animate || actor.poseAt===undefined){pose(actor,'idle',now/1000,3.2);actor.poseAt=now;}
      }
      const position=actor.root.getWorldPosition(actor.root.position.clone());
      actor.shadow.position.set(position.x,.03,position.z);
    }
    for(const [key,actor] of r.actors)if(!visible.has(key)){actor.root.visible=false;actor.shadow.visible=false;}
    r.controller.update(now/1000);
    r.gpu.render(r.scene,camera);
  }
}
