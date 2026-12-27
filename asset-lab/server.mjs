import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.glb':'model/gltf-binary','.md':'text/plain; charset=utf-8'};
const server=createServer(async(req,res)=>{
  try {
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=resolve(root,'.'+(path==='/' ? '/index.html' : path));
    if(!file.startsWith(root+sep)){res.writeHead(403);return res.end();}
    if(!(await stat(file)).isFile())throw Error('Not a file');
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream','Cache-Control':'no-store','Content-Length':body.length});
    res.end(req.method==='HEAD' ? undefined : body);
  }catch{res.writeHead(404);res.end('Không tìm thấy tài nguyên demo.');}
});
server.listen(Number(process.env.ASSET_LAB_PORT || 3001),'127.0.0.1',()=>console.log('Asset demo: http://localhost:'+(process.env.ASSET_LAB_PORT || 3001)));
