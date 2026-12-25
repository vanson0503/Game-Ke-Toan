"""Verify the park, seasonal setting and foreground visibility in Chrome."""
from pathlib import Path
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
CHECK=r'''<script>
const tetCheck=setInterval(()=>{
  try {
    if(!renderer || !$('creator').open)return;
    clearInterval(tetCheck);
    profile.displayName='Test Player';$('creator-form').requestSubmit();
    if(!profile.tetDecor || !images.outdoors.tet_gate?.naturalWidth || !images.outdoors.park_fountain?.naturalWidth)
      throw Error('Seasonal assets missing');
    const actor={x:0,y:0,w:44,h:106,depth:10};
    if(foregroundOpacity({x:2,y:5,w:40,h:80},actor,11)>=.2)throw Error('Foreground does not fade');
    if(foregroundOpacity({x:2,y:5,w:40,h:80},actor,9)!==1)throw Error('Background fades');
    menu('settings');$('tet-decor').checked=false;
    document.querySelector('[data-settings]').click();
    if(profile.tetDecor!==false)throw Error('Setting did not save');
    menu('settings');$('tet-decor').checked=true;
    document.querySelector('[data-settings]').click();
    if(!profile.tetDecor)throw Error('Setting did not restore');
    clearMovement();Object.assign(player,{x:65.5,y:17.5});
    renderer.zoom=.72;
    if($('toast'))$('toast').hidden=true;
    setTimeout(()=>{document.body.dataset.smoke='passed';},900);
  } catch(e){clearInterval(tetCheck);document.body.dataset.smoke='failed: '+e.message;}
},100);
</script>'''

with tempfile.TemporaryDirectory() as tmp:
    page=Path(tmp)/'smoke.html'
    page.write_text((ROOT/'multiplayer.html').read_text(encoding='utf8').replace('</body>',CHECK+'</body>'),encoding='utf8')
    result=subprocess.run(['node',str(ROOT/'tools'/'headless_smoke.mjs'),str(page)],timeout=60)
    raise SystemExit(result.returncode)
