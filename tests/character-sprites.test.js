import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readPackagedAsset } from './packaged-assets.js';
import { directionFromWorld, spriteDirectionRow, spriteFrame } from '../src/character-sprites.js';

const root=new URL('../',import.meta.url);
const sprites=JSON.parse(await readFile(new URL('config/office-sprites.json',root),'utf8'));

test('world movement maps to all eight screen-facing directions',()=>{
  const vectors=[[-1,-1],[-1,1],[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,0]];
  assert.deepEqual(vectors.map(([x,y])=>directionFromWorld(x,y)),['N','W','SW','S','SE','E','NE','NW']);
  assert.equal(directionFromWorld(0,0),null);
  assert.equal(spriteDirectionRow('north'),4);
});

test('each character has local animation sheets and valid frame bounds',async()=>{
  assert.equal(Object.keys(sprites).length,12);
  for(const [id,sprite] of Object.entries(sprites)) {
    const portrait=await readPackagedAsset(sprite.portrait,c=>c.assets.characters[id].src);
    assert.equal(portrait.toString('ascii',1,4),'PNG');
    assert.equal(sprite.rows.length,8);
    for(const [clip,animation] of Object.entries(sprite.clips)) {
      const bytes=await readPackagedAsset(animation.src,c=>c.sprites[id].clips[clip].src);
      assert.equal(bytes.toString('ascii',1,4),'PNG');
      assert.equal(bytes.readUInt32BE(16),sprite.frame.w*animation.frames);
      assert.equal(bytes.readUInt32BE(20),sprite.frame.h*8);
      const f=spriteFrame(sprite,clip,'NE',1234);
      assert.ok(f.x>=0 && f.x+f.w<=sprite.frame.w*animation.frames);
      assert.equal(f.y,sprite.rows.indexOf('NE')*sprite.frame.h);
    }
  }
});
