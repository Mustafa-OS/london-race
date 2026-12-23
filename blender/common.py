"""Batch architectural details by finish in game coordinates, X east Y up Z south."""
from math import sin,cos,pi,tau,sqrt
from pathlib import Path
import bpy
from collections import defaultdict
from mathutils import Vector
OUT=Path.cwd()/'checks/out'
stone='bf874e'
face='dfad6a'
trim='f3c784'
bronze='6d4527'
shadow='553326'
slate='384050'
black='101820'
window='1f2831'
gold='e8a538'
glow='!ffb961'
lit='!ffebad'
green='!7bc591'
palette={}
groups=defaultdict(lambda:([],[]))
origin=(0,0,0,0)
lod=0

def at(x,y,z,angle=0):
    global origin
    origin=(x,y,z,angle)

def submit(points,faces,mat):
    vs,fs=groups[mat]
    n=len(vs)
    x,y,z,a=origin
    c,s=cos(a),sin(a)
    vs.extend((x+c*u-s*w,-z-s*u-c*w,y+v) for u,v,w in points)
    fs.extend(tuple(n+i for i in f) for f in faces)

def taper(x,y,z,w,h,d,top,depth,mat):
    points=[(x+i*a/2,b,z+j*c/2) for a,b,c in ((w,y,d),(top,y+h,depth)) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    submit(points,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],mat)
def box(x,y,z,w,h,d,mat):
    taper(x,y,z,w,h,d,w,d,mat)
def rod(a,b,r,mat,sides=8,end=None):
    a,b=Vector(a),Vector(b)
    if (a-b).length<.0001:return
    w=(b-a).normalized()
    u=w.orthogonal().normalized()
    v=w.cross(u)
    ring=[u*cos(tau*i/sides)+v*sin(tau*i/sides) for i in range(sides)]
    n=sides
    points=[p+l*axis for p,l in ((a,r),(b,r if end is None else end)) for axis in ring]
    faces=[tuple(reversed(range(n))),tuple(range(n,n+n))]
    for i in range(n):
        j=(i+1)%n
        faces.append((i,j,j+n,i+n))
    submit(points,faces,mat)
def pin(x,y,z,r,h,mat,n=8,end=None):
    rod((x,y,z),(x,y+h,z),r,mat,n,end)
def pinnacle(x,y,z,r,h):
    box(x,y,z,1.55*r,h*.38,r*1.55,face)
    box(x,y+h*.38,z,1.86*r,h*.06,r*1.86,trim)
    pin(x,y+h*.44,z,r,h*.52,stone,5,.03)
    pin(x,y+h*.96,z,r*.24,h*.04,gold,6,.01)
def export(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for col,(vs,fs) in groups.items():
        if not vs:continue
        mesh=bpy.data.meshes.new(col)
        mesh.from_pydata(vs,[],fs)
        mesh.update()
        obj=bpy.data.objects.new(col,mesh)
        bpy.context.collection.objects.link(obj)
        m=bpy.data.materials.new(col)
        m.use_nodes=True
        rgb=[(x/255)**2.2 for x in bytes.fromhex(col.lstrip('!'))]
        p=m.node_tree.nodes.get('Principled BSDF')
        p.inputs['Base Color'].default_value=(*rgb,1)
        p.inputs['Roughness'].default_value=.3 if col in [slate,gold,window] else .71
        p.inputs['Metallic'].default_value=.65 if col==gold else .08
        if col.startswith('!'):
            p.inputs['Emission Color'].default_value=(*rgb,1)
            p.inputs['Emission Strength'].default_value=2.2 if col==lit else 1.15
        mesh.materials.append(m)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',export_yup=True,export_animations=False,export_cameras=False)
    groups.clear()
