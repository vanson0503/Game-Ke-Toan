"""Exercise S/W and floor clicks in the bundled offline game."""
from pathlib import Path
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
CHECK=r'''<script>
const clickCheck=setInterval(async()=>{
  if(typeof renderer==='undefined' || !renderer || !$('creator').open)return;
  clearInterval(clickCheck);
  try {
    const legacy=restore({xp:0,clickToMove:false});
    if(!legacy.clickToMove)throw Error('Legacy click setting not enabled');
    profile.displayName='Test Player';$('creator-form').requestSubmit();
    const delay=ms=>new Promise(r=>setTimeout(r,ms));
    config.leisure.enabled=false;clearMovement();Object.assign(player,{x:71.4,y:22.7});
    for(const [code,key,sign] of [['KeyS','s',1],['KeyW','w',-1]]) {
      const y=player.y;
      window.dispatchEvent(new KeyboardEvent('keydown',{code,key,bubbles:true}));await delay(140);
      window.dispatchEvent(new KeyboardEvent('keyup',{code,key,bubbles:true}));
      if((player.y-y)*sign<.1 || Math.abs(player.x-71.4)>.001)throw Error(code+' blocked');
      await delay(50);
    }
    clearMovement();Object.assign(player,{x:22,y:25});await delay(150);
    const target={x:22.25,y:29.25},p=renderer.project(target.x,target.y),r=canvas.getBoundingClientRect();
    const event={pointerId:1,button:0,clientX:r.left+p.x*renderer.scale+renderer.offset.x,
      clientY:r.top+p.y*renderer.scale+renderer.offset.y,bubbles:true};
    canvas.dispatchEvent(new PointerEvent('pointerdown',event));canvas.dispatchEvent(new PointerEvent('pointerup',event));
    if(!path.length)throw Error('Click did not start a route');
    for(let i=0;i<100 && path.length;i++)await delay(50);
    if(Math.hypot(player.x-target.x,player.y-target.y)>.06)throw Error('Did not reach clicked point');
    document.body.dataset.smoke='passed';
  } catch(e){document.body.dataset.smoke='failed: '+e.message;}
},100);
</script>'''

with tempfile.TemporaryDirectory() as tmp:
    page=Path(tmp)/'smoke.html'
    page.write_text((ROOT/'multiplayer.html').read_text(encoding='utf8').replace('</body>',CHECK+'</body>'),encoding='utf8')
    result=subprocess.run(['node',str(ROOT/'tools'/'headless_smoke.mjs'),str(page)],timeout=60)
    raise SystemExit(result.returncode)
