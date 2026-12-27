import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createProp} from './props.js';
import {createCharacter} from './characters.js';
import {group,label,box} from './shapes.js';
import {FurnitureController} from './furniture.js';
import {seatedActions} from './animations.js';

export function createEnvironment(spec,characters,{optimize=true,npcs=true,actions=[]}={}) {
  const root=group(null,'Scene_'+spec.id),architecture=group(root,'architecture'),decor=group(root,'furniture'),interactive=group(root,'interactiveFurniture');
  const actors=[],layout=[],colliders=[],seats=[],furniture=[];
  const put=(id,x,z,y=0,yaw=0,collision=false,scale=1)=>{
    const prop=createProp(id);prop.position.set(x,y,z);prop.rotation.y=yaw;prop.scale.setScalar(scale);
    if(prop.userData.interactionProfile){interactive.add(prop);furniture.push(prop);}else decor.add(prop);
    layout.push({id,x,y,z,yaw,scale});
    if(collision){prop.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(prop),size=bounds.getSize(new THREE.Vector3());colliders.push({x,z,w:size.x*.92,d:size.z*.92});}
    return prop;
  };
  const actor=(id,x,z,action,yaw=0)=>{
    if(!npcs)return;
    const value=createCharacter(characters.find(c=>c.id===id));value.root.position.set(x,0,z);value.root.rotation.y=yaw;root.add(value.root);actors.push({...value,action,phase:actors.length*.43});return value;
  };
  const seat=(id,x,z,yaw=0,kind='sit',occupied=false)=>{put(id,x,z,0,yaw,false);seats.push({x,z,yaw,kind,occupied});};
  const wall=(x,z,yaw=0,window=false)=>{const value=createProp(window ? 'wall_window' : 'wall_solid');value.position.set(x,0,z);value.rotation.y=yaw;architecture.add(value);};
  for(let x=0;x<spec.width;x++)for(let z=0;z<spec.depth;z++) {
    let id=spec.ground;
    if(spec.id==='office' && z<5 && x>6)id='floor_oak';
    if(spec.id==='park' && (Math.abs(x-spec.width/2+.5)<1.1 || Math.abs(z-spec.depth/2+.5)<.65))id='path_stone';
    const tile=createProp(id);tile.position.set(x-(spec.width-1)/2,0,z-(spec.depth-1)/2);architecture.add(tile);
  }
  box(architecture,spec.width+.08,.23,spec.depth+.08,'#cebea1',0,-.19,0);
  if(['office','pantry','prison'].includes(spec.id)) {
    for(let x=0;x<spec.width;x++)wall(x-(spec.width-1)/2,-spec.depth/2,0,x%3!==0 && spec.id!=='prison');
    for(let z=0;z<spec.depth;z++)wall(-spec.width/2,z-(spec.depth-1)/2,Math.PI/2,z%3!==0 && spec.id!=='prison');
  }
  if(spec.id==='office') {
    put('office_sign',-4.3,-4.83,1.25);put('wall_clock',5.5,-4.87,1.18);
    put('reception_desk',-4.3,1.4,0,0,true);put('computer',-4.65,1.35,1.08,0);put('potted_plant',-3.48,1.42,1.08);put('filing_tray',-4.0,1.35,1.08);
    seat('office_chair',-4.5,.72,0,'typing',true);actor('linh',-4.5,.72,'typing',0);
    put('sofa',-4.6,3.3);put('coffee_table',-2.8,3.0);put('potted_plant',-2.8,3.0,.53);seat('visitor_chair',-1.9,3.2,Math.PI/2);
    for(const x of [-5.4,-4.1,-2.8])put('archive_shelf',x,-4.63,0,0,true);
    put('cabinet',-5.8,-2.9);put('printer',-5.8,-2.9,.87);put('tall_plant',-1.5,-4.2);put('locker',-6.5,-.8,0,Math.PI/2,true);
    for(const x of [2.1,4.7])for(const z of [-.4,2.2]) {
      put('workstation',x,z,0,0,true);put('computer',x,z-.03,.93);put('pen_cup',x+.55,z+.08,.93);put('documents',x-.49,z+.14,.93);
      const occupied=!(x===4.7 && z===2.2);seat('office_chair',x,z+.72,Math.PI,'typing',occupied);
      if(occupied)actor(x===2.1 && z===-.4 ? 'minh' : x===4.7 ? 'long' : 'trang',x,z+.72,'typing',Math.PI);
      put('bin',x+.9,z+.10);put('desk_lamp',x-.52,z-.2,.93);
    }
    put('meeting_table',3.3,-3.45,0,0,true);
    for(const x of [2.5,4.0]){seat('visitor_chair',x,-2.55,Math.PI);seat('visitor_chair',x,-4.33,0);}
    actor('duc',2.5,-4.33,'sit',0);seats.find(s=>s.x===2.5 && s.z===-4.33).occupied=true;
    put('potted_plant',3.2,-3.45,.88);put('documents',4,-3.45,.88);
    put('whiteboard',5.9,-3.6,0,-Math.PI/2);put('board_chart',1.4,-4.88,1.0);
    for(const x of [1.3,2.3,3.3,4.3,5.3])put('glass_partition',x,-1.9);
    for(const z of [-4.5,-3.5,-2.5])put('glass_partition',.8,z,0,Math.PI/2);
    for(const [x,z] of [[-6.2,4.1],[6.2,4.1],[6.2,-4.2],[-1.4,1.3]])put('tall_plant',x,z,0,0,true);
    const sign=label(architecture,'LỄ TÂN',1.35,.23,'#507d68','#eadbbf',-4.3,.014,2.18);sign.rotation.x=-Math.PI/2;
  }
  if(spec.id==='pantry') {
    for(const x of [-3.7,-2.2,-.7])put(x===-2.2 ? 'sink' : 'pantry_counter',x,-3.51,0,0,true);
    put('coffee_machine',-3.9,-3.45,.87);put('mug',-3.45,-3.35,.87);put('microwave',-.7,-3.5,.87);
    put('refrigerator',.6,-3.55,0,0,true);put('vending_machine',2.5,-3.54,0,0,true);put('water_dispenser',3.8,-3.55,0,0,true);
    put('office_sign',-2.0,-3.88,1.25,0,false,.7);put('hanging_plant',-4.5,-3.1,1.65);
    for(const x of [-2.5,1.5]) {
      put('pantry_table',x,.3,0,0,true);put('mug',x-.2,.4,.84);put('bowl',x+.23,.18,.84);
      seat('visitor_chair',x,1.35,Math.PI,'sit',x===-2.5);seat('visitor_chair',x,-.75,0,'sit',x===1.5);
      actor(x===-2.5 ? 'ha' : 'mai',x,x===-2.5 ? 1.35 : -.75,'eat',x===-2.5 ? Math.PI : 0);
    }
    put('sofa',-3.5,2.7,0,Math.PI/2);put('coffee_table',-2.15,2.7);put('book',-2.15,2.7,.53);
    put('tall_plant',4.1,2.8);put('bin',-4.4,-1.8);actor('bao',3.4,.7,'drink',-.7);
  }
  if(spec.id==='courtyard') {
    for(let x=-6.5;x<7;x++)if(Math.abs(x)>1.5)put('fence',x,-4.7);
    put('gate',0,4.75);put('office_sign',0,-4.55,0);put('door',0,-4.93,0,0,false,1.0);
    for(const x of [-5.2,5.2])for(const z of [-3.0,3.0])put('tree_deciduous',x,z,0,0,true);
    for(const x of [-3.6,3.6])put('planter_flowers',x,-3.8,0,0,true);
    put('fountain',0,-1.3,0,0,true);put('bench',-3,-1.4,0,Math.PI/2,true);put('bench',3,-1.4,0,-Math.PI/2,true);
    seats.push({x:-3,z:-1.4,yaw:Math.PI/2,kind:'sit'},{x:3,z:-1.4,yaw:-Math.PI/2,kind:'sit'});
    put('bike_rack',-4,3.9);put('bicycle',-4.1,3.9,0,.5);put('bicycle',-3.5,3.9,0,.5);
    for(const x of [-2,2]){put('street_lamp',x,3.8);put('tet_kumquat',x,-4.0);}
    actor('nam',-2.8,1.6,'phone',.3);actor('vy',2.7,1.9,'sweep',-1);actor('an',0,1.8,'carry',0);
  }
  if(spec.id==='park') {
    for(let x=-7.5;x<8;x++)put('fence',x,-5.7);
    for(const [x,z] of [[-6.8,-4.6],[6.8,-4.6],[-6.8,4.5],[6.8,4.5],[-3,-4.7],[2,-4.8]])put((x+z)%2 ? 'tree_deciduous' : 'tree_flower',x,z,0,0,true);
    put('swings',-4,-2.2,0,0,true);put('slide',3.7,-2.8,0,0,true);put('sandbox',-4,1.35,0,0,true);put('climbing_frame',6,-.5,0,Math.PI/2,true);
    put('seesaw',3.4,1.5,0,0,true);put('roundabout',5.9,3.5,0,0,true);
    put('pond',-2.9,4.3,0,0,true);put('bench',0,-3.8,0,0,true);seats.push({x:0,z:-3.8,yaw:0,kind:'sit'});
    put('pergola',-6,3.9);put('picnic_table',-6,3.9,0,0,true);
    put('tet_apricot',-1.7,4.8);put('tet_peach',1.6,4.8);for(const x of [-1.4,1.4])put('street_lamp',x,-.8);
    for(const x of [-7.0,7.0])put('planter_flowers',x,1.7);
    actor('mai',-1.8,1.5,'wave',.4);actor('bao',-4.48,-2.2,'swing',0);actor('vy',-5.8,3.15,'sit_picnic',Math.PI);
    actor('nam',2.47,1.5,'seesaw',Math.PI/2);actor('trang',4.33,1.5,'seesaw',-Math.PI/2);
  }
  if(spec.id==='prison') {
    put('prison_bed',-2.65,-1.9,0,0,true);put('prison_toilet',-3.25,2.4,0,0,true);put('prison_sink',-3.4,1.2,0,Math.PI/2,true);
    put('prison_bars',-.6,-1.4,0,Math.PI/2,true);put('prison_bars',-.6,.2,0,Math.PI/2,true);put('prison_door',-.6,1.55,0,Math.PI/2,true);
    put('wall_clock',1.8,-3.38,1.15);put('prison_stool',1.5,-1.7);seats.push({x:1.5,z:-1.7,yaw:0,kind:'sit'});
    put('book',1.5,-1.7,.49);put('broom',3.45,-3,0,0);put('dustpan',3.1,-3);put('traffic_cone',3,2.7);
    put('cabinet',2.85,-3.05);put('tall_plant',3.0,.2);actor('an',-2.25,.65,'think',.8);actor('bao',2,-.3,'sweep',-.6);
    const sign=label(architecture,'PHÒNG SUY NGẪM KPI',2.65,.27,CREAM(),'#6a7e6b',.2,1.8,-3.42);
  }
  root.userData={assetId:spec.id,category:'scene',original:true,layout,seats,bounds:{minX:-spec.width/2+.25,maxX:spec.width/2-.25,minZ:-spec.depth/2+.25,maxZ:spec.depth/2-.25},colliders};
  if(optimize){batchMeshes(architecture);batchMeshes(decor);}
  const controller=new FurnitureController(furniture,root,actions);root.updateMatrixWorld(true);
  for(const colleague of actors)if(seatedActions.has(colleague.action)) {
    const target=controller.nearest(colleague.root.getWorldPosition(new THREE.Vector3()),.55);
    if(target)controller.mount(colleague,target.prop,target.index,{action:colleague.action==='sit' ? null : colleague.action});
  }
  return {root,actors,layout,seats,colliders,spec,furniture,controller};
}
function CREAM(){return '#f5ebd8';}
export function batchMeshes(root) {
  root.updateMatrixWorld(true);const grouped=new Map();
  root.traverse(node=>{
    if(!node.isMesh || Array.isArray(node.material))return;
    const geometry=node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();geometry.applyMatrix4(node.matrixWorld);
    const id=node.material.uuid;
    if(!grouped.has(id))grouped.set(id,{material:node.material,geometries:[]});grouped.get(id).geometries.push(geometry);
  });
  root.clear();root.position.set(0,0,0);root.rotation.set(0,0,0);root.scale.setScalar(1);
  for(const {material,geometries} of grouped.values()) {
    const geometry=mergeGeometries(geometries,false);
    if(!geometry)throw Error('Unable to batch original scene geometry');
    const node=new THREE.Mesh(geometry,material);node.castShadow=true;node.receiveShadow=true;root.add(node);
    for(const source of geometries)source.dispose();
  }
}
