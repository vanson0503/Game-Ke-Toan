"""Verify keyboard movement along map axes in the standalone browser game."""
from pathlib import Path
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
CHECK=r'''<script>
const movementCheck=setInterval(async()=>{
  if(typeof renderer==='undefined' || !renderer || !$('creator').open)return;
  clearInterval(movementCheck);
  try {
    profile.displayName='Test Player';$('creator-form').requestSubmit();
    const delay=ms=>new Promise(r=>setTimeout(r,ms));
    for(const [code,key,dx,dy] of [['KeyW','w',0,-1],['KeyS','s',0,1],['KeyA','a',-1,0],
      ['KeyD','d',1,0],['ArrowUp','ArrowUp',0,-1],['ArrowRight','ArrowRight',1,0]]) {
      clearMovement();Object.assign(player,{x:22,y:25});await delay(50);
      window.dispatchEvent(new KeyboardEvent('keydown',{code,key,bubbles:true}));
      await delay(140);
      window.dispatchEvent(new KeyboardEvent('keyup',{code,key,bubbles:true}));
      const x=player.x-22,y=player.y-25;
      if(x*dx+y*dy<.1 || Math.abs(x*dy-y*dx)>.001)throw Error(code+' moved '+x+','+y);
      await delay(80);
    }
    document.body.dataset.smoke='passed';
  } catch(e){document.body.dataset.smoke='failed: '+e.message;}
},100);
</script>'''
with tempfile.TemporaryDirectory() as tmp:
    page=Path(tmp)/'smoke.html'
    page.write_text((ROOT/'multiplayer.html').read_text(encoding='utf8').replace('</body>',CHECK+'</body>'),encoding='utf8')
    result=subprocess.run(['node',str(ROOT/'tools'/'headless_smoke.mjs'),str(page)],timeout=60)
    raise SystemExit(result.returncode)
