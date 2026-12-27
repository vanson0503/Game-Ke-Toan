import * as THREE from 'three';
import {createCharacter} from './characters.js';
import {pose} from './animations.js';
import {makeRenderer,makeStage,frameCamera} from './rendering.js';
import {group,shadow} from './shapes.js';

export const spriteDirections=['S','SW','W','NW','N','NE','E','SE'];
const nextTask=()=>new Promise(resolve=>setTimeout(resolve,0));
const abort=()=>new DOMException('Sprite build cancelled','AbortError');
const png=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob ? resolve(blob) : reject(Error('Unable to encode sprite page')),'image/png'));
export function disposeOwned(root) {
  root?.traverse(node=>{if(node.isSkinnedMesh)node.skeleton.dispose();if(node.isMesh && node.geometry.userData.disposable)node.geometry.dispose();});
}
export function atlasKey({character,action,direction,scale}) {return character+'/'+action+'/'+spriteDirections[direction]+'@'+scale;}

export class SpriteAtlas {
  constructor(meta,pages,settings) {this.meta=meta;this.pages=pages;this.settings=settings;this.decoded=new Map();this.pending=new Map();this.closed=false;this.last=null;}
  async decode(index) {
    if(this.closed)return null;
    if(this.decoded.has(index))return this.decoded.get(index);
    if(this.pending.has(index))return this.pending.get(index);
    const task=(async()=>{
      const source=this.pages[index],blob=source.blob || await fetch(source.url).then(response=>{if(!response.ok)throw Error('Missing sprite page');return response.blob();});
      source.blob=blob;const bitmap=await createImageBitmap(blob);
      if(this.closed){bitmap.close();return null;}this.decoded.set(index,bitmap);
      while(this.decoded.size>this.settings.maxDecodedPages){const oldest=this.decoded.keys().next().value;this.decoded.get(oldest).close();this.decoded.delete(oldest);}
      return bitmap;
    })();
    this.pending.set(index,task);try{return await task;}finally{this.pending.delete(index);}
  }
  async warm(){await this.decode(0);if(this.pages.length>1)await this.decode(1);return this;}
  frame(time) {
    const {frames,duration,framesPerPage,columns,frame}=this.meta,index=Math.floor(((time%duration)+duration)%duration/duration*frames),page=Math.floor(index/framesPerPage),local=index%framesPerPage;
    const bitmap=this.decoded.get(page);
    if(bitmap){this.decoded.delete(page);this.decoded.set(page,bitmap);this.last={bitmap,x:(local%columns)*frame.w,y:Math.floor(local/columns)*frame.h,index};}
    else void this.decode(page).catch(()=>{});
    const next=(page+1)%this.pages.length;if(!this.decoded.has(next))void this.decode(next).catch(()=>{});
    return this.last ? {...this.last,requestedIndex:index} : null;
  }
  close(){this.closed=true;for(const bitmap of this.decoded.values())bitmap.close();this.decoded.clear();this.pages.length=0;this.last=null;}
}
export class SpriteAtlasBuilder {
  constructor(characters,actions,settings) {this.characters=characters;this.actions=actions;this.settings=settings;this.cache=new Map();this.serial=0;this.abortController=null;this.requestedKey=null;this.stats={};this.active=null;}
  async index(){if(!this.indexPromise)this.indexPromise=fetch(this.settings.indexUrl).then(r=>r.ok ? r.json() : {assets:{}}).catch(()=>({assets:{}}));return this.indexPromise;}
  initRenderer() {
    if(this.renderer)return;
    this.canvas=document.createElement('canvas');this.renderer=makeRenderer(this.canvas,384,576,{transparent:true});this.stage=makeStage();
    this.stage.sun.shadow.mapSize.set(1024,1024);Object.assign(this.stage.sun.shadow.camera,{left:-2.5,right:2.5,top:2.5,bottom:-2.5});this.stage.sun.shadow.camera.updateProjectionMatrix();
    this.content=group(this.stage.scene,'rasterSource');shadow(this.stage.scene,.48,.24);
  }
  cancel(){this.serial++;this.abortController?.abort();this.requestedKey=null;}
  async request(options,onProgress=()=>{}) {
    const scale=THREE.MathUtils.clamp(options.scale,this.settings.minScale,this.settings.maxScale),request={...options,scale},key=atlasKey(request);
    if(this.requestedKey===key && this.requestPromise)return this.requestPromise;
    this.cancel();const serial=this.serial,control=this.abortController=new AbortController();this.requestedKey=key;
    this.requestPromise=(async()=>{
      const started=performance.now();let atlas=this.cache.get(key),source='memory';
      if(!atlas) {
        const index=await this.index();if(control.signal.aborted)throw abort();
        const saved=index.revision===this.settings.revision ? index.assets[key] : null;
        if(saved){source='file';atlas=new SpriteAtlas(saved,saved.pages.map(page=>({url:page.src})),this.settings);}
        else {source='rendered';atlas=await this.build(request,control.signal,onProgress);}
        try{await atlas.warm();}catch(error){atlas.close();throw error;}
        if(control.signal.aborted){atlas.close();throw abort();}
        this.cache.set(key,atlas);
      }else{this.cache.delete(key);this.cache.set(key,atlas);}
      if(serial!==this.serial)throw abort();this.active=atlas;
      while(this.cache.size>this.settings.cachedClips){const oldest=this.cache.keys().next().value;this.cache.get(oldest).close();this.cache.delete(oldest);}
      this.stats={key,source,prepareMs:Math.round(performance.now()-started),...atlas.meta};return atlas;
    })();
    return this.requestPromise;
  }
  async build(options,signal,onProgress) {
    this.initRenderer();const settings=this.settings,spec=this.characters.find(c=>c.id===options.character),clip=this.actions.find(a=>a.id===options.action);
    if(!spec || !clip || !spriteDirections[options.direction])throw Error('Unknown sprite selection');
    const frame={w:settings.logicalFrame.w*options.scale,h:settings.logicalFrame.h*options.scale},count=Math.ceil(clip.duration*settings.targetFps),columns=settings.columns,perPage=settings.framesPerPage;
    const model=createCharacter(spec),pages=[];this.content.clear();this.content.add(model.root);model.root.rotation.y=Math.PI/4-options.direction*Math.PI/4;
    this.renderer.setSize(frame.w,frame.h,false);frameCamera(this.stage.camera,settings.logicalFrame.h/settings.pixelsPerUnit,frame.w/frame.h,[0,1.1795,0]);
    try {
      for(let first=0;first<count;first+=perPage) {
        if(signal.aborted)throw abort();const length=Math.min(perPage,count-first),page=document.createElement('canvas');page.width=frame.w*columns;page.height=frame.h*Math.ceil(length/columns);const context=page.getContext('2d');
        for(let i=0;i<length;i++) {
          if(signal.aborted){page.width=page.height=0;throw abort();}
          const sample=first+i;pose(model,clip.id,sample/count*clip.duration,clip.duration);this.renderer.render(this.stage.scene,this.stage.camera);
          context.drawImage(this.canvas,(i%columns)*frame.w,Math.floor(i/columns)*frame.h);onProgress({done:sample+1,total:count});
          if(i%2===1)await nextTask();
        }
        const blob=await png(page);pages.push({blob});page.width=page.height=0;await nextTask();
      }
    }finally{model.root.removeFromParent();disposeOwned(model.root);}
    const meta={revision:settings.revision,character:spec.id,action:clip.id,direction:spriteDirections[options.direction],scale:options.scale,frame,logicalFrame:settings.logicalFrame,anchor:{x:settings.logicalAnchor.x*options.scale,y:settings.logicalAnchor.y*options.scale},frames:count,columns,framesPerPage:perPage,duration:clip.duration,fps:count/clip.duration,targetFps:settings.targetFps};
    return new SpriteAtlas(meta,pages,settings);
  }
}
