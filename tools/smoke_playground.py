"""Check the expanded park and playground interactions in the offline browser build."""
from pathlib import Path
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
CHECK=r'''<script>
const playgroundCheck=setInterval(()=>{
  try {
    if(!renderer || !$('creator').open)return;
    clearInterval(playgroundCheck);
    profile.displayName='Test Player';$('creator-form').requestSubmit();
    const s=config.exterior.playStations.find(s=>s.id==='slide');
    if(!images.outdoors.play_slide?.naturalWidth || !images.outdoors.play_swing?.naturalWidth ||
       !images.outdoors.play_sandbox?.naturalWidth)throw Error('Missing playground sprites');
    Object.assign(player,{x:s.x+s.w/2,y:s.y+s.h+.65});
    nearest=findNearest();
    if(nearest?.station?.id!=='slide')throw Error('Slide interaction unavailable');
    interact();
    if(!$('modal').open || !document.querySelector('[data-play-hit]'))throw Error('Game did not open');
    document.querySelector('[data-play-exit]').click();
    Object.assign(player,{x:90.5,y:30.5});renderer.zoom=.58;
    if($('toast'))$('toast').hidden=true;
    setTimeout(()=>{document.body.dataset.smoke='passed';},1000);
  }catch(e){clearInterval(playgroundCheck);document.body.dataset.smoke='failed: '+e.message;}
},100);
</script>'''

with tempfile.TemporaryDirectory() as tmp:
    page=Path(tmp)/'smoke.html'
    page.write_text((ROOT/'multiplayer.html').read_text(encoding='utf8').replace('</body>',CHECK+'</body>'),encoding='utf8')
    result=subprocess.run(['node',str(ROOT/'tools'/'headless_smoke.mjs'),str(page)],timeout=60)
    raise SystemExit(result.returncode)
