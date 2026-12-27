"""Generate the editable exterior and detention layout configuration."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
props = []
tet_props = []
stations = []
ground = []


def tile(asset, i, j, block=True, layer=0):
    props.append(dict(asset=asset, x=44+1.5*i, y=1.5*j, w=1.5, h=1.5,
                      anchor='tile', block=block, layer=layer))


def tree(asset, i, j):
    props.append(dict(asset=asset, x=44+1.5*i+.25, y=1.5*j+.25, w=1, h=1,
                      anchor='point', block=True))


def point(asset, x, y, size=1, block=True, target=props):
    target.append(dict(asset=asset,x=x-size/2,y=y-size/2,w=size,h=size,
                       anchor='point',block=block))


def fence(axis, x, y):
    props.append(dict(asset='park_fence_'+axis,x=x,y=y,
                      w=1.5 if axis=='x' else .14,h=.14 if axis=='x' else 1.5,
                      anchor='tile',block=True))


# Courtyard planting is grouped at the edges of the pedestrian routes.
for x,y in [(47.7,3.7),(53.7,3.7),(47.7,25.7),(53.7,25.7)]:
    point('park_tree_warm',x,y,1.1)
for x,y in [(47.7,36.5),(54.3,36.5),(47.7,51.5),(54.3,51.5)]:
    point('park_tree_warm',x,y,1.1)
for i,j in [(1,2),(5,2),(1,15),(5,15)]:
    tile('raised_planter_u',i,j)
for i,j in [(2,5),(5,5),(2,14),(5,14)]:
    tile('courtyard_bench_u',i,j)
for x,y in [(46.7,41),(54.8,41),(46.7,55),(54.8,55)]:
    point('courtyard_bench_u',x,y,1.5)
for x,y in [(49.3,8.1),(54.8,8.1),(49.3,21.9),(54.8,21.9)]:
    point('yard_bollard',x,y,.28)
point('yard_bin',55.5,7.6,.55)
point('yard_bin',55.5,22.4,.55)
point('yard_bike_rack',46.5,28.7,1.8)

# One continuous garden boundary with a broad entrance from the courtyard.
for i in range(13):
    x=57.5+1.5*i
    fence('x',x,0)
for j in range(40):
    y=1.5*j
    if j>=12: fence('y',103.8,y)
    if j not in (18,19,20,21): fence('y',57.5,y)
for i in range(31):
    fence('x',57.5+1.5*i,59.8)
# The pond promenade is open to the play court; the old prison fence is gone.
# The park has one generous garden gate opposite the longer courtyard axis.
props.append(dict(asset='garden_gate',x=57.5,y=27,w=.14,h=6,anchor='tile',block=False))
# The play court continues around the detention building on both sides.
for j in range(12): fence('y',103.8,1.5*j)
for i in range(3): fence('x',77+1.5*i,0)
for i in range(5): fence('x',97+1.5*i,0)

# Groves frame a connected loop and an open fountain square.
for k,(i,j) in enumerate([(11,5),(13,5),(12,7),(16,2),(21,4),
                          (12,16),(14,16),(17,18),(19,18)]):
    tree(['park_tree','park_tree_warm'][k%2],i,j)
for i,j in [(16,7),(16,13),(19,15),(13,13)]:
    tile('courtyard_bench_v',i,j)
for i,j in [(11,8),(14,8),(18,8),(21,10),(11,14),(14,14),(18,16)]:
    tile('raised_planter_v',i,j)
point('park_fountain',71.75,20.25,1.7)
point('tulip_sign',68.7,34.1,.8,False)
# Six planted beds form a garden with a wide cross aisle and a walkable loop.
for x in (69.1,71.4,73.7):
    for y in (37.2,42.2):
        props.append(dict(asset='tulip_bed',x=x,y=y,w=1.4,h=2.6,
                          anchor='point',block=True))
point('courtyard_bench_v',66.1,39.8,1.5)


def surface(asset,x,y,w,h,**options):
    ground.append(dict(asset=asset,x=x,y=y,w=w,h=h,**options))


# Continuous lawn borders the promenade and the office entrances.
surface('garden_plaza',44,0,.8,60)
surface('garden_plaza',56.9,0,.6,60)
for x,y,w,h in [(49.6,0,3.2,60),(44,8.5,13.5,7),(44,28,13.5,5.5),
                (46.5,20.8,9.5,1.8),(45.5,40,10.8,1.9),(45.5,54,10.8,1.9),
                (77,6,4,9),(98,5,5,12)]:
    surface('garden_path',x,y,w,h)
surface('garden_plaza',48.4,10,5.2,4.5)
surface('garden_plaza',48.4,28,5.2,5.5)

# Paths join the original garden, play courts and quiet picnic lawn.
for x,y,w,h in [(65,25.5,3,28.5),(65,46.5,36,3),(74,24,9,3),
                (74,28.5,27,3),(89,18,3,31.5),(80,43.5,21,3)]:
    surface('garden_path',x,y,w,h)
# Short accessible paths connect each play pad to the main walkway.
for x,y,w,h in [(84.5,26.7,1.5,1.8),(95.5,25.9,1.5,2.6),
                (83.5,31.5,1.5,1.05),(95.5,31.5,1.5,1.05),
                (83.5,43.2,1.5,.3),(95.5,43.4,1.5,.1),
                (97.4,8,1,1.5),(97.4,14,1,1.5),
                (67,11.2,1.5,4.8),(72,16.2,1.5,.8)]:
    surface('garden_path',x,y,w,h)
surface('garden_path',81,16,16,2)
# The main entrance, fountain and tulip walkways form one connected route.
surface('garden_path',57.5,28.5,10.5,3.5)
surface('garden_path',64.5,16,3.5,14)
surface('garden_plaza',68,17,7,7)
surface('garden_lawn',68.5,34.5,7.3,11.5)
for x,y,w,h in [(67.5,34,9,1.5),(67.5,45,9,1.5),
                (67.5,34,1.5,12.5),(75.2,34,1.5,12.5),
                (70.5,35.5,.9,9.5),(72.8,35.5,.9,9.5),
                (68.5,39.8,7.3,2.4)]:
    surface('garden_path',x,y,w,h)
surface('garden_lawn',68.5,50,7.5,8)
# Individual safety pads leave planted ground between play equipment.
for x,y,w,h,asset in [(82.25,19.2,6,7.5,'garden_rubber_coral'),(93.4,20.6,6.2,5.3,'garden_rubber_blue'),
                       (81.8,32.55,5.4,5.4,'garden_rubber_blue'),(93.8,32.55,5.4,5.4,'garden_rubber_coral'),
                       (81.9,40.1,5.2,3.1,'garden_rubber_coral'),(94,39.7,5,3.7,'garden_rubber_blue')]:
    surface(asset,x,y,w,h)
surface('garden_rubber_blue',98,5,4.9,4.9)
surface('garden_rubber_coral',98.2,12.2,4.6,4.6)
surface('garden_rubber_coral',66.5,3.8,6,7.4)
surface('garden_rubber_blue',70.5,11.8,5.8,4.4)

for key,asset,title,x,y,w,h in [
    ('slide','play_slide','Cầu trượt',85.25,23.25,4,5),
    ('swing','play_swing','Xích đu',96.5,23.25,4,2.5),
    ('sandbox','play_sandbox','Bãi cát',84.5,35.25,3.2,3.2),
    ('climbing','play_climbing','Mô hình leo núi',96.5,35.25,3.2,3.2),
    ('seesaw','play_seesaw','Bập bênh',84.5,42,3.2,1.2),
    ('roundabout','play_roundabout','Mâm xoay',96.5,42,2.8,2.8),
]:
    item=dict(asset=asset,x=x-w/2,y=y-h/2,w=w,h=h,anchor='point',block=True)
    props.append(item)
    stations.append(dict(id=key,title=title,x=item['x'],y=item['y'],w=w,h=h))

# Smaller play spots make use of the upper court without narrowing its exits.
for key,asset,title,x,y,size in [
    ('sandbox','play_sandbox','Bãi cát phía trên',100.5,7.5,3.2),
    ('roundabout','play_roundabout','Mâm xoay phía trên',100.5,14.5,2.8)]:
    point(asset,x,y,size)
    stations.append(dict(id=key,title=title,x=x-size/2,y=y-size/2,w=size,h=size))
# Keep the entire west bank clear for walking.
for key,asset,title,x,y,w,h in [
    ('slide','play_slide','Cầu trượt phía bắc',69.5,7.5,4,5),
    ('swing','play_swing','Xích đu phía bắc',73.3,14,4,2.5)]:
    item=dict(asset=asset,x=x-w/2,y=y-h/2,w=w,h=h,anchor='point',block=True)
    props.append(item)
    stations.append(dict(id=key,title=title,x=item['x'],y=item['y'],w=w,h=h))
point('park_tree_warm',98.1,2.7,.9)
point('raised_planter_v',102.7,11.5,1)
point('play_picnic',66,14,2.2)
point('koi_sign',79.1,12.7,.8,False)
point('courtyard_bench_v',78.9,16.2,1.5)
point('raised_planter_v',79.6,4.7,1.0)
for x in (83.4,94.8): point('koi_lantern',x,17,.55)
point('park_tree_warm',98.2,17.1,1.0)

# A separate shaded picnic lawn beyond the play courts.
for x,y in [(70.25,51.75),(82.25,53.25),(94.25,53.25)]: point('play_picnic',x,y,2.4)
point('play_pavilion',87.5,54.5,4.1)
for k,(x,y) in enumerate([(60.5,34),(61,43),(61,54),(73,34),(60.5,38),(75,54),
                           (79,57),(99,57),(102,50),(102,35),(102,25)]):
    point(['park_tree','park_tree_warm'][k%2],x,y,1.1)

# Seasonal objects can be hidden in settings without changing navigation.
for asset,x,y in [('tet_mai',58.5,26),('tet_dao',58.5,34),
                  ('tet_kumquat',69,18),('tet_mai',62.5,3)]:
    point(asset,x,y,.1,False,tet_props)
for x in (61.5,68,71):
    for y in (13,17): point('tet_lantern',x,y,.1,False,tet_props)
point('tet_table',63.5,22,.1,False,tet_props)

# Glazed entrance modules replace the previous repeated storefront doorways.
for j in range(40):
    y=1.5*j
    if y in (10.5,12,13.5): continue
    entry=y==9
    props.append(dict(asset='office_facade_entry' if entry else 'office_facade_wall',
                      x=44,y=y,w=.15,h=6 if entry else 1.5,anchor='tile',block=not entry))

for x in (121.5,126.5,131.5):
    props.append(dict(asset='bed',x=x,y=2,w=1.2,h=2.2,anchor='bed',block=True))
for x in (122,132):
    props.append(dict(asset='courtyard_bench_u',x=x,y=9,w=1.5,h=1.5,anchor='tile',block=True))

extra=[dict(id='jail-shell',name='Nhà tù KPI',x=120,y=0,w=16,h=16,wall='#64747d')]
for i,x in enumerate((121,126,131)):
    extra.append(dict(id='jail-cell-'+str(i),name='Buồng '+str(i+1),x=x,y=1,w=4,h=5,
                      wall='#718089',door=dict(side='south',offset=1,size=2)))
campus=[dict(x=44,y=0,w=13.5,h=60),dict(x=57.5,y=0,w=19.5,h=60),
        dict(x=77,y=0,w=4,h=60),dict(x=81,y=16,w=16,h=2),
        dict(x=81,y=18,w=23,h=42),dict(x=97,y=0,w=7,h=18)]
# Preserve indices used by saved maps while removing decorative lanterns.
for p in props + tet_props:
    if p['asset'] in ('tet_lantern','koi_lantern'):
        p.update(hidden=True,block=False)

layout=dict(officeBounds=dict(x=0,y=0,w=44,h=60),campusBounds=dict(x=44,y=0,w=60,h=60),campusAreas=campus,
            prisonBounds=dict(x=120,y=0,w=16,h=16),prisonSpawn=dict(x=128.5,y=11.5),
            koiPond=dict(x=81,y=0,w=16,h=16,center=dict(x=89,y=8),outerRadius=dict(x=7.75,y=7.15),
                         waterRadius=dict(x=7.2,y=6.6),fishCount=8),
            jailSeconds=300,walkableAreas=[dict(x=0,y=0,w=44,h=60),*campus,dict(x=81,y=0,w=16,h=16),dict(x=120,y=0,w=16,h=16)],
            areas=[dict(id='courtyard',name='Sân văn phòng',x=44,y=0,w=13.5,h=60,
                        labelAt=dict(x=50.5,y=30),destination=dict(x=52.5,y=30.5),color='#c8b49a'),
                   dict(id='park',name='Công viên',x=57.5,y=0,w=19.5,h=60,
                        labelAt=dict(x=65,y=19),destination=dict(x=65.5,y=29.5),color='#86ad73'),
                   dict(id='koi-shore',name='Hồ cá koi',x=77,y=0,w=4,h=18,
                        labelAt=dict(x=89,y=8),destination=dict(x=79.5,y=12.5),color='#9bbca7'),
                   dict(id='koi-pond',name='Hồ cá koi',x=81,y=0,w=16,h=16,
                        labelAt=dict(x=89,y=8),destination=dict(x=84.5,y=17),color='#71afb0'),
                   dict(id='tulip-garden',name='Vườn hoa tulip',x=68.5,y=34,w=8.5,h=12.5,
                        labelAt=dict(x=72.5,y=34.7),destination=dict(x=71,y=40.8),color='#b7a0a9'),
                   dict(id='playground',name='Sân vui chơi',x=77,y=18,w=27,h=26,
                        labelAt=dict(x=101.5,y=30.5),destination=dict(x=90.5,y=30.5),color='#78a5a7'),
                   dict(id='upper-playground',name='Sân vui chơi phía trên',x=97,y=0,w=7,h=18,
                        labelAt=dict(x=100.5,y=2),destination=dict(x=100.5,y=11),color='#78a5a7'),
                   dict(id='picnic',name='Vườn dã ngoại',x=77,y=44,w=27,h=16,
                        labelAt=dict(x=100,y=48.5),destination=dict(x=90.5,y=48.5),color='#a1b57b'),
                   dict(id='jail',name='Nhà tù KPI',x=120,y=0,w=16,h=16,
                        labelAt=dict(x=128,y=7),destination=dict(x=128.5,y=11.5),color='#839099')],
            extraRooms=extra,props=props,tetProps=tet_props,groundAreas=ground,playStations=stations)
(ROOT/'config'/'exterior.json').write_text(json.dumps(layout,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
