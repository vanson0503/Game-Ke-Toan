import * as THREE from '../vendor/three.module.js?v=c774f00b1bbea479';
import {pose} from './animations.js?v=c774f00b1bbea479';
import {RIG} from './rig.js?v=c774f00b1bbea479';

let profiles=[];
export function configureFurniture(values){profiles=values;}
export function furnitureProfile(id){return profiles.find(profile=>profile.id===id);}
export function attachSockets(prop,id) {
  const profile=furnitureProfile(id);if(!profile)return;
  prop.userData.interactionProfile=id;
  profile.seats.forEach((seat,index)=>{
    const parent=seat.parent ? prop.getObjectByName(seat.parent) : prop;
    if(!parent)throw Error('Missing furniture joint '+id+'/'+seat.parent);
    const socket=new THREE.Group();socket.name='seat_'+id+'_'+index;socket.position.set(...seat.position);socket.rotation.y=seat.yaw;socket.userData={seatIndex:index,interactionProfile:id};parent.add(socket);
  });
}
export class FurnitureController {
  constructor(props,parent,actions){this.props=props;this.parent=parent;this.actions=actions;this.bindings=new Map();this.amplitude=1;this.time=0;}
  socket(prop,index){return prop.getObjectByName('seat_'+prop.userData.interactionProfile+'_'+index);}
  occupant(prop,index){return [...this.bindings.values()].find(binding=>binding.prop===prop && binding.index===index);}
  freeSeat(prop){const profile=furnitureProfile(prop.userData.interactionProfile);return profile.seats.findIndex((_,index)=>!this.occupant(prop,index));}
  mount(actor,prop,index=0,{action=null}={}) {
    const profile=furnitureProfile(prop.userData.interactionProfile),socket=this.socket(prop,index);
    const current=this.occupant(prop,index);if(!profile || !socket || current && current.actor!==actor)return false;
    if(this.bindings.has(actor))this.leave(actor,{exit:false});
    socket.add(actor.root);actor.root.position.set(0,-RIG.seatContactY,0);actor.root.rotation.set(0,0,0);
    // Scaled furniture must not stretch a seated character along with it.
    const socketScale=socket.getWorldScale(new THREE.Vector3());
    actor.root.scale.set(1/socketScale.x,1/socketScale.y,1/socketScale.z);
    this.bindings.set(actor,{actor,prop,index,profile,action:action || profile.action});this.update(this.time);return true;
  }
  leave(actor,{exit=true,parent=this.parent}={}) {
    const binding=this.bindings.get(actor);if(!binding)return false;
    actor.root.updateWorldMatrix(true,true);parent.attach(actor.root);this.bindings.delete(actor);
    // A moving socket can leave pitch/roll on the actor after reparenting.
    // The next world update supplies its new position and facing.
    actor.root.rotation.x=0;actor.root.rotation.z=0;
    actor.root.scale.set(1,1,1);
    if(exit) {
      const candidates=this.exitPositions(binding.prop),position=candidates.find(p=>!this.canExit || this.canExit(p)) || candidates[0];parent.worldToLocal(position);actor.root.position.copy(position);actor.root.position.y=0;
      const forward=new THREE.Vector3(0,0,1).applyQuaternion(actor.root.quaternion);actor.root.rotation.set(0,Math.atan2(forward.x,forward.z),0);
      pose(actor,'idle',0,3.2);
    } else pose(actor,'idle',0,3.2);
    return true;
  }
  exitPositions(prop){const profile=furnitureProfile(prop.userData.interactionProfile);return [profile.exit,[1.15,0,.4],[-1.15,0,.4],[0,0,1.25],[0,0,-1.25]].map(point=>prop.localToWorld(new THREE.Vector3(...point)));}
  nearest(position,range=1.8,{profileId=null}={}) {
    let nearest=null;
    for(const prop of this.props) {
      const profile=furnitureProfile(prop.userData.interactionProfile);if(profileId && profile.id!==profileId)continue;
      profile.seats.forEach((_,index)=>{
        if(this.occupant(prop,index))return;
        const point=this.socket(prop,index).getWorldPosition(new THREE.Vector3()),distance=Math.hypot(point.x-position.x,point.z-position.z);
        if(distance<=range && (!nearest || distance<nearest.distance))nearest={prop,index,profile,distance,point};
      });
    }
    return nearest;
  }
  update(time) {
    this.time=time;
    for(const prop of this.props) {
      const profile=furnitureProfile(prop.userData.interactionProfile),phase=time/profile.duration*Math.PI*2;
      if(profile.motion==='swing')for(let index=0;index<2;index++){const pivot=prop.getObjectByName(index ? 'swingR' : 'swingL');pivot.rotation.x=this.occupant(prop,index) ? .40*this.amplitude*Math.sin(phase+index*.55) : 0;}
      if(profile.motion==='seesaw')prop.getObjectByName('beamPivot').rotation.z=[...this.bindings.values()].some(b=>b.prop===prop) ? .155*this.amplitude*Math.sin(phase) : 0;
      if(profile.motion==='swivel')prop.getObjectByName('chairSwivel').rotation.y=this.occupant(prop,0) ? .085*this.amplitude*Math.sin(phase) : 0;
    }
    this.parent.updateWorldMatrix(true,true);
    for(const binding of this.bindings.values()) {
      const {actor,prop,index,profile,action}=binding,pivot=profile.seats[index].parent ? prop.getObjectByName(profile.seats[index].parent) : prop;
      const rootY=actor.root.getWorldPosition(new THREE.Vector3()).y;
      pose(actor,action,time,this.actions.find(clip=>clip.id===action)?.duration || profile.duration,{
        seatHeight:RIG.seatContactY,footY:RIG.ankleY+RIG.seatContactY-profile.height+(profile.footrest || 0),rootY,seatIndex:index,
        motionPhase:time/profile.duration*Math.PI*2+(profile.motion==='swing' ? index*.55 : 0),swayAngle:profile.motion==='swing' ? pivot.rotation.x : profile.motion==='seesaw' ? pivot.rotation.z : 0
      });
    }
  }
  snapshot(actor) {
    const binding=this.bindings.get(actor);if(!binding)return null;
    const socket=this.socket(binding.prop,binding.index).getWorldPosition(new THREE.Vector3()),contact=actor.parts.body.localToWorld(new THREE.Vector3(0,RIG.seatContactY,0));
    const hands=['L','R'].map(side=>actor.parts['hand'+side].getWorldPosition(new THREE.Vector3())),gripErrors=[];
    if(binding.profile.motion==='swing'){const pivot=binding.prop.getObjectByName(binding.profile.seats[binding.index].parent);for(const hand of hands){const p=pivot.worldToLocal(hand.clone());gripErrors.push(Math.hypot(Math.abs(p.x)-.28,p.z));}}
    if(binding.profile.motion==='seesaw'){const pivot=binding.prop.getObjectByName('beamPivot'),x=binding.index ? .66 : -.66;for(const hand of hands){const p=pivot.worldToLocal(hand.clone());gripErrors.push(Math.hypot(p.x-x,p.y-.4325,Math.max(0,Math.abs(p.z)-.15)));}}
    return {profile:binding.profile.id,seat:binding.index,action:binding.action,contactError:socket.distanceTo(contact),gripErrors,socket:socket.toArray(),contact:contact.toArray(),root:actor.root.getWorldPosition(new THREE.Vector3()).toArray(),hands:hands.map(p=>p.toArray()),feet:['L','R'].map(side=>actor.parts['foot'+side].getWorldPosition(new THREE.Vector3()).toArray())};
  }
}
