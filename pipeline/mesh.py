"""Tile-relative, indexed geometry. RGB values are linear in the binary."""
import json, struct
import numpy as np
from mapbox_earcut import triangulate_float64
import shapely as sh

def polys(g):
    if g.is_empty:return
    if g.geom_type=='Polygon':yield sh.orient_polygons(g)
    elif hasattr(g,'geoms'):
        for part in g.geoms:yield from polys(part)

class Mesh:
    def __init__(self,x,z):
        self.x=x
        self.z=z
        self.v=[]
        self.c=[]
        self.i=[]
        self.faces=[]
        self.guards=[]

    def vert(self,x,y,z,col):
        self.v.append((x-self.x,y,z-self.z))
        self.c.append(((col>>16)&255,(col>>8)&255,col&255,col>>24 or 255))
        return len(self.v)-1

    def quad(self,a,b,c,d,col):
        k=self.vert(*a,col)
        for p in (b,c,d):self.vert(*p,col)
        self.i.extend((k,k+1,k+2,k,k+2,k+3))

    def polygon(self,g,top,col,base=None,wall=0):
        for p in polys(g):
            coords=[]
            rings=[]
            for r in [p.exterior,*p.interiors]:
                line=list(r.coords)
                coords.extend(line[:-1])
                rings.append(len(coords))
                if base is not None:
                    for (x,z),(u,v) in zip(line,line[1:]):
                        self.quad((x,base,z),(x,top,z),(u,top,v),(u,base,v),wall)
            k=len(self.v)
            for x,z in coords:self.vert(x,top(x,z) if callable(top) else top,z,col)
            self.i.extend((triangulate_float64(np.array(coords),np.array(rings,'uint32'))[::-1]+k).tolist())

    def write(self,file):
        if not self.v:self.quad((0,-40,0),(1,-40,0),(1,-40,1),(0,-40,1),0)
        v=np.array(self.v,'<f4')
        buffers=[v.tobytes(),np.array(self.c,'uint8').tobytes(),np.array(self.i,'<u4').tobytes()]
        blob=b''.join(buffers)
        doc=dict(asset={'version':'2.0'},scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0)],
          meshes=[dict(primitives=[dict(attributes=dict(POSITION=0,COLOR_0=1),indices=2)])],
          buffers=[dict(byteLength=len(blob))],
          bufferViews=[dict(buffer=0,byteOffset=sum(map(len,buffers[:i])),byteLength=len(b)) for i,b in enumerate(buffers)],
          accessors=[dict(bufferView=0,count=len(v),componentType=5126,type='VEC3',min=v.min(0).tolist(),max=v.max(0).tolist()),
            dict(bufferView=1,count=len(v),componentType=5121,type='VEC4',normalized=True),
            dict(bufferView=2,count=len(self.i),componentType=5125,type='SCALAR')])
        if self.faces:doc['extras']={'facades':self.faces,'origin':[self.x,self.z]}
        if self.guards:doc.setdefault('extras',{})['guards']=[round(v,4) for v in self.guards]
        j=json.dumps(doc,separators=(',',':')).encode()
        j+=b' '*(-len(j)%4)
        file.write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(blob)+len(j)+28,len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
