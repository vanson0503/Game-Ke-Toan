import {readFile,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
const root=new URL('../../',import.meta.url);
const rows=JSON.parse(await readFile(new URL('config/editor-library.json',root),'utf8'));
await withBrowser(async({evaluate})=>{
  for(const [id] of rows) {
    const {png}=await evaluate('assetLab.renderProp('+JSON.stringify(id)+',{sheet:false})');
    await writeFile(new URL('assets/chill/previews/'+id+'.png',root),Buffer.from(png.split(',')[1],'base64'));
  }
  console.log('Rendered '+rows.length+' existing models.');
});
