import * as THREE from '../vendor/three.module.js?v=c774f00b1bbea479';
import {RoundedBoxGeometry} from '../vendor/RoundedBoxGeometry.js?v=c774f00b1bbea479';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js?v=c774f00b1bbea479';
import {mesh,material} from './shapes.js?v=c774f00b1bbea479';
const cache=new Map();
const geometry=(id,make)=>{if(!cache.has(id))cache.set(id,make());return cache.get(id);};
export function smoothSeams(g) {
  g.computeVertexNormals();const positions=g.attributes.position,normals=g.attributes.normal,shared=new Map();
  for(let i=0;i<positions.count;i++){
    const key=[positions.getX(i),positions.getY(i),positions.getZ(i)].map(n=>Math.round(n*100000)).join(',');
    if(!shared.has(key))shared.set(key,{indices:[],sum:new THREE.Vector3()});const item=shared.get(key);item.indices.push(i);item.sum.add(new THREE.Vector3().fromBufferAttribute(normals,i));
  }
  for(const item of shared.values()){item.sum.normalize();for(const index of item.indices)normals.setXYZ(index,item.sum.x,item.sum.y,item.sum.z);}
  normals.needsUpdate=true;return g;
}
export function smoothBall(p,w,h,d,color,x=0,y=0,z=0){return mesh(p,geometry('sphere-hi',()=>new THREE.SphereGeometry(1,32,24)),color,[x,y,z],[w,h,d]);}
export function softBox(p,w,h,d,color,x=0,y=0,z=0,r=Math.min(w,h,d)*.28){return mesh(p,geometry(['soft',w,h,d,r].join(':'),()=>new RoundedBoxGeometry(w,h,d,5,r)),color,[x,y,z]);}
export function capsule(p,r,length,color,x=0,y=0,z=0){return mesh(p,geometry('capsule:'+r+':'+length,()=>new THREE.CapsuleGeometry(r,Math.max(.001,length-r*2),6,16)),color,[x,y,z]);}
export function faceGeometry() {
  return geometry('chill-face-v2',()=>{
    const g=new THREE.SphereGeometry(1,40,32),p=g.attributes.position;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),cheek=.84+.16*Math.exp(-(((y+.20)*1.6)**2));
      p.setXYZ(i,x*.412*cheek,y*.408+.355,z*.345*(.95+.05*Math.max(0,-y)));
    }
    return smoothSeams(g);
  });
}
export function garment(parent,color,{skirt=false}={}) {
  const rings=skirt ? [[-.28,.35,.215],[-.22,.337,.21],[-.08,.285,.19],[0,.255,.18]] :
    [[0,.274,.17],[.04,.298,.18],[.14,.302,.188],[.27,.308,.194],[.38,.303,.184],[.46,.267,.152],[.505,.17,.112],[.523,.11,.09]];
  const points=[],indices=[],uv=[],segments=40;
  for(let row=0;row<rings.length;row++)for(let col=0;col<=segments;col++) {
    const a=col/segments*Math.PI*2,[y,w,d]=rings[row],fold=skirt ? 1+.023*Math.cos(a*10) : 1+.009*Math.sin(a*6+y*8);
    points.push(Math.sin(a)*w*fold,y,Math.cos(a)*d*fold);uv.push(col/segments,row/(rings.length-1));
    if(row<rings.length-1 && col<segments){const i=row*(segments+1)+col,j=i+segments+1;indices.push(i,i+1,j,j,i+1,j+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  return mesh(parent,g,typeof color==='string' ? material(color,{roughness:.9,side:THREE.DoubleSide}) : color);
}
export function hairCap(parent,color,long=false) {
  const vertices=[],indices=[],uv=[],around=48,rows=20;
  for(let row=0;row<=rows;row++)for(let col=0;col<=around;col++) {
    const phi=col/around*Math.PI*2,front=(Math.cos(phi)+1)/2,max=long ? 2.3-1.1*front : 2.05-.85*front,theta=row/rows*max;
    vertices.push(Math.sin(phi)*Math.sin(theta)*.437,.36+Math.cos(theta)*.434,Math.cos(phi)*Math.sin(theta)*.370-.025);uv.push(col/around,row/rows);
    if(row<rows && col<around){const i=row*(around+1)+col,j=i+around+1;indices.push(i,j,i+1,i+1,j,j+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return mesh(parent,g,color);
}
export function hairLock(parent,points,width,depth,color) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),positions=[],uv=[],indices=[],along=22,around=12;
  let previousTangent=path.getTangent(0).normalize();
  let outward=path.getPoint(0).sub(new THREE.Vector3(0,.355,-.02)).normalize();outward.addScaledVector(previousTangent,-outward.dot(previousTangent)).normalize();
  let side=new THREE.Vector3().crossVectors(previousTangent,outward).normalize();
  for(let row=0;row<=along;row++) {
    const t=row/along,p=path.getPoint(t),tangent=path.getTangent(t).normalize(),transport=new THREE.Quaternion().setFromUnitVectors(previousTangent,tangent);
    side.applyQuaternion(transport).normalize();outward.applyQuaternion(transport).normalize();previousTangent=tangent;
    const normal=outward,taper=Math.max(.012,Math.sin(Math.PI*t)**.42)*(1-.25*t);
    for(let col=0;col<=around;col++) {
      const a=col/around*Math.PI*2,v=p.clone().addScaledVector(side,Math.cos(a)*width*taper).addScaledVector(normal,Math.sin(a)*depth*taper);
      positions.push(...v.toArray());uv.push(col/around,t);
      if(row<along && col<around){const i=row*(around+1)+col,j=i+around+1;indices.push(i,j,i+1,j,j+1,i+1);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);smoothSeams(g);return mesh(parent,g,color);
}
export function mergeRigidMeshes(root) {
  root.updateMatrixWorld(true);const groups=[];root.traverse(node=>{if(node.isGroup || node.isBone)groups.push(node);});
  for(const part of groups) {
    const inverse=part.matrixWorld.clone().invert(),batches=new Map();
    for(const node of [...part.children])if(node.isMesh && !node.isSkinnedMesh) {
      const g=node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();g.applyMatrix4(inverse.clone().multiply(node.matrixWorld));
      if(!batches.has(node.material.uuid))batches.set(node.material.uuid,{material:node.material,geometries:[]});batches.get(node.material.uuid).geometries.push(g);part.remove(node);
    }
    for(const batch of batches.values()) {
      const g=mergeGeometries(batch.geometries);if(!g)throw Error('Incompatible sculpt mesh');g.userData.disposable=true;
      const node=new THREE.Mesh(g,batch.material);node.castShadow=true;node.receiveShadow=true;part.add(node);for(const source of batch.geometries)source.dispose();
    }
  }
}
export function softLimb(parent,bones,origin,length,joint,radii,color) {
  const positions=[],uv=[],indices=[],skinIndex=[],skinWeight=[],rows=28,around=24;
  for(let row=0;row<=rows;row++)for(let col=0;col<=around;col++) {
    const t=row/rows,depth=t*length,a=col/around*Math.PI*2;
    const radius=THREE.MathUtils.lerp(radii[0],radii[1],t)*(1+.018*Math.sin(t*Math.PI*8));
    positions.push(origin[0]+Math.sin(a)*radius,origin[1]-depth,origin[2]+Math.cos(a)*radius*.92);uv.push(col/around,t);
    const blend=THREE.MathUtils.smoothstep(depth,joint-.085,joint+.085),hand=THREE.MathUtils.smoothstep(depth,length-.04,length)*.18;
    skinIndex.push(0,1,2,0);skinWeight.push(1-blend,blend*(1-hand),blend*hand,0);
    if(row<rows && col<around){const i=row*(around+1)+col,j=i+around+1;indices.push(i,j,i+1,j,j+1,i+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndex,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skinWeight,4));g.setIndex(indices);g.computeVertexNormals();g.userData.disposable=true;
  const node=new THREE.SkinnedMesh(g,typeof color==='string' ? material(color,{roughness:.9,side:THREE.DoubleSide}) : color);node.name='Continuous_'+bones[0].name;node.castShadow=true;node.receiveShadow=true;parent.add(node);parent.updateWorldMatrix(true,true);
  const deform=bones.map((bone,index)=>{const value=new THREE.Bone();value.name=bone.name+'_deform';value.position.copy(parent.worldToLocal(bone.getWorldPosition(new THREE.Vector3())));parent.add(value);return value;});
  parent.updateWorldMatrix(true,true);node.bind(new THREE.Skeleton(deform));node.chillChain={bones,deform,parent,lengths:[joint,length-joint]};return node;
}
export function updateSkinnedLimbs(actor) {
  actor.root.updateMatrixWorld(true);
  for(const node of actor.skinMeshes || []) {
    const {bones,deform,parent,lengths}=node.chillChain,points=bones.map(b=>parent.worldToLocal(b.getWorldPosition(new THREE.Vector3())));
    for(let i=0;i<2;i++){const delta=points[i+1].clone().sub(points[i]);deform[i].position.copy(points[i]);deform[i].quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),delta.clone().normalize());deform[i].scale.set(1,delta.length()/lengths[i],1);}
    deform[2].position.copy(points[2]);const q=parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(bones[2].getWorldQuaternion(new THREE.Quaternion()));deform[2].quaternion.copy(q);deform[2].scale.setScalar(1);
  }
  actor.root.updateMatrixWorld(true);
}

