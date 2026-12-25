import { readFile } from 'node:fs/promises';

const root=new URL('../',import.meta.url);
let configPromise;
async function packagedConfig() {
  if(!configPromise)configPromise=readFile(new URL('multiplayer.html',root),'utf8').then(html=>{
    const line=html.match(/\bconst GAME_DATA = (.*);$/m);
    if(!line)throw Error('Không tìm thấy dữ liệu trong game đã đóng gói.');
    return JSON.parse(line[1]).config;
  });
  return configPromise;
}
export async function readPackagedAsset(path,select) {
  try {return await readFile(new URL(path,root));}
  catch(error) {
    if(error.code!=='ENOENT')throw error;
    const data=select(await packagedConfig());
    if(typeof data!=='string' || !data.startsWith('data:image/'))throw error;
    return Buffer.from(data.slice(data.indexOf(',')+1),'base64');
  }
}
