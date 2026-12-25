"""Regenerate the editable SVG art pack and its asset manifest."""
from pathlib import Path
import json
import math
import xml.etree.ElementTree as ET
from art_assets import (PALETTES, SPECIAL_SPECS, character_svg, character_back_svg,
                        floor_svg, furniture_svg, north_furniture_svg)

ROOT = Path(__file__).resolve().parents[1]


def svg(width, height, content):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
            f'viewBox="0 0 {width} {height}">{content}</svg>\n')


def box(cx, cy, z, w, d, h, top, left, right):
    def p(x, y, a):
        return (cx+(x-y)*30, cy+(x+y)*15-a)
    a,b,c,e = [p(x,y,z+h) for x,y in ((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2))]
    bb,cc,ee = [p(x,y,z) for x,y in ((w/2,-d/2),(w/2,d/2),(-w/2,d/2))]
    def poly(points, color):
        coords = ' '.join(f'{x:g},{y:g}' for x,y in points)
        return (f'<polygon points="{coords}" fill="{color}" stroke="#38484a" '
                'stroke-opacity=".22" stroke-width=".75" stroke-linejoin="round"/>')
    return poly([e,c,cc,ee],left)+poly([b,c,cc,bb],right)+poly([a,b,c,e],top)


def write(relative, content):
    path = ROOT/relative
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding='utf-8')


def pad_furniture(source, width, height, anchor_x, anchor_y):
    """Expand the SVG viewport to include every projected face and its stroke."""
    root=ET.fromstring(source)
    points=[]
    for element in root.iter():
        tag=element.tag.rsplit('}',1)[-1]
        a=element.attrib
        if tag=='polygon':
            points.extend(tuple(map(float,p.split(','))) for p in a.get('points','').split())
        elif tag=='ellipse':
            x,y,rx,ry=(float(a[k]) for k in ('cx','cy','rx','ry'))
            points.extend(((x-rx,y-ry),(x+rx,y+ry)))
    left=min(-6,math.floor(min((x for x,y in points),default=0)-4))
    top=min(-6,math.floor(min((y for x,y in points),default=0)-4))
    right=max(width+6,math.ceil(max((x for x,y in points),default=width)+4))
    bottom=max(height+6,math.ceil(max((y for x,y in points),default=height)+4))
    w,h=right-left,bottom-top
    inner=source[source.index('>')+1:source.rindex('</svg>')]
    result=(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
            f'viewBox="{left} {top} {w} {h}">{inner}</svg>\n')
    return result,dict(width=w,height=h,anchorX=anchor_x-left,anchorY=anchor_y-top)


if __name__ == '__main__':
    world = json.loads((ROOT/'config/world.json').read_text(encoding='utf-8'))
    manifest = {'rooms':{},'characters':{},'furniture':{}}
    for name in PALETTES:
        src = f'assets/characters/{name}.svg'
        write(src, character_svg(name))
        manifest['characters'][name] = {'src':src}
        back = f'assets/characters/{name}_north.svg'
        write(back, character_back_svg(name))
        manifest['characters'][name+'_north'] = {'src':back}
    for room in world['rooms']:
        name = room['id']
        src = f'assets/rooms/{name}.svg'
        write(src, floor_svg(room))
        manifest['rooms'][name] = {'src':src}
    for name in ('desk','table','plant','coffee','printer','cabinet','sofa','board','crate','shelf',*SPECIAL_SPECS):
        src = f'assets/furniture/{name}.svg'
        w,h,ax,ay = SPECIAL_SPECS.get(name,(56,92,28,79) if name=='plant' else (160,105,80,76) if name=='table' else (132,112,66,91))
        image,geometry=pad_furniture(furniture_svg(name,box,svg),w,h,ax,ay)
        write(src,image)
        manifest['furniture'][name] = dict(src=src,**geometry)
        if name in ('desk','coffee','counter','executive','cabinet','display','printer','board','fridge','sofa'):
            back = f'assets/furniture/{name}_north.svg'
            image,geometry=pad_furniture(north_furniture_svg(name,box,svg),w,h,ax,ay)
            write(back,image)
            manifest['furniture'][name+'_north'] = dict(src=back,**geometry)
    write('config/assets.json',json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
