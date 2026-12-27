import * as THREE from 'three';

export function makeRenderer(canvas,width=800,height=600,{transparent=false,shadows=true}={}) {
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(1);renderer.setSize(width,height,false);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.setClearColor('#eee7d8',transparent ? 0 : 1);return renderer;
}
export function makeStage() {
  const scene=new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff2d6','#a5b69c',1.8));
  const sun=new THREE.DirectionalLight('#fff0d2',3.6);sun.position.set(-8,15,7);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-13;sun.shadow.camera.right=13;sun.shadow.camera.top=13;sun.shadow.camera.bottom=-13;sun.shadow.camera.near=.1;sun.shadow.camera.far=50;sun.shadow.normalBias=.025;sun.shadow.bias=-.0003;sun.shadow.radius=3;
  scene.add(sun);scene.add(new THREE.AmbientLight('#f8ebd7',.25));
  const fill=new THREE.DirectionalLight('#d5e6db',.65);fill.position.set(8,7,-6);scene.add(fill);
  const camera=new THREE.OrthographicCamera(-5,5,5,-5,.1,100);return {scene,camera,sun};
}
export function frameCamera(camera,viewSize,aspect=1,target=[0,.7,0],azimuth=Math.PI/4) {
  camera.left=-viewSize*aspect/2;camera.right=viewSize*aspect/2;camera.top=viewSize/2;camera.bottom=-viewSize/2;
  const point=new THREE.Vector3(...target),distance=30,elevation=Math.PI/6;
  camera.position.set(Math.sin(azimuth)*Math.cos(elevation)*distance,Math.sin(elevation)*distance,Math.cos(azimuth)*Math.cos(elevation)*distance).add(point);
  camera.lookAt(point);camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
export function disposeTree(root) {
  root.traverse(node=>{if(node.isMesh && node.geometry?.userData?.generatedBatch)node.geometry.dispose();});
}
export function isWalkable(x,z,environment,radius=.2) {
  const b=environment.root.userData.bounds;
  return x>=b.minX && x<=b.maxX && z>=b.minZ && z<=b.maxZ && !environment.colliders.some(c=>Math.abs(x-c.x)<c.w/2+radius && Math.abs(z-c.z)<c.d/2+radius);
}
export function findRoute(from,to,environment,step=.35) {
  if(!isWalkable(to.x,to.z,environment))return [];
  const b=environment.root.userData.bounds,width=Math.ceil((b.maxX-b.minX)/step)+1,depth=Math.ceil((b.maxZ-b.minZ)/step)+1;
  const cell=point=>[Math.round((point.x-b.minX)/step),Math.round((point.z-b.minZ)/step)];
  const position=(x,z)=>({x:b.minX+x*step,z:b.minZ+z*step});
  const [sx,sz]=cell(from),[gx,gz]=cell(to),start=sx+sz*width,goal=gx+gz*width;
  const queue=[start],previous=new Map([[start,null]]);
  for(let index=0;index<queue.length;index++) {
    const key=queue[index];if(key===goal)break;const x=key%width,z=Math.floor(key/width);
    for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const nx=x+dx,nz=z+dz,next=nx+nz*width;if(nx<0 || nx>=width || nz<0 || nz>=depth || previous.has(next))continue;
      const dest=position(nx,nz);if(!isWalkable(dest.x,dest.z,environment))continue;
      if(dx && dz){const a=position(nx,z),c=position(x,nz);if(!isWalkable(a.x,a.z,environment) || !isWalkable(c.x,c.z,environment))continue;}
      previous.set(next,key);queue.push(next);
    }
  }
  if(!previous.has(goal))return [];
  const route=[to];let key=goal;
  while(key!==start){route.push(position(key%width,Math.floor(key/width)));key=previous.get(key);}
  return route.reverse();
}
