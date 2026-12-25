"""Check outdoor rendering, timed detention and release in the offline HTML."""
from pathlib import Path
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
CHECK=r"""<script>
const checkTimer=setInterval(()=>{
  try {
    if(!renderer || !$('creator').open)return;
    clearInterval(checkTimer);
    profile.displayName='Test Player';$('creator-form').requestSubmit();
    const start={x:player.x,y:player.y};
    if(!images.outdoors.park_lawn?.naturalWidth)throw Error('Outdoor assets missing');
    const park=config.exterior.areas.find(a=>a.id==='park');
    if(!findPath(player,park.destination,config.world,walls,config.furniture).length)throw Error('Park unreachable');
    finish({kind:'invoice',correct:false,detail:'blacklist',lesson:'Kiểm tra',answer:'Đối chiếu',submitted:'Sai'});
    if(!profile.jail || !isPrisonPosition(player,config.exterior))throw Error('Jail transfer failed');
    if(jailRemaining(profile.jail)!==300 || $('jail-status').hidden)throw Error('Countdown missing');
    if(findPath(player,start,config.world,walls,config.furniture).length)throw Error('Jail has an exit');
    close();profile.jail.until=Date.now()-1;
    setTimeout(()=>{
      try {
        if(profile.jail || Math.hypot(player.x-start.x,player.y-start.y)>.01)throw Error('Release failed');
        document.body.dataset.smoke='passed';
      }catch(e){document.body.dataset.smoke='failed: '+e.message;}
    },300);
  }catch(e){clearInterval(checkTimer);document.body.dataset.smoke='failed: '+e.message;}
},100);
</script>"""

with tempfile.TemporaryDirectory() as tmp:
    page=Path(tmp)/'smoke.html'
    page.write_text((ROOT/'multiplayer.html').read_text(encoding='utf8').replace('</body>',CHECK+'</body>'),encoding='utf8')
    result=subprocess.run(['node',str(ROOT/'tools/headless_smoke.mjs'),str(page)],timeout=60)
    raise SystemExit(result.returncode)
