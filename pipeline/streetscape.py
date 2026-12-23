"""Footway furniture and club vehicle parking, in ground-plan metres.
Use recorded features first. Infill only in residual pavement space.
"""
import math
from collections import Counter,defaultdict
import shapely as sh
import numpy as np
from paving import _frame,WELLS

KIND={'post_box':'postbox','telephone':'phonebox','waste_basket':'bin','bench':'bench','bicycle_rental':'dock',
      'bicycle_parking':'cycle','shelter':'shelter','recycling':'bin'}
DIM={'postbox':(.55,.55),'phonebox':(.96,.96),'stop':(.6,.2),'shelter':(3.8,1.42),
     'signal':(.5,.5),'bollard':(.22,.22),'bin':(.6,.6),'bench':(1.9,.7),'dock':(4.8,2.24),'dock2':(1.6,2.24),
     'railing':(2.5,.15),'planter':(1.55,.7),'cafe':(2.05,.83),'works':(2.1,.65),
     'scaffold':(4.95,1.5),'lamp':(.4,.4),'tree':(.93,.93),'cycle':(1.88,2.2),'shrub':(1.42,1.33)}
SIGNS=('twenty','thirty','oneway','noentry')
DIM.update({k:(.69,.22) for k in SIGNS})
CARS=('hatch','sport','electric','taxi')
DIM.update({k:(2.13,4.99) for k in CARS})

def index(rows):return sh.STRtree([r[0] for r in rows])

def excluded(x,z):
    return (-220<x<121 and abs(z+11.8-.019*(x+35))<16
       or 1544<x<1561 and -1253<z<-837
       or abs(.93156*(x-3173.07)+.36356*(z+615.04))<14 and -793<z<-459
       or -960<x<-930 and -1010<z<-980 or -512<x<-459 and -793<z<-746)

def bounds(x,z,angle,width,depth):
    a=math.cos(angle)*width*.5
    b=-math.sin(angle)*width*.5
    c=math.sin(angle)*depth*.5
    d=math.cos(angle)*depth*.5
    return sh.Polygon([(x-a-c,z-b-d),(x+a-c,z+b-d),(x+a+c,z+b+d),(x-a+c,z-b+d)])

def address(x,z):return math.floor(x/250),math.floor(z/250)

class Layout:
    def __init__(self,roads,towers,points,lines,area,river,parks,scenery=None):
        self.area=area
        self.scenery=scenery if scenery is not None else area
        self.parks=parks
        self.water=river
        self.roads=[row for row in roads if row[2]==0 and row[0].intersects(self.scenery)]
        self.ways=index(self.roads)
        self.buildings=sh.STRtree([p for p,i,y,l,h,t in towers if l<2.6])
        self.items=defaultdict(list)
        self.taken=defaultdict(list)
        self.count=Counter()
        self.candidates=defaultdict(list)
        self.signals=[]
        self.racks=[]
        self.missing=[]
        self.blockers=sh.STRtree([g for g,t,i in points if t.get('highway') in ('bus_stop','crossing','traffic_signals','stop','give_way')
            or t.get('railway')=='subway_entrance' or t.get('amenity') in ('bicycle_rental','taxi')])
        for p,t,i in points:
            if not self.scenery.contains(p):continue
            what=t.get('highway')
            k=KIND.get(t.get('amenity'))
            if t.get('natural')=='tree':k='tree'
            if what=='street_lamp':k='lamp'
            if what=='traffic_signals' or what=='crossing' and (t.get('crossing')=='traffic_signals' or t.get('crossing:signals')=='yes'):k='signal'
            if what=='bus_stop':k='stop'
            if t.get('barrier')=='bollard':k='bollard'
            if t.get('man_made') in ('planter','street_cabinet'):k='planter' if t['man_made']=='planter' else 'works'
            if t.get('amenity') in ('bar','cafe','restaurant','pub'):k='cafe'
            if k:self.candidates[k].append((p,t,i))
        deferred=[]
        for k in ['signal','stop','shelter','dock','tree','postbox','phonebox','lamp','bench',
                  'bollard','bin','planter','cycle','works','cafe']:
            for p,t,i in self.candidates[k]:
                old=self.count[k]
                self.from_source(k,p,t,i)
                if self.count[k]==old and k in ('tree','lamp','bench','bin'):
                    deferred.append((k,p))
        for g,t,i in lines:
            # Palace ornamental railings and pool walls are in the royal kit.
            if i==153405712 or 374945229<=i<=374945232:continue
            if t.get('barrier') not in ('fence','railing','guard_rail') or not area.intersects(g):continue
            for line in sh.get_parts(g):
                if line.length<1.7:continue
                road_id=self.ways.nearest(line)
                if road_id is None or line.distance(self.roads[road_id][0])>18:continue
                pts=list(line.simplify(.065).segmentize(2.56).coords)
                for (a,b),(u,v) in zip(pts,pts[1:]):
                    span=math.hypot(u-a,v-b)
                    if span<.21:continue
                    self.place('railing',.5*(a+u),.5*(b+v),math.atan2(b-v,u-a),span)
        self.enrich()
        self.street_signs()
        # A recorded fixture can clip a facade or another object even on
        # an open square. Restore it close to the surveyed point only after
        # the road, signs, bays and railings have reserved their footprints.
        self.recover(deferred)

    def recover(self,deferred):
        for k,p in deferred:
            j=self.ways.nearest(p)
            if j is None:continue
            g=self.roads[j][0]
            f=_frame(g,g.project(p))
            side=1 if (p.x-f.x)*f.dz-(p.y-f.z)*f.dx>=0 else -1
            angle=math.atan2(-side*f.dz,side*f.dx)
            radius={'tree':3.45,'lamp':6.1,'bench':2.52,'bin':2.1}[k]
            if self.same(k,p.x,p.y,radius):continue
            for r in (.83,1.59,2.28):
                placed=False
                for n in range(8):
                    turn=angle+n*math.pi/4
                    x,z=p.x+r*math.cos(turn),p.y-r*math.sin(turn)
                    q=sh.Point(x,z)
                    if self.same(k,x,z,radius) or self.blockers.query(q,predicate='dwithin',distance=4).size:continue
                    if WELLS.distance(q)<2:continue
                    if self.place(k,x,z,angle):
                        placed=True
                        break
                if placed:break

    def neighbours(self,x,z,r):
        for i in range(math.floor((x-r)/9),math.floor((x+r)/9)+1):
            for j in range(math.floor((z-r)/9),math.floor((z+r)/9)+1):
                yield from self.taken.get((i,j),())

    def same(self,k,x,z,r):
        return any(a==k and (b-x)**2+(c-z)**2<r*r for a,b,c,_ in self.neighbours(x,z,r))

    def place(self,k,x,z,angle,span=0,lane=None):
        x,z=round(x,2),round(z,2)
        if not sh.contains_xy(self.scenery if k in ('tree','lamp','planter','bench') else self.area,x,z) or excluded(x,z):return False
        w,d=DIM[k]
        if k=='railing':w=span
        shape=bounds(x,z,angle,w,d)
        if self.water.intersects(shape):return False
        if self.buildings.query(shape,predicate='dwithin',distance=.11 if k=='scaffold' else 1.24 if k=='tree' else .34).size:return False
        for name,b,c,q in self.neighbours(x,z,6.2):
            if k=='railing' and name=='railing':
                # Neighbouring panels meet at posts. Test the interior run,
                # leaving the end joints available even at a bend.
                if bounds(x,z,angle,w-.19,d-.04).intersects(q):return False
            elif shape.distance(q)<.22:return False
        for j in self.ways.query(shape,predicate='dwithin',distance=12.1):
            if j==lane:continue
            line,width,*_=self.roads[j]
            if shape.distance(line)<width*.5+.069:return False
        self.taken[math.floor(x/9),math.floor(z/9)].append((k,x,z,shape))
        if k in ('dock','dock2','cycle'):
            # The model origin is the front-wheel lock, not the centre of the bay.
            x-=.86*math.sin(angle)
            z-=.86*math.cos(angle)
        x,z=round(x,2),round(z,2)
        row=[k,x,0,z,round(angle,4),round(span,3)]
        self.items[address(x,z)].append(row)
        self.count[k]+=1
        return True

    def from_source(self,k,p,t,i):
        j=self.ways.nearest(p)
        if j is None:return
        g,width,_,name,one,tags=self.roads[j]
        s=g.project(p)
        f=_frame(g,s)
        side=1 if (p.x-f.x)*f.dz-(p.y-f.z)*f.dx>=0 else -1
        # +Z of each model points at the road. Traffic lights face oncoming traffic.
        angle=math.atan2(-side*f.dz,side*f.dx)
        if k=='signal':
            direction=t.get('traffic_signals:direction')
            for sign in ((-1,) if direction=='backward' else (1,) if direction=='forward' or one else (1,-1)):
                a=math.atan2(-f.dx*sign,-f.dz*sign)
                offset=0 if abs(f.dx)>abs(f.dz) else 20
                for shift in (0,-2.4,-4.3,-7.8,-11.5,3.2):
                    x,z=f.at(shift*sign,-sign*(width/2+.632))
                    if self.same('signal',x,z,4.1):break
                    if self.place('signal',x,z,a,offset):
                        self.signals.append([round(f.x,2),round(f.z,2),round(a,4),offset])
                        break
            return
        dist=p.distance(g)
        if k=='dock':
            # Use the actual reservation if the way leaves space, then try
            # both nearby verges. Narrow footways take a two-point terminal.
            for model in ('dock','dock2'):
                options=[(p.x,p.y,angle)]
                for shift in (0,1.3,-1.3,3,-3,5,-5,7,-7,9,-9):
                    for extra in (1.42,2.68,4.01):
                        options.append((*f.at(shift,-side*(width/2+extra)),angle))
                        if model=='dock2':
                            options.append((*f.at(shift,-side*(width/2+extra-.47)),angle+math.pi/2))
                options.sort(key=lambda q:(q[0]-p.x)**2+(q[1]-p.y)**2)
                for x,z,a in options:
                    if math.hypot(x-p.x,z-p.y)>12:break
                    if self.place(model,x,z,a):
                        self.racks.append([round(x,2),round(z,2),t.get('name','')])
                        return
            # Pedestrian courts and pedestrianised streets can sit well
            # away from a driveable way. Try low-profile paired locks around
            # the site, also allowing a position across a narrow road.
            for radius in (1.4,2.6,4.2,5.8,7.4,9.0,10.6,11.9):
                for j in range(24):
                    yaw=angle+math.pi*j/12
                    x,z=p.x+radius*math.sin(yaw),p.y+radius*math.cos(yaw)
                    for facing in (angle,angle+math.pi,angle+math.pi/2):
                        if self.place('dock2',x,z,facing):
                            self.racks.append([round(x,2),round(z,2),t.get('name','')])
                            return
            self.missing.append([round(p.x,2),round(p.y,2)])
            return
        if k in ('tree','bench','bollard','lamp','postbox','phonebox','bin','planter','works'):
            if self.place(k,p.x,p.y,angle):return
            if dist>width/2+2.21:return
        if k=='stop':
            for shift in [0,1.3,-1.3,2.8]:
                x,z=f.at(shift,-side*(width/2+.547))
                if self.place(k,x,z,angle+math.pi/2):
                    if t.get('shelter')!='no':
                        for move in (-2.66,2.66):
                            x,z=f.at(shift+move,-side*(width/2+1.653))
                            if self.place('shelter',x,z,angle):break
                    break
            return
        if k=='shelter' and self.same('shelter',p.x,p.y,7):return
        if k=='cycle' and self.same('cycle',p.x,p.y,15):return
        if k=='cafe' and (self.same('cafe',p.x,p.y,24) or dist>13):return
        if k in ('cycle','shelter') and dist>width/2+3.2 and self.place(k,p.x,p.y,angle):return
        extra=DIM[k][1]*.5+.41
        for shift in (0,-1.3,1.3,-3.,3.,-5.,5.):
            if k in ('tree','bollard') and abs(shift)>1.6:break
            x,z=f.at(shift,-side*(width/2+extra))
            if self.place(k,x,z,angle):return

    def street_signs(self):
        """Use signed mph and one-way tags. Locate poles only on spare kerb.
        A way split for material or lane changes is not a new junction.
        """
        for j,(line,w,_,name,one,t) in enumerate(self.roads):
            if not name or line.length<17 or t.get('junction') or t.get('highway') in ('track','service'):
                continue
            speed={'20 mph':'twenty','30 mph':'thirty'}.get(t.get('maxspeed'))
            only=one and t.get('oneway') in ('yes','true','1')
            if not (speed or only):continue
            def mount(kind,where,direction,spacing):
                f=_frame(line,where)
                yaw=math.atan2(-direction*f.dx,-direction*f.dz)
                for shift in (0,1.33,-1.33,2.66):
                    x,z=f.at(shift*direction,-direction*(w*.5+.68))
                    if any(self.same(k,x,z,spacing if k==kind else 5.) for k in SIGNS):return
                    if self.place(kind,x,z,yaw):return
            if only:
                for s,direction in ((0,1),(line.length,-1)):
                    p=line.interpolate(s)
                    f=_frame(line,s)
                    for k in self.ways.query(p,predicate='dwithin',distance=.25):
                        if j==k:continue
                        road=self.roads[k][0]
                        if road.length<2:continue
                        a=_frame(road,road.project(p))
                        if abs(a.dx*f.dx+a.dz*f.dz)<.88:
                            mount('oneway' if direction==1 else 'noentry',s+direction*6.8,direction,42)
                            break
            if speed and line.length>32:
                mount(speed,15,1,92)
                if not one and line.length>65:mount(speed,line.length-15,-1,38)

    def enrich(self):
        for j,(line,w,_,name,one,t) in enumerate(self.roads):
            cls=t.get('highway')
            if not name or cls in ('track','service') or line.length<9:continue
            seed=(round(line.coords[0][0]*21)+round(line.coords[-1][1]*31))%65521
            arterial=cls in ('trunk','primary','secondary')
            canpark=not arterial and w>=5.55 and not any(key.startswith(('cycleway','busway')) for key in t)
            n=max(1,round(line.length/14))
            for i in range(n):
                s=(i+.5)*line.length/n
                f=_frame(line,s)
                sign=1 if (seed+i)%2 else -1
                score=(seed+i*19)%127
                dx,dz=f.dx,f.dz
                angle=math.atan2(-sign*dz,sign*dx)
                def kerb(delta,offset):return f.at(delta,-sign*(w/2+offset))
                x,z=kerb(0,.62)
                if not self.same('lamp',x,z,24 if not arterial else 19):
                    for delta in (0,3.6,-3.6):
                        a,b=kerb(delta,.577)
                        if self.place('lamp',a,b,angle):break
                if self.blockers.query(sh.Point(x,z),predicate='dwithin',distance=5).size:continue
                if score%13==1:self.place('bin',*kerb(-1.016,.622),angle)
                if score%8==0 or name in ('Jermyn Street','Regent Street') and score%3==1:
                    self.place('planter',*kerb(3.7,.804),angle)
                if score%19==0 and not arterial:self.place('works',*kerb(2.13,.826),angle)
                if score%23==2 and not arterial:
                    for move in (-3.9,-2.61,-1.32):self.place('bollard',*kerb(move,.46),angle)
                if score%17==7 and not self.same('bench',x,z,40):
                    self.place('bench',*kerb(-2.711,1.89),angle)
                if score%29==5 and not arterial:
                    x,z=kerb(.936,2.516)
                    if self.buildings.query(sh.Point(x,z),predicate='dwithin',distance=2).size:self.place('scaffold',x,z,angle,4.95)
                if score%7==3 and self.parks.distance(sh.Point(x,z))<4:
                    self.place('shrub',*kerb(-3.2,4.12),angle)
                if canpark and (score%4 in (1,3) or 'parking:lane:left' in t or 'parking:lane:right' in t):
                    # Reserve a whole 5 m parallel bay clear of traffic controls.
                    x,z=f.at(0,-sign*(w/2-1.185))
                    if any(self.same(mode,x,z,8.4) for mode in CARS):continue
                    if self.blockers.query(sh.Point(x,z),predicate='dwithin',distance=8.6).size:continue
                    facing=1 if one else sign
                    a=math.atan2(-facing*dx,-facing*dz)
                    box=bounds(x,z,a,2.039,4.94)
                    if any(line.distance(sh.Point(q))>w/2-.051 for q in box.exterior.coords):continue
                    self.place(CARS[(seed//7+3*i)%4],x,z,a,0,lane=j)


def drape(rows,mesh,ground,places):
    """Use the exact triangle under each prop, including dropped kerbs."""
    if not rows:return []
    points=np.asarray(mesh.v,dtype=np.float32).astype(float)+[mesh.x,0,mesh.z]
    tri=points[np.array(mesh.i).reshape(-1,3)]
    valid=np.all(np.isfinite(tri),axis=(1,2))
    tri=tri[valid]
    a,b,c=tri[:,0],tri[:,1],tri[:,2]
    u=b-a;v=c-a
    den=u[:,0]*v[:,2]-u[:,2]*v[:,0]
    # Use the same walkable triangle rejection as underfoot(), including
    # triangles with little area in plan near railings and retaining walls.
    hit=(abs(den)>1e-10) & (np.abs(u[:,1]*v[:,2]-u[:,2]*v[:,1])<=1.27*abs(den)) & (np.abs(u[:,0]*v[:,1]-u[:,1]*v[:,0])<=1.27*abs(den))
    west=np.min(tri[:,:,0],axis=1)
    east=np.max(tri[:,:,0],axis=1)
    north=np.min(tri[:,:,2],axis=1)
    south=np.max(tri[:,:,2],axis=1)
    def at(x,z,required=False):
        base=ground.grid(x,z)
        nearest=float('inf')
        found=None
        candidates=np.flatnonzero(hit&(west<=x)&(x<=east)&(north<=z)&(z<=south))
        for j in candidates:
            dx,dz=x-a[j,0],z-a[j,2]
            s=(dx*v[j,2]-dz*v[j,0])/den[j]
            t=(dz*u[j,0]-dx*u[j,2])/den[j]
            if min(s,t,1-s-t)<-2e-6:continue
            height=a[j,1]+s*u[j,1]+t*v[j,1]
            delta=abs(base+.13-height)
            if delta<nearest:
                nearest=delta
                found=float(height)
        if found is not None and nearest<2.2:return found
        return None if required else base
    props=[]
    for row in rows:
        k,x,_,z,angle,span=row
        y=at(x,z,True)
        if y is None:continue
        if k=='tree':
            places['trees'].append([x,z,round(y,3)])
        elif k=='lamp':
            places['lamps'].append([x,z,'',round(y,3)])
        elif k=='railing':
            # The station model follows the mapped stair enclosure and
            # provides its own rails. Suppress the duplicate panels.
            if WELLS.distance(sh.Point(x,z))<.57:continue
            dx,dz=math.cos(angle)*span*.5,-math.sin(angle)*span*.5
            # Store a rise over run, shearing only the panel rails. Upright
            # pickets meet the adjacent panel even on a graded street.
            def post(px,pz):
                if address(px,pz)==address(x,z):return at(px,pz)
                return y+ground.grid(px,pz)-ground.grid(x,z)
            start,end=post(x-dx,z-dz),post(x+dx,z+dz)
            if abs(end-start)>.45:continue
            if abs(.5*(end+start)-y)>.048:
                # Follow a kerb roll rather than bridging the lower centre
                # of the panel with a straight line. Leave steep gaps open.
                for direction,lo,hi in ((-1,start,y),(1,y,end)):
                    px,pz=x+dx*.5*direction,z+dz*.5*direction
                    if address(px,pz)!=address(x,z) or abs(hi-lo)>.29:continue
                    mid=at(px,pz,True)
                    if mid is None or abs((lo+hi)*.5-mid)>.048:continue
                    props.append([k,round(px,4),round((lo+hi)*.5,3),round(pz,4),angle,round(span*.5,4),round(hi-lo,3)])
                continue
            row[2]=round((start+end)*.5,3)
            props.append(row+[round(end-start,3)])
        elif k in ('dock','dock2'):
            # Keep the wheel locks plumb. On sloped paving follow the grade
            # with independent short plinths instead of losing the entire dock.
            dx,dz=math.cos(angle),-math.sin(angle)
            levels=[at(x+dx*s,z+dz*s) for s in (-2,0,2)]
            if k=='dock' and max(levels)-min(levels)<.078:
                row[2]=round(y,3)
                props.append(row)
            else:
                for s in ((-1.6,0,1.6) if k=='dock' else (0,)):
                    px,pz=round(x+s*dx,2),round(z+s*dz,2)
                    # Keep props with the tile that owns their origin.
                    if address(px,pz)!=address(x,z):continue
                    props.append(['dock2' if s==0 else 'extension',px,round(at(px,pz),3),pz,angle,0])
        else:
            if k in ('bench','phonebox','shelter','scaffold','cycle','cafe','planter','works') or k in CARS:
                w,d=DIM[k]
                if k=='cycle':d=.38
                samples=[at(a,b) for a,b in list(bounds(x,z,angle,w*.873,d*.82).exterior.coords)[:-1]]
                if max(samples)-min(samples)>(.28 if k in CARS else .167):continue
                if k not in CARS:
                    if min(samples)<y-.126:continue
                    y=min(y,min(samples)+.04)
            row[2]=round(y,3)
            props.append(row)
    return props
