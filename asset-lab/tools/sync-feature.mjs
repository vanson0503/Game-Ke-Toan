import {writeFile} from 'node:fs/promises';
import {featureCatalog} from '../src/feature-data.js';
const rows=featureCatalog.map(({id,label,category,w,d,h,placement,top,anchor,pink})=>
  [id,label,category,w,d,h,placement,top ?? null,anchor ?? null,pink]);
await writeFile(new URL('../config/feature-collection.json',import.meta.url),JSON.stringify(rows,null,2)+'\n');
console.log(`Synced ${rows.length} distinct assets`);
