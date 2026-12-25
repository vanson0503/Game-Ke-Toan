"""Verify passage beside the fountain bench with real keyboard events."""
from pathlib import Path
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
CHECK=r'''<script>
const passageCheck=setInterval(async()=>{
  if(typeof renderer==='undefined' || !renderer || !$('creator').open)return;
  clearInterval(passageCheck);
  try {
    profile.displayName='Test Player';$('creator-form').requestSubmit();
    config.leisure.enabled=false;clearMovement();Object.assign(player,{x:71.4,y:23.1});
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD',key:'d',bubbles:true}));
    await new Promise(r=>setTimeout(r,320));
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD',key:'d',bubbles:true}));
    if(player.x<72.35 || Math.abs(player.y-23.1)>.001)throw Error('Passage blocked at '+player.x+','+player.y);
    if(!blocked(73.3,23.1))throw Error('Bench collision missing');
    document.body.dataset.smoke='passed';
  } catch(e){document.body.dataset.smoke='failed: '+e.message;}
},100);
</script>'''
with tempfile.TemporaryDirectory() as tmp:
    page=Path(tmp)/'smoke.html'
    page.write_text((ROOT/'multiplayer.html').read_text(encoding='utf8').replace('</body>',CHECK+'</body>'),encoding='utf8')
    result=subprocess.run(['node',str(ROOT/'tools'/'headless_smoke.mjs'),str(page)],timeout=60)
    raise SystemExit(result.returncode)
