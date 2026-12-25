"""Download pinned CC0 models from tevy for the offline playground sprites."""
from pathlib import Path
import json
import urllib.request

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets'/'playground'/'models'
OUT.mkdir(parents=True,exist_ok=True)
MODELS={
    'slide':'playground-slide-tower',
    'swing':'playground-two-seat-swing',
    'seesaw':'playground-seesaw',
}
credits={}
for name,slug in MODELS.items():
    url=f'https://tevy.dev/models/{slug}/v1/lod0.glb'
    data=urllib.request.urlopen(url,timeout=30).read()
    if data[:4]!=b'glTF': raise ValueError('Invalid GLB: '+name)
    (OUT/(name+'.glb')).write_bytes(data)
    credits[name]=dict(source=f'https://tevy.dev/models/{slug}',download=url,license='CC0 1.0')
(ROOT/'assets'/'playground'/'sources.json').write_text(json.dumps(credits,indent=2)+'\n',encoding='utf8')
