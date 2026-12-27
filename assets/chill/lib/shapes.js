import * as THREE from '../vendor/three.module.js?v=03f74957bb058a72';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js?v=03f74957bb058a72';

const materials=new Map(),geometries=new Map();
export function material(color,options={}) {
  const key=color+JSON.stringify(options);
  if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:.88,...options}));
  return materials.get(key);
}
const cached=(key,create)=>{if(!geometries.has(key))geometries.set(key,create());return geometries.get(key);};
export function mesh(parent,geometry,color,position=[0,0,0],scale=[1,1,1],options={}) {
  const node=new THREE.Mesh(geometry,typeof color==='string' ? material(color,options) : color);
  node.position.set(...position);node.scale.set(...scale);node.castShadow=true;node.receiveShadow=true;parent.add(node);return node;
}
export const box=(p,w,h,d,color,x=0,y=0,z=0)=>mesh(p,cached('box',()=>new RoundedBoxGeometry(1,1,1,2,.10)),color,[x,y,z],[w,h,d]);
export const cube=(p,w,h,d,color,x=0,y=0,z=0)=>mesh(p,cached('cube',()=>new THREE.BoxGeometry(1,1,1)),color,[x,y,z],[w,h,d]);
export const ball=(p,w,h,d,color,x=0,y=0,z=0)=>mesh(p,cached('ball',()=>new THREE.SphereGeometry(1,16,12)),color,[x,y,z],[w,h,d]);
export function cylinder(p,top,bottom,height,color,x=0,y=0,z=0,segments=16) {
  const key=['cylinder',top,bottom,height,segments].join(':');
  return mesh(p,cached(key,()=>new THREE.CylinderGeometry(top,bottom,height,segments)),color,[x,y,z]);
}
export function rod(p,a,b,r,color,segments=8) {
  const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from);
  const node=cylinder(p,r,r,delta.length(),color,...from.clone().add(to).multiplyScalar(.5).toArray(),segments);
  node.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return node;
}
export function ring(p,radius,tube,color,x=0,y=0,z=0) {
  return mesh(p,cached('ring:'+radius+':'+tube,()=>new THREE.TorusGeometry(radius,tube,8,32)),color,[x,y,z]);
}
export function curve(p,points,r,color) {
  return mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point))),16,r,6,false),color);
}
export function group(p,name='',x=0,y=0,z=0) {
  const node=new THREE.Group();node.name=name;node.position.set(x,y,z);p?.add(node);return node;
}
export function label(p,text,width=.8,height=.2,color='#f4ead6',background='#507d68',x=0,y=0,z=0) {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=Math.round(512*height/width);
  const context=canvas.getContext('2d');context.fillStyle=background;context.fillRect(0,0,canvas.width,canvas.height);
  context.fillStyle=color;context.font='700 '+Math.round(canvas.height*.48)+'px Segoe UI, sans-serif';context.textAlign='center';context.textBaseline='middle';
  context.fillText(text,canvas.width/2,canvas.height/2,canvas.width*.92);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const node=mesh(p,new THREE.PlaneGeometry(width,height),new THREE.MeshStandardMaterial({map:texture,roughness:1,side:THREE.DoubleSide}),[x,y,z]);
  node.castShadow=false;return node;
}
export function shadow(p,radius=.45,opacity=.2) {
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,3,32,32,31);gradient.addColorStop(0,'rgba(34,47,38,'+opacity+')');gradient.addColorStop(1,'rgba(34,47,38,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const node=new THREE.Mesh(new THREE.PlaneGeometry(radius*2,radius*2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false}));
  node.rotation.x=-Math.PI/2;node.position.y=.012;p.add(node);return node;
}
