import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createAdminRenderer } from '../server/admin-report.js';

const dir=await mkdtemp(join(tmpdir(),'office-admin-smoke-'));
const snapshot={players:[{id:'p1',name:'Mai',progress:{xp:20}}],
  online:{count:1,playerIds:['p1'],at:new Date().toISOString()},activity:[{type:'join',name:'Mai',playerId:'p1'}]};
const render=await createAdminRenderer();
const check=`<script>
setTimeout(async()=>{try {
  const $=id=>document.getElementById(id);
  if($('snapshot').textContent==='null') {
    const transfer=new DataTransfer();transfer.items.add(new File([${JSON.stringify(JSON.stringify(snapshot))}],'game.json',{type:'application/json'}));
    $('file').files=transfer.files;$('file').dispatchEvent(new Event('change'));
    for(let i=0;i<50 && !$('players').children.length;i++)await new Promise(r=>setTimeout(r,20));
    $('players').querySelectorAll('button')[0].click();
    if($('detail').hidden || !$('detail-fields').textContent.includes('Mai'))throw Error('Detail failed');
    $('close-detail').click();$('players').querySelectorAll('button')[1].click();$('edit-name').value='Mai mới';$('edit-xp').value='25';
    $('edit-form').requestSubmit();
    if(!$('players').textContent.includes('Mai mới') || $('download').disabled)throw Error('Editor failed');
  } else {
    if($('online').textContent!=='1' || !$('logs').textContent.includes('Mai'))throw Error('Live report failed');
    $('player-search').value='mai';$('player-search').dispatchEvent(new Event('input'));
    $('player-status').value='offline';$('player-status').dispatchEvent(new Event('input'));
    if($('players').children.length!==0)throw Error('Player filter failed');
    $('event-type').value='chat';$('event-type').dispatchEvent(new Event('input'));
    if($('logs').children.length!==0 || !$('export-logs').disabled)throw Error('Log filter failed');
  }
  document.body.dataset.smoke='passed';
}catch(e){document.body.dataset.smoke='failed: '+e.message;}},100);
</script>`;
try {
  for(const [name,data] of [['editor',null],['live',snapshot]]) {
    const file=join(dir,name+'.html');await writeFile(file,render(data).replace('</body>',()=>check+'</body>'));
    const result=await promisify(execFile)('node',[resolve('tools/headless_smoke.mjs'),file],{timeout:60000});
    process.stdout.write(name+': '+result.stdout);
  }
} finally {await rm(dir,{recursive:true,force:true});}
