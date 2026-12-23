"""Small indexed surface builder for curved vehicle panels in metres, Y up.
Uses the same Python source in Blender or the offline map environment.
Keep node transforms and material names available to the chassis simulation.
"""
from math import sqrt, sin, cos, pi, tau
from pathlib import Path
import json
import struct
from collections import defaultdict
import numpy as np

BASE=Path(__file__).resolve().parents[1]/'checks'/'out'

def rgb(col):
    return tuple(((v/255+.055)/1.055)**2.4 if v>10 else v/3294.6 for v in bytes.fromhex(col))

def unit(v):
    return v/np.maximum(1e-10,np.linalg.norm(v,axis=-1,keepdims=True))

def blend(a,b,t):
    return a+(b-a)*t

def shift(p,x=0,y=0,z=0):
    return p[0]+x,p[1]+y,p[2]+z

def rounded(u,v,r=.12):
    # Unit rectangle with genuine tangent corners. Keep the broad centre flat.
    x=max(0,abs(u)-(1-r))
    y=max(0,abs(v)-(1-r))
    k=1-min(1,r/max(1.e-7,sqrt(x*x+y*y)))
    return u-k*x*(1 if u>0 else -1),v-k*y*(1 if v>0 else -1)

def lathe(x,y,z,profile,axis='x',sides=32):
    def ring(i,a):
        t,r=profile[i]
        u,v=r*cos(a),r*sin(a)
        return (x+t,y+u,z+v) if axis=='x' else (x+u,y+t,z-v) if axis=='y' else (x+u,y+v,z+t)
    return [[ring(i,j*tau/sides) for j in range(sides+1)] for i in range(len(profile))]

def objmat(name,tint):
    paint=name=='Paint'
    metal=name in ('Chrome','Rim')
    glass=name=='Glass'
    col=rgb(tint) if paint else (1,1,1)
    if glass:col=(.107,.165,.201)
    m={'name':name,'pbrMetallicRoughness':{
        'baseColorFactor':[*col,.368 if glass else 1],
        'roughnessFactor':.168 if paint else .081 if glass else .235 if metal else .79 if name in ('Rubber','Cabin') else .38,
        'metallicFactor':.55 if paint else .915 if metal else .22 if glass else .075},
        'doubleSided':True}
    if name in ('Tail','Beam','Amber'):
        m['emissiveFactor']={'Tail':[1,.006,.001],'Beam':[1,.904,.743],'Amber':[1,.392,.032]}[name]
    if glass:m['alphaMode']='BLEND'
    return m

class Build:
    def __init__(self,low=False):
        self.data=defaultdict(list)
        self.low=low
    def grid(self,rows,mat='Paint',col='ffffff',normal=None,factor=1):
        if self.low and mat=='Cabin':return
        xyz=np.asarray(rows,dtype='f4')
        m,n=xyz.shape[:2]
        if m<2 or n<2:return
        i=np.arange(m*n).reshape(m,n)[:-1,:-1].ravel()
        tri=np.stack((i,i+1,i+n+1,i,i+n+1,i+n),axis=1).reshape(-1,3)
        pos=xyz.reshape(-1,3)
        a,b,c=pos[tri.T]
        ns=np.cross(b-a,c-a)
        if normal is not None and np.dot(ns.sum(axis=0),normal)<0 or factor<0:
            tri=tri[:,::-1]
            ns*=-1
        nn=np.zeros_like(pos)
        for k in range(3):np.add.at(nn,tri[:,k],ns)
        nn=unit(nn).reshape(m,n,3)
        if np.allclose(xyz[:,0],xyz[:,-1],atol=1e-5):
            nn[:,0]=nn[:,-1]=unit(nn[:,0]+nn[:,-1])
        if np.allclose(xyz[0],xyz[-1],atol=1e-5):
            nn[0]=nn[-1]=unit(nn[0]+nn[-1])
        nn=nn.reshape(-1,3)
        nn[np.linalg.norm(nn,axis=1)<.1]=normal or (0,1,0)
        self.data[mat].append((pos,nn,np.tile(rgb(col),(len(pos),1)),tri))
    def pipe(self,points,r,mat='Trim',col='151d24',n=6):
        line=np.array(points,dtype='f4')
        if self.low:
            n=4
            if r<.006:return
        axis=unit(np.gradient(line,axis=0))
        seed=np.eye(3,dtype='f4')[np.argmin(np.abs(axis).max(axis=0))]
        u=unit(np.cross(axis,seed))
        v=np.cross(axis,u)
        a=np.linspace(0,tau,n+1)[None,:,None]
        rings=np.cos(a)*u[:,None]+np.sin(a)*v[:,None]
        samples=line[:,None]+r*rings
        if r>.012 and np.linalg.norm(line[0]-line[-1])>r*.24:
            # Join the moulding to a rolled cap instead of leaving an open tube.
            caps=[]
            for end,sign in ((0,-1),(-1,1)):
                rows=[line[end]+r*(size*rings[end]+sign*depth*axis[end]) for size,depth in ((.71,.42),(.001,.58))]
                caps.append(rows)
            samples=np.concatenate((caps[0][::-1],samples,caps[1]))
        self.grid(samples,mat,col)
    def block(self,centre,size,mat='Trim',col='171a22',r=.02,rotate=0,axis=0):
        extent=np.array(size)*.5
        r=min(r,extent.min()*.955)
        rot=np.eye(3)
        c,s=cos(rotate),sin(rotate)
        u,v=(axis+1)%3,(axis+2)%3
        rot[u,u]=rot[v,v]=c
        rot[u,v]=-s
        rot[v,u]=s
        for a in range(3):
            b,d=(a+1)%3,(a+2)%3
            def samples(i):
                x=extent[i]
                if self.low or r<.003:return [-x,x]
                return [-x,-x+r,x-r,x]
            for side in [-1,1]:
                h,k=samples(b),samples(d)
                raw=np.empty((len(k),len(h),3))
                raw[:,:,a]=extent[a]*side
                raw[:,:,b],raw[:,:,d]=np.meshgrid(h,k)
                if not self.low and r>.002:
                    edge=np.clip(raw,-extent+r,extent-r)
                    raw=edge+r*unit(raw-edge)
                self.grid(raw@rot.T+centre,mat,col,factor=side)
    def primitives(self):
        for mat,groups in self.data.items():
            xyz,norm,col,tri=map(list,zip(*groups))
            base=0
            for i,p in enumerate(xyz):
                tri[i]=tri[i]+base
                base+=len(p)
            yield mat,np.vstack(xyz),np.vstack(norm),np.vstack(col),np.vstack(tri)

class Export:
    def __init__(self,tint):
        self.blob=bytearray()
        self.tint=tint
        self.names={}
        self.doc={'asset':{'version':'2.0','generator':'London Race coachworks'},'scene':0,'scenes':[{'nodes':[]}],
            'meshes':[],'nodes':[],'materials':[],'bufferViews':[],'accessors':[]}
    def accessor(self,v,kind='VEC3'):
        a=self.doc['accessors']
        view=self.doc['bufferViews']
        ctype=5126 if kind=='VEC3' else 5125
        v=np.ascontiguousarray(v,dtype='<f4' if kind=='VEC3' else '<u4')
        view.append({'buffer':0,'byteOffset':len(self.blob),'byteLength':v.nbytes})
        self.blob.extend(v.tobytes())
        a.append({'bufferView':len(view)-1,'componentType':ctype,'count':len(v),'type':kind,
            'max':np.atleast_1d(v.max(axis=0)).tolist(),'min':np.atleast_1d(v.min(axis=0)).tolist()})
        return len(a)-1
    def mesh(self,name,build):
        primitives=[]
        for mat,xyz,norm,rgb,tri in build.primitives():
            if mat not in self.names:
                self.names[mat]=len(self.doc['materials'])
                self.doc['materials'].append(objmat(mat,self.tint))
            primitives.append({'attributes':{'POSITION':self.accessor(xyz),'NORMAL':self.accessor(norm),'COLOR_0':self.accessor(rgb)},
                'indices':self.accessor(tri.reshape(-1),'SCALAR'),'material':self.names[mat]})
        self.doc['meshes'].append({'name':name,'primitives':primitives})
        return len(self.doc['meshes'])-1
    def node(self,mesh,name,**props):
        self.doc['scenes'][0]['nodes'].append(len(self.doc['nodes']))
        if 'Tyre' in name:
            # Meshopt recentres quantised geometry. Preserve an unscaled steering
            # pivot at the centre of the contact patch, independent of rim offset.
            self.doc['nodes'].append({'name':name,'children':[len(self.doc['nodes'])+1],**props})
            self.doc['nodes'].append({'name':name+'Mesh','mesh':mesh})
        else:
            self.doc['nodes'].append({'name':name,'mesh':mesh,**props})
    def save(self,name):
        self.doc['buffers']=[{'byteLength':len(self.blob)}]
        js=json.dumps(self.doc,separators=(',',':'),allow_nan=False).encode('ascii')
        js+=b' '*((-len(js))%4)
        head=struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(self.blob),len(js),b'JSON')
        out=BASE/(name+'.glb')
        out.write_bytes(head+js+struct.pack('<I4s',len(self.blob),b'BIN\x00')+self.blob)
        print(name, sum(a['count']//3 for a in self.doc['accessors'] if a['type']=='SCALAR'),'unique triangles')
