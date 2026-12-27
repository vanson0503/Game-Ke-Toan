import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {expansionCatalog} from '../asset-lab/src/expansion-data.js';

test('300 new assets have distinct IDs, rose variants and published previews',()=>{
  assert.equal(expansionCatalog.length,300);
  assert.equal(new Set(expansionCatalog.map(asset=>asset.id)).size,300);
  assert.equal(new Set(expansionCatalog.map(asset=>asset.family)).size,30);
  assert.equal(expansionCatalog.filter(asset=>asset.pink).length,150);
  const rows=JSON.parse(readFileSync(new URL('../asset-lab/config/expansion-collection.json',import.meta.url)));
  assert.deepEqual(rows.map(row=>row[0]),expansionCatalog.map(asset=>asset.id));
  for(const asset of expansionCatalog){
    assert.ok(asset.w>0 && asset.d>0 && asset.h>0);
    assert.ok(existsSync(new URL(`../asset-lab/collection-previews/${asset.id}.png`,import.meta.url)),asset.id);
    assert.ok(existsSync(new URL(`../assets/chill/previews/${asset.id}.png`,import.meta.url)),asset.id);
  }
});
