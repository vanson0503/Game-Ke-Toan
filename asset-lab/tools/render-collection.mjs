import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {withBrowser} from './browser.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const names=process.argv.includes('--tet') ? ['tet-collection'] : process.argv.includes('--expansion') ? ['expansion-collection'] : process.argv.includes('--feature') ? ['feature-collection'] : ['collection','tet-collection','expansion-collection','feature-collection'];
const rows=(await Promise.all(names.map(async name=>JSON.parse(await readFile(resolve(root,'config/'+name+'.json'),'utf8'))))).flat();
await mkdir(resolve(root,'collection-previews'),{recursive:true});
await withBrowser(async({evaluate})=>{
  for(const [id] of rows) {
    const {png}=await evaluate('assetLab.renderProp('+JSON.stringify(id)+',{sheet:false})');
    await writeFile(resolve(root,'collection-previews',id+'.png'),Buffer.from(png.split(',')[1],'base64'));
  }
  console.log('Rendered '+rows.length+' collection previews.');
});
