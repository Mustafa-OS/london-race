from functools import lru_cache
from collections import defaultdict
from coords import to_local
from heights import metres
import shapely as sh
import numpy as np
import math

TARGETS={'Big Ben':(-.12457,51.5007),'Parliament':(-.1245,51.4995),'Westminster Bridge':(-.1218,51.5009),
'Westminster Abbey':(-.12735,51.49928),'London Eye':(-.11967,51.5033),'Buckingham Palace':(-.14189,51.501),
'Trafalgar Square':(-.12807,51.50804),'Piccadilly Circus':(-.13425,51.51),"St Paul's":(-.09835,51.51385),
'Tate Modern':(-.09945,51.50765),'Millennium Bridge':(-.09853,51.50953),'The Shard':(-.0865,51.5045),
'Tower of London':(-.0761,51.5081),'Tower Bridge':(-.07537,51.50552),'Hyde Park':(-.1562,51.5054),
"St James's Park":(-.133,51.5032),'Hyde Park Corner':(-.15275,51.5028)}
WIDTH={'trunk':11,'primary':10,'secondary':9,'tertiary':8,'unclassified':6,'living_street':5,'residential':6,'service':4,'pedestrian':5,'cycleway':2.4,'footway':2,'path':2,'bridleway':2.5,'track':3}
def point(v):
    return tuple(round(float(x),2) for x in v)
def ring(g):
    return [point(p) for p in g.exterior.coords[:-1]]
def lines(g):
    if g.is_empty:return
    if g.geom_type=='LineString':yield g
    elif hasattr(g,'geoms'):
        for part in g.geoms:yield from lines(part)
def graph(roads):
    adj=defaultdict(set)
    segments=[]
    names={}
    classes={}
    for g,w,kind,name,one,*tags in roads:
        if kind not in (0,1,-1):continue
        coords=list(map(point,g.coords))
        for a,b in zip(coords,coords[1:]):
            if a==b:continue
            adj[a].add(b)
            adj[b].add(a)
            t=tags[0] if tags else {}
            label=names.setdefault(name,len(names))
            cat=classes.setdefault(t.get('highway',''),len(classes))
            speed=t.get('maxspeed','0').split(' ')[0]
            segments.append((a,b,round(w,2),kind,one,label,cat,int(metres(t.get('lanes'))),int(speed) if speed.isdigit() else 0))
    todo=[max(adj,key=lambda k:len(adj[k]))]
    idx={}
    while todo:
        p=todo.pop()
        if p in idx:continue
        idx[p]=len(idx)
        todo.extend(sorted(adj[p]))
    return dict(nodes=list(idx),names=list(names),classes=list(classes),edges=[[idx[a],idx[b],*data] for a,b,*data in segments if a in idx])
def road(t,g):
    key=t.get('highway','').removesuffix('_link')
    if key not in WIDTH or t.get('access')=='private':return
    path=key in ('footway','path','pedestrian','bridleway','cycleway')
    kind=int(t.get('bridge','no')!='no')+2*path
    if t.get('tunnel')=='yes':kind=-1 if not path else -2
    one=int(t.get('oneway') in ('yes','1','true','-1') or t.get('junction')=='roundabout')
    lanes=metres(t.get('lanes')) or (metres(t.get('lanes:forward'))+metres(t.get('lanes:backward')))
    width=metres(t.get('width')) or metres(t.get('est_width'))
    if not width:
        if not path and one:
            single={'service':3.35,'tertiary':4.9,'secondary':4.9,'primary':4.5,'trunk':4.5}.get(key,4.6)
            width=lanes*3.05+.25 if lanes>=2 else single if lanes or key in ('service','tertiary','residential','unclassified') else min(WIDTH[key],6.35)
        elif not path and lanes:
            width=lanes*3.05+.45 if lanes>=2 else min(WIDTH[key],4.8)
        else:width=WIDTH[key]
    return g,min(24,max(1.0 if path else 2.4,width)),kind,t.get('name',''),one,t
def fit_widths(roads,towers):
    """A road without a recorded width still needs to fit between buildings.
    Ignore a single corner or step that comes closer than the street front.
    Retain mapped widths, number of lanes and arterial geometry.
    """
    outlines=sh.STRtree([g for g,i,y,low,h,t in towers if low<2.6 and g.area>6])
    for g,w,k,name,one,t in roads:
        if k==0 and t.get('highway') in ('service','unclassified','residential','living_street') and not (metres(t.get('width')) or metres(t.get('est_width'))) and g.length>6 and len(outlines.geometries):
            posts=sh.line_interpolate_point(g,np.linspace(.04,.96,max(6,math.ceil(g.length/4))),normalized=True)
            reach=sh.distance(posts,outlines.geometries[outlines.nearest(posts)])
            close=np.partition(reach,len(reach)//4)[len(reach)//4]
            lanes=metres(t.get('lanes')) or (metres(t.get('lanes:forward'))+metres(t.get('lanes:backward')))
            minimum=2.86 if lanes==1 or one or w<4.6 else max(4.58,lanes*2.37)
            w=min(w,max(minimum,round(2*(close-1.224),2)))
        yield (g,w,k,name,one,t)

def targets():
    return {k:point(to_local(*v)) for k,v in TARGETS.items()}

class Ground:
    def __init__(self):
        self.cache={}
    def raster(self,x,z,mode):
        import rasterio
        e,n=math.floor((x+530500)/1000)*1000,math.floor((179650-z)/1000)*1000
        key=mode,e,n
        if key not in self.cache:
            if not(525000<=e<540000 and 177000<=n<187000):return None,0,0
            with rasterio.open(f'data/raw/{mode}/{e}_{n}.tif') as r:
                data=r.read(1).astype('float32')
                data[(data<-10)|(data>400)]=np.nan
                self.cache[key]=data
        return self.cache[key],int(x+530500-e),min(999,int(n+1000-179650+z))
    def sample(self,x,z,mode='dtm'):
        a,i,j=self.raster(x,z,mode)
        if a is None or not math.isfinite(a[j,i]):return 4.
        return float(a[j,i])
    @lru_cache(maxsize=320000)
    def knot(self,x,z):
        # Trim extremes in the DTM around viaducts and retained cuttings.
        values=sorted(self.sample(x+a,z+b) for a in (-3,0,3) for b in (-3,0,3))
        y=sum(values[2:7])/5
        if -170<x<105 and abs(z+11.8-.019*(x+35))<15:y=min(y,7.7)
        return round(y,2)
    def grid(self,x,z):
        a=10*math.floor(x/10)
        b=10*math.floor(z/10)
        u,v=(x-a)/10,(z-b)/10
        return (self.knot(a,b)*(1-u)+self.knot(a+10,b)*u)*(1-v)+(self.knot(a,b+10)*(1-u)+self.knot(a+10,b+10)*u)*v
    def difference(self,g):
        x,z,u,v=g.bounds
        step=max(1,int(math.sqrt(max(0,(u-x)*(v-z)))/40))
        xx,zz=np.meshgrid(np.arange(math.floor(x)+.5,u+1,step),np.arange(math.floor(z)+.5,v+1,step))
        mask=sh.contains_xy(g,xx,zz)
        xx,zz=xx[mask],zz[mask]
        e,n=(xx+530500).astype(int)//1000,(179650-zz).astype(int)//1000
        values=[]
        for code in np.unique(e*1000+n):
            m=e*1000+n==code
            a,b=xx[m],zz[m]
            dtm,i,j=self.raster(a[0],b[0],'dtm')
            if dtm is None:continue
            dsm,_,_=self.raster(a[0],b[0],'dsm')
            i,j=(a+530500).astype(int)%1000,999-(179650-b).astype(int)%1000
            values.extend(dsm[j,i]-dtm[j,i])
        return values
    def deck(self,x,z):
        if -165<x<95 and abs(z+11.8-.019*(x+35))<15:return 10.59-.000114*(x+40)**2
        y=self.sample(x,z,'dsm')
        return y if 3<y<22 else max(5,self.sample(x,z)+1)
