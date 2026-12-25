"""Capture the offline game at each office room, hallway and courtyard viewpoint."""
from pathlib import Path
import subprocess
import tempfile
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[1]
CHECK=r'''<script>
window.auditReady=new Promise(resolve=>{
  const timer=setInterval(()=>{
    if(typeof renderer==='undefined' || !renderer || !$('creator').open)return;
    clearInterval(timer);profile.displayName='Audit';$('creator-form').requestSubmit();
    config.leisure.enabled=false;
    for(const p of npcs)p.stationary=true;
    const rooms=config.world.rooms.map(r=>({name:r.id,
      x:r.x+r.door.offset+r.door.size/2,
      y:r.door.side==='south' ? r.y+r.h-1.5 : r.y+1.5,zoom:.72}));
    const halls=[{name:'hall-entry',x:22,y:9.5,zoom:.72},
      {name:'hall-accounting',x:22,y:25.5,zoom:.72},
      {name:'hall-internal',x:22,y:45.5,zoom:.72}];
    const yard=[{name:'yard-entrance',x:49.5,y:9.5,zoom:.72},
      {name:'yard-center',x:52.5,y:15.5,zoom:.72},
      {name:'park-gate',x:60.5,y:15.5,zoom:.72},
      {name:'playground',x:90.5,y:30.5,zoom:.58}];
    window.auditScenes=[...rooms,...halls,...yard];
    window.auditJump=async index=>{
      const s=window.auditScenes[index];
      const candidates=[{x:s.x,y:s.y}];
      for(const radius of [1,2,3,4])for(let a=0;a<8;a++)
        candidates.push({x:s.x+Math.cos(a*Math.PI/4)*radius,y:s.y+Math.sin(a*Math.PI/4)*radius});
      const dest=candidates.find(p=>!isBlocked(p.x,p.y,config.world,walls,config.furniture) &&
        findPath(player,p,config.world,walls,config.furniture).length);
      if(!dest)throw Error('Unreachable '+s.name);
      clearMovement();Object.assign(player,dest);renderer.zoom=s.zoom;
      $('toast').style.display='none';
      await new Promise(r=>setTimeout(r,180));
      return s.name;
    };
    resolve(window.auditScenes.length);
  },100);
});
</script>'''

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        page=Path(tmp)/'audit.html'
        page.write_text((ROOT/'multiplayer.html').read_text(encoding='utf8').replace('</body>',CHECK+'</body>'),encoding='utf8')
        result=subprocess.run(['node',str(ROOT/'tools'/'capture_office_audit.mjs'),str(page),str(ROOT/'docs'/'office-audit')],timeout=180)
        if result.returncode:raise SystemExit(result.returncode)
    folder=ROOT/'docs'/'office-audit'
    files=sorted(p for p in folder.glob('*.png') if p.name!='contact.png')
    sheet=Image.new('RGB',(1200,((len(files)+2)//3)*245),'#243532')
    draw=ImageDraw.Draw(sheet)
    for i,path in enumerate(files):
        with Image.open(path) as image:
            sheet.paste(image.crop((20,165,1110,712)).resize((392,207)),((i%3)*400,(i//3)*245+24))
        draw.text(((i%3)*400+8,(i//3)*245+5),path.stem,fill='white')
    sheet.save(folder/'contact.png')
