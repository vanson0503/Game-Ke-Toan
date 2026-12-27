import * as THREE from '../vendor/three.module.js?v=03f74957bb058a72';
import {box,cylinder,curve,group,material,mesh,ring,rod} from './shapes.js?v=03f74957bb058a72';
import {smoothBall,softBox,capsule,faceGeometry,garment,hairCap,hairLock,mergeRigidMeshes,softLimb} from './sculpt.js?v=03f74957bb058a72';
import {RIG} from './rig.js?v=03f74957bb058a72';
import {createHead} from './heads.js?v=03f74957bb058a72';
const tint=(color,amount)=>new THREE.Color(color).lerp(new THREE.Color(amount>0 ? '#f0ce9c' : '#201c1c'),Math.abs(amount)).getStyle();
function collar(parent,sign,color) {
  const shape=new THREE.Shape();shape.moveTo(sign*.015,.50);shape.quadraticCurveTo(sign*.12,.51,sign*.17,.43);shape.lineTo(sign*.083,.36);shape.quadraticCurveTo(sign*.045,.41,sign*.015,.50);
  return mesh(parent,new THREE.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.007,bevelThickness:.006,curveSegments:12}),color,[0,0,.17]);
}
export function createCharacter(spec) {
  const root=group(null,'Chill_'+spec.id),parts={},body=parts.body=group(root,'body');
  const add=(name,parent,x=0,y=0,z=0)=>{const bone=new THREE.Bone();bone.name=name;bone.position.set(x,y,z);parent.add(bone);parts[name]=bone;return bone;};
  const skin=material(spec.skin,{roughness:.70}),hair=material(spec.hair,{roughness:.66});
  const torso=add('torso',body,0,RIG.torsoY,0);
  garment(torso,spec.shirt);softBox(body,.49,.205,.33,spec.pants,0,.632,0,.085);cylinder(torso,.083,.084,.12,skin,0,.525,0,24);
  for(const sign of [-1,1]) {
    collar(torso,sign,tint(spec.shirt,.28));curve(torso,[[sign*.13,.46,.178],[sign*.095,.25,.201],[sign*.018,.15,.19]],.010,spec.accent);
    curve(torso,[[sign*.20,.015,.164],[sign*.235,.12,.169],[sign*.23,.23,.166]],.003,tint(spec.shirt,-.10));
  }
  softBox(torso,.018,.32,.010,tint(spec.shirt,.13),0,.25,.199,.004);
  for(let i=0;i<4;i++)smoothBall(torso,.008,.008,.005,tint(spec.shirt,-.28),0,.39-i*.08,.212);
  softBox(torso,.108,.135,.018,'#f8efdc',0,.132,.205,.012);softBox(torso,.089,.028,.005,spec.accent,0,.172,.217,.004);
  smoothBall(torso,.014,.018,.003,'#a5b2a6',-.021,.131,.219);for(let i=0;i<2;i++)softBox(torso,.036,.006,.004,'#9aab98',.020,.132-i*.014,.219,.002);
  createHead(torso,spec,add);
  const skirt=add('skirt',body,0,.61,0);if(spec.outfit==='skirt')garment(skirt,spec.pants,{skirt:true});
  for(const [side,sign] of [['L',-1],['R',1]]) {
    const arm=add('arm'+side,torso,sign*RIG.shoulderX,RIG.shoulderY,0);capsule(arm,.094,.27,spec.shirt,0,-.094,0);cylinder(arm,.091,.091,.038,tint(spec.shirt,.12),0,-.20,0,24);
    const fore=add('fore'+side,arm,0,-RIG.upperArm,0);
    const hand=add('hand'+side,fore,0,-RIG.forearm,0);smoothBall(hand,.070,.076,.045,skin,0,-.032,0);
    for(let i=0;i<4;i++) {
      const finger=add('finger'+side+i,hand,-.047+i*.031,-.083,.012),length=[.062,.080,.075,.058][i];capsule(finger,.015,length,skin,0,-length*.43,0);smoothBall(finger,.013,.018,.014,skin,0,-length+.011,.003);
    }
    const thumb=add('thumb'+side,hand,-sign*.060,-.018,.028);capsule(thumb,.023,.087,skin,-sign*.015,-.022,.004);thumb.rotation.z=-sign*.6;
    const leg=add('leg'+side,body,sign*.145,RIG.hipY,0),thighShape=add('thighShape'+side,leg);
    const shin=add('shin'+side,leg,0,-RIG.thigh,0),shinShape=add('shinShape'+side,shin);
    const foot=add('foot'+side,shin,0,-RIG.shin,.025);softBox(foot,.221,.143,.342,'#443d34',0,-.027,.075,.063);softBox(foot,.222,.026,.342,'#bcad8b',0,-.093,.075,.011);curve(foot,[[-.07,.016,.09],[0,.027,.112],[.07,.016,.09]],.003,'#76634c');
  }
  const mug=add('mug',body);cylinder(mug,.074,.068,.15,'#efdfb9',0,.075,0,24);const handle=ring(mug,.049,.014,'#efdfb9',.083,.08,0);handle.rotation.y=Math.PI/2;cylinder(mug,.065,.065,.006,'#6a4933',0,.152,0,24);
  const bowl=add('bowl',body);mesh(bowl,new THREE.LatheGeometry([new THREE.Vector2(.025,0),new THREE.Vector2(.075,.018),new THREE.Vector2(.118,.09),new THREE.Vector2(.12,.11)],24),'#eee0bc');const rim=ring(bowl,.12,.009,'#507d68',0,.11,0);rim.rotation.x=Math.PI/2;cylinder(bowl,.108,.108,.007,'#e4bd6a',0,.098,0);
  for(let i=0;i<5;i++)curve(bowl,[[-.067,.106,i*.023-.045],[0,.113,i*.023-.031],[.067,.106,i*.023-.045]],.0045,'#f3d480');
  const sticks=add('sticks',body);rod(sticks,[-.02,0,0],[-.015,.23,0],.0065,'#b88b59');rod(sticks,[.012,0,0],[.02,.23,0],.0065,'#b88b59');
  const broom=add('broom',body);cylinder(broom,.017,.017,1.25,'#ae8155',0,.69,0);softBox(broom,.29,.20,.09,'#d2aa62',0,.095,0,.025);for(let i=0;i<7;i++)rod(broom,[-.13+i*.043,.02,.053],[-.11+i*.038,.18,.053],.006,'#a98448');
  const waterCan=add('waterCan',body);cylinder(waterCan,.18,.155,.23,'#527e72',0,.12,0,24);
  cylinder(waterCan,.145,.145,.018,'#2f5c57',0,.245,0,24);
  const canHandle=ring(waterCan,.13,.026,'#c8ad78',-.18,.18,0);canHandle.rotation.y=Math.PI/2;
  rod(waterCan,[.12,.16,0],[.37,.25,.04],.038,'#527e72');
  const rose=cylinder(waterCan,.075,.075,.025,'#c8ad78',.39,.27,.04,18);rose.rotation.z=-.35;
  const folder=add('folder',body);for(let i=0;i<3;i++){softBox(folder,.37,.065,.28,['#507d68','#e9dab5','#c57659'][i],0,i*.067,0,.015);box(folder,.30,.012,.255,'#f8eed7',.018,i*.067+.022,0);}
  const phone=add('phoneProp',body);softBox(phone,.09,.18,.025,'#324a4b',0,0,0,.01);softBox(phone,.069,.133,.005,'#b6c6b8',0,.009,.015,.002);
  for(const node of Object.values(parts))node.userData.rest={position:node.position.toArray(),scale:node.scale.toArray(),quaternion:node.quaternion.toArray()};
  mergeRigidMeshes(root);
  const skinMeshes=[];
  for(const [side,sign] of [['L',-1],['R',1]]) {
    skinMeshes.push(softLimb(torso,[parts['arm'+side],parts['fore'+side],parts['hand'+side]],[sign*RIG.shoulderX,RIG.shoulderY,0],RIG.upperArm+RIG.forearm,RIG.upperArm,[.078,.048],skin));
    skinMeshes.push(softLimb(body,[parts['leg'+side],parts['shin'+side],parts['foot'+side]],[sign*.145,RIG.hipY,0],RIG.thigh+RIG.shin,RIG.thigh,[.116,.088],spec.outfit==='skirt' ? skin : spec.pants));
  }
  for(const skin of skinMeshes)for(const bone of skin.chillChain.deform){parts[bone.name]=bone;bone.userData.rest={position:bone.position.toArray(),quaternion:bone.quaternion.toArray(),scale:bone.scale.toArray()};}
  root.userData={assetId:spec.id,category:'character',original:true,rig:'Chill sculpted skinned rig v3',revision:3,metrics:RIG,spec};return {root,parts,spec,skinMeshes};
}

