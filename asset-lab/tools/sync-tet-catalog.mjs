import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const rows=JSON.parse(await readFile(new URL('config/tet-collection.json',root),'utf8'));
const catalog=rows.map(([id,label,category,w,d,h])=>({id,label,category,w,d,h}));
await writeFile(new URL('src/tet-data.js',root),'export const tetCatalog='+JSON.stringify(catalog,null,2)+';\n');
