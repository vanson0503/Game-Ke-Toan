import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const file=resolve(process.env.GAME_DATA_DIR || resolve(root,'server-data'),'game.json');
let data;
try {data=JSON.parse(await readFile(file,'utf8'));}
catch(error){if(error.code==='ENOENT'){console.log('Chưa có dữ liệu người chơi.');process.exit(0);}throw error;}
const exportIndex=process.argv.indexOf('--export');
if(exportIndex>=0) {
  const player=data.players.find(p=>p.id===process.argv[exportIndex+1]);
  if(!player){console.error('Không tìm thấy lượt chơi.');process.exit(1);}
  console.log(JSON.stringify({...player.progress,displayName:player.name,created:true},null,2));
} else if(process.argv.includes('--json'))console.log(JSON.stringify(data,null,2));
else console.table(data.players.map(p=>({id:p.id,tên:p.name,XP:p.progress?.xp || 0,
  hóa_đơn:p.progress?.invoiceCorrect || 0,định_khoản:p.progress?.journalCorrect || 0,cập_nhật:p.updatedAt})));
