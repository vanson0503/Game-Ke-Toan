"""Prepare the two free outdoor packs for the offline game. Requires Pillow."""
from pathlib import Path
from zipfile import ZipFile
from io import BytesIO
import argparse
import json
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'outdoors'
SCALE = 80 * 1.5 / 256
GROUND = ['courtyard_limestone', 'courtyard_limestone_worn', 'park_gravel',
          'park_lawn', 'clay_paving', 'lawn_path_u', 'lawn_path_v']
PROPS = ['courtyard_bench_u', 'courtyard_bench_v', 'raised_planter_u',
         'raised_planter_v', 'clipped_hedge_u', 'clipped_hedge_v',
         'stone_fountain_basin', 'fountain_pedestal', 'pergola_post',
         'stone_boundary_pillar']


def stylize_ground(image, name):
    """Reduce fine grain to a small palette matching the office pixel art."""
    palettes = {
        'park_lawn': ((61, 91, 58), (135, 164, 91)),
        'clay_paving': ((143, 88, 66), (205, 151, 112)),
        'park_gravel': ((131, 139, 114), (189, 188, 151)),
    }
    low, high = palettes.get(name, ((164, 148, 119), (220, 204, 168)))
    alpha = image.getchannel('A')
    base = Image.new('RGB', image.size, tuple((a+b)//2 for a,b in zip(low,high)))
    base.paste(image.convert('RGB'), mask=alpha)
    gray = base.convert('L').filter(ImageFilter.MedianFilter(3))
    values = sorted(v for v,a in zip(gray.getdata(),alpha.getdata()) if a>200)
    lo,hi = values[len(values)//20],values[len(values)*19//20]
    result = Image.new('RGB', image.size)
    pixels=[]
    for v in gray.getdata():
        t=round(max(0,min(1,(v-lo)/max(1,hi-lo)))*9)/9
        pixels.append(tuple(round(a+(b-a)*t) for a,b in zip(low,high)))
    result.putdata(pixels);result.putalpha(alpha)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('parks', type=Path)
    parser.add_argument('street', type=Path)
    parser.add_argument('forest', type=Path)
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    catalog = {}

    def save(name, image, ax, ay, kind):
        path = OUT / (name + '.png')
        image.save(path, optimize=True)
        catalog[name] = dict(src=path.relative_to(ROOT).as_posix(), width=image.width,
                             height=image.height, anchorX=round(ax, 3), anchorY=round(ay, 3), kind=kind)

    for archive, names in [(args.parks, GROUND + PROPS),
                           (args.street, ['asphalt_plain', 'wall_plaster_v', 'storefront_window_v', 'storefront_open_doorway_v'])]:
        with ZipFile(archive) as z:
            for name in names:
                member = next(n for n in z.namelist() if n.endswith('/tiles/' + name + '.png'))
                im = Image.open(BytesIO(z.read(member))).convert('RGBA')
                if name in GROUND or name == 'asphalt_plain':
                    im = im.crop((64, 352, 320, 480)).resize((120, 60), Image.Resampling.NEAREST)
                    im = stylize_ground(im, name)
                    save(name, im, 60, 0, 'ground')
                else:
                    box = im.getbbox()
                    im = im.crop(box)
                    im = im.resize((round(im.width*SCALE), round(im.height*SCALE)), Image.Resampling.NEAREST)
                    save(name, im, (192-box[0])*SCALE, (352-box[1])*SCALE, 'tile')
            for n in z.namelist():
                if n.count('/') == 1 and n.endswith(('LICENSE.txt', 'README.txt')):
                    (OUT / (archive.stem + '-' + Path(n).name)).write_bytes(z.read(n))
    with ZipFile(args.forest) as z:
        for name, scale in [('Tree_1', 3), ('Tree_2', 2), ('Tree_3', 2)]:
            member = next(n for n in z.namelist() if n.endswith('/Trees/' + name + '.png'))
            im = Image.open(BytesIO(z.read(member))).convert('RGBA')
            im = im.crop(im.getbbox())
            im = im.resize((im.width*scale, im.height*scale), Image.Resampling.NEAREST)
            save(name.lower(), im, im.width/2, im.height-2, 'point')
        readme = next(n for n in z.namelist() if n.endswith('/README.txt'))
        (OUT / 'KipperFalcon-README.txt').write_bytes(z.read(readme))
    # A muted stone floor for the fictional KPI detention room.
    im = Image.open(OUT / 'courtyard_limestone.png').convert('RGBA')
    gray = im.convert('L').point(lambda p: int(p*.72))
    tinted = Image.merge('RGBA', (gray.point(lambda p: min(255,p+5)), gray.point(lambda p: min(255,p+12)), gray.point(lambda p: min(255,p+16)), im.getchannel('A')))
    save('jail_concrete', tinted, 60, 0, 'ground')
    (ROOT / 'config' / 'outdoor-assets.json').write_text(json.dumps(catalog, indent=2)+'\n', encoding='utf8')


if __name__ == '__main__':
    main()
