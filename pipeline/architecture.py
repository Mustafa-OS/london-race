"""Derive architectural massing and street fronts in metres from OSM and EA surface data."""
import math
import re
import numpy as np
import shapely as sh
from shapely.ops import split
from heights import metres
from mesh import polys
from extract import HOSPITALITY

STUCCO,GEORGIAN,MANSION,PORTLAND,VICTORIAN,GLASS,CONCRETE,WAREHOUSE=range(8)
# wall finish, linear RGB tint, architectural dressings
KITS=[(6,0xe8ddca,0xf6efe5),(0,0x594e45,0xd2bda2),(1,0x5f5153,0xcfb590),
      (3,0xc3b6a6,0xe3d4bc),(2,0x88674e,0xd4bf9d),(22,0x263749,0x475462),
      (7,0x887f74,0x767878),(0,0x624032,0x8b7056)]
FRONTS=('Regent Street','Jermyn Street','Piccadilly','Pall Mall','Bond Street','Oxford Street','The Strand','Strand','St James’s Street')
BRICK={'brick','bricks','brickwork','london_stock_brick'}
LIGHT={'plaster','stucco','whitewash','render','rendering'}
STONE={'limestone','stone','sandstone','portland_stone','marble'}
HUES={'white':'e0ded4','beige':'cebfa3','brown':'7c5845','red':'984e39','grey':'848987','gray':'848987','yellow':'c7a573','black':'373635','cream':'e9dec5'}
def rgb(text):
    s=HUES.get(text,text or '').strip('#')
    if not re.fullmatch('[a-fA-F0-9]{6}',s):return
    return tuple(round(((int(s[i:i+2],16)/255+.055)/1.055)**2.4*255) for i in (0,2,4))

def colour(layer,base,tags,roof=False):
    name='roof:' if roof else 'building:'
    tint=rgb(tags.get(name+'colour') or tags.get(name+'color'))
    if not tint:return ((layer or 0xfe)<<24)|base
    values=[]
    for i,v in enumerate(tint):
        target=base>>(16-i*8)&255
        values.append(min(255,int(v*.76+target*.24)))
    return ((layer or 0xfe)<<24)|values[0]<<16|values[1]<<8|values[2]

def kit(t,x,z,area,height,river,street):
    material=t.get('building:material',t.get('facade:material','')).lower()
    tone=t.get('building:colour',t.get('building:color'))
    kind=t.get('building')
    year=re.search(r'(1[6-9]\d\d|20\d\d)',t.get('start_date',''))
    period=int(year[0]) if year else 0
    style=t.get('building:architecture',t.get('architecture','')).lower()
    historic=bool('heritage' in t or 'historic' in t or 0<period<1915)
    if material in ('glass','mirrored_glass','glass_panels','glass_curtain_wall'):return GLASS
    if kind in ('warehouse','industrial','factory') or (river and material in BRICK and area>490 and x>350):return WAREHOUSE
    if t.get('amenity') in ('pub','bar') or (t.get('shop') and area<220 and material not in STONE):return VICTORIAN
    if material in LIGHT or (tone in ('white','cream') and area<800):return STUCCO
    if material in STONE:return PORTLAND
    if material in ('concrete','prefabricated','concrete_panels') or 1946<=period<=1988:return CONCRETE
    if 'georgian' in style:return GEORGIAN
    if material in BRICK or tone in ('red','brown'):
        if tone=='red' or kind in ('apartments','hotel') and area>285:return MANSION
        return GEORGIAN
    if street in FRONTS:return PORTLAND
    if height>48 and not historic or not historic and (period>=1990 or x>1000 and area>1500 and kind in ('commercial','office')):return GLASS
    if x< -1800 and area<490 and height<28:return STUCCO
    if area<240 and height<21:return GEORGIAN
    if kind in ('apartments','residential','hotel','terrace') or 'victorian' in style:return MANSION
    if x>0 and z> -670 and not historic:
        if river and area<880 and height<28:return WAREHOUSE
        return CONCRETE
    return PORTLAND

def roof_profile(tags,p,h,style,ground):
    # Compare the ridge and haunches in the DSM, rejecting antennas and trees.
    oriented=list(p.minimum_rotated_rectangle.exterior.coords)
    edges=[(math.dist(a,b),a,b) for a,b in zip(oriented,oriented[1:])]
    long,a,b=max(edges)
    short=min(edges)[0]
    cx,cz=p.centroid.coords[0]
    dx,dz=(b[0]-a[0])/long,(b[1]-a[1])/long
    bearing=tags.get('roof:direction','')
    if bearing.replace('.','',1).isdigit():
        r=math.radians(float(bearing))
        dx,dz=math.cos(r),math.sin(r)
    elif tags.get('roof:orientation')=='across':dx,dz=-dz,dx
    pts=list(p.exterior.coords)
    def local(x,z):return (x-cx)*dx+(z-cz)*dz,(z-cz)*dx-(x-cx)*dz
    coords=[local(x,z) for x,z in pts]
    u,v=zip(*coords)
    du,dv=(max(u)+min(u))*.5,(max(v)+min(v))*.5
    cx,cz=cx+du*dx-dv*dz,cz+du*dz+dv*dx
    half=(max(v)-min(v))*.5
    extent=(max(u)-min(u))*.5
    shape=tags.get('roof:shape',tags.get('building:roof:shape',''))
    peak=metres(tags.get('roof:height')) or metres(tags.get('roof:levels'))*2.55
    if not shape and short>4 and h>5 and p.area<5000:
        samples=[]
        for factor in (-.42,0,.42):
            x,z=cx+factor*extent*dx,cz+factor*extent*dz
            vals=[]
            for t in (-.76,0,.76):
                a,b=x-t*half*dz,z+t*half*dx
                if not sh.contains_xy(p,a,b):break
                vals.append(ground.sample(a,b,'dsm'))
            if len(vals)==3 and min(vals)>1:
                samples.append(vals[1]-.5*(vals[0]+vals[2]))
        rise=sorted(samples)[len(samples)//2] if len(samples)>=2 else None
        if rise and 1.05<rise<min(6,half*.94):
            shape='mansard' if style in (MANSION,PORTLAND) else 'gabled'
            peak=peak or rise/.76
        elif rise is not None and rise<.7 and not peak:shape='flat'
    if not shape:
        shape=('mansard' if style in (MANSION,PORTLAND) and h>11 and (peak or 'heritage' in tags)
               else 'hipped' if style in (STUCCO,GEORGIAN,VICTORIAN,WAREHOUSE) and short>5 and h>6 else 'flat')
    if shape in ('flat','no','terrace') or h<4 or short<2:return None
    peak=min(peak or max(1.35,min(3.5,short*.22)),h*.33,8)
    return shape,peak,cx,cz,dx,dz,extent,half

def crown(meshes,p,wall,h,profile,col,gables=None):
    if not profile:
        for m in meshes:m.polygon(p,h,col)
        return h
    shape,rise,cx,cz,dx,dz,extent,half=profile
    base=h-rise
    hip=shape in ('hipped','pyramidal','half-hipped','mansard','gambrel','dome','onion')
    def roof(x,z):
        u,v=abs((x-cx)*dx+(z-cz)*dz),((z-cz)*dx-(x-cx)*dz)/half
        r=1-abs(v)
        if hip:r=min(r,(extent-u)/(extent if shape in ('pyramidal','dome','onion') else half))
        if shape in ('mansard','gambrel'):r=min(1,r*2.65)
        if shape in ('skillion','shed'):r=(v+1)/2
        return base+rise*max(0,min(1,r))
    # Split through the measured ridge. Sample the remaining slopes to
    # preserve non-rectangular roofs, courtyard voids and the inset hips.
    ridge=sh.LineString([(cx-dx*(extent+3),cz-dz*(extent+3)),(cx+dx*(extent+3),cz+dz*(extent+3))])
    parts=split(p,ridge) if p.is_valid else p
    for piece in polys(parts):
        q=piece.segmentize(max(2.2,half*.48))
        for m in meshes:m.polygon(q,roof,col)
    for loop in [p.exterior,*p.interiors]:
        pts=list(loop.segmentize(2.4).coords)
        # A cropped hip or mansard can expose a full storey of wall above
        # the nominal eave. Keep the exact piecewise linear top of each
        # such wall, in centimetres above the eave at equal intervals.
        corners=set(loop.coords)
        heights=[]
        for a,b in zip(pts,pts[1:]):
            x,z=a;u,v=b
            left,right=roof(x,z),roof(u,v)
            if gables is not None:
                if a in corners:
                    start=a
                    heights=[round(100*(left-base))]
                heights.append(round(100*(right-base)))
                if b in corners and max(heights)>=190:
                    gables[start,b]=heights
            if max(left,right)-base<.01:continue
            for m in meshes:m.quad((x,base,z),(x,left,z),(u,right,v),(u,base,v),wall)
    return base

def base_heights(g,tags,base,low,height,ground):
    # Levels omit roofs. Explicit OSM heights already include them.
    if not tags.get('height') and tags.get('building:levels'):
        height+=metres(tags.get('roof:height')) or metres(tags.get('roof:levels'))*2.55
    if 0<low and height<low+.5:height+=low
    if g.area<18 and not tags.get('height') and not tags.get('building:levels'):
        height=min(3.6,height)
    if low==0 and g.area>18:
        x,z=g.representative_point().coords[0]
        local=ground.grid(x,z)
        if abs(base-local)>1.2:base=local
    return base,height

def carve(towers):
    """Keep more specific ground plans when OSM supplies nested outlines.

    The parts pass already clips outlines that contain building:part. Here
    distinct IDs sometimes describe the same frontage, or the shop and the
    block it belongs to. Preserve the union. Retain overhanging floors.
    """
    tree=sh.STRtree([r[0] for r in towers])
    def score(row):
        p,i,y,low,h,t=row
        return ('building:part' in t, h, -p.area, i)
    priority=list(map(score,towers))
    for index,row in enumerate(towers):
        p,i,y,low,h,t=row
        if low>2.6:
            yield row
            continue
        overlap=[]
        for j in tree.query(p):
            if priority[j]<=priority[index] or towers[j][3]>2.6:continue
            q=towers[j][0]
            if not p.intersects(q) or p.touches(q):continue
            if p.intersection(q).area>.022:overlap.append(q)
        if not overlap:
            yield row
            continue
        for piece in polys(p.difference(sh.union_all(overlap))):
            if piece.area>1:yield (piece,i,y,low,h,t)

def corner_lots(towers,roads):
    """Trim sharp singular vertices at a pair of retail street fronts.

    Real surveyed round corners already have short facets and are preserved.
    Long edges on a pair of adjacent streets can receive a splayed shop door.
    """
    lanes=[r for r in roads if r[2]==0 and r[3]]
    tree=sh.STRtree([r[0] for r in lanes])
    for p,i,y,low,h,t in towers:
        if low or h<8 or p.area<94 or p.area>5200 or t.get('building:part'):
            yield p,i,y,low,h,t
            continue
        pts=list(p.exterior.coords[:-1])
        result=[]
        for j,(x,z) in enumerate(pts):
            u,v=pts[j-1]
            a,b=pts[(j+1)%len(pts)]
            d,e=math.hypot(x-u,z-v),math.hypot(a-x,b-z)
            if min(d,e)>9 and (x-u)*(b-z)-(z-v)*(a-x)>.952*d*e:
                vx,vz=(u-x)/d,(v-z)/d
                wx,wz=(a-x)/e,(b-z)/e
                point=sh.Point(x,z)
                ids=tree.query(point,predicate='dwithin',distance=13.)
                if len(ids)>1 and any(lanes[k][3] in FRONTS for k in ids):
                    def street(dx,dz):
                        for k in ids:
                            line=lanes[k][0]
                            q=line.interpolate(line.project(point))
                            if q.distance(point)<1.65:continue
                            if abs((q.x-x)*dx+(q.y-z)*dz)<.27*q.distance(point):return lanes[k][3]
                    near,far=street(vx,vz),street(wx,wz)
                    if near and far and near!=far:
                        amount=min(2.31,d*.16,e*.16)
                        result.extend([(x+vx*amount,z+vz*amount),(x+wx*amount,z+wz*amount)])
                        continue
            result.append((x,z))
        if len(result)>len(pts):
            q=sh.Polygon(result,p.interiors)
            if q.is_valid and p.area-q.area<.068*p.area:p=q
        yield p,i,y,low,h,t

def surveyed_setback(meshes,p,base,top,style,t,ground,roof):
    if p.area<125 or top-base<13 or top-base>76 or style==WAREHOUSE:return
    if 'roof:shape' in t or t.get('building:part') in ('roof','spire'):return
    # Follow the measured street eave. A flat core may still be well above
    # a much lower cornice on the pavement, particularly along Regent Street.
    heights=[]
    chain=list(p.exterior.coords)
    for (x,z),(u,v) in zip(chain,chain[1:]):
        length=math.hypot(u-x,v-z)
        if length<2:continue
        dx,dz=(u-x)/length,(v-z)/length
        count=max(1,min(7,round(length/6)))
        for k in range(count):
            s=(k+.5)*length/count
            a,b=x+s*dx-1.52*dz,z+s*dz+1.52*dx
            y=ground.sample(a,b,'dsm')
            if y>base+.51*(top-base) and y<top+3 and sh.contains_xy(p,a,b):
                heights.append(y)
    if len(heights)<5:return
    edge=sorted(heights)[len(heights)//2]
    rise=top-edge
    if rise<2.26 or rise>min(.34*(top-base),10.6):return
    inset=min(3.4,rise*.58)
    core=p.buffer(-inset,quad_segs=1,join_style='mitre')
    if core.is_empty or core.area<.22*p.area:return
    setback=core.buffer(inset*.75,quad_segs=1,join_style='mitre').intersection(p.buffer(-.28))
    if not setback.covers(core):return
    slope=setback.difference(core)
    material=t.get('roof:material')
    grey=colour(9 if material in ('metal','lead','zinc') else 8,0x22262b,t,True)
    eave=core.boundary
    def roof_y(a,b):return (top if sh.distance(eave,sh.Point(a,b))<.003 else edge)
    for m in meshes:
        m.polygon(core,top,roof)
        m.polygon(slope,roof_y,grey)
        m.polygon(p.difference(setback),edge,grey)
    return edge

def small_structure(t,p,low,h):
    """Identify freestanding kiosks, service structures and stone plinths.
    Never give an upper storey or a fragment of a large shop its own booth.
    """
    if low>2.1 or h>6.2 or p.area>41:return 0
    use=t.get('building')
    if t.get('shop') in ('ticket','kiosk','newsagent','convenience') or use=='kiosk':
        return 1
    if use in ('garage','garages','service','air_shaft','hut','shed','toilets','transformer_tower') or t.get('building:part')=='elevator':
        return 2
    if p.area<14:
        if t.get('building:material') in STONE or low or t.get('historic') or t.get('building:part') and h<2.5:return 3
        return 2
    return 0

def building(meshes,p,base,low,h,t,ground,neighbours,roads,shops,river,names):
    near,mid,far=meshes
    cx,cz=p.centroid.coords[0]
    base,h=base_heights(p,t,base,low,h,ground)
    site=p.representative_point()
    def nearest(items,obj):
        if not len(items[1].geometries):return None
        return items[0][items[1].nearest(obj)]
    route=nearest(roads,site)
    street=t.get('addr:street') or (route[3] if route else '')
    style=kit(t,cx,cz,p.area,h,p.distance(river)<150,street)
    layer,tint,trim=KITS[style]
    if t.get('building:material')=='london_stock_brick':layer=2
    # Slight stone and brick variation based on frontage position within a terrace.
    if style in (GEORGIAN,MANSION,VICTORIAN) and 'building:material' not in t:
        # Yellow stock occurs in Georgian terraces and the earlier red and
        # brown additions. Base hues compensate for the colour in the scans.
        if style==GEORGIAN and (street.startswith('Great ') or -960<cx<941 and cz<-971):
            layer,tint=2,0x665b46
        elif style==MANSION and h>20 and p.area>350:
            trim=0xc6b6a1
            if cx>0 and cz<0:layer,tint=0,0x63534c
    variation=.926+.118*math.sin(cx*.59+cz*.54)
    tone=sum(min(255,round((tint>>k&255)*variation))<<k for k in (0,8,16))
    wall=colour(layer,tone,t)
    special=small_structure(t,p,low,h)
    if special:
        if not low:base=ground.grid(cx,cz)
        if special==1:
            wall=0x0a142121
            if not t.get('height'):h=3.02
        if special==2:wall=0x070f1617
        if special==3:wall=0x0370695d
    profile=None if special else roof_profile(t,p,h-low,style,ground)
    finish=t.get('roof:material')
    roof=colour(1 if finish in ('tile','tiles','clay') else 9 if finish in ('metal','lead','zinc') else 8 if profile else 7,
                 0x513228 if finish in ('tile','tiles','clay') else 0x23262c if profile else 0x474642,t,True)
    stepped=None if low else surveyed_setback((near,mid),p,base,base+h,style,t,ground,roof)
    gables={}
    top=stepped or crown((near,mid),p,wall,base+h,profile,roof,gables)
    foot=base+low if low else base-4.5
    if h>12 and p.area>75:far.polygon(p.simplify(2.2),base+h,roof,foot,wall)
    if top<=foot:return
    # Both local LODs keep the measured floor elevations. Close front data
    # drives the reveal, window and entrance generator on the tile worker.
    levels=int(metres(t.get('building:levels')))
    floors=max(1,round((top-base-low)/(4.04 if style==PORTLAND else 3.75 if style==WAREHOUSE else 3.24)))
    if levels and 2.5<(top-base-low)/levels<5:floors=levels
    floors=min(floors,68)
    for loop in [p.exterior,*p.interiors]:
        pts=list(loop.coords)
        for a,b in zip(pts,pts[1:]):
            length=math.dist(a,b)
            if length<.005:continue
            x,z=a;u,v=b
            dx,dz=(u-x)/length,(v-z)/length
            corners=((x,foot,z),(x,top,z),(u,top,v),(u,foot,v))
            near.quad(*corners,wall)
            if length<.47 or (not special and (length<1.9 or top-base-low<2.2 or (p.area<11 and length<3.2))):
                mid.quad(*corners,wall)
                continue
            front=sh.Point((x+u)*.5+dz*.4,(z+v)*.5-dx*.4)
            blocking=[neighbours[0][j] for j in neighbours[1].query(front,predicate='within')]
            if any(y+lo<base+low+2 and y+hi>=top-.18 for _,_,y,lo,hi,_ in blocking):
                mid.quad(*corners,wall)
                continue
            mid.quad(*corners,wall if special else ((40+style)<<24)|(wall&0xffffff))
            blocked=max([y+hi for _,_,y,lo,hi,_ in blocking if y+lo<=base+low+2]+[base+low])
            row=nearest(roads,front)
            onstreet=False
            name=street
            if row:
                path=row[0]
                q=path.interpolate(path.project(front))
                onstreet=(q.x-front.x)*dz-(q.y-front.y)*dx>1.2 and q.distance(front)<26 and blocked<=base+1
                if onstreet:name=row[3]
            # Reserve pedestrian space next to narrow carriageways. Do not put
            # an area fence or a doorstep across the last metre of footway.
            room=round(front.distance(row[0])+.4-row[1]/2,2) if onstreet else 0
            plate=0
            if onstreet and name and not low and length>7:
                for j,corner in enumerate([a,b]):
                    crossing=roads[1].query(sh.Point(corner),predicate='dwithin',distance=12.4)
                    if any(roads[0][k][3] and roads[0][k][3]!=name for k in crossing):
                        plate=(1 if j==0 else -1)*names.setdefault(name,len(names)+1)
                        break
            local=nearest(shops,front)
            store=None
            if local and local[0].distance(front)<8:store=local[1]
            if not store and (t.get('shop') or t.get('amenity') in HOSPITALITY):store=t
            trade=0
            if onstreet and length>=2.25 and top-base>=3.4 and not low:
                if store:
                    kind=store.get('amenity')
                    trade=(2 if kind in ('pub','bar') else 3 if kind in ('restaurant','cafe','fast_food') else 1)
                elif name in FRONTS or style==VICTORIAN or (street in FRONTS and style==PORTLAND and length<17) or t.get('building')=='retail':trade=1
            if special:trade=1 if special==1 else 0
            # Make the accent colours stable under tile boundaries and source ID changes.
            grand=2 if name.startswith('Regent Street') or name=='Piccadilly' else 1 if name in FRONTS or street in FRONTS else 0
            seed=abs(round((cx*13+cz*17)*10))%65521
            frontage=1 if onstreet else 0
            if low:frontage=0
            ya,yb=(base+low,base+low) if low else (ground.grid(x,z)+.21,ground.grid(u,v)+.21)
            if min(ya,yb)>top-(.55 if special else 1.9):continue
            attic=gables.get((a,b),[]) if frontage and style<=VICTORIAN and length>4 else []
            near.faces.append([round(f,3) for f in (x,z,u,v,ya,yb,top,blocked)]+
                              [style,wall,trim,floors,trade,seed,frontage,2 if stepped else 1 if profile else 0,grand,plate,room,special]+attic)
