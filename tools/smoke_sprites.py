"""Verify sprite loading and directional movement in an isolated Chrome."""
from pathlib import Path
import os
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
CHECK=r"""
<script>
const smokeTimer=setInterval(()=>{
  try {
    if(!renderer || !$('creator').open)return;
    clearInterval(smokeTimer);
    profile.displayName='Test Player';$('creator-form').requestSubmit();
    const start={x:player.x,y:player.y};
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'d',code:'KeyD',bubbles:true}));
    setTimeout(()=>{
      try {
        window.dispatchEvent(new KeyboardEvent('keyup',{key:'d',code:'KeyD',bubbles:true}));
        if(Math.hypot(player.x-start.x,player.y-start.y)<.05)throw Error('Player did not move');
        if(!player.facing || !images.sprites[player.asset].walk.naturalWidth)throw Error('Missing walk sprite');
        if(Object.keys(images.sprites).length!==12)throw Error('Missing characters');
        if(Object.keys(images.cozy).length!==46)throw Error('Missing Cozy map sprites');
        if(!renderer.cozyObjects.has('office-wall-white-window'))throw Error('Missing Cozy wall');
        document.body.dataset.smoke='passed';
      } catch(e){document.body.dataset.smoke='failed: '+e.message;}
    },350);
  } catch(e){clearInterval(smokeTimer);document.body.dataset.smoke='failed: '+e.message;}
},100);
</script>
"""
with tempfile.TemporaryDirectory() as tmp:
    page=Path(tmp)/"smoke.html"
    page.write_text((ROOT/"multiplayer.html").read_text(encoding="utf-8").replace("</body>",CHECK+"</body>"),encoding="utf-8")
    result=subprocess.run(["node",str(ROOT/"tools"/"headless_smoke.mjs"),str(page)],timeout=60)
    raise SystemExit(result.returncode)
