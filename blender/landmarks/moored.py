"""Permanent Thames berths. Run from the project root in background Blender,
then node blender/pack.mjs moored-west moored-east.

Local X runs stern to bow, Z is starboard. The origin is at the landing
height, so hulls extend down to the same water level as the game. The
stations in src/world/moored.json are the port and starboard edges of the
OSM features 62401126, 408129006, 307403120, 307403142 and 10012122 in
their minimum rotated rectangles. The game uses the same sections.
"""
from pathlib import Path
import json
import sys
from math import atan2, ceil, hypot

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import at, box, pin, rod, submit, export, window, slate, glow, lit
from math import cos, sin, pi, tau
from mathutils import Vector

white = 'e7e4d9'
ivory = 'e3d7bd'
steel = '8d9699'
pewter = '607079'
brass = 'c7964d'
teak = '966039'
mahogany = '683625'
planks = 'b3977b'
charcoal = '272a2c'
black = '16191b'
navy = '213345'
blue = '254d60'
scarlet = 'c83327'
orange = 'f4581f'
glass = '314854'
grey = 'a5b1b9'
sides = (-1, 1)
ships = json.loads(Path('src/world/moored.json').read_text())
river = json.loads(Path('public/tiles/index.json').read_text())['water']


def quad(a, b, c, d, colour, reverse=False):
    submit([a, b, c, d], [(3, 2, 1, 0) if reverse else (0, 1, 2, 3)], colour)


def fabric(a, b, c, colour):
    # Front and back need distinct loops and normals for glTF.
    submit([a, b, c, a, c, b], [(0, 1, 2), (3, 4, 5)], colour)


def loft(bottom, top, colour):
    """Joined XZ sections in order (-,-), (+,-), (+,+), (-,+)."""
    n = len(top)
    faces = [tuple(range(n)), tuple(reversed(range(n, n * 2)))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, i+n, j+n, j))
    submit(bottom + top, faces, colour)


def chamfer(x, y, z, length, width, cut):
    a, b = x-length*.5, x+length*.5
    c, d = z-width*.5, z+width*.5
    return [(a+cut,y,c), (b-cut,y,c), (b,y,c+cut), (b,y,d-cut),
            (b-cut,y,d), (a+cut,y,d), (a,y,d-cut), (a,y,c+cut)]


def slab(x, y, z, length, width, height, colour, cut=.28, flare=0):
    loft(chamfer(x, y, z, length, width, cut),
         chamfer(x, y+height, z, length+flare, width+flare, cut), colour)


def tube(a, b, radius, colour):
    # Fine ironwork between two solid parts. Both ends are inside the joint.
    start, finish = Vector(a), Vector(b)
    axis = (finish-start).normalized()
    u = axis.orthogonal().normalized()*radius
    v = axis.cross(u)
    submit([p+corner for p in (start,finish) for corner in (u,v,-u,-v)],
           [(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],colour)


def railing(a, b, paint, hand, height=1.04, pitch=1.78, start=True, end=True):
    x, y, z = a
    u, v, w = b
    n = max(1, ceil(hypot(u-x, w-z) / pitch))
    for j in range(0 if start else 1,n+int(end)):
        t = j/n
        px,py,pz = x+(u-x)*t, y+(v-y)*t, z+(w-z)*t
        tube((px,py,pz),(px,py+height,pz),.039,paint)
    for h, r, col in ((.36,.024,paint),(.68,.024,paint),(1,.049,hand)):
        if h<1:
            tube((x,y+h*height,z), (u,v+h*height,w), r*1.09, col)
        else:
            rod((x,y+h*height,z), (u,v+h*height,w), r, col, 5)


def lifering(x, y, z):
    # Rope lashing with four broad reflective tapes.
    def hoop(i):
        a = tau*i/20
        return [(x+cos(a)*r, y+sin(a)*r, z+v) for r,v in (
            (.273,-.052),(.355,-.052),(.388,0),(.355,.052),(.273,.052),(.24,0))]
    for i in range(20):
        left, right = hoop(i), hoop(i+1)
        submit(left+right, [(j+6,(j+1)%6+6,(j+1)%6,j) for j in range(6)],
               white if i%5 == 2 else orange)


def bollards(x, y, z):
    slab(x, y, z, 1.15, .57, .12, pewter, .1)
    for i in sides:
        pin(x+i*.258, y+.12, z, .149, .37, charcoal, 8)
        pin(x+i*.258, y+.49, z, .194, .064, black, 8)


def edge(stations, x, side):
    index = 1 if side < 0 else 2
    for a,b in zip(stations, stations[1:]):
        if x <= b[0]:
            return a[index]+(b[index]-a[index])*(x-a[0])/(b[0]-a[0])
    return stations[-1][index]


def porthole(x, y, z, side, slope, radius, frame, lens):
    # Raised rim and a recessed dark lens. Follow the hull tangent on bows.
    k = side / hypot(1, slope)
    def circle(r, h):
        return [(x + r*cos(a)*k - slope*h*k, y + r*sin(a),
                 z + r*slope*cos(a)*k + h*k) for a in (i*pi/5 for i in range(10))]
    loops = circle(radius,-.06) + circle(radius,.064) + circle(radius*.73,.064)
    submit(loops, [(i,i-i%10+(i+1)%10,i-i%10+(i+1)%10+10,i+10)
                   for i in range(20)], frame)
    submit(circle(radius*.79,.045), [tuple(range(10))], lens)


def bow_anchor(x, y, z, side, slope, size):
    # Stockless anchor stowed against the hull, in front of the hawse pipe.
    k = side*size/hypot(1,slope)
    def place(t, h, d):
        return (x+k*(t-d*slope), y+h*size, z+k*(t*slope+d))
    porthole(x,y,z,side,slope,.79*size,steel,black)
    rod(place(0,.21,.13),place(.37,-2.48,.22),.207*size,charcoal,9)
    rod(place(-.06,.13,.01),place(.06,.02,.25),.34*size,pewter,9)
    rod(place(-.74,-2.15,.16),place(1.46,-2.15,.16),.27*size,black,7)
    for s in sides:
        end = .36+s*1.27
        rod(place(.36,-2.54,.17),place(end,-2.19,.21),.288*size,charcoal,7)
        rod(place(end,-2.28,.21),place(end+s*.19,-1.08,.24),.394*size,charcoal,5,.06*size)


def dazzle(a, b, index, side):
    # Interlocking blue-grey bands. Vary the seam height independently of
    # the hull plating, carrying each break across to the adjacent panel.
    seam = (.06,.09,.11,.31,.27,.37,.71,.56,.23,.34,.77,.43,
            .23,.08,.72,.89,.37,.14,.62,.76,.27,.33,.69,.84)
    above = (0,0,0,0,1,1,2,2,1,3,1,0,1,2,1,0,2,3,1,2,0,0,0)
    below = (0,0,0,0,1,1,1,1,3,1,0,1,1,1,2,2,3,1,1,0,2,0,0)
    shades = (grey,'738b99','495c68','c8cdc9')
    def split(station, t):
        return tuple(lo*(1-t)+hi*t for lo,hi in zip(station[2],station[3]))
    p = split(a,seam[index])
    q = split(b,seam[index+1])
    quad(a[2],p,q,b[2],shades[below[index]],side>0)
    quad(p,a[3],b[3],q,shades[above[index]],side>0)
    return shades[above[index]]


def hull(row, paint, band, deck, rail, gaps, hand=teak):
    at(row['x'], row['y'], row['z'], atan2(row['dz'], row['dx']))
    stations = row['stations']
    low = river-row['y']
    museum = row['id'] == 'belfast'
    paddle = row['id'] == 'tattershall'
    # Levels go from below the river to the deck sheer. The paddle-steamer
    # sponsons sit high, with the considerably narrower hull below them.
    def section(station, side):
        x, port, starboard = station
        z = port if side < 0 else starboard
        m = (port+starboard)*.5
        w = min(4.56,(starboard-port)*.5) if paddle else (starboard-port)*.5
        def point(y, f, k):
            return x*k, y, m+w*f*side
        h = 2.35 if museum and x > -70 else 0
        return [
            point(low-1,.76,.966),
            point(low+(.062 if museum else .19),.896,.981),
            point(low+(.81 if museum else .53),.94,.987),
            point(-.79+h,.997,1),
            (x,h-.43,z), (x,h-.27,z), (x,h-.13,z), (x,h,z)]
    for side in sides:
        panels = [section(st,side) for st in stations]
        for j, (a,b) in enumerate(zip(panels,panels[1:])):
            for i, colour in enumerate(('782e28',charcoal,paint,paint,band,paint,rail)):
                if museum and i == 2:
                    camo = dazzle(a,b,j,side)
                    continue
                if museum and i in (3,4,5):
                    colour = camo
                quad(a[i],a[i+1],b[i+1],b[i],colour,side > 0)
            x,y,z = a[-1]
            u,v,w = b[-1]
            if side > 0:
                quad((x,y,stations[j][1]),(x,y,z),(u,v,w),(u,v,stations[j+1][1]),deck)
            # Separate chains at the surveyed gangway openings.
            spans = [(x,u)]
            for s, centre in gaps:
                if s == side:
                    spans = [(l,r) for p,q in spans for l,r in (
                        (p,min(q,centre-1.11)),(max(p,centre+1.11),q)) if r-l>.07]
            def along(p):
                t = (p-x)/(u-x)
                return p, y+(v-y)*t, z+(w-z)*t
            for l,r in spans:
                railing(along(l),along(r),rail,hand,end=r<u or j==len(panels)-2)
            if museum:
                tube((x,y-.32,z),(u,v-.32,w),.096,pewter)
            elif u-x>1.5:
                rod((x,y-.31,z), (u,v-.31,w), .08, band, 6)
        for k in [0,-1]:
            a = panels[k]
            b = section(stations[k],-side)
            if side < 0:
                for i in range(len(a)-1):
                    quad(a[i],a[i+1],b[i+1],b[i],paint,k==0)
                railing(a[-1],b[-1],rail,hand,start=False,end=False)
        def fitting(x,y):
            def hull_z(u):
                for a,b in zip(panels,panels[1:]):
                    t = (y-a[2][1])/(a[3][1]-a[2][1])
                    p,q = (p[2][0]+t*(p[3][0]-p[2][0]) for p in (a,b))
                    if u <= q:
                        v,w = (p[2][2]+t*(p[3][2]-p[2][2]) for p in (a,b))
                        return v+(w-v)*(u-p)/(q-p)
            return hull_z(x), (hull_z(x+.13)-hull_z(x-.13))/.26
        pitch = 2.4 if museum else 1.88
        count = int(row['length']*.81/pitch)
        for j in range(count):
            x = (j-(count-1)*.5)*pitch
            if paddle and -18.9<x<14:
                continue
            y = (-1.2 if low < -2.6 else -.84) + (2.35 if museum and x>-67 else 0)
            if museum and -74 < x < -67:
                continue
            z,slope = fitting(x,y)
            porthole(x,y,z,side,slope,.18 if museum else .2,
                     pewter if museum else steel, glow if j%9==1 else window)
        if museum or row['id']=='wellington':
            x,y,size = (82.55,.12,1) if museum else (37,-1.04,.58)
            z,slope = fitting(x,y)
            bow_anchor(x,y,z,side,slope,size)
        for x in (-.34*row['length'],.345*row['length']):
            y = 2.35 if museum else 0
            z = edge(stations,x,side)
            bollards(x,y,z-side*.78)
            lifering(x,y+.59,z+side*.075)


def cabin(x, y, z, length, width, height, paint=white, edging=navy,
          cut=.6, pitch=1.28, sill=.83, doors=(), wheelhouse=False, warm=True):
    """Clipped ends with a continuous recessed window band, ventilators,
    rubber surrounds and projecting roof. Doors are in ship coordinates.
    """
    ring = chamfer(x,y,z,length,width,cut)
    waist = y+sill
    head = y+height-.43
    slab(x,y,z,length,width,sill,paint,cut)
    slab(x,waist,z,length,width,head-waist,window,cut)
    slab(x,head,z,length,width,y+height-head-.19,paint,cut)
    slab(x,y+height-.19,z,length+.41,width+.41,.13,edging,cut+.09)
    slab(x,y+height-.06,z,length+.34,width+.34,.06,ivory,cut+.07)
    slab(x,waist-.098,z,length+.092,width+.092,.094,edging,cut+.02)
    for index, (a,b) in enumerate(zip(ring, ring[1:]+ring[:1])):
        dx, dz = b[0]-a[0],b[2]-a[2]
        span = hypot(dx,dz)
        tx, tz = dx/span, dz/span
        def pt(t, h, off=.0):
            return (a[0]+tx*t+tz*off,h,a[2]+tz*t-tx*off)
        def panel(start, end, h1, h2, level, colour):
            quad(pt(start,h1,level),pt(start,h2,level),pt(end,h2,level),pt(end,h1,level),colour)
        n = max(1, round(span/pitch))
        for j in range(n):
            t, u = span*j/n, span*(j+1)/n
            xm = pt((t+u)/2,y)[0]
            door = index in (0,4) and any(abs(xm-p) < (u-t)/2 for p in doors)
            trim = .059 if wheelhouse else .113
            panel(t+.028,u-.028,waist,head,.032,edging)
            if door:
                panel(t+.041,u-.041,y+.042,head+.067,.075,mahogany)
                panel(t+.123,u-.123,waist+.06,head-.081,.089,glass)
                panel(t+.12,u-.12,y+.12,waist-.13,.089,teak)
                rod(pt(t+.146,y+.95,.128),pt(t+.146,y+1.28,.128),.032,brass,6)
                rod(pt(t+.146,y+1.112,.06),pt(t+.146,y+1.112,.128),.034,brass,6)
            else:
                lamp = warm and (j+index*3)%11 in (0,1,5)
                pane = ('d49860' if j%2 else 'efc78a') if lamp else (glass,slate,blue)[(j+index)%3]
                panel(t+trim,u-trim,waist+.06,head-.07,.053,pane)
                panel(t+trim,u-trim,head-.27,head-.07,.058,glow if lamp else '4c6268')
                panel(t+trim,u-trim,head-.315,head-.266,.068,edging)
            tube(pt(t,waist,.026),pt(t,head,.026),.049,paint)
            if not wheelhouse and index in (0,4) and j%4 == 1:
                panel(t+.115,u-.115,y+.16,waist-.18,.015,edging)
                panel(t+.158,u-.158,y+.19,waist-.21,.022,paint)
    return y+height


def funnel(x, y, z, height, r, colour, cap, stripe, rake=.08):
    # Elliptical raked stack with a rolled lip, open flue and ladder.
    def centre(h):
        return x-rake*h
    def section(h, k):
        return [(centre(h)+r*1.22*k*cos(i*pi/10), y+h, z+r*k*sin(i*pi/10)) for i in range(20)]
    levels = [(0,1.16,colour),(.049,1.15,cap),(.065,1,cap),(.65,1,colour),
              (.68,1,stripe),(.736,1,colour),(.752,1.035,cap),(.95,1.035,cap),
              (.969,1.072,cap),(1,1.072,cap),(1,.871,cap),(.82,.871,black)]
    last = section(0,1.16)
    for f,k,col in levels[1:]:
        ring = section(f*height,k)
        submit(last+ring,[(i,i+20,(i+1)%20+20,(i+1)%20) for i in range(20)],col)
        last = ring
    submit(last,[tuple(reversed(range(20)))],black)
    for s in sides:
        rod((x-1.39*r,y,z+s*.204),(centre(height)-1.39*r,y+height,z+s*.204),.044,steel,6)
    for j in range(1, int(height/.33)+1):
        h = j*.33
        px = centre(h)-1.39*r
        tube((px,y+h,z-.204),(px,y+h,z+.204),.033,pewter)
        if j%5==1:
            rod((px,y+h,z),(px+.3*r,y+h,z),.057,steel,5)


def vent(x, y, z, height, r, colour=white, front=1):
    # Curved swan-neck intake, contrasting red interior.
    pin(x,y,z,r,height,colour,10)
    pin(x,y+.06,z,1.21*r,.12,pewter,10)
    q = y+height
    rod((x,y+height-r*.5,z),(x+r*.44*front,q+r*.69,z),r,colour,10,1.1*r)
    rod((x+r*.16*front,q+.46*r,z),(x+r*1.72*front,q+r,z),1.08*r,colour,10,1.57*r)
    rod((x+1.57*r*front,q+r,z),(x+1.9*r*front,q+r,z),1.59*r,colour,10)
    rod((x+1.89*r*front,q+r,z),(x+1.94*r*front,q+r,z),1.31*r,'752e23',10)


def mast(x, y, z, height, width, paint):
    pin(x,y,z,.17,height,paint,10,.064)
    pin(x,y,z,.24,.41,charcoal,10)
    for f,k in ((.6,1),(.81,.66)):
        h = y+height*f
        rod((x,h,z-width*k),(x,h,z+width*k),.083,paint,8)
        for s in sides:
            rod((x,h+height*.126,z),(x,h,z+s*width*k),.028,charcoal,4)
            rod((x,h,z+s*width*k*.72),(x,h,z+s*width*k),.09,black,8)
    pin(x,y+height,z,.118,.164,lit,8)


def festoon(a, b, sag, bulbs=True):
    # Slight sag and a black socket above each warm globe.
    n = max(5, round((Vector(b)-Vector(a)).length/1.36))
    last = a
    for j in range(1,n+1):
        t = j/n
        x, y, z = [u*(1-t)+v*t for u,v in zip(a,b)]
        y -= 4*sag*t*(1-t)
        tube(last,(x,y,z),.024,charcoal)
        last = x,y,z
        if j==n:
            continue
        if bulbs:
            pin(x,y-.136,z,.049,.147,charcoal,5)
            pin(x,y-.267,z,.082,.139,lit,7,.071)
        else:
            colour = (scarlet,white,blue,brass,white)[j%5]
            fabric((x-.36,y,z),(x+.36,y,z),(x+.115,y-.75,z+.17),colour)


def stairs(x, y, z, rise, length, width, colour):
    n = ceil(rise/.205)
    for i in range(n):
        box(x+length*(i+.5)/n, y+rise*(i+1)/n-.089, z, abs(length)/n+.014, .089, width, colour)
    for s in sides:
        w = z+s*(width/2-.04)
        rod((x,y,w),(x+length,y+rise,w),.115,pewter,5)
        railing((x,y,w),(x+length,y+rise,w),colour,teak,.94,1.39)


def paddlebox(side):
    # Sponson: wheel enclosure, radial slatted grille, bearing and axle.
    x, y = -2.03, -1.39
    def pt(r, a, depth):
        return x+r*cos(a),y+r*sin(a),side*depth
    def annulus(inner,outer,depth,colour):
        for i in range(24):
            a,b = i*pi/24,(i+1)*pi/24
            quad(pt(inner,a,depth),pt(outer,a,depth),pt(outer,b,depth),
                 pt(inner,b,depth),colour,side < 0)
    rod((x,y,4.2*side),(x,y,8.28*side),3.09,white,40)
    rod((x,y,8.27*side),(x,y,8.36*side),2.62,navy,40)
    annulus(2.65,2.76,8.298,brass)
    annulus(1.43,1.53,8.38,white)
    for j in range(19):
        a = pi*j/18
        rod(pt(.58,a,8.42),pt(2.63,a,8.42),.068,white,5)
    rod((x,y,8.35*side),(x,y,8.52*side),.67,white,20)
    rod((x,y,8.52*side),(x,y,8.61*side),.52,navy,20)
    rod((x,y,8.61*side),(x,y,8.73*side),.27,brass,16)
    for i in range(16):
        a,b = i*pi/16, (i+1)*pi/16
        rod(pt(3.088,a,8.29),pt(3.088,b,8.29),.071,navy,6)


def dining(x, y, z, benches=False):
    if benches:
        # Slatted tables under canvas, bolted to the deck.
        for s in sides:
            box(x+.53*s,y,z,.124,.761,1.72,mahogany)
            box(x+.53*s,y+.37,z,.156,.10,1.95,teak)
        for i in range(-2,3):
            box(x,y+.719,z+i*.17,1.55,.064,.148,'ab7550')
        for s in sides:
            box(x,y+.42,z+s*.846,1.69,.07,.33,teak)
    else:
        pin(x,y,z,.32,.065,charcoal,9)
        pin(x,y+.065,z,.078,.72,charcoal,7)
        pin(x,y+.785,z,.5,.078,teak,12)
        for s in sides:
            pin(x+s*.73,y,z,.173,.455,charcoal,7,.067)
            pin(x+s*.73,y+.455,z,.23,.08,mahogany,8)
            box(x+s*.908,y+.48,z,.084,.423,.382,mahogany)
    pin(x,y+(.783 if benches else .863),z,.083,.181,glow,6)


def awning(x, y, z, length, width, eaves, paint, edge_col):
    # Paired peaks, with four triangular panels per bay and hanging valance.
    bays = max(1,round(length/width))
    base = y+eaves
    for i in range(bays+1):
        q = x-length*.5+length*i/bays
        for s in sides:
            pin(q,y,z+s*width*.5,.058,eaves,edge_col,6)
        if i == bays:
            break
        u = q+length/bays
        ridge = ((q+u)*.5,base+width*.235,z)
        corners = [(q,base,z-width*.5),(u,base,z-width*.5),
                   (u,base,z+width*.5),(q,base,z+width*.5)]
        for j in range(4):
            a,b = corners[j],corners[(j+1)%4]
            fabric(a,ridge,b,paint)
            rod(a,ridge,.042,edge_col,5)
        for s in sides:
            box((q+u)/2,base-.229,z+s*width*.5,u-q,.236,.08,paint)
            box((q+u)/2,base-.256,z+s*width*.5,u-q,.066,.101,edge_col)
            festoon((q,base-.208,z+s*width*.5),(u,base-.208,z+s*width*.5),.34)


def tattershall(ship):
    hull(ship,'1e2a34',ivory,planks,white,[(1,-12.25),(1,7.55)])
    h = cabin(-.58,0,0,21.8,10.72,2.66,white,navy,.88,1.31,.74,
              doors=(-10.05,7.55))
    for s in sides:
        paddlebox(s)
        # Cross-braced wale brackets below the overhanging sponsons.
        for x in (-13,-11,-9,-7,3,5,7,9,11):
            w = edge(ship['stations'],x,s)
            rod((x,-2.17,4.19*s),(x,-.49,w*.968),.097,navy,5)
        railing((-10.38,h,5.25*s),(9.33,h,5.25*s),white,teak)
        railing((-11.33,h,4.44*s),(-10.38,h,5.25*s),white,teak)
        railing((9.33,h,5.25*s),(10.22,h,4.44*s),white,teak)
        lifering(7.34,h+.6,5.33*s)
        lifering(-8.99,h+.6,5.33*s)
        for x in (-11.33,10.22):
            railing((x,h,4.44*s),(x,h,2.19*s),white,teak)
        # Funnel cowls and original teak wheelhouse bridge wings.
        vent(-4.57,h,2.22*s,1.63,.252,white,-1)
        vent(-.71,h,2.18*s,1.48,.223)
        box(4.25,h,3.71*s,3.78,.91,.134,white)
        box(4.25,h+.91,3.71*s,3.91,.089,.185,mahogany)
        box(6.09,h,3.08*s,.143,.91,1.18,white)
        pin(6.09,h+.91,3.64*s,.097,.239,glow,8)
    railing((-11.33,h,-2.19),(-11.33,h,2.19),white,teak)
    railing((10.22,h,-.68),(10.22,h,2.19),white,teak)
    railing((10.22,h,-2.19),(10.22,h,-1.97),white,teak)
    stairs(13.93,0,-1.32,h,-3.53,1.14,white)
    funnel(-2.72,h,0,5.68,1.22,'daa04b',charcoal,ivory)
    for s in sides:
        for e in sides:
            rod((-3.02+e*.84,h+3.7,s*.98),(-2.72+e*3.1,h,s*4.21),.028,pewter,4)
    roof = cabin(4.21,h,0,4.52,5.11,2.48,mahogany,teak,.62,.802,.89,
                 wheelhouse=True,warm=False)
    mast(3.65,roof,0,6.29,1.32,white)
    box(5.39,roof,0,.224,.32,1.99,white)
    awning(-18.66,0,0,13.64,5.74,2.91,ivory,'744036')
    for s in sides:
        for x in (-23.4,-20.45,-17.42,-14.32):
            dining(x,0,s*1.34,True)
        for x in (15.9,18.68,21.47,24.33):
            dining(x,0,.32+s*1.55)
        for x in (-8.61,-6.12,.61,8.05):
            dining(x,h,3.72*s)
    for x, height in ((-27.74,7.93),(26.75,10.54)):
        mast(x,0,0,height,2.47,teak)
        for s in sides:
            rod((x,height*.79,0),(x*.79,0,s*2.82),.029,navy,4)
            festoon((x,height*.6,2.44*s),(-10.38 if x<0 else 9.33,h+1.06,5.25*s),.67)
        rod((x,height*.79,0),(x*1.094,0,.15),.033,navy,5)
        festoon((x,height-.27,0),(3.65,roof+6.11,0),1.18,False)
    for x in (16.35,21.91):
        pin(x,0,.27,.057,3.13,white)
        pin(x,2.54,.27,2.24,.61,scarlet,12,.139)
        pin(x,2.413,.27,2.24,.128,'9b2827',12)


def tender(x, y, z, side, length=7):
    # Canvas-covered ship's boat suspended from a pair of davits.
    for s in sides:
        q = x+s*length*.31
        rod((q,y,z-1.47*side),(q,y+2.58,z-1.29*side),.117,white,7)
        rod((q,y+2.5,z-1.29*side),(q,y+2.96,z+.08*side),.102,white,7)
        rod((q,y+2.91,z),(q,y+1.43,z),.043,black,4)
    def frame(h,k):
        contour = [(-.5,-.38),(-.36,-.86),(-.1,-1),(.26,-.86),(.5,0),
                   (.26,.86),(-.1,1),(-.36,.86),(-.5,.38)]
        return [(x+i*length*k,y+h,z+j*k) for i,j in contour]
    loft(frame(.48,.72),frame(1.29,1),white)
    loft(frame(1.29,1.015),frame(1.41,1.015),teak)
    loft(frame(1.41,.991),frame(1.67,.66),'637478')


def wellington(ship):
    hull(ship,'e0dfd5',navy,planks,white,[(1,-4)])
    # The museum ship has a long low saloon and a raised bridge forward.
    h = cabin(-6.21,0,0,56.7,7.24,2.87,white,navy,1.26,1.53,1.03,
              doors=(-27.6,-16.84,-4,7.35,16.26))
    deck = [(-34.88,-2.41),(-33.44,-3.87),(21.72,-3.87),(28.7,-3.12),
            (35.64,-1.71),(39.8,-.33),(35.55,1.36),(28.7,2.91),
            (21.72,3.87),(-33.44,3.87),(-34.88,2.39)]
    # Boat deck outside saloon roof and flared bow.
    slab(-6.61,h,0,56.65,7.77,.153,planks,1.35)
    loft([(x,0,z*.97) for x,z in deck[2:9]],
         [(x,h,z) for x,z in deck[2:9]],white)
    loft([(x,h,z) for x,z in deck[2:9]],
         [(x,h+.153,z) for x,z in deck[2:9]],planks)
    h += .153
    for (x,z),(u,w) in zip(deck,deck[1:]+deck[:1]):
        if u==x:
            railing((x,h,z),(x,h,.77),white,teak)
            railing((x,h,-.77),(x,h,w),white,teak,end=False)
        else:
            railing((x,h,z),(u,h,w),white,teak,end=False)
    for s in sides:
        # The enclosed forecastle has smaller round lights than the saloon.
        line = deck[2:6] if s<0 else deck[8:4:-1]
        for (x,z),(u,w) in zip(line,line[1:]):
            for j in range(3):
                q = (j+.5)/3
                porthole(x+(u-x)*q,1.68,(z+(w-z)*q)*.987,s,(w-z)/(u-x),.186,pewter,window)
            rod((x,h-.37,z),(u,h-.37,w),.069,navy,6)
    stairs(-38.63,0,0,h,3.75,1.33,white)
    for s in sides:
        for p in (-24.28,-9.93,7.5,19.84):
            lifering(p,h+.55,s*3.956)
        for p in (-4.17,3.18):
            vent(p,h,1.96*s,2.18,.297,white,1 if p>0 else -1)
        for p in (-15.6,-7.8):
            tender(p,h,2.73*s,s,6.63)
        for p in (-29.76,-24,8.14,16.27):
            pin(p,-2.94,s*(abs(edge(ship['stations'],p,s))+.14),.203,1.78,'434445',8)
            rod((p,-1.16,edge(ship['stations'],p,s)+.14*s),
                (p,.21,edge(ship['stations'],p,s)),.041,teak,4)
    base = cabin(13.06,h,0,13.66,6.32,2.61,white,navy,.8,1.16,1.34,warm=False)
    slab(11.99,base,0,10.92,8.91,.23,white,.59)
    top = cabin(13.45,base+.23,0,5.74,6.53,2.32,white,teak,1.19,.91,1.08,
                wheelhouse=True,warm=False)
    for s in sides:
        z = s*4.42
        box(12,base+.23,z,9.31,1.004,.105,white)
        box(12,base+1.234,z,9.31,.087,.146,teak)
        rod((8.39,h+1.02,2.94*s),(8.39,base,4.31*s),.119,white,6)
        pin(15.74,base+1.32,z,.142,.282,glow,8)
        railing((11.91,top,s*3.16),(14.97,top,s*3.16),white,teak,.84)
    pin(12.42,top,0,1.23,.82,white,16)
    pin(12.42,top+.82,0,1.3,.101,navy,16)
    mast(8.97,base+.23,0,15.13,4.96,'c0945b')
    mast(-24.35,h,0,13.68,3.68,'c0945b')
    funnel(-.38,h,0,9.11,1.49,'d5a762',charcoal,'a87134')
    for s in sides:
        for q in (-30,-19.85):
            rod((-24.35,h+9.65,0),(q,h,s*3.47),.027,pewter,4)
        for q in (4.32,22.5):
            rod((8.97,base+11.14,0),(q,h,s*3.47),.031,pewter,4)
        rod((-24.35,h+11.04,3.2*s),(8.97,base+12.45,s*3.2),.03,pewter,4)
        for q in (-31.43,-22.44,26.98):
            bollards(q,h,2.22*s)
        for q in (-33.24,-28.24,24.74):
            vent(q,h,1.79*s,1.07,.195)
    # Flag halyards to the stern and bow staffs.
    pin(-40.78,0,0,.082,5.14,white)
    pin(38.16,h,-.32,.082,3.12,white)
    festoon((-40.78,5.14,0),(-24.35,h+12.96,0),.76,False)
    festoon((8.97,base+14.79,0),(38.16,h+3.12,-.32),1.35,False)
    for q in (-30.5,-20.72,26.78):
        pin(q,h,0,.685,.56,white,12)
        pin(q,h+.56,0,.76,.11,pewter,12)


def launch(ship):
    # Twin saloons of a long passenger launch moored at Temple Pier.
    hull(ship,blue,white,'929392',white,[(-1,-19.71)],steel)
    h = cabin(-.12,0,.12,33.91,4.36,2.68,white,blue,.91,1.43,.65,
              doors=(-15.28,11.74))
    slab(-.51,h,.13,35.27,5.11,.16,white,1.08)
    h += .16
    roof = cabin(-1.78,h,.1,30.18,4.52,2.43,white,navy,.93,1.58,.55)
    # Sloping forward screen with side wing consoles.
    slab(14.52,h,.09,3.84,3.86,.92,white,.72)
    slab(14.52,h+.92,.09,3.84,3.86,1.12,slate,.72,.36)
    slab(14.52,h+2.04,.09,4.44,4.44,.188,white,.81)
    for i in (-1,0,1):
        rod((16.44,h+.92,.08+i*1.19),(16.62,h+2.04,.08+i*1.37),.063,white,6)
    for s in sides:
        for q in (-14.61,11.14):
            lifering(q,h+.61,.1+s*2.35)
        for q in (-11.91,-7.42,-3.09,1.59,6.19):
            slab(q,roof,.06+s*1.24,3.64,1.53,.183,steel,.07,-.14)
            box(q,roof+.183,.06+s*1.24,3.31,.058,1.19,blue)
        rod((-15.49,roof+.15,.1+s*2.27),(10.48,roof+.15,.1+s*2.27),.077,white,7)
        for q in range(-15,11,3):
            pin(q,roof,.1+s*2.27,.066,.15,white,6)
    mast(10.63,roof,0,2.57,1.08,white)
    pin(8.35,roof,0,.17,.41,white,8)
    pin(8.35,roof+.41,0,.48,.39,white,12,.36)
    pin(8.35,roof+.80,0,.36,.158,white,12,.09)
    pin(-13.68,roof,0,.418,.93,blue,10)
    pin(-13.68,roof+.93,0,.459,.17,charcoal,10)


def barge(ship):
    green = '23564e'
    hull(ship,green,brass,teak,ivory,[(-1,-5)])
    h = cabin(-3.89,0,0,12.71,4.37,2.26,green,mahogany,.46,1.34,.69,doors=(-5,))
    awning(5.69,0,0,6.21,4.22,2.59,ivory,green)
    for s in sides:
        for q in (4.21,7.16):
            dining(q,0,s*1.01)
        railing((-9.74,h,2.11*s),(1.69,h,2.11*s),ivory,teak)
        lifering(-7.21,h+.55,2.2*s)
        for q in (-3.39,-.52):
            dining(q,h,s*1.08)
        vent(-5.33,h,1.02*s,1.034,.162,ivory,-1)
    cabin(-7.78,h,0,3.45,3.44,2.08,mahogany,teak,.37,.788,.95,wheelhouse=True)
    for x in (-9.74,1.69):
        railing((x,h,-2.11),(x,h,2.11),ivory,teak,start=False,end=False)
    mast(-7.79,h+2.08,0,2.46,1.06,ivory)
    pin(10.43,0,0,.069,4.13,ivory,7)
    festoon((-7.79,h+4.42,0),(10.43,4.13,0),.48)


# HMS Belfast. Distinctive sheer, staggered bridge wings, two square lattice
# masts with antenna arrays and profiled funnels. This is the moored museum.
def lattice(x, y, z, height, radius):
    # Continuous corner chords and diagonals tied into the horizontal rings.
    n = 8
    def node(i,j):
        t = i/n
        r = radius*(1-.74*t)
        a,b = [(1,1),(1,-1),(-1,-1),(-1,1)][j%4]
        return (x+r*a-.67*t, y+height*t, z+r*b)
    for k in range(4):
        rod(node(0,k),node(n,k),.174,pewter,7,.091)
    for i in range(n):
        for k in range(4):
            tube(node(i,k),node(i,k+1),.074,grey)
            tube(node(i,k),node(i+1,k+1),.061,pewter)
            tube(node(i,k+1),node(i+1,k),.057,steel)
    for i,width in ((3,7.31),(5,5.41),(7,3.24)):
        q, h, _ = node(i,0)
        rod((q,h,z-width),(q,h,z+width),.124,pewter,7)
        for s in sides:
            rod(node(i-1,0 if s>0 else 1),(q,h,z+width*s),.063,grey,5)
            rod(node(i+1,0 if s>0 else 1),(q,h,z+width*s*.81),.045,pewter,4)
            for d in (.62,.94):
                pin(q,h,z+width*s*d,.045,1.62,pewter,5,.023)
    # Positions of the yardarms for the halyards and aerial cables.
    def yardarm(i, offset):
        q, h, _ = node(i,0)
        return q,h,z+offset
    pin(x-.67,y+height,z,1.17,.16,pewter,10)
    pin(x-.67,y+height+.16,z,.42,.99,grey,8)
    # Open aerial mesh on the turning plinth.
    width = radius*1.9
    for j in range(-5,6):
        q = x-.67+abs(j)*.09
        w = z+width*j/5
        rod((q-.38,y+height+.85,w),(q+.08,y+height+2.74,w),.068,charcoal,4)
    for j in range(4):
        q = x-1.05+j*.152
        h = y+height+.85+j*.63
        for s in sides:
            tube((q,h,z),(q+.45,h,z+s*width),.063,charcoal)
    pin(x-.67,y+height+1.11,z,.067,2.19,pewter,6)
    pin(x-.67,y+height+3.3,z,.106,.14,glow,6)
    return yardarm


def lookout(x, y, z, r, h):
    pin(x,y,z,r*.72,h*.58,steel,12)
    pin(x,y+h*.58,z,r*.72,h*.22,grey,12,r)
    pin(x,y+h*.8,z,r,h*.2,pewter,12)
    pin(x,y+h,z,r*1.08,.131,grey,12)
    pin(x,y+h+.131,z,r*.85,.09,charcoal,12)
    pin(x,y+h+.22,z,r*.34,.57,grey,10)
    # Searchlight glass and hood.
    rod((x-.29,y+h+.83,z),(x+.39,y+h+.92,z),.42,pewter,10)
    rod((x+.39,y+h+.92,z),(x+.439,y+h+.924,z),.36,'bed0d1',10)


def island(x, y, z, length, width, height, colour):
    # Riveted plating, shadow below the overhanging gallery and inspection hatches.
    cut = min(width*.22,1.67)
    slab(x,y,z,length,width,height-.42,colour,cut)
    slab(x,y+height-.42,z,length+.06,width+.079,.19,pewter,cut)
    slab(x,y+height-.23,z,length+.87,width+.87,.23,grey,cut+.25)
    for s in sides:
        w = z+width*s*.5
        for j in range(1, int((length-2*cut)/1.62)+1):
            q = x-length*.5+cut+1.62*j-.74
            if j%6==2:
                slab(q,y+.218,w,.961,.189,1.89,steel,.08)
                box(q,y+.381,w+s*.095,.73,1.57,.064,grey)
                box(q+.211,y+1.04,w+s*.143,.331,.082,.093,charcoal)
            else:
                porthole(q,y+height-.918,w,s,0,.19,pewter,window)
        for j in range(1, int((length-2*cut)/3.2)+1):
            q = x-length*.5+cut+3.2*j-1.29
            rod((q,y+height-1.01,w),(q,y+height-.23,w+.38*s),.091,pewter,5)
        railing((x-length*.5+cut,y+height,w+.31*s),
                (x+length*.5-cut,y+height,w+.31*s),grey,grey,.89,2.31)
    return y+height


def museum_housing(x, y, z, rise, direction):
    # Closed, canvas-screened historic equipment plinths. No weapons.
    pin(x,y,z,4.04,rise,steel,20)
    pin(x,y+rise,z,4.31,.24,pewter,20)
    h = y+rise+.24
    loft(chamfer(x,h,z,8.88,7.83,1.43),
         chamfer(x-.89*direction,h+2.69,z,7.32,7.11,1.15),grey)
    slab(x-.89*direction,h+2.69,z,7.36,7.16,.134,steel,1.15)
    slab(x-1.77*direction,h+2.824,z,2.72,2.51,.22,grey,.43)
    for s in sides:
        box(x-2.15*direction,h+1.19,z+s*3.78,1.96,.37,.58,steel)
        box(x-2.15*direction,h+1.28,z+s*4.096,1.57,.19,.064,window)
        for j in range(4):
            u = x-(2.30-.31*j)*direction
            box(u,h+3.044,z+s*.68,.104,.119,.764,pewter)


def crane(x, y, z, side):
    pin(x,y,z,1.02,2.06,steel,12,.689)
    pin(x,y+2.06,z,.94,.26,pewter,12)
    slab(x,y+2.32,z,2.49,1.93,1.81,grey)
    box(x+.49,y+3.07,z+side*.96,1.02,.72,.13,window)
    for s in sides:
        a = (x+.68,y+2.84,z+s*.49)
        b = (x+8.71,y+9.28,z+s*.2)
        rod(a,b,.128,pewter,5)
        rod((x-.8,y+4.12,z+s*.69),(x-1.13,y+8.81,z),.084,steel,5)
        rod((x-1.13,y+8.81,z),b,.043,charcoal,4)
    for i in range(9):
        t = i/8
        q, h = x+.68+8.03*t,y+2.84+6.44*t
        w = (.49-.29*t)*(-1)**i
        rod((q,h,z+w),(q,h,z-w),.063,steel,5)
        if i<8:
            rod((q,h,z+w),(q+1.00375,h+.805,z-w),.053,steel,5)
    pin(x+8.71,y+5.76,z,.035,3.52,charcoal,5)
    pin(x+8.71,y+5.56,z,.173,.39,brass,7)


def belfast(ship):
    hull(ship,grey,pewter,'a7947d',grey,[(-1,-78.04)],grey)
    h = 2.35
    # Quarterdeck, capstans, bow fairleads and deck hatches.
    for s in sides:
        for q, y, w in ((-83,0,2.41),(-74,0,3),(-53,h,6),(-5,h,8),
                        (44,h,6),(68,h,5),(78,h,2.96)):
            z = w*s - (1.83 if q>42 else 0)
            bollards(q,y,z)
            pin(q+1.34,y,z,.47,.62,pewter,10)
            pin(q+1.34,y+.62,z,.61,.132,steel,10)
        for q in (-49,-8,28,53):
            lifering(q,h+.58,edge(ship['stations'],q,s)+.09*s)
        rod((73,h+.1,s*2.37-1.8),(86,h+.1,s*1.95-2.14),.166,charcoal,7)
    pin(-90.72,0,.56,.109,6.79,grey,7,.06)
    pin(89.19,h,-2.15,.1,5.84,grey,7,.06)
    for q,y,z in ((-85,0,.64),(-77,0,.52),(-68,2.11,.51),(72,h,-1.81),(81,h,-2)):
        slab(q,y,z,3.81,2.26,.31,pewter,.32)
        slab(q,y+.31,z,3.57,2.09,.16,grey,.32)
    for q,z,r,d in ((-60,.75,.54,-1),(-48,.38,3.37,-1),(48,-.92,3.47,1),(61,-1.52,.53,1)):
        museum_housing(q,h,z,r,d)
    # Aft assembly and lattice mainmast.
    aft = island(-33.46,h,.38,19.37,12.02,3.41,'768b95')
    aft2 = island(-33.71,aft,.31,14.12,8.23,3.26,grey)
    aft_yard = lattice(-34.92,aft2,.31,17.02,2.09)
    for s in sides:
        lookout(-39.86,aft,.38+s*4.83,1.46,2.46)
        lookout(-27.14,aft,.38+s*4.87,1.31,2.61)
        lookout(-29.14,aft2,.31+s*2.28,1.34,2)
    # Central uptakes, service boats on davits and a pair of lattice derricks.
    for q,z,r,height in ((-16.68,.06,2.2,11.58),(12.76,-.52,2.3,13.13)):
        low = island(q,h,z,9.24,8.49,3.22,grey)
        funnel(q,low,z,height,r,'8397a0',charcoal,'63747d',.038)
        for s in sides:
            pipe = z+s*(r+.52)
            pin(q-1.23,low,pipe,.216,height*.796,grey,7)
            for j in range(3):
                rod((q-1.23,low+1+j*3,pipe),(q-1.23,low+1+j*3,pipe-s),.13,steel,5)
    for s in sides:
        crane(-8.26,h,-.33+s*4.69,s)
        for q in (-18.21,-6.2,5.14,15.87):
            tender(q,h,edge(ship['stations'],q,s)-1.48*s,s,9.84)
        for q in (-24.22,-13.06,1.06,10.47):
            vent(q,h,5.39*s,2.44,.28,grey)
    for q in (-9.05,-4.58,.02,4.63):
        slab(q,h,0,3.65,4.94,1.14,steel)
        for j in range(7):
            box(q-1.47+j*.492,h+1.14,0,.284,.14,4.41,pewter)
    # Bridge block. Stepped galleries, overhanging side wings and a narrow
    # wraparound screen at the top contrast with the open lattice above.
    a = island(30.91,h,-.78,22.95,14.52,3.46,'8197a3')
    b = island(31.67,a,-.78,19.46,12.22,3.22,grey)
    c = island(30.78,b,-.78,16.15,10.8,3.02,'70858e')
    top = cabin(34.26,c,-.78,8.43,10.37,2.56,grey,pewter,2.06,1.13,1.22,
                wheelhouse=True,warm=False)
    fore_yard = lattice(26.17,c,-.78,19.41,2.18)
    for s in sides:
        for q in (24.72,36.83):
            lookout(q,a,-.78+6.59*s,1.59,2.73)
        slab(37.36,c-.34,-.78+6.17*s,3.1,3.42,.34,grey,.77)
        for x in (36.76,37.96):
            rod((x,c-1.88,-.78+5.22*s),(x,c-.34,-.78+7.31*s),.148,pewter,6)
        lookout(37.36,c,-.78+6.39*s,1.27,1.92)
        for q in (21.41,32.49,41.05):
            lookout(q,h,edge(ship['stations'],q,s)-1.55*s,1.29,2.41)
        # Halyards and stays.
        tube(aft_yard(7,s*3.2),fore_yard(7,s*3.2),.052,charcoal)
        tube(aft_yard(5,s*5.31),(-41.67,aft,.39+s*5.85),.046,charcoal)
        tube(fore_yard(5,s*5.31),(33.16,b,-.78+s*5.54),.046,charcoal)
    lookout(34.11,top,-.78,1.76,2.86)
    for s in sides:
        pin(32.74,top,-.78+s*3.48,.089,3.97,pewter,5)
        pin(32.74,top+3.97,-.78+s*3.48,.117,.102,lit,6)
    tube((-90.72,6.69,.56),aft_yard(7,0),.046,pewter)
    tube((89.19,h+5.74,-2.15),fore_yard(7,0),.046,pewter)


def build():
    berths = {ship['id']:ship for ship in ships}
    tattershall(berths['tattershall'])
    wellington(berths['wellington'])
    launch(berths['launch'])
    barge(berths['barge'])
    export('moored-west')
    belfast(berths['belfast'])
    export('moored-east')


if __name__ == '__main__':
    build()
