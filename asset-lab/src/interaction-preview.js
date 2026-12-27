import * as THREE from 'three';
import {createProp} from './props.js';
import {createCharacter} from './characters.js';
import {group} from './shapes.js';
import {FurnitureController,furnitureProfile} from './furniture.js';

export function createInteractionPreview(id,spec,characters,actions,{actor=null,action=null}={}) {
  const root=group(null,'Interaction_'+id),profile=furnitureProfile(id),prop=createProp(id);root.add(prop);
  const controller=new FurnitureController([prop],root,actions);actor=actor || createCharacter(spec);controller.mount(actor,prop,0,{action});
  const companions=[];
  if(id==='seesaw') {
    const colleague=createCharacter(characters.find(character=>character.id!==spec.id && character.id==='ha') || characters.find(character=>character.id!==spec.id));
    controller.mount(colleague,prop,1);companions.push(colleague);
  }
  if(action==='typing') {
    const desk=createProp('workstation');desk.position.z=.72;desk.rotation.y=Math.PI;root.add(desk);
    const computer=createProp('computer');computer.position.set(0,.93,.72);computer.rotation.y=Math.PI;root.add(computer);
  }
  if(action==='eat') {const table=createProp('pantry_table');table.position.z=.95;root.add(table);}
  return {root,profile,prop,controller,actor,companions};
}
export function bakeInteraction(preview,fps=24) {
  const {controller,profile}=preview;
  for(const actor of [preview.actor,...preview.companions])for(const [name,node] of Object.entries(actor.parts))node.name=actor.spec.id+'__'+name;
  const nodes=[];preview.root.traverse(node=>{if(node.isBone || node.isGroup)nodes.push(node);});
  const times=[],data=nodes.map(()=>({position:[],quaternion:[],scale:[]})),count=Math.ceil(profile.duration*fps);
  for(let frame=0;frame<=count;frame++) {
    const time=frame/count*profile.duration;times.push(time);controller.update(frame===count ? 0 : time);
    nodes.forEach((node,index)=>{data[index].position.push(...node.position.toArray());data[index].quaternion.push(...node.quaternion.toArray());data[index].scale.push(...node.scale.toArray());});
  }
  const tracks=[];
  nodes.forEach((node,index)=>{for(const [channel,values] of Object.entries(data[index])){const Track=channel==='quaternion' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;tracks.push(new Track(node.name+'.'+channel,times,values));}});
  controller.update(0);return new THREE.AnimationClip('interact_'+profile.id,profile.duration,tracks).optimize();
}
