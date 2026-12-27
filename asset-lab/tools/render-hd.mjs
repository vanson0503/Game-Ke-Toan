import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {withBrowser} from './browser.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=join(root,'output/sprites-hd');await mkdir(out,{recursive:true});
const settings=JSON.parse(await readFile(join(root,'config/sprites.json'),'utf8'));let index={revision:settings.revision,assets:{}};
try{const old=JSON.parse(await readFile(join(out,'index.json'),'utf8'));if(old.revision===settings.revision)index=old;}catch{}
const full=process.argv.includes('--all'),args=new Map(process.argv.slice(2).filter(arg=>arg.startsWith('--') && arg.includes('=')).map(arg=>arg.slice(2).split('=')));
await withBrowser(async({evaluate})=>{
  const characters=await evaluate('assetLab.characters'),actions=await evaluate('assetLab.actions');
  let jobs=full ? characters.map(c=>({character:c.id,actions:actions.map(a=>a.id),directions:['S','SW','W','NW','N','NE','E','SE'],scales:[4]})) : settings.prebuild;
  if(args.has('character'))jobs=[{character:args.get('character'),actions:[args.get('action') || 'walk'],directions:[args.get('direction') || 'SW'],scales:[Number(args.get('scale') || 4)]}];
  for(const job of jobs)for(const action of job.actions)for(const direction of job.directions)for(const scale of job.scales) {
    const result=await evaluate(`assetLab.exportHDAtlas(${JSON.stringify({character:job.character,action,direction,scale})})`),stem=job.character+'-'+action+'-'+direction+'-'+scale,pages=[];
    for(let i=0;i<result.pages.length;i++){const file=stem+'-p'+i+'.png';await writeFile(join(out,file),Buffer.from(result.pages[i],'base64'));pages.push({src:'output/sprites-hd/'+file});}
    const key=job.character+'/'+action+'/'+direction+'@'+scale;index.assets[key]={...result.meta,pages};await writeFile(join(out,'index.json'),JSON.stringify(index,null,2));
    console.log('HD '+key+' · '+result.meta.frames+' frames · '+result.meta.frame.w+'×'+result.meta.frame.h+' · '+pages.length+' pages');
  }
});
