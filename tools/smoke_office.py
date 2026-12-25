"""Check the renovated office and capture a local preview when requested."""
from pathlib import Path
import os
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
CHECK=r'''<script>
const officeCheck=setInterval(()=>{
  try {
    if(!renderer || !$('creator').open)return;
    clearInterval(officeCheck);
    profile.displayName='Test Player';$('creator-form').requestSubmit();
    const reception=config.world.rooms.find(r=>r.id==='reception');
    if(!findPath(player,{x:reception.x+reception.door.offset+1.5,y:reception.y+reception.h-.5},
      config.world,walls,config.furniture).length)throw Error('Reception unreachable');
    if(!findPath(player,{x:22.5,y:25.5},config.world,walls,config.furniture).length)throw Error('Hall unreachable');
    const entry={x:44.5,y:9.5};
    if(!findPath(player,entry,config.world,walls,config.furniture).length)throw Error('Courtyard unreachable');
    clearMovement();Object.assign(player,PREVIEW_POSITION);renderer.zoom=.75;
    if($('toast'))$('toast').hidden=true;
    setTimeout(()=>{document.body.dataset.smoke='passed';},1000);
  }catch(e){clearInterval(officeCheck);document.body.dataset.smoke='failed: '+e.message;}
},100);
</script>'''

with tempfile.TemporaryDirectory() as tmp:
    page=Path(tmp)/'smoke.html'
    position='{x:35.5,y:9.5}' if os.environ.get('OFFICE_PREVIEW')=='reception' else '{x:22.5,y:22.5}'
    check=CHECK.replace('PREVIEW_POSITION',position)
    page.write_text((ROOT/'multiplayer.html').read_text(encoding='utf8').replace('</body>',check+'</body>'),encoding='utf8')
    result=subprocess.run(['node',str(ROOT/'tools'/'headless_smoke.mjs'),str(page)],timeout=60)
    raise SystemExit(result.returncode)
