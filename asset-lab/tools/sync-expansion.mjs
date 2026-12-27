import {writeFile} from 'node:fs/promises';
import {expansionCatalog} from '../src/expansion-data.js';
const rows=expansionCatalog.map(({id,label,category,w,d,h,placement,top,anchor})=>
  [id,label,category,w,d,h,placement,top ?? null,anchor ?? null]);
await writeFile(new URL('../config/expansion-collection.json',import.meta.url),JSON.stringify(rows,null,2)+'\n');
console.log(`Synced ${rows.length} expanded assets`);
