import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../assets/chill/vendor/three.module.js';
import {configureFurniture,FurnitureController} from '../assets/chill/lib/furniture.js';
import {readFileSync} from 'node:fs';

test('sitting on a resized reception sofa keeps the character at normal size',()=>{
  const profiles=JSON.parse(readFileSync(new URL('../assets/chill/interactions.json',import.meta.url)));
  configureFurniture(profiles);
  const world=new THREE.Group(),sofa=new THREE.Group(),actor={root:new THREE.Group()};
  sofa.userData.interactionProfile='lounge_sofa';
  sofa.scale.set(2.8/1.9,1,1.2/.76);
  const socket=new THREE.Group();socket.name='seat_lounge_sofa_0';socket.position.set(-.44,.585,.05);
  sofa.add(socket);world.add(sofa,actor.root);
  const controller=new FurnitureController([sofa],world,[]);
  controller.update=()=>{};
  assert.equal(controller.mount(actor,sofa,0),true);
  const scale=actor.root.getWorldScale(new THREE.Vector3());
  for(const value of scale.toArray())assert.ok(Math.abs(value-1)<1e-6,`world scale ${scale.toArray()}`);
});
