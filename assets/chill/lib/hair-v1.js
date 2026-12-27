import * as THREE from '../vendor/three.module.js?v=e14f429351fdf059';
import {group,material,mesh,ring} from './shapes.js?v=e14f429351fdf059';
import {smoothBall} from './sculpt.js?v=e14f429351fdf059';

// Preserve the first demo's shapes. The transform only fits them to the current head size.
export function createClassicHair(parent,spec) {
  const root=group(parent,'Hair_V1_'+spec.id,0,.0742,0);root.scale.set(1.17,1.17,1.13);
  const hair=material(spec.hair,{roughness:.88});
  mesh(root,new THREE.SphereGeometry(1,64,32,0,Math.PI*2,0,1.39),hair,[0,.25,-.015],[.365,.365,.326]);
  const lock=(x,y,z,w,h,d,angle=0)=>{const node=smoothBall(root,w,h,d,hair,x,y,z);node.rotation.z=angle;return node;};
  if(['bob','long','ponytail','bun'].includes(spec.style)) {
    lock(-.30,.25,-.035,.105,.28,.23,-.12);lock(.30,.25,-.035,.105,.28,.23,.12);
    lock(0,.22,-.21,.34,spec.style==='long' ? .45 : .3,.13);
    lock(-.12,.454,.226,.24,.10,.13,.22);lock(.18,.40,.215,.12,.12,.11,-.3);
  }else if(spec.style==='curly') {
    for(let i=0;i<7;i++)lock(Math.sin(i*2.3)*.24,.48+(i%2)*.055,Math.cos(i*2.3)*.19,.14,.135,.14,i*.2);
  }else{
    lock(-.13,.47,.20,.23,.105,.13,.23);lock(.12,.49,.15,.19,.12,.15,-.3);
    if(spec.style==='swept')lock(-.18,.53,.10,.20,.12,.15,.43);
    if(spec.style==='sidepart')lock(.2,.43,.18,.12,.095,.13,-.5);
  }
  if(spec.style==='bun') {
    lock(0,.55,-.24,.16,.15,.16);const band=ring(root,.12,.018,spec.accent,0,.54,-.24);band.rotation.x=Math.PI/2;
  }
  if(spec.style==='ponytail') {
    lock(.12,.27,-.34,.14,.24,.14,-.3);lock(.18,.04,-.35,.12,.2,.12,-.35);
    const band=ring(root,.12,.023,spec.accent,.1,.43,-.3);band.rotation.x=Math.PI/2;
  }
  return root;
}
