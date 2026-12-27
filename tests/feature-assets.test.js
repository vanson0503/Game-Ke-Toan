import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {featureCatalog} from '../asset-lab/src/feature-data.js';

test('60 distinct feature models have complete editor metadata and previews',()=>{
  assert.equal(featureCatalog.length,60);
  assert.equal(new Set(featureCatalog.map(asset=>asset.id)).size,60);
  assert.equal(new Set(featureCatalog.map(asset=>asset.key)).size,60);
  assert.equal(featureCatalog.filter(asset=>asset.pink).length,11);
  const rows=JSON.parse(readFileSync(new URL('../asset-lab/config/feature-collection.json',import.meta.url)));
  assert.deepEqual(rows.map(row=>row[0]),featureCatalog.map(asset=>asset.id));
  for(const asset of featureCatalog){
    assert.ok(asset.w>0 && asset.d>0 && asset.h>0);
    assert.ok(existsSync(new URL(`../asset-lab/collection-previews/${asset.id}.png`,import.meta.url)),asset.id);
    assert.ok(existsSync(new URL(`../assets/chill/previews/${asset.id}.png`,import.meta.url)),asset.id);
  }
});
