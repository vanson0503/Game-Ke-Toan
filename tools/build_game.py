"""Assemble the shared game interface for the multiplayer server."""
from pathlib import Path
import base64
import json
import re

ROOT = Path(__file__).resolve().parents[1]


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def build_game_page():
    # The published game embeds the licensed sprites. Reuse them when the
    # original local asset files are not part of a public source checkout.
    packaged_config = {}
    packaged = ROOT/'multiplayer.html'
    if packaged.exists():
        match = re.search(r'\bconst GAME_DATA = (.*);$', packaged.read_text(encoding='utf-8'), re.MULTILINE)
        if match:
            packaged_config = json.loads(match.group(1))['config']

    def image_data(path, fallback=None):
        file = ROOT/path
        if file.exists():
            mime = 'image/svg+xml' if file.suffix == '.svg' else 'image/png'
            return 'data:'+mime+';base64,'+base64.b64encode(file.read_bytes()).decode('ascii')
        if fallback and fallback.startswith('data:image/'):
            return fallback
        raise FileNotFoundError(f'Missing asset {path}. Restore the asset or use the packaged game.')

    names = ['game','world','characters','furniture','room-decor','assets','events','penalties','leisure','cozy-style','exterior','playground-games','office-behavior','office-meetings','npc-stories','case-scenarios']
    config = {name:read_json(ROOT/'config'/f'{name}.json') for name in names}
    config['cozyStyle'] = config.pop('cozy-style')
    config['playgroundGames'] = config.pop('playground-games')
    config['officeBehavior'] = config.pop('office-behavior')
    config['officeMeetings'] = config.pop('office-meetings')
    config['npcStories'] = config.pop('npc-stories')
    config['caseScenarios'] = config.pop('case-scenarios')
    config['roomDecor'] = config.pop('room-decor')
    config['collectionCatalog'] = [dict(id=i,label=l,category=c,w=w,d=d,h=h)
        for name in ('collection','tet-collection','expansion-collection','feature-collection')
        for i,l,c,w,d,h,*_ in read_json(ROOT/'asset-lab'/'config'/f'{name}.json')]
    config['collectionCatalog'].extend(dict(id=i,label=l,w=w,d=d,h=h)
        for i,l,w,d,h,*_ in read_json(ROOT/'config'/'editor-library.json'))
    outdoor = read_json(ROOT/'config'/'outdoor-assets.json')
    for key,asset in outdoor.items():
        asset['src'] = image_data(asset['src'],packaged_config.get('outdoorAssets',{}).get(key,{}).get('src'))
    config['outdoorAssets'] = outdoor
    tet = read_json(ROOT/'config'/'tet-assets.json')
    for key,asset in tet.items():
        asset['src'] = image_data(asset['src'],packaged_config.get('outdoorAssets',{}).get(key,{}).get('src'))
    config['tetAssets'] = tet
    config['outdoorAssets'].update(tet)
    playground = read_json(ROOT/'config'/'playground-assets.json')
    for key,asset in playground.items():
        asset['src'] = image_data(asset['src'],packaged_config.get('outdoorAssets',{}).get(key,{}).get('src'))
    config['outdoorAssets'].update(playground)
    cozy_root = ROOT/'assets'/'cozy-iso-office'
    cozy = read_json(cozy_root/'pack.json')
    packaged_cozy = {obj['id']:obj for obj in packaged_config.get('cozy',{}).get('objects',[])}
    for obj in cozy['objects']:
        for direction,view in obj['views'].items():
            fallback=packaged_cozy.get(obj['id'],{}).get('views',{}).get(direction,{}).get('src')
            view['src'] = image_data((cozy_root/view['file']).relative_to(ROOT),fallback)
    config['cozy'] = cozy
    for group in config['assets'].values():
        for asset in group.values():
            image = (ROOT/asset['src']).read_bytes()
            asset['src'] = 'data:image/svg+xml;base64,' + base64.b64encode(image).decode('ascii')
    sprites=read_json(ROOT/'config'/'office-sprites.json')
    for key,sprite in sprites.items():
        fallback=packaged_config.get('assets',{}).get('characters',{}).get(key,{}).get('src')
        config['assets']['characters'][key]['src']=image_data(sprite.pop('portrait'),fallback)
        for clip_name,clip in sprite['clips'].items():
            fallback=packaged_config.get('sprites',{}).get(key,{}).get('clips',{}).get(clip_name,{}).get('src')
            clip['src']=image_data(clip['src'],fallback)
    config['sprites']=sprites
    original=read_json(ROOT/'config'/'chill-assets.json')
    manifest=read_json(ROOT/'assets'/'chill'/'manifest.json')
    config['originalAssets']={**original, **{k:manifest[k] for k in ('entry','characters','actions','interactions')}}
    for key in config['assets']['characters']:
        avatar=key.removesuffix('_north')
        avatar=original['avatarAliases'].get(avatar,avatar)
        portrait=ROOT/'assets'/'chill'/'portraits'/f'{avatar}.png'
        if portrait.exists():
            config['assets']['characters'][key]['src']=image_data(portrait.relative_to(ROOT))
    legacy = {p.stem:read_json(p) for p in (ROOT/'data'/'legacy').glob('*.json')}
    quiz_dir = ROOT/'data'/'quiz'
    quiz = {'questions': read_json(quiz_dir/'questions.json'), 'sources': read_json(quiz_dir/'sources.json')}
    payload = json.dumps({'config':config,'legacy':legacy,'quiz':quiz}, ensure_ascii=False, separators=(',',':')).replace('<','\\u003c')
    modules = ['world.js','map-layout.js','garden-care.js','jail.js','visibility.js','character-sprites.js','renderer.js','gameplay.js','challenges.js','leisure.js','npc-stories.js','office-meetings.js','movement-input.js','remote-motion.js','quiz.js','pantry-games.js','playground-games.js','game-main.js']
    parts = ['const GAME_DATA = '+payload+';']
    for name in modules:
        source = (ROOT/'src'/name).read_text(encoding='utf-8')
        source = re.sub(r'^import .*?;\s*$', '', source, flags=re.MULTILINE)
        source = re.sub(r'^export ', '', source, flags=re.MULTILINE)
        parts.append(source)
    script = '\n'.join(parts).replace('</script', '<\\/script')
    template = (ROOT/'src'/'game.template.html').read_text(encoding='utf-8')
    css = (ROOT/'src'/'game.css').read_text(encoding='utf-8')
    return template.replace('/* GAME_CSS */',css).replace('/* GAME_JS */',script)
