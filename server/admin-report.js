import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export async function createAdminRenderer() {
  const [template,css,js]=await Promise.all(['admin.template.html','admin.css','admin.js']
    .map(name=>readFile(resolve(root,'src',name),'utf8')));
  return (snapshot,options={})=>{
    const json=snapshot ? JSON.stringify(snapshot).replace(/</g,'\\u003c') : 'null';
    return template.replace('<!-- ADMIN_REFRESH -->',snapshot && !options.online ? '<meta http-equiv="refresh" content="10">' : '')
      .replace('</head>',()=>'<script>window.ADMIN_ONLINE='+Boolean(options.online)+';</script></head>')
      .replace('/* ADMIN_CSS */',()=>css).replace('/* ADMIN_JS */',()=>js)
      .replace('<script id="snapshot" type="application/json">null</script>',()=>
        '<script id="snapshot" type="application/json">'+json+'</script>');
  };
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const render=await createAdminRenderer();
  await writeFile(resolve(root,'admin.html'),render(null),'utf8');
  console.log('Created admin.html');
}
