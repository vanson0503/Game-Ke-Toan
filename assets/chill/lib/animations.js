import * as THREE from '../vendor/three.module.js?v=8fd9d6774fca3ca5';
import {RIG} from './rig.js?v=8fd9d6774fca3ca5';
import {updateSkinnedLimbs} from './sculpt.js?v=8fd9d6774fca3ca5';
const TAU=Math.PI*2,down=new THREE.Vector3(0,-1,0);
const props=['mug','bowl','sticks','broom','waterCan','folder','phoneProp'];
export const seatedActions=new Set(['sit','typing','eat','sleep','sit_office','sit_dining','sit_stool','sit_bench','sit_sofa','sit_picnic','swing','seesaw']);
export const actionFurniture={sit:'office_chair',typing:'office_chair',eat:'visitor_chair',sleep:'office_chair',sit_office:'office_chair',sit_dining:'visitor_chair',sit_stool:'stool',sit_bench:'bench',sit_sofa:'sofa',sit_picnic:'picnic_table',swing:'swings',seesaw:'seesaw'};
function twoBone(start,target,a,b,bend) {
  const delta=target.clone().sub(start),distance=Math.max(.02,Math.min(a+b-.001,delta.length())),direction=delta.normalize();
  const along=(a*a-b*b+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,a*a-along*along));
  bend=bend.clone().addScaledVector(direction,-bend.dot(direction)).normalize();
  return {elbow:start.clone().addScaledVector(direction,along).addScaledVector(bend,height),end:start.clone().addScaledVector(direction,distance)};
}
export function reach(actor,side,target) {
  const p=actor.parts,upper=p['arm'+side],lower=p['fore'+side];actor.root.updateMatrixWorld(true);
  const point=p.torso.worldToLocal(p.body.localToWorld(new THREE.Vector3(...target))),start=upper.position.clone();
  const {elbow,end}=twoBone(start,point,RIG.upperArm,RIG.forearm,new THREE.Vector3(side==='L' ? -.25 : .25,-1,-.1));
  upper.quaternion.setFromUnitVectors(down,elbow.clone().sub(start).normalize());
  lower.quaternion.setFromUnitVectors(down,end.sub(elbow).normalize().applyQuaternion(upper.quaternion.clone().invert()));
}
function placeFoot(actor,side,target) {
  const p=actor.parts,leg=p['leg'+side],shin=p['shin'+side],foot=p['foot'+side],start=leg.position.clone(),point=new THREE.Vector3(...target);
  const knee=new THREE.Vector3(start.x,start.y-.075,Math.max(.34,point.z-.10)),upper=knee.clone().sub(start),lower=point.clone().sub(knee);
  shin.position.y=-upper.length();foot.position.set(0,-lower.length(),0);
  leg.quaternion.setFromUnitVectors(down,upper.normalize());shin.quaternion.setFromUnitVectors(down,lower.normalize().applyQuaternion(leg.quaternion.clone().invert()));
  foot.quaternion.copy(leg.quaternion).multiply(shin.quaternion).invert();
}
export function pose(actor,action,time=0,duration=3,context={}) {
  const p=actor.parts,t=((time%duration)+duration)%duration/duration,s=Math.sin(t*TAU),c=Math.cos(t*TAU);
  for(const [name,node] of Object.entries(p)) {
    node.position.fromArray(node.userData.rest.position);node.quaternion.fromArray(node.userData.rest.quaternion || [0,0,0,1]);node.scale.fromArray(node.userData.rest.scale);
    if(props.includes(name) || ['eyeHappyL','eyeHappyR','mouthOpen'].includes(name))node.scale.setScalar(.0001);
  }
  const grip=(side,amount=.7)=>{for(let i=0;i<4;i++)p['finger'+side+i].rotation.x=-amount;p['thumb'+side].rotation.x=-amount*.4;};
  grip('L',.12);grip('R',.12);
  p.body.position.y=.007*s;p.head.rotation.y=.055*s;p.armL.rotation.z=-.07;p.armR.rotation.z=.07;
  const blink=1-.94*Math.exp(-(((t-.88)/.028)**2));p.eyeL.scale.y=p.eyeR.scale.y=blink;
  const happy=()=>{p.eyeL.scale.y=p.eyeR.scale.y=.03;p.eyeHappyL.scale.setScalar(1);p.eyeHappyR.scale.setScalar(1);p.mouthSmile.scale.setScalar(.0001);p.mouthOpen.scale.setScalar(1);};
  const prop=(name,x,y,z,rx=0,ry=0,rz=0)=>{p[name].scale.setScalar(1);p[name].position.set(x,y,z);p[name].rotation.set(rx,ry,rz);};
  const propPoint=(name,x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(p[name].quaternion).add(p[name].position).toArray();
  const seated=()=>{
    p.body.position.y=(context.seatHeight ?? .495)-RIG.seatContactY;
    const footY=(context.footY ?? RIG.ankleY)-p.body.position.y,footZ=context.footZ ?? .28;
    placeFoot(actor,'L',[-.17,footY,footZ]);placeFoot(actor,'R',[.17,footY,footZ]);
    reach(actor,'L',[-.16,.79,.23]);reach(actor,'R',[.16,.79,.23]);
    if(actor.spec.outfit==='skirt')p.skirt.rotation.x=-.24;
  };
  const walking=(strength=1)=>{p.legL.rotation.x=.52*s*strength;p.legR.rotation.x=-.52*s*strength;p.shinL.rotation.x=Math.max(0,-s)*.60*strength;p.shinR.rotation.x=Math.max(0,s)*.60*strength;p.armL.rotation.x=-.43*s*strength;p.armR.rotation.x=.43*s*strength;p.foreL.rotation.x=p.foreR.rotation.x=-.14;p.body.position.y=.022+.030*Math.abs(s)*strength;p.torso.rotation.y=.04*s;};
  switch(action) {
    case 'walk':walking();break;
    case 'run':walking(1.5);p.torso.rotation.x=.13;p.foreL.rotation.x=p.foreR.rotation.x=-1.12;break;
    case 'sit':seated();p.head.rotation.y=.06*s;break;
    case 'sit_office':seated();p.torso.rotation.x=-.035;p.head.rotation.z=.018*s;reach(actor,'L',[-.28,.82,.055]);reach(actor,'R',[.28,.82,.055]);break;
    case 'sit_dining':seated();p.torso.rotation.x=.045;p.head.rotation.y=.07*s;break;
    case 'sit_stool':seated();p.torso.rotation.x=.01;p.head.rotation.z=.03*s;reach(actor,'L',[-.17,.77,.26]);reach(actor,'R',[.17,.77,.26]);break;
    case 'sit_bench':seated();p.torso.rotation.x=-.085;p.head.rotation.y=.10*s;reach(actor,'L',[-.16,.78,.25]);reach(actor,'R',[.31,.68,.04]);break;
    case 'sit_sofa':seated();p.torso.rotation.x=-.15;p.head.rotation.x=.07;reach(actor,'L',[-.33,.84,-.015]);reach(actor,'R',[.14,.78,.29]);break;
    case 'sit_picnic':seated();p.torso.rotation.x=.09;reach(actor,'L',[-.18,.88,.33]);reach(actor,'R',[.18,.88,.33]);break;
    case 'typing':{
      seated();p.torso.rotation.x=.10;p.torso.position.z=.035;const y=(context.tableHeight ?? .945)+.04-(context.rootY ?? -.035);
      reach(actor,'L',[-.16,y+.009*s,.46]);reach(actor,'R',[.16,y-.009*s,.46]);p.handL.rotation.x=.35+.08*s;p.handR.rotation.x=.35-.08*s;grip('L',.32);grip('R',.32);p.head.rotation.x=.12;break;
    }
    case 'eat':{
      seated();const lift=(1-c)*.5;prop('bowl',-.12,1.0,.35);reach(actor,'L',[-.24,1.025,.37]);grip('L',.9);
      const hand=[.12+.06*lift,1.20+.055*lift,.37];reach(actor,'R',hand);prop('sticks',...hand);
      p.sticks.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-.10+.10*lift,1.09+.34*lift,.35-.04*lift).sub(p.sticks.position).normalize());grip('R',.78);p.head.rotation.x=.10-lift*.07;break;
    }
    case 'drink':{const lift=Math.sin(Math.PI*t)**2;prop('mug',.25-lift*.19,.82+lift*.46,.26+lift*.09,-lift*.64);reach(actor,'R',propPoint('mug',.083,.08,0));grip('R',1.0);p.head.rotation.x=-lift*.055;break;}
    case 'wave':p.armR.rotation.set(-.12,0,2.18);p.foreR.rotation.x=-.12;p.foreR.rotation.z=.23*s;p.handR.rotation.z=.2*s;for(let i=0;i<4;i++)p['fingerR'+i].rotation.z=(i-1.5)*.14;p.head.rotation.z=.035*s;happy();break;
    case 'cheer':p.body.position.y=.13*Math.max(0,s);p.armL.rotation.z=-2.4-.14*s;p.armR.rotation.z=2.4+.14*s;p.foreL.rotation.x=p.foreR.rotation.x=-.3;p.head.rotation.x=-.07;happy();break;
    case 'think':p.head.rotation.z=.10+.02*s;p.head.rotation.y=.08*s;reach(actor,'R',[.11,1.35,.30]);grip('R',.65);break;
    case 'sweep':p.torso.rotation.y=.07*s;p.torso.rotation.x=.08;prop('broom',.22+.06*s,0,.27,-.04,0,.25+.09*s);reach(actor,'L',propPoint('broom',0,1.11,0));reach(actor,'R',propPoint('broom',0,.90,0));grip('L',1);grip('R',1);break;
    case 'water':p.torso.rotation.x=.09;p.torso.rotation.y=.07*s;
      prop('waterCan',.30,.73,.38,-.13,0,-.23-.12*s);
      reach(actor,'R',propPoint('waterCan',-.18,.18,0));reach(actor,'L',propPoint('waterCan',.07,.17,-.03));
      grip('R',.95);grip('L',.8);break;
    case 'carry':walking(.8);prop('folder',0,.93,.35);reach(actor,'L',[-.21,.97,.35]);reach(actor,'R',[.21,.97,.35]);grip('L',.8);grip('R',.8);break;
    case 'phone':p.head.rotation.z=-.06;prop('phoneProp',.39,1.53,.03,0,.2,-.16);reach(actor,'R',[.39,1.48,.03]);grip('R',.9);p.foreL.rotation.x=-.3-.12*s;break;
    case 'sleep':{seated();const wake=Math.exp(-(((t-.84)/.05)**2));p.torso.rotation.x=.09;p.head.rotation.x=.28+.10*s-.25*wake;p.head.rotation.z=.035*s;p.eyeL.scale.y=p.eyeR.scale.y=.10+.9*wake;break;}
    case 'swing':{
      seated();const pump=context.motionPhase ?? t*TAU,angle=context.swayAngle ?? .38*Math.sin(pump);
      p.torso.rotation.x=.02-angle*.20;p.head.rotation.x=-.03;placeFoot(actor,'L',[-.17,.16+.055*Math.cos(pump),.34+.14*Math.sin(pump)]);placeFoot(actor,'R',[.17,.16+.055*Math.cos(pump),.34+.14*Math.sin(pump)]);
      reach(actor,'L',[-.28,1.10,-.015]);reach(actor,'R',[.28,1.10,-.015]);grip('L',1.12);grip('R',1.12);p.mouthSmile.scale.x=1.15;break;
    }
    case 'seesaw':seated();p.torso.rotation.x=.07+(context.swayAngle ?? .12*s)*.15;placeFoot(actor,'L',[-.17,.17,.30]);placeFoot(actor,'R',[.17,.17,.30]);reach(actor,'L',[-.15,.86,.27]);reach(actor,'R',[.15,.86,.27]);grip('L',1.08);grip('R',1.08);p.head.rotation.z=.015*s;break;
    default:p.torso.scale.y=1+.009*s;p.armL.rotation.x=.025*s;p.armR.rotation.x=-.025*s;
  }
  updateSkinnedLimbs(actor);
}
export function bakeAnimations(actor,actions,fps=16) {
  const clips=[];
  for(const action of actions) {
    const count=Math.ceil(action.duration*fps),times=[],values=new Map();for(const name of Object.keys(actor.parts))values.set(name,{position:[],quaternion:[],scale:[]});
    for(let frame=0;frame<=count;frame++) {
      const time=frame/count*action.duration;times.push(time);pose(actor,action.id,time===action.duration ? 0 : time,action.duration);
      for(const [name,node] of Object.entries(actor.parts)){const v=values.get(name);v.position.push(...node.position.toArray());v.quaternion.push(...node.quaternion.toArray());v.scale.push(...node.scale.toArray());}
    }
    const tracks=[];for(const [name,channels] of values)for(const [type,data] of Object.entries(channels)){const Type=type==='quaternion' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;tracks.push(new Type(actor.parts[name].name+'.'+type,times,data));}
    clips.push(new THREE.AnimationClip(action.id,action.duration,tracks).optimize());
  }
  pose(actor,'idle',0);return clips;
}
