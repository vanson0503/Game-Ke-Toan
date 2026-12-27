"""Publish the approved V1 hair asset sources, without the studio/export files."""
from pathlib import Path
import hashlib
import json
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / 'asset-lab'
DEST = ROOT / 'assets' / 'chill'
LIBRARY = ['characters', 'animations', 'rig', 'sculpt', 'shapes', 'heads', 'hair-v1', 'props', 'furniture', 'collection', 'collection-data', 'tet-collection', 'tet-data', 'expansion', 'expansion-data', 'feature', 'feature-data']


def publish():
    # A published checkout can build without installing the separate asset studio.
    if not (LAB / 'node_modules/three/build/three.module.js').exists():
        if not (DEST / 'manifest.json').exists():
            raise RuntimeError('Install asset-lab dependencies once to publish the approved asset set.')
    else:
        for folder in ['lib', 'vendor', 'portraits']:
            (DEST / folder).mkdir(parents=True, exist_ok=True)
        for name in LIBRARY:
            source = (LAB / f'src/{name}.js').read_text(encoding='utf8')
            source = source.replace("'three'", "'../vendor/three.module.js'")
            source = source.replace("'three/addons/geometries/RoundedBoxGeometry.js'", "'../vendor/RoundedBoxGeometry.js'")
            source = source.replace("'three/addons/utils/BufferGeometryUtils.js'", "'../vendor/BufferGeometryUtils.js'")
            (DEST / f'lib/{name}.js').write_text(source, encoding='utf8')
        for name in ['three.module.js', 'three.core.js']:
            shutil.copyfile(LAB / f'node_modules/three/build/{name}', DEST / f'vendor/{name}')
        for folder, name in [('geometries', 'RoundedBoxGeometry'), ('utils', 'BufferGeometryUtils')]:
            source = (LAB / f'node_modules/three/examples/jsm/{folder}/{name}.js').read_text(encoding='utf8')
            (DEST / f'vendor/{name}.js').write_text(source.replace("from 'three'", "from './three.module.js'"), encoding='utf8')
        shutil.copyfile(LAB / 'node_modules/three/LICENSE', DEST / 'vendor/THREE-LICENSE.txt')
        for name in ['characters', 'actions', 'interactions']:
            shutil.copyfile(LAB / f'config/{name}.json', DEST / f'{name}.json')
        for path in (LAB / 'output/portraits').glob('*.png'):
            shutil.copyfile(path, DEST / 'portraits' / path.name)
    DEST.mkdir(parents=True, exist_ok=True)
    (DEST / 'previews').mkdir(exist_ok=True)
    for preview in (LAB / 'collection-previews').glob('*.png'):
        shutil.copyfile(preview, DEST / 'previews' / preview.name)
    shutil.copyfile(ROOT / 'src/chill-renderer.js', DEST / 'renderer.js')
    for name in ['chill-floor', 'chill-layout']:
        shutil.copyfile(ROOT / f'src/{name}.js', DEST / f'{name}.js')
    files = sorted(p for p in DEST.rglob('*') if p.is_file() and p.name != 'manifest.json')
    # Strip previous cache stamps before hashing, so an unchanged publish is stable.
    for path in files:
        if path.suffix == '.js':
            source = path.read_text(encoding='utf8')
            source = re.sub(r"(['\"])(\.[^'\"]+\.js)\?v=[a-f0-9]+\1", r'\1\2\1', source)
            path.write_text(source, encoding='utf8')
    digest = hashlib.sha256(b''.join(p.read_bytes() for p in files)).hexdigest()[:16]
    # Stamp dependency URLs as well as the entry point, so a reload sees one revision.
    for path in files:
        if path.suffix != '.js':
            continue
        source = path.read_text(encoding='utf8')
        source = re.sub(r"(['\"])(\.[^'\"]+\.js)(?:\?v=[a-f0-9]+)?\1", lambda m: m[1] + m[2] + '?v=' + digest + m[1], source)
        path.write_text(source, encoding='utf8')
    manifest = {'name': 'Kế toán chill · Jade & Honey', 'hairStyle': 'V1', 'revision': digest,
                'entry': '/assets/chill/renderer.js?v=' + digest,
                'characters': json.loads((DEST / 'characters.json').read_text(encoding='utf8')),
                'actions': json.loads((DEST / 'actions.json').read_text(encoding='utf8')),
                'interactions': json.loads((DEST / 'interactions.json').read_text(encoding='utf8'))}
    (DEST / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf8')
    return manifest


if __name__ == '__main__':
    manifest = publish()
    print('Published Jade & Honey, hair V1:', manifest['revision'])
