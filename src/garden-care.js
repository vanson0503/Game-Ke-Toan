import {distanceToRect} from './world.js';

export const flowerAssets=new Set(['tulip_bed','raised_planter_u','raised_planter_v']);

export function nearestFlowerBed(player,props,range=1.45) {
  let nearest=null;
  for(let index=0;index<props.length;index++) {
    const prop=props[index];
    if(!flowerAssets.has(prop.asset))continue;
    const distance=distanceToRect(player.x,player.y,prop);
    if(distance<=range && (!nearest || distance<nearest.distance))nearest={prop,index,distance};
  }
  return nearest;
}
