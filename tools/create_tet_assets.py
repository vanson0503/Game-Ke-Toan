"""Draw original isometric pixel art for the park and Vietnamese Tết decorations."""
from pathlib import Path
import json
import math
import random
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'assets'/'tet'
OUT.mkdir(parents=True, exist_ok=True)
ASSETS = {}
ORIGIN = (250, 340)
INK = '#493b39'
GOLD = '#e9b74f'
LIGHT = '#ffe39a'
RED = '#ad3330'


def start():
    global im, d
    im = Image.new('RGBA', (500, 440))
    d = ImageDraw.Draw(im)


def p(x, y, z=0):
    return (round(ORIGIN[0]+40*(x-y)), round(ORIGIN[1]+20*(x+y)-z))


def poly(points, fill, outline=None):
    d.polygon(points, fill=fill, outline=outline)


def line(points, color, width=1):
    d.line(points, fill=color, width=width)


def box(x, y, w, h, z0, z1, top, front, side, edge=INK):
    poly([p(x,y+h,z0),p(x+w,y+h,z0),p(x+w,y+h,z1),p(x,y+h,z1)],front,edge)
    poly([p(x+w,y,z0),p(x+w,y+h,z0),p(x+w,y+h,z1),p(x+w,y,z1)],side,edge)
    poly([p(x,y,z1),p(x+w,y,z1),p(x+w,y+h,z1),p(x,y+h,z1)],top,edge)


def save(name):
    bounds = im.getbbox()
    cropped = im.crop(bounds)
    cropped.save(OUT/(name+'.png'), optimize=True)
    ASSETS[name] = dict(src='assets/tet/'+name+'.png', width=cropped.width,
                        height=cropped.height, anchorX=ORIGIN[0]-bounds[0],
                        anchorY=ORIGIN[1]-bounds[1], kind='point')


def flower(x, y, palette, size=4):
    dark, mid, light = palette
    d.ellipse((x-size,y-size+1,x+size,y+size+1), fill=dark)
    for a in range(5):
        t = a*math.tau/5
        u,v = round(x+math.cos(t)*size*.57), round(y+math.sin(t)*size*.57)
        d.ellipse((u-2,v-2,u+2,v+2),fill=mid)
    d.point((x-1,y-2),fill=light)
    d.rectangle((x,y,x+1,y+1),fill='#e5a634')


def blossom_tree(name, pink=False, fruit=False):
    start()
    rng = random.Random(82 if pink else 31 if fruit else 17)
    box(-.57,-.57,1.14,1.14,0,7,'#b88859','#795338','#654633')
    box(-.48,-.48,.96,.96,7,28,'#b65b3e','#923d30','#71312a')
    box(-.56,-.56,1.12,1.12,26,33,'#e6ae65','#af633f','#85432e')
    poly([p(-.43,-.43,34),p(.43,-.43,34),p(.43,.43,34),p(-.43,.43,34)],'#53422c')
    root = p(0,0,32)
    trunk = (root[0]-3, root[1]-48)
    line([root,(root[0]+2,root[1]-23),trunk], '#60412b', 9)
    line([(root[0]-2,root[1]-3),(root[0]-2,root[1]-23),trunk], '#a57847', 3)
    clusters = [(-44,-27),(-27,-48),(-5,-57),(23,-49),(44,-29),(-20,-24),(16,-27),(0,-43)]
    for dx,dy in clusters:
        end=(trunk[0]+dx,trunk[1]+dy)
        line([trunk,(trunk[0]+dx//2,trunk[1]+dy//2+6),end],'#66472d',4)
        line([(trunk[0]+1,trunk[1]-1),end],'#a67944',1)
    for dx,dy in clusters:
        cx,cy=trunk[0]+dx,trunk[1]+dy
        d.ellipse((cx-18,cy-12,cx+18,cy+11),fill='#3c6235')
        for _ in range(23):
            x,y=cx+rng.randint(-15,15),cy+rng.randint(-9,8)
            col=rng.choice(['#507b3b','#638b42','#77984a','#466f36'])
            d.ellipse((x-4,y-3,x+4,y+3),fill=col)
            d.point((x-2,y-2),fill='#93a853')
        for _ in range(7 if fruit else 11):
            x,y=cx+rng.randint(-15,15),cy+rng.randint(-10,8)
            if fruit:
                d.ellipse((x-4,y-3,x+4,y+5),fill='#a55b1d')
                d.ellipse((x-3,y-4,x+3,y+3),fill='#f39229')
                d.point((x-1,y-2),fill='#ffd06a')
                line([(x,y-4),(x+2,y-6)],'#345b34')
            else:
                palette = ('#a34a69','#f193ae','#ffd3d5') if pink else ('#9e6920','#f7c844','#fff09b')
                flower(x,y,palette,4)
    save(name)


def lantern(x, y, z, scale=1):
    cx,cy=p(x,y,z)
    s=scale
    def pt(a,b): return (round(cx+a*s),round(cy+b*s))
    line([pt(0,-17),pt(0,-11)],GOLD,2)
    d.ellipse((*pt(-11,-12),*pt(11,12)),fill='#712925',outline=INK)
    d.ellipse((*pt(-9,-11),*pt(9,10)),fill='#d94c39',outline='#ed7944')
    for dx in (-5,0,5):
        line([pt(dx,-9),pt(dx*1.35,0),pt(dx,9)],'#a72f29',1)
    line([pt(-6,-11),pt(6,-11)],LIGHT,2)
    line([pt(-5,10),pt(5,10)],GOLD,2)
    line([pt(0,12),pt(0,20)],GOLD,2)
    for dx in (-3,0,3): line([pt(0,18),pt(dx,26)],'#dc6931',1)


def gate():
    start()
    for y in (-1.65,1.45):
        box(-.23,y,.46,.4,0,11,'#c5a17b','#82634d','#674934')
        box(-.13,y+.06,.26,.26,11,128,'#d65b40','#aa302d','#802924')
        box(-.18,y+.02,.36,.34,115,123,GOLD,'#bb7a31','#98602b')
    box(-.18,-1.7,.36,3.5,119,133,'#d85b38','#a8322d','#782926')
    box(-.30,-1.88,.60,3.85,133,139,GOLD,'#a6532b','#7d3d29')
    box(-.48,-2,.96,4.1,139,146,'#b63d30','#8c2c29','#682723')
    # A stepped roof with golden edging.
    box(-.34,-1.87,.68,3.84,146,152,'#d95834','#a3392b','#782a25')
    box(-.18,-1.75,.36,3.58,152,158,'#e3a63f','#c0752d','#93512a')
    lantern(0,-1.18,108,.75); lantern(0,1.18,108,.75)
    cx,cy=p(0,0,145)
    d.rounded_rectangle((cx-65,cy-12,cx+65,cy+8),radius=3,fill='#81302a',outline=GOLD,width=2)
    try: font=ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf',11)
    except OSError: font=ImageFont.load_default()
    d.text((cx,cy-2),'CHÚC MỪNG NĂM MỚI',font=font,anchor='mm',fill=LIGHT)
    save('tet_gate')


def lamp():
    start()
    box(-.22,-.22,.44,.44,0,8,'#d7ad63','#a46a35','#78502d')
    box(-.06,-.06,.12,.12,8,104,'#c84b35','#96302b','#742723')
    line([p(0,0,100),p(0,.35,110)],GOLD,3)
    lantern(0,.35,94,1.05)
    save('tet_lantern')


def table():
    start()
    for x in (-.55,.43):
        for y in (-.35,.25): box(x,y,.12,.12,0,29,'#9f6a36','#74452c','#603b29')
    box(-.7,-.46,1.4,.92,24,34,'#ce4934','#a62e29','#7c2925')
    box(-.64,-.40,1.28,.8,34,36,'#e7ab45','#bc7835','#9b5c2d')
    for x,y in [(-.4,-.23),(.08,-.23)]:
        box(x,y,.36,.36,36,45,'#598641','#3c6738','#305532')
        line([p(x+.18,y,46),p(x+.18,y+.36,46)],'#e2c467',2)
        line([p(x,y+.18,46),p(x+.36,y+.18,46)],'#e2c467',2)
    poly([p(.32,.10,37),p(.60,.10,37),p(.60,.35,37),p(.32,.35,37)],'#cb3930',GOLD)
    line([p(.38,.22,38),p(.53,.22,38)],LIGHT,2)
    save('tet_table')


def fountain():
    start()
    def ring(r,z):
        return [p(math.cos(a)*r,math.sin(a)*r,z) for a in [math.tau*i/8+math.pi/8 for i in range(8)]]
    bottom,top=ring(1.05,0),ring(1.05,19)
    for i in range(8):
        j=(i+1)%8
        poly([bottom[i],bottom[j],top[j],top[i]],'#829b9a' if i%2 else '#647f80',INK)
    poly(top,'#bdd0c0',INK)
    poly(ring(.87,20),'#4b9fa7','#526f72')
    for dx,dy in [(-15,1),(13,5),(-4,13),(18,-7)]:
        cx,cy=p(0,0,21)
        line([(cx+dx-6,cy+dy),(cx+dx+5,cy+dy)],'#9bd8cf',2)
    box(-.20,-.20,.4,.4,20,38,'#b6c5b1','#869d93','#667f79')
    box(-.10,-.10,.2,.2,38,63,'#d0c9a6','#a9aa8b','#788678')
    poly(ring(.46,64),'#bac5ac',INK)
    poly(ring(.35,66),'#61afb0','#678d86')
    box(-.07,-.07,.14,.14,65,79,'#d6c9a0','#8d9c80','#667c71')
    cx,cy=p(0,0,79)
    for dx in (-15,15):
        line([(cx,cy),(cx+dx//2,cy-5),(cx+dx,cy+4),(cx+dx,cy+12)],'#a8e3da',2)
    save('park_fountain')


def fence(axis):
    start()
    w,h=(1.5,.14) if axis=='x' else (.14,1.5)
    box(0,0,w,h,0,13,'#d0ae86','#a47d5a','#806047')
    box(-.02,-.02,w+.04,h+.04,12,16,'#e4c69b','#b68b62','#93704e')
    def at(t,z): return p(t*w,t*h,z)
    for z in (24,53): line([at(0,z),at(1,z)],'#465c58',3)
    for t in (.15,.35,.55,.75,.95):
        line([at(t,16),at(t,57)],'#3c5551',2)
        x,y=at(t,58)
        poly([(x,y-4),(x+3,y),(x,y+3),(x-3,y)],GOLD,'#6c573d')
    line([at(0,15),at(0,62)],'#53645b',5)
    x,y=at(0,64)
    d.ellipse((x-4,y-4,x+4,y+4),fill=GOLD,outline='#75583c')
    save('park_fence_'+axis)


def garden_tree(name, warm=False):
    start()
    rng=random.Random(73 if warm else 46)
    cx,cy=p(0,0)
    d.ellipse((cx-35,cy-12,cx+35,cy+12),fill=(48,77,47,75))
    line([p(0,0),p(0,0,36),(cx-5,cy-72)],'#57442f',10)
    line([(cx-3,cy-3),(cx-3,cy-37),(cx-7,cy-71)],'#a17b48',3)
    for dx,dy in [(-34,-78),(-18,-97),(23,-93),(37,-76)]:
        line([(cx-4,cy-43),(cx+dx,cy+dy)],'#684c32',5)
    lobes=[(-35,-78,23,19),(-20,-96,25,22),(14,-99,24,22),
           (35,-80,23,19),(-8,-77,31,24),(16,-79,23,19)]
    colors=('#435e35','#607d40','#78934c','#93a65c') if warm else ('#355b3d','#4c7548','#638851','#829e65')
    for dx,dy,rx,ry in lobes:
        x,y=cx+dx,cy+dy
        d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=colors[0],outline='#40583a')
        d.ellipse((x-rx+2,y-ry+1,x+rx-2,y+ry-4),fill=colors[1])
        for _ in range(28):
            u,v=rng.uniform(-.85,.85),rng.uniform(-.8,.65)
            if u*u+v*v>.77: continue
            a,b=round(x+u*rx),round(y+v*ry)
            col=colors[2] if v<.15 else colors[1]
            d.ellipse((a-4,b-2,a+4,b+2),fill=col)
            if v<-.15: line([(a-2,b-2),(a+1,b-2)],colors[3],1)
    save(name)


def ground(name, kind):
    start()
    # A 1.5 by 1.5 tile uses the same projection as the game.
    pts=[p(0,0),p(1.5,0),p(1.5,1.5),p(0,1.5)]
    base={'lawn':'#82a36c','path':'#c5b68e','plaza':'#b7ae91',
          'blue':'#78a5a7','coral':'#c78769'}[kind]
    poly(pts,base)
    rng=random.Random(112)
    if kind=='lawn':
        for _ in range(16):
            x,y=rng.uniform(.06,1.44),rng.uniform(.06,1.44)
            a,b=p(x,y)
            line([(a-2,b),(a,b-2),(a+2,b-1)],rng.choice(['#71945e','#91ae78','#789b64']))
    elif kind in ('blue','coral'):
        for _ in range(22):
            a,b=p(rng.uniform(.05,1.45),rng.uniform(.05,1.45))
            d.point((a,b),fill='#91b3b0' if kind=='blue' else '#d69a7b')
    else:
        cols=('#c9bc96','#bbae88') if kind=='path' else ('#bdb49b','#ada38b')
        for i in range(3):
            for j in range(3):
                x,y=i*.5,j*.5
                poly([p(x,y),p(x+.5,y),p(x+.5,y+.5),p(x,y+.5)],
                     cols[(i*3+j*2)%2], '#a69b7c' if kind=='path' else '#a39a82')
                a,b=p(x+.15,y+.13)
                line([(a-2,b),(a+2,b)],'#d4c8a5' if kind=='path' else '#ccc3aa')
    save(name)


def courtyard_furniture():
    start()
    box(-.18,-.18,.36,.36,0,5,'#a8aea0','#677772','#536560')
    box(-.075,-.075,.15,.15,5,31,'#81928b','#445d58','#374c48')
    box(-.09,-.09,.18,.18,27,34,'#a3aca0','#78928b','#526d65')
    poly([p(-.06,-.06,35),p(.06,-.06,35),p(.06,.06,35),p(-.06,.06,35)],'#ffe0a0')
    save('yard_bollard')
    start()
    box(-.24,-.24,.48,.48,0,4,'#789083','#4c6259','#3b504a')
    box(-.21,-.21,.42,.42,4,31,'#748f82','#4f6e60','#3c564b')
    box(-.25,-.25,.5,.5,30,35,'#9caf98','#657c69','#4b6251')
    for z in (10,16,22): line([p(-.18,.22,z),p(.18,.22,z)],'#344d43',2)
    save('yard_bin')
    start()
    box(-.85,-.48,1.7,.96,0,3,'#a7aaa0','#757b70','#62685f')
    for x in (-.55,0,.55):
        for y in (-.3,.3): line([p(x,y,3),p(x,y,25)],'#435a59',4)
        line([p(x,-.3,25),p(x,-.22,32),p(x,.22,32),p(x,.3,25)],'#526c68',4)
        line([p(x,-.22,33),p(x,.2,33)],'#a7b8ac',1)
    save('yard_bike_rack')


def office_fixtures():
    start()
    # Pantry counter, espresso machine, drip tray and cups.
    box(-1,-.48,2,.96,0,28,'#b99568','#8f6948','#725337')
    box(-1.05,-.52,2.1,1.04,28,32,'#d6c6a2','#9f8967','#827154')
    box(-.78,-.34,.76,.62,32,57,'#9ba9a3','#566b69','#435954')
    box(-.72,.06,.6,.32,32,35,'#b4bbb0','#73847b','#62736b')
    line([p(-.62,.34,48),p(-.29,.34,48)],'#c7d5c5',2)
    for x in (.23,.55):
        box(x,-.2,.2,.22,32,39,'#eee3c3','#c6b692','#a99a79')
    save('fixture_coffee')
    start()
    box(-.55,-.45,1.1,.9,0,65,'#b5c4ba','#819790','#607a73')
    box(-.5,-.43,1,.87,65,69,'#c4d0c6','#8b9d92','#6f877b')
    line([p(-.52,.46,35),p(.52,.46,35)],'#536961',2)
    line([p(.25,.47,40),p(.25,.47,56)],'#d3dbca',3)
    line([p(.25,.47,11),p(.25,.47,27)],'#d3dbca',3)
    save('fixture_fridge')
    start()
    box(-1.15,-.75,2.3,1.5,0,5,'#a7a28a','#807b64','#6e6b55')
    box(-.18,-.17,.36,.34,5,28,'#a18b67','#786449','#66553f')
    box(-1.25,-.85,2.5,1.7,28,33,'#bc9865','#96774f','#775a3e')
    for i in range(4):
        for j in range(4):
            x,y=-.48+i*.24,-.48+j*.24
            poly([p(x,y,34),p(x+.24,y,34),p(x+.24,y+.24,34),p(x,y+.24,34)],
                 '#e4c798' if (i+j)%2 else '#765638')
    save('fixture_game')
    start()
    box(-1.5,-.5,3,1,0,27,'#b8996b','#8f6d48','#72563b')
    box(-1.56,-.53,3.12,1.06,27,31,'#dfc394','#a68a60','#866d49')
    for x,col in [(-1.15,'#67918c'),(-.45,'#c18848'),(.25,'#a16e63'),(.95,'#788b60')]:
        box(x,-.25,.42,.46,31,42,col,'#92734f','#746244')
    save('fixture_display')


blossom_tree('tet_mai')
blossom_tree('tet_dao',pink=True)
blossom_tree('tet_kumquat',fruit=True)
gate(); lamp(); table(); fountain(); fence('x'); fence('y')
garden_tree('park_tree'); garden_tree('park_tree_warm',True)
ground('garden_lawn','lawn'); ground('garden_path','path'); ground('garden_plaza','plaza')
ground('garden_rubber_blue','blue'); ground('garden_rubber_coral','coral')
courtyard_furniture()
office_fixtures()
(ROOT/'config'/'tet-assets.json').write_text(json.dumps(ASSETS,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
