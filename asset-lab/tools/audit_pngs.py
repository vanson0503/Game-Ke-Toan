"""Read-only checks for transparent sprite borders, motion frames and atlas dimensions."""
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / 'output/manifest.json').read_text(encoding='utf8'))
frames = 0
clipped = []
for character_id, character in manifest['characterAssets'].items():
    for clip_id, clip in character['clips'].items():
        with Image.open(ROOT / 'output' / clip['src']) as image:
            assert image.mode == 'RGBA', clip['src']
            assert image.size == (768, 1152), clip['src']
            for row in range(8):
                hashes = set()
                for column in range(8):
                    tile = image.crop((column*96, row*144, (column+1)*96, (row+1)*144))
                    bbox = tile.getchannel('A').point(lambda value: 255 if value > 40 else 0).getbbox()
                    assert bbox, (character_id, clip_id, row, column)
                    if bbox[0] == 0 or bbox[1] == 0 or bbox[2] == 96 or bbox[3] == 144:
                        clipped.append([character_id, clip_id, row, column, bbox])
                    hashes.add(hashlib.sha256(tile.tobytes()).hexdigest())
                    frames += 1
                assert len(hashes) > 1, ('no visible motion', character_id, clip_id, row)
for prop_id, prop in manifest['propAssets'].items():
    with Image.open(ROOT / 'output' / prop['src']) as image:
        assert image.mode == 'RGBA', prop_id
        assert image.size == (prop['frame']['w'] * 4, prop['frame']['h']), prop_id
assert not clipped, clipped[:20]
report = {'characterFramesChecked': frames, 'characterSheets': len(manifest['characterAssets']) * len(manifest['actions']), 'propSheets': len(manifest['propAssets']),
          'clippedCharacterFrames': 0, 'transparentPng': True, 'everyDirectionHasMotion': True}
for profile_id, interaction in manifest.get('interactionAssets', {}).items():
    with Image.open(ROOT / 'output' / interaction['src']) as image:
        assert image.mode == 'RGBA', profile_id
        assert image.size == (interaction['frame']['w'] * interaction['frames'], interaction['frame']['h'] * 8), profile_id
report['coupledInteractionSheets'] = len(manifest.get('interactionAssets', {}))
(ROOT / 'output/review/texture-audit.json').write_text(json.dumps(report, indent=2), encoding='utf8')
print(json.dumps(report))

