import math,json
from architecture import building
from steeples import lantern
from streetscape import drape
from paving import pave,bridge_height,overpasses
from mesh import Mesh,polys
from geography import ring,point,lines
import shapely as sh
import numpy as np

# The archways span public paths. Keep the stone piers solid at foot level
# instead of using the overhead footprint at street level.
GATES={
    49846234:[
        [[-2063.55,-152.35],[-2063.55,-156.25],[-2061.24,-156.25],[-2061.24,-159.5],[-2048.5,-159.5],[-2048.5,-156.25],[-2046.35,-156.25],[-2046.35,-152.35]],
        [[-2063.55,-145.05],[-2063.55,-140.83],[-2061.24,-140.83],[-2061.24,-137.55],[-2049.13,-137.55],[-2049.13,-140.1],[-2046.35,-140.1],[-2046.35,-145.05]]],
    371097838:[
        [[-2185.56,-216.44],[-2181.43,-217.95],[-2180.13,-214.38],[-2184.26,-212.88]],
        [[-2176.55,-219.74],[-2164.33,-224.19],[-2163.03,-220.62],[-2175.24,-216.17]],
        [[-2157.95,-226.53],[-2145.83,-230.95],[-2144.53,-227.38],[-2156.64,-222.96]],
        [[-2141.13,-232.66],[-2135.96,-234.55],[-2134.66,-230.98],[-2139.83,-229.09]]]}
# Retain these OSM footprints as collision only. The landmark models own
# the corresponding facades, domes and sculptures.
BESPOKE={108972690,2299947266,306684986,306685006,728756106,2255254634,
          2290349012,2290348996,2290348998,2290348948,2290348960,61468844,
          307323618,738490816,298346918,307323566,579321048,307323582,580812000,
          749890468,1109406404,1109406406,1109406408,1109406410}

masks=[]
def tower_bridge(x,z,half):
    u=.93156*(x-3173.07)+.36356*(z+615.04)
    s=-.36356*(x-3173.07)+.93156*(z+615.04)
    return abs(u)<half and -163<s<158

def tile(folder,x,z,ground,box,river,parks,towers,roads,waters,points,stores,index,places,names,props):
    folder.mkdir(exist_ok=True,parents=True)
    near,mid,far=meshes=[Mesh(x,z) for _ in range(3)]
    collision=dict(walls=[],roads=[],heights=[])
    # A regular 10 m grid shared with driving. Water cuts out the dry land.
    wet=box.intersection(river)
    pools=sh.union_all([g.intersection(box) for g,t,_ in waters if t.get('water') in ('lake','pond') and g.area>12000 and -3800<g.centroid.x<-600])
    land=box.difference(wet).difference(pools)
    grass=land.intersection(parks)
    for j in range(26):
        collision['heights'].extend(ground.knot(x+i*10,z+j*10) for i in range(26))
    height=ground.grid
    paths=pave(near,mid,box,roads,points,height,ground,river,parks)
    def apron_height(a,b):return height(a,b)+.075
    def surface(g,col):
        if g.is_empty:return
        # Clip to each terrain cell so no park triangles span carriageways.
        for m,step in ((near,10),(mid,25)):
            xs,zs=np.meshgrid(x+np.arange(0,250,step),z+np.arange(0,250,step))
            cells=sh.box(xs.ravel(),zs.ravel(),xs.ravel()+step,zs.ravel()+step)
            for piece in sh.intersection(cells,g):
                if piece.area>1e-6:m.polygon(piece,apron_height,col)
    surface(land.difference(grass).simplify(.15).difference(paths),0x524940)
    surface(grass.simplify(.15).difference(paths),0x233713)
    for lake,t,_ in waters:
        if t.get('water') in ('lake','pond') and lake.area>12000 and -3800<lake.centroid.x<-600:
            for line in lines(lake.boundary.intersection(box)):
                for a,b in zip(line.coords,list(line.coords)[1:]):
                    for m in (near,mid):
                        m.quad((a[0],0,a[1]),(b[0],0,b[1]),(b[0],height(*b)+.15,b[1]),(a[0],height(*a)+.15,a[1]),0x514130)
        elif t.get('water') in ('lake','pond'):
            for m in (near,mid):m.polygon(lake.intersection(box),lambda a,b:height(a,b)+.13,0x133439)
    if not wet.is_empty:
        for p in polys(wet):
            for a,b in zip(p.exterior.coords,list(p.exterior.coords)[1:]):
                if box.boundary.distance(sh.Point(a))<.01 and box.boundary.distance(sh.Point(b))<.01:continue
                for m in (near,mid):
                    m.quad((a[0],0,a[1]),(b[0],0,b[1]),(b[0],height(*b),b[1]),(a[0],height(*a),a[1]),0x413834)
    deck=bridge_height(roads,ground)
    for g,w,k,name,one,tags in roads:
        if not box.intersects(g.buffer(w/2)):continue
        bridge=k in (1,3)
        path=k in (2,3,-2)
        if name=='Westminster Bridge' and bridge and not path:w=18
        for line in lines(g.intersection(box.buffer(w*.6))):
            coords=list(line.segmentize(7).coords)
            for (a,b),(u,v) in zip(coords,coords[1:]):
                d=math.hypot(a-u,b-v)
                if d<.01:continue
                def y(s,t):
                    if bridge:return deck(s,t)
                    return height(s,t)+(.075 if path else .12)-(5 if k<0 else 0)
                h,j=y(a,b),y(u,v)
                if bridge:index['bridges'].append(round(h,2))
                collision['roads'].append([*point((a,b,u,v)),round(w/2,2),k,round(h,2),round(j,2)])
    collision['props']=drape(props,near,ground,places)
    overpasses(near,mid,box,roads,ground,deck,river)
    def spatial(rows):return rows,sh.STRtree([r[0] for r in rows])
    neighbours=spatial(towers)
    drives=spatial([r for r in roads if r[2]==0])
    shops=spatial(stores)
    for p,i,base,low,h,t in towers:
        if not p.intersects(box):continue
        if river.contains(p.centroid) and not tower_bridge(p.centroid.x,p.centroid.y,19):continue
        cx,cz=p.centroid.coords[0]
        if tower_bridge(cx,cz,19):continue
        if i in GATES:
            collision['walls'].extend(GATES[i])
            continue
        if low<2.6:collision['walls'].append(ring(p))
        if i in BESPOKE or -312<cx<-292 and 57<cz<158:continue
        if not box.covers(p.centroid):continue
        # Retain physical walls for bespoke architecture. Mask areas agreed against OSM.
        if -500<cx<-340 and 120<cz<175 or -432<cx<-398 and 174<=cz<192:continue
        if -1555<cx<-1390 and -80<cz<80 or -498<cx<-465 and -786<cz<-753:continue
        if 2970<cx<3225 and -1010<cz<-786:continue
        if i in (2290348988,2290348990,2290348994,2290348966,2290348992):continue
        if 1332249650<=i<=1332249664 or i in (1332253900,1330343378,1330343380,62221474):continue
        if any(sh.contains_xy(g,cx,cz) for g in masks):continue
        if -294<cx<-155 and 17<cz<298 or -239<cx<-218 and -1<cz<18:continue
        if 74<cx<134 and -368<cz<-221:continue
        if -293<cx<-208 and -90<cz<-29:continue
        if i in (3579933,1433652200) or 108<cx<230 and -218<cz<-40:continue
        if ('roof:shape' in t and t.get('building:part') and
            ground.churches.query(p.centroid,predicate='within').size and lantern(meshes,p,base,low,h,t)):continue
        building(meshes,p,base,low,h,t,ground,neighbours,drives,shops,river,names)
    for face in near.faces:
        a,b,u,v,*rest=face
        if rest[10] and rest[14]>2.04 and len(ground.bays.query(
                sh.LineString([(a,b),(u,v)]),predicate='dwithin',distance=1.78)):
            face[18]=.8
        if not rest[8]:continue
        length=math.dist((a,b),(u,v))
        for n in range(math.ceil(length/7)):
            f=(n+.5)/math.ceil(length/7)
            places['shops'].append([*point((a+(u-a)*f+(v-b)/length,b+(v-b)*f-(u-a)/length)),'warm' if rest[8]>1 or rest[9]%4 else 'cool'])
    for mesh,name in zip(meshes,['near','mid','far']):mesh.write(folder/(name+'.glb'))
    (folder/'collision.bin').write_bytes(json.dumps(collision,separators=(',',':')).encode())
