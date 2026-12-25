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
for i,j in [(1,2),(5,2),(1,15),(5,15)]:
    tile('raised_planter_u',i,j)
for i,j in [(2,5),(5,5),(2,14),(5,14)]:
    tile('courtyard_bench_u',i,j)
for x,y in [(49.3,8.1),(54.8,8.1),(49.3,21.9),(54.8,21.9)]:
    point('yard_bollard',x,y,.28)
point('yard_bin',55.5,7.6,.55)
point('yard_bin',55.5,22.4,.55)
point('yard_bike_rack',46.5,28.7,1.8)

# Perimeter with two entrances. The eastern extension starts south of the jail.
for i in range(13):
    x=57.5+1.5*i
    fence('x',x,0)
for j in range(40):
    y=1.5*j
    if j<12: fence('y',76.8,y)
    if j>=12: fence('y',103.8,y)
    if j not in (9,10,15,16): fence('y',57.5,y)
for i in range(31):
    fence('x',57.5+1.5*i,59.8)
for i in range(18):
    fence('x',77+1.5*i,18)

# Groves frame a connected loop and an open fountain square.
for k,(i,j) in enumerate([(11,5),(13,5),(12,7),(17,5),(19,6),
                          (12,16),(14,16),(17,18),(19,18)]):
    tree(['park_tree','park_tree_warm'][k%2],i,j)
for i,j in [(16,7),(16,13),(19,15),(13,13)]:
    tile('courtyard_bench_v',i,j)
for i,j in [(11,8),(14,8),(18,8),(21,10),(11,14),(14,14),(18,16)]:
    tile('raised_planter_v',i,j)
point('park_fountain',71.75,20.25,1.7)


def surface(asset,x,y,w,h):
    ground.append(dict(asset=asset,x=x,y=y,w=w,h=h))


# A direct entrance walk, a branch to the secondary door and planted lawns.
for x,y,w,h in [(45.5,1.5,4.5,6),(51.5,1.5,4.5,6),
                (45.5,22.5,4.5,6),(51.5,22.5,4.5,6)]:
    surface('garden_lawn',x,y,w,h)
for x,y,w,h in [(44,9,13.5,3),(53,12,4.5,6),(44,18,9,3),(50,12,3,6)]:
    surface('garden_path',x,y,w,h)
surface('garden_plaza',48.5,12,4.5,6)

# Paths join the original garden, play courts and quiet picnic lawn.
for x,y,w,h in [(65,25.5,3,28.5),(65,46.5,36,3),(74,24,9,3),
                (74,28.5,27,3),(89,18,3,31.5),(80,43.5,21,3)]:
    surface('garden_path',x,y,w,h)
for x,y,w,h,asset in [(80,19.5,9,7.5,'garden_rubber_coral'),(92,19.5,9,7.5,'garden_rubber_blue'),
                       (80,31.5,9,7.5,'garden_rubber_blue'),(92,31.5,9,7.5,'garden_rubber_coral'),
                       (80,40.5,9,3,'garden_rubber_coral'),(92,40.5,9,3,'garden_rubber_blue')]:
    surface(asset,x,y,w,h)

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

# A separate shaded picnic lawn beyond the play courts.
for x,y in [(70.25,51.75),(82.25,53.25),(94.25,53.25)]: point('play_picnic',x,y,2.4)
point('play_pavilion',87.5,54.5,4.1)
for k,(x,y) in enumerate([(60.5,34),(61,43),(61,54),(73,34),(73,41),(75,54),
                           (79,57),(99,57),(102,50),(102,35),(102,25)]):
    point(['park_tree','park_tree_warm'][k%2],x,y,1.1)

# Seasonal objects can be hidden in settings without changing navigation.
point('tet_gate',57.65,15,.1,False,tet_props)
for asset,x,y in [('tet_mai',58.5,12),('tet_dao',58.5,18),
                  ('tet_kumquat',69,18),('tet_mai',62.5,3)]:
    point(asset,x,y,.1,False,tet_props)
for x in (61.5,68,71):
    for y in (13,17): point('tet_lantern',x,y,.1,False,tet_props)
point('tet_table',63.5,22,.1,False,tet_props)

# Glazed entrance modules replace the previous repeated storefront doorways.
for j in range(40):
    y=1.5*j
    if y in (10.5,19.5): continue
    entry=y in (9,18)
    props.append(dict(asset='office_facade_entry' if entry else 'office_facade_wall',
                      x=44,y=y,w=.15,h=3 if entry else 1.5,anchor='tile',block=not entry))

for x in (82.5,87.5,92.5):
    props.append(dict(asset='bed',x=x,y=2,w=1.2,h=2.2,anchor='bed',block=True))
for x in (83,93):
    props.append(dict(asset='courtyard_bench_u',x=x,y=9,w=1.5,h=1.5,anchor='tile',block=True))

extra=[dict(id='jail-shell',name='Nhà tù KPI',x=81,y=0,w=16,h=16,wall='#64747d')]
for i,x in enumerate((82,87,92)):
    extra.append(dict(id='jail-cell-'+str(i),name='Buồng '+str(i+1),x=x,y=1,w=4,h=5,
                      wall='#718089',door=dict(side='south',offset=1,size=2)))
campus=[dict(x=44,y=0,w=13.5,h=30),dict(x=57.5,y=0,w=19.5,h=60),dict(x=77,y=18,w=27,h=42)]
layout=dict(officeBounds=dict(x=0,y=0,w=44,h=60),campusBounds=dict(x=44,y=0,w=60,h=60),campusAreas=campus,
            prisonBounds=dict(x=81,y=0,w=16,h=16),prisonSpawn=dict(x=89.5,y=11.5),
            jailSeconds=300,walkableAreas=[dict(x=0,y=0,w=44,h=60),*campus,dict(x=81,y=0,w=16,h=16)],
            areas=[dict(id='courtyard',name='Sân văn phòng',x=44,y=0,w=13.5,h=30,
                        labelAt=dict(x=50.5,y=12),destination=dict(x=52.5,y=15.5),color='#c8b49a'),
                   dict(id='park',name='Công viên',x=57.5,y=0,w=19.5,h=60,
                        labelAt=dict(x=68,y=10.5),destination=dict(x=67.5,y=15.5),color='#86ad73'),
                   dict(id='playground',name='Sân vui chơi',x=77,y=18,w=27,h=26,
                        labelAt=dict(x=101.5,y=30.5),destination=dict(x=90.5,y=30.5),color='#78a5a7'),
                   dict(id='picnic',name='Vườn dã ngoại',x=77,y=44,w=27,h=16,
                        labelAt=dict(x=100,y=48.5),destination=dict(x=90.5,y=48.5),color='#a1b57b'),
                   dict(id='jail',name='Nhà tù KPI',x=81,y=0,w=16,h=16,
                        labelAt=dict(x=89,y=7),destination=dict(x=89.5,y=11.5),color='#839099')],
            extraRooms=extra,props=props,tetProps=tet_props,groundAreas=ground,playStations=stations)
(ROOT/'config'/'exterior.json').write_text(json.dumps(layout,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
