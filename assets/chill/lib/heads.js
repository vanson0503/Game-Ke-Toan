import * as THREE from '../vendor/three.module.js?v=03f74957bb058a72';
import {curve,material,mesh,ring,rod} from './shapes.js?v=03f74957bb058a72';
import {smoothBall,faceGeometry} from './sculpt.js?v=03f74957bb058a72';
import {RIG} from './rig.js?v=03f74957bb058a72';
import {createClassicHair} from './hair-v1.js?v=03f74957bb058a72';

export function faceSurface(x,y) {
  const v=(y-.355)/.408,cheek=.84+.16*Math.exp(-(((v+.20)*1.6)**2));
  return .345*(.95+.05*Math.max(0,-v))*Math.sqrt(Math.max(0,1-v*v-(x/(.412*cheek))**2));
}
function facialLine(parent,points,color,radius=.006,origin=[0,0]) {
  const line=curve(parent,points.map(([x,y])=>[x,y,faceSurface(x+origin[0],y+origin[1])+.003]),radius,color);line.castShadow=false;return line;
}
function patch(parent,shape,color,origin=[0,0],offset=.004) {
  const g=new THREE.ShapeGeometry(shape,24),vertices=g.attributes.position;
  for(let i=0;i<vertices.count;i++)vertices.setZ(i,faceSurface(vertices.getX(i)+origin[0],vertices.getY(i)+origin[1])+offset);
  g.computeVertexNormals();const node=mesh(parent,g,material(color,{roughness:.9,side:THREE.DoubleSide}));node.castShadow=false;return node;
}
let blushMaterial;
function cheek(parent,sign) {
  if(!blushMaterial) {
    const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const context=canvas.getContext('2d'),fade=context.createRadialGradient(32,32,0,32,32,31);
    fade.addColorStop(0,'rgba(214,124,112,.42)');fade.addColorStop(.5,'rgba(221,142,128,.21)');fade.addColorStop(1,'rgba(225,152,134,0)');context.fillStyle=fade;context.fillRect(0,0,64,64);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    blushMaterial=new THREE.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false,roughness:1,side:THREE.DoubleSide});
  }
  const g=new THREE.PlaneGeometry(.155,.085,12,8),positions=g.attributes.position;
  for(let i=0;i<positions.count;i++) {
    const x=positions.getX(i)+sign*.225,y=positions.getY(i)+.25;positions.setXYZ(i,x,y,faceSurface(x,y)+.0018);
  }
  g.computeVertexNormals();const node=mesh(parent,g,blushMaterial);node.castShadow=false;
}
export function createHead(torso,spec,add) {
  const head=add('head',torso,0,RIG.headY,0),skin=material(spec.skin,{roughness:.81});mesh(head,faceGeometry(),skin);
  for(const sign of [-1,1]) {
    smoothBall(head,.052,.071,.038,skin,sign*.391,.33,-.018);smoothBall(head,.025,.037,.008,'#d89c84',sign*.402,.33,.013);
    const x=sign*.145,y=.337,z=faceSurface(x,y),eye=add(sign<0 ? 'eyeL' : 'eyeR',head,x,y,z);
    smoothBall(eye,.055,.064,.010,'#f7ead8',0,0,.003);smoothBall(eye,.045,.056,.006,'#513b2b',0,-.002,.012);smoothBall(eye,.032,.046,.004,'#292923',0,-.002,.018);
    smoothBall(eye,.009,.011,.0025,'#fff7e8',-.012,.021,.023);smoothBall(eye,.004,.005,.002,'#d0aa77',.016,-.023,.023);
    eye.traverse(node=>{if(node.isMesh)node.castShadow=false;});
    facialLine(head,[[sign*.097,.422],[sign*.149,.435],[sign*.205,.416]],spec.hair,.008);
    const happy=add(sign<0 ? 'eyeHappyL' : 'eyeHappyR',head,x,y,0);facialLine(happy,[[-.049,-.006],[0,.018],[.049,-.006]],spec.hair,.008,[x,y]);
    cheek(head,sign);
    if(['bob','long','bun','ponytail'].includes(spec.style))facialLine(head,[[sign*.190,.372],[sign*.212,.379],[sign*.223,.372]],spec.hair,.005);
  }
  const nose=smoothBall(head,.030,.024,.020,skin,0,.270,faceSurface(0,.27)+.007);nose.castShadow=false;
  const smile=add('mouthSmile',head,0,.198,0);facialLine(smile,[[-.058,.014],[0,-.005],[.058,.014]],'#89533d',.006,[0,.198]);
  const mouth=add('mouthOpen',head,0,.205,0),open=new THREE.Shape();open.moveTo(-.076,.024);open.quadraticCurveTo(0,.003,.076,.024);open.quadraticCurveTo(.058,-.042,0,-.044);open.quadraticCurveTo(-.058,-.042,-.076,.024);patch(mouth,open,'#763f32',[0,.205]);
  const tongue=new THREE.Shape();tongue.moveTo(-.041,-.032);tongue.quadraticCurveTo(0,-.007,.041,-.032);tongue.quadraticCurveTo(0,-.050,-.041,-.032);patch(mouth,tongue,'#d98e80',[0,.205],.005);
  const teeth=new THREE.Shape();teeth.moveTo(-.050,.015);teeth.quadraticCurveTo(0,.004,.05,.015);teeth.lineTo(.046,.003);teeth.quadraticCurveTo(0,-.002,-.046,.003);teeth.closePath();patch(mouth,teeth,'#f9ecd4',[0,.205],.005);
  createClassicHair(head,spec);
  if(spec.glasses) {
    for(const sign of [-1,1]){const frame=ring(head,.103,.0055,'#5b4733',sign*.145,.342,.338);frame.scale.set(1,.96,1);}
    rod(head,[-.042,.35,.339],[.042,.35,.339],.0055,'#5b4733');for(const sign of [-1,1])rod(head,[sign*.247,.351,.316],[sign*.395,.35,-.007],.0055,'#5b4733');
  }
  return head;
}
