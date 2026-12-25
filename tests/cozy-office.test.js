import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { OfficeRenderer } from '../src/renderer.js';
import { readPackagedAsset } from './packaged-assets.js';

const root=new URL('../',import.meta.url);
const read=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const pack=await read('assets/cozy-iso-office/pack.json');
const style=await read('config/cozy-style.json');
const game=await read('config/game.json');

test('Cozy pack and game share the same isometric tile size',()=>{
  assert.deepEqual(pack.tile_px,[game.tileWidth,game.tileHeight]);
  assert.equal(pack.objects.length,21);
});

test('all Cozy sprites exist and have the declared PNG dimensions',async()=>{
  let count=0;
  for(const obj of pack.objects)for(const [direction,view] of Object.entries(obj.views)){
    const png=await readPackagedAsset('assets/cozy-iso-office/'+view.file,c=>c.cozy.objects.find(o=>o.id===obj.id).views[direction].src);
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.equal(png.readUInt32BE(16),view.w);
    assert.equal(png.readUInt32BE(20),view.h);
    count++;
  }
  assert.equal(count,46);
});

test('furniture mappings reference available views and tabletop props',()=>{
  const objects=new Map(pack.objects.map(o=>[o.id,o]));
  for(const spec of Object.values(style.furniture)){
    assert.ok(objects.get(spec.id)?.views[spec.view],spec.id);
    if(spec.onTop)assert.ok(objects.get(spec.onTop)?.views.sw,spec.onTop);
  }
});

test('sprite placement uses the nearest footprint corner',()=>{
  const calls=[];
  const ctx={imageSmoothingEnabled:true,drawImage:(...args)=>calls.push(args)};
  const view=pack.objects[0].views.sw;
  const r=new OfficeRenderer({getContext:()=>ctx},{game,cozy:pack}, {cozy:{[view.file]:'desk'}},[]);
  r.drawCozy(pack.objects[0].id,'sw',2,3);
  const corner=r.project(2+view.footprint_cm[0]/100,3+view.footprint_cm[1]/100);
  assert.deepEqual(calls[0],['desk',Math.round(corner.x-view.anchor_x),Math.round(corner.y-view.anchor_y)]);
  assert.equal(ctx.imageSmoothingEnabled,true);
});
