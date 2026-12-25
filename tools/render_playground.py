"""Render CC0 GLB models and original playground props into isometric PNG sprites.

Requires numpy, Pillow, trimesh and the npm dependencies in tools/playground-build.
"""
from pathlib import Path
import json
import math
import subprocess
import tempfile
import numpy as np
import trimesh
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'assets'/'playground'
OUT=BASE/'sprites'
OUT.mkdir(parents=True,exist_ok=True)
DECODER=ROOT/'tools'/'playground-build'/'decode.mjs'
ASSETS={}


def mesh_parts(scene,texture):
    parts=[]
    for node in scene.graph.nodes_geometry:
        transform,geom=scene.graph[node]
        mesh=scene.geometry[geom]
        v=np.asarray(mesh.vertices).copy()
        # trimesh retains integer positions from normalized quantized GLB accessors.
        if np.max(np.abs(v))>100: v/=32767
        v=trimesh.transform_points(v,transform)
        faces=np.asarray(mesh.faces)
        uv=getattr(mesh.visual,'uv',None)
        if uv is not None and texture is not None:
            uv=np.asarray(uv).copy()
            if np.max(np.abs(uv))>2: uv/=65535
            center=uv[faces].mean(axis=1)
            tx=(center[:,0]%1*(texture.width-1)).astype(int)
            ty=((1-center[:,1])%1*(texture.height-1)).astype(int)
            colors=np.asarray(texture)[ty,tx,:3]
        else:
            colors=np.asarray(mesh.visual.face_colors)[:,:3]
        parts.append((v,faces,colors))
    return parts


def imported(name):
    with tempfile.TemporaryDirectory() as tmp:
        dest=Path(tmp)/'decoded.glb'
        subprocess.run(['node',str(DECODER),str(BASE/'models'/(name+'.glb')),str(dest)],check=True)
        texture=None
        meta=Path(str(dest)+'.texture.json')
        if meta.exists():
            size=json.loads(meta.read_text())
            texture=Image.frombytes('RGBA',(size['width'],size['height']),Path(str(dest)+'.rgba').read_bytes())
        return mesh_parts(trimesh.load(dest,force='scene'),texture)


def original():
    parts=[]
    def add(mesh,color):
        parts.append((np.asarray(mesh.vertices),np.asarray(mesh.faces),
                      np.tile(np.array(color,dtype=np.uint8),(len(mesh.faces),1))))
    def box(center,size,color):
        m=trimesh.creation.box(extents=size);m.apply_translation(center);add(m,color)
    def cylinder(a,b,r,color):
        a,b=np.array(a),np.array(b)
        m=trimesh.creation.cylinder(radius=r,segment=[a,b],sections=12);add(m,color)
    def ball(c,r,color):
        m=trimesh.creation.icosphere(subdivisions=1,radius=r);m.apply_translation(c);add(m,color)
    return parts,box,cylinder,ball


def sandbox():
    parts,box,cyl,ball=original()
    wood=(179,114,62); edge=(215,150,81); sand=(228,192,124)
    box((0,.13,0),(3,.24,3),wood)
    box((0,.29,0),(2.7,.13,2.7),sand)
    for x in (-1.45,1.45): box((x,.40,0),(.23,.35,3.1),edge)
    for z in (-1.45,1.45): box((0,.40,z),(2.7,.35,.23),edge)
    cyl((.65,.36,.4),(.65,.67,.4),.19,(205,71,50))
    cyl((-.5,.38,.65),(-.5,.45,.65),.27,(76,154,168))
    box((-.6,.46,.1),(.08,.08,.75),(208,75,52))
    box((-.6,.46,-.25),(.27,.07,.23),(235,169,53))
    return parts


def roundabout():
    parts,box,cyl,ball=original()
    cyl((0,0,0),(0,.16,0),1.4,(82,105,99))
    cyl((0,.16,0),(0,.27,0),1.33,(207,140,53))
    cyl((0,.27,0),(0,1.25,0),.10,(74,122,147))
    for i in range(4):
        a=math.tau*i/4; x,z=math.cos(a),math.sin(a)
        cyl((0,.95,0),(1.05*x,.95,1.05*z),.045,(206,77,54))
        cyl((1.05*x,.27,1.05*z),(1.05*x,.95,1.05*z),.045,(206,77,54))
    return parts


def climbing():
    parts,box,cyl,ball=original()
    rings=[]
    for r,y in [(1.5,0),(1.26,.85),(.72,1.6)]:
        rings.append([(r*math.cos(math.tau*i/8),y,r*math.sin(math.tau*i/8)) for i in range(8)])
    for j,ring in enumerate(rings):
        for i,a in enumerate(ring):
            cyl(a,ring[(i+1)%8],.045,(73,136,148))
            if j: cyl(a,rings[j-1][i],.045,(208,112,48))
            if j: cyl(a,rings[j-1][(i+1)%8],.035,(208,112,48))
    for a in rings[-1]: cyl(a,(0,2,0),.045,(73,136,148))
    return parts


def picnic():
    parts,box,cyl,ball=original()
    wood=(169,108,59); top=(206,146,80); metal=(70,91,82)
    for x in (-.85,.85):
        for z in (-.6,.6): cyl((x,0,z),(x,.75,z*.55),.075,metal)
    for z in (-.73,.73): box((0,.43,z),(2.5,.12,.38),wood)
    for z in (-.29,0,.29): box((0,.82,z),(2.5,.12,.26),top)
    return parts


def pavilion():
    parts,box,cyl,ball=original()
    box((0,.1,0),(3.7,.2,3.7),(163,151,123))
    for x in (-1.5,1.5):
        for z in (-1.5,1.5): box((x,1.25,z),(.18,2.4,.18),(154,94,47))
    for x in (-1.5,1.5): box((x,.65,0),(.3,.12,2.8),(188,119,60))
    # Hipped roof with a raised ridge and a contrasting eave.
    box((0,2.45,0),(4.1,.16,4.1),(130,75,39))
    verts=np.array([[-2.05,2.52,-2.05],[2.05,2.52,-2.05],[2.05,2.52,2.05],
                    [-2.05,2.52,2.05],[-.65,3.35,0],[.65,3.35,0]])
    faces=np.array([[0,1,5],[0,5,4],[1,2,5],[2,3,4],[2,4,5],[3,0,4]])
    parts.append((verts,faces,np.tile(np.array([174,78,43]),(len(faces),1))))
    return parts


def render(name,parts):
    allv=np.concatenate([p[0] for p in parts])
    center=np.array([(allv[:,0].min()+allv[:,0].max())/2,allv[:,1].min(),
                     (allv[:,2].min()+allv[:,2].max())/2])
    triangles=[]; colors=[]; depths=[]
    light=np.array([-.35,.88,.32]);light/=np.linalg.norm(light)
    for v,faces,cols in parts:
        v=v-center
        t=v[faces]
        normal=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
        normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-8)
        shade=.67+.33*np.maximum(0,normal@light)
        c=np.clip(cols*shade[:,None],0,255).astype(np.uint8)
        xy=np.stack((40*(t[:,:,0]-t[:,:,2]),20*(t[:,:,0]+t[:,:,2])-40*t[:,:,1]),axis=2)
        triangles.extend(xy);colors.extend(c);depths.extend(t.sum(axis=2))
    triangles=np.asarray(triangles);colors=np.asarray(colors);depths=np.asarray(depths)
    lo=np.floor(triangles.min(axis=(0,1))).astype(int)-5
    hi=np.ceil(triangles.max(axis=(0,1))).astype(int)+5
    w,h=hi-lo
    triangles-=lo
    pixels=np.zeros((h,w,4),dtype=np.uint8);zbuf=np.full((h,w),-np.inf)
    for tri,col,dep in zip(triangles,colors,depths):
        x0,y0=np.maximum(np.floor(tri.min(axis=0)).astype(int),0)
        x1,y1=np.minimum(np.ceil(tri.max(axis=0)).astype(int)+1,[w,h])
        if x0>=x1 or y0>=y1: continue
        a,b,c=tri
        den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(den)<1e-6: continue
        yy,xx=np.mgrid[y0:y1,x0:x1];xx=xx+.5;yy=yy+.5
        u=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den
        v=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den
        z=u*dep[0]+v*dep[1]+(1-u-v)*dep[2]
        mask=(u>=0)&(v>=0)&(u+v<=1)&(z>zbuf[y0:y1,x0:x1])
        zbuf[y0:y1,x0:x1][mask]=z[mask]
        pixels[y0:y1,x0:x1][mask]=[*col,255]
    image=Image.fromarray(pixels)
    image.save(OUT/('play_'+name+'.png'),optimize=True)
    ASSETS['play_'+name]=dict(src='assets/playground/sprites/play_'+name+'.png',width=int(w),height=int(h),
                             anchorX=int(-lo[0]),anchorY=int(-lo[1]),kind='point')


for name in ('slide','swing','seesaw'): render(name,imported(name))
for name,fn in [('sandbox',sandbox),('roundabout',roundabout),('climbing',climbing),
                ('picnic',picnic),('pavilion',pavilion)]: render(name,fn())
(ROOT/'config'/'playground-assets.json').write_text(json.dumps(ASSETS,indent=2)+'\n',encoding='utf8')
