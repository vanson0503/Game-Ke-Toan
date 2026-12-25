"""Optional isolated Chrome smoke test for the pantry games."""
from pathlib import Path
import os
import re
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
CHROME=os.environ.get("CHROME_PATH",r"C:\Program Files\Google\Chrome\Application\chrome.exe")
CHECK=r"""
<script>
const smokeTimer=setInterval(()=>{
  try {
    if(!renderer || !$('creator').open)return;
    clearInterval(smokeTimer);
    const check=(value,message)=>{if(!value)throw Error(message);};
    const click=s=>{const b=document.querySelector(s);check(b && !b.disabled,'Missing '+s);b.click();};
    profile.displayName='Test Player';$('creator-form').requestSubmit();
    pantryGames.random=()=>.5;
    pantryGames.later=fn=>{window.pendingPantry=fn;};
    action('game');
    check(document.querySelectorAll('[data-pantry-game]').length===5,'Game menu');
    click('[data-pantry-game="tic"]');click('[data-cell="0"]');
    check(document.querySelectorAll('.leisure-board button:disabled').length===2,'Tic move');
    click('[data-pantry-back]');click('[data-pantry-game="slide"]');
    const move=document.querySelector('[data-slide]:not(:disabled)');check(move,'Slide move');move.click();
    check(document.querySelector('#modal-body').textContent.includes('Số bước · 1'),'Slide counter');
    click('[data-pantry-back]');click('[data-pantry-game="memory"]');
    const known=new Map();
    for(let turn=0;turn<100 && document.querySelectorAll('.pantry-memory .matched').length<12;turn++) {
      const available=[...document.querySelectorAll('[data-card]:not(.matched)')];
      let pair=null;
      for(const a of available)for(const b of available)
        if(a!==b && known.has(a.dataset.card) && known.get(a.dataset.card)===known.get(b.dataset.card))pair=[a,b];
      if(!pair) {
        const unknown=available.filter(b=>!known.has(b.dataset.card));
        pair=[unknown[0] || available[0],unknown[1] || available.find(b=>b!==(unknown[0] || available[0]))];
      }
      const ids=pair.map(b=>b.dataset.card);
      click('[data-card="'+ids[0]+'"]');known.set(ids[0],document.querySelector('[data-card="'+ids[0]+'"]').textContent);
      click('[data-card="'+ids[1]+'"]');known.set(ids[1],document.querySelector('[data-card="'+ids[1]+'"]').textContent);
      if(window.pendingPantry){const fn=window.pendingPantry;window.pendingPantry=null;fn();}
    }
    check(document.querySelectorAll('.pantry-memory .matched').length===12,'Memory completion');
    check(profile.leisureGameDay===profile.day,'Daily reward');
    const energy=profile.sanity;
    click('[data-pantry-back]');click('[data-pantry-game="rps"]');
    for(let i=0;i<3;i++)click('[data-hand="2"]');
    check(document.querySelector('#modal-body').textContent.includes('Bạn thắng ván'),'Hand game completion');
    check(profile.sanity===energy,'Daily reward repeated');
    click('[data-pantry-back]');click('[data-pantry-game="sequence"]');
    for(let round=0;round<3;round++) {
      const symbols=document.querySelector('.pantry-sequence').textContent.trim().split(/\s+/);
      const fn=window.pendingPantry;window.pendingPantry=null;check(fn,'Sequence reveal timer');fn();
      for(const symbol of symbols) {
        const b=[...document.querySelectorAll('[data-symbol]')].find(x=>x.textContent===symbol);
        check(b && !b.disabled,'Sequence symbol');b.click();
      }
    }
    check(document.querySelector('.pantry-sequence').textContent.includes('Hoàn thành'),'Sequence completion');
    click('[data-pantry-exit]');document.body.dataset.smoke='passed';
  } catch(e) {clearInterval(smokeTimer);document.body.dataset.smoke='failed: '+e.message;}
},100);
</script>
"""
with tempfile.TemporaryDirectory() as tmp:
    directory=Path(tmp)
    page=directory/"smoke.html"
    page.write_text((ROOT/"multiplayer.html").read_text(encoding="utf-8").replace("</body>",CHECK+"</body>"),encoding="utf-8")
    result=subprocess.run(["node",str(ROOT/"tools"/"headless_smoke.mjs"),str(page)],
                          env={**os.environ,"CHROME_PATH":CHROME},timeout=60)
    raise SystemExit(result.returncode)
