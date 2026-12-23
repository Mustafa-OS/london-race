"""Unbranded low-floor London double-decker, forward -Z, left kerbside doors.
The passenger shell has real cutouts. The two wheel batches have separate local
pivots for rolling them after position quantization.
"""
from math import cos, sin, tau, pi, sqrt
from array import array
import bpy
from coach import Batch, finish, axle, save

paint = Batch('Coachwork')
cabin = Batch('Cabin',plain_uv=(.875,.125))
hardware = Batch('Hardware')
glass = Batch('Glazing')
tails = Batch('TailLights')
heads = Batch('Projectors')
signs = Batch('Displays')
front = Batch('FrontWheels')
rear = Batch('RearWheels')

red, cherry, vermilion = 0xac1323, 0x771229, 0xc82031
seal, dark, rubber, tyre = 0x101820, 0x222831, 0x34373a, 0x181b20
chrome, silver, nickel = 0xdce2de, 0x9da9ac, 0x727a80
warm, amber, yellow = 0xfff2d3, 0xfaa129, 0xf4b638
navy, ink = 0x324b62, 0x151923
axles = (-3.55,3.41)
doors = ((-5.245,-4.22),(-1.99,-.64))

# Each panel is a crop of a single emissive atlas. The matrix is original,
# including the smaller line pointing out the next interchange.
route = (0,0,480,96)
interior = (488,8,508,25)
indicator = (488,40,508,58)
fleet = (0,99,80,127)
arrow = (94,99,120,126)

def matrix():
    w,h = 512,128
    data = array('f', (.003,.004,.005,1.)) * (w*h)
    def pixel(x,y,col):
        i = 4*((h-y-1)*w+x)
        data[i],data[i+1],data[i+2] = col
    def rect(x,y,u,v,col):
        for j in range(y,v):
            for i in range(x,u):
                pixel(i,j,col)
    letters = {
        '4':[2,6,10,18,31,2,2], '1':[4,12,4,4,4,4,14], '2':[14,17,1,2,4,8,31],
        'A':[14,17,17,31,17,17,17], 'E':[31,16,16,30,16,16,31],
        'I':[14,4,4,4,4,4,14], 'L':[16,16,16,16,16,16,31],
        'M':[17,27,21,21,17,17,17], 'N':[17,25,25,21,19,19,17],
        'O':[14,17,17,17,17,17,14], 'R':[30,17,17,30,20,18,17],
        'S':[15,16,16,14,1,1,30], 'T':[31,4,4,4,4,4,4],
        'V':[17,17,17,17,17,10,4], 'W':[17,17,17,21,21,21,10],
    }
    def line(text,x,y,pitch,c,led=True):
        for k,ch in enumerate(text):
            if ch==' ':continue
            for j,row in enumerate(letters[ch]):
                for i in range(5):
                    if row & (16>>i):
                        u,v = x+pitch*(k*6+i),y+j*pitch
                        for dy in range(pitch):
                            for dx in range(pitch):
                                t = ((dx+.5)/pitch-.5)**2+((dy+.5)/pitch-.5)**2
                                a = max(.09,min(1,(.29-t)*10)) if led else 1.
                                pixel(u+dx,v+dy,tuple(q*a for q in c))
    line('WATERLOO',10,9,7,(1,.68,.20))
    line('VIA WESTMINSTER',43,66,3,(1,.57,.11))
    line('44',361,13,10,(1,.84,.46))
    line('R214',5,102,3,(.51,.51,.48),False)
    rect(486,5,511,29,(1,.83,.58))
    rect(486,36,511,61,(1,.23,.022))
    rect(94,99,120,126,(.007,.073,.26))
    for i in range(9):
        rect(106+i,103+i,109+i,106+i,(.73,.83,.92))
        rect(106+i,119-i,109+i,122-i,(.73,.83,.92))
    rect(97,111,115,114,(.73,.83,.92))
    texture=bpy.data.images.new('Coach Matrix',width=w,height=h,alpha=False)
    texture.pixels.foreach_set(data)
    texture.pack()
    return texture


def display(x,y,z,w,h,direction,crop):
    dx, dz = direction
    l,t,r,b = crop
    uv=[(i/512,1-j/128) for i,j in ((l,b),(r,b),(r,t),(l,t))]
    pts=[(x+dx*w*i/2,y+h*j/2,z+dz*w*i/2) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    signs.mesh(pts,[(0,1,2,3)],0xffffff,uv=uv)


def canopy_strip(x,y,z,w,d):
    l,t,r,b = interior
    pts=[(x+i*w/2,y,z+j*d/2) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    signs.mesh(pts,[(0,1,2,3)],warm,uv=[(i/512,1-j/128) for i,j in ((l,b),(r,b),(r,t),(l,t))])


# Straight side panels terminate at the corner tangencies. Successive rings
# sweep a convex screen around the nose and a narrower radius around the tail.
side = 5.29
width = 1.246
def perimeter(y, offset=0, front_end=False):
    xhalf = width+offset
    end = -1 if front_end else 1
    w = xhalf-(.406 if front_end else .35)
    reach = (.484 if front_end else .455)+offset
    if y>2.9:
        reach -= min(1,(y-2.9)/1.13)*(.152 if front_end else .068)
    if y<.8 and front_end:
        reach -= (.8-y)*.08
    bow=min(.11 if front_end else .046,reach*.61)
    def corner(i):
        a=i*pi/14
        return xhalf-(xhalf-w)*(1-cos(a)), side+(reach-bow)*sin(a)
    pts=[corner(i) for i in range(8)]
    pts += [(w*(1-i/6),side+reach-bow*(1-i/6)**2) for i in range(1,7)]
    pts += [(-x,z) for x,z in reversed(pts[:-1])]
    return [(x*end,y,z*end) for x,z in pts]


def wrap(y, offset):
    return perimeter(y,offset)+perimeter(y,offset,True)


def band(rows, col, target=paint, ends=False):
    target.skin([wrap(y,d) for y,d in rows],col,caps=ends)


def shell():
    # Cant rails and gutters. The centre band also conceals the upper floor.
    band([(2.207,-.018),(2.221,.012),(2.256,.012),(2.267,0)],seal)
    band([(2.263,0),(2.278,.008),(2.31,.009),(2.893,.009),(2.941,.005),(2.964,-.013)],
         [cherry,red,red,red,vermilion,cherry])
    band([(2.938,-.005),(2.956,.009),(2.997,.009),(3.006,-.009)],seal)
    band([(4.01,-.033),(4.024,-.015),(4.055,-.016),(4.067,-.026)],seal)
    # Both screens are genuine apertures. Pillars and interior fittings are separate.
    glass.skin([wrap(2.99,-.012), wrap(3.68,-.016),wrap(4.03,-.031)],0xffffff)
    glass.skin([perimeter(y,-.012,True) for y in (.85,1.42,2.23)],0xffffff,closed=False)
    for end in (True,False):
        for i in (2,22):
            paint.skin([perimeter(h,-.005,end)[i:i+3] for h in (2.966,4.043)],seal,closed=False)
    for i in (2,22):
        paint.skin([perimeter(h,-.001,True)[i:i+3] for h in (.816,2.244)],seal,closed=False)
    # Domed scarlet roof with an inset ventilation cover.
    band([(4.05,-.021),(4.09,-.027),(4.136,-.052),(4.177,-.102),(4.21,-.191),(4.227,-.281)],
         [red,red,red,vermilion,vermilion,red])
    # Close the roof with a shallow compound crown.
    roof=wrap(4.227,-.281)
    upper=[(x*.58,4.32,z*.93) for x,_,z in roof]
    paint.skin([roof,upper],red,caps=False)
    paint.mesh(upper,[tuple(reversed(range(len(upper))))],red)
    paint.pad(0,4.323,1.97,.98,.014,2.74,.18,0xbfc1ba)
    for i in range(18):
        paint.box(0,4.329,1.18+i*.086,.84,.002,.035,nickel)
    # Rear screen mask and return around the rear engine bay.
    paint.skin([perimeter(h,d) for h,d in ((.23,-.085),(.265,-.015),(.34,.002),(.96,0),
                                           (1.15,.001),(2.19,.003),(2.24,-.004))],
               [cherry,red,red,red,red,red,cherry],closed=False)
    # Lower windscreen and a rolled front bumper.
    paint.skin([perimeter(h,d,True) for h,d in ((.22,-.068),(.24,-.011),(.28,.004),(.51,.008),
                                               (.67,.011),(.77,0),(.86,-.009))],
               [cherry,red,red,red,red,red,cherry],closed=False)
    paint.skin([perimeter(h,d,True) for h,d in ((.817,0),(.84,.009),(.89,.002),(.902,-.018))],
               seal,closed=False)
    # Structural floor and shaped wheel housings inboard of the exterior arches.
    cabin.box(0,.328,0,1.57,.112,11.13,0x545358)
    for s in (-1,1):
        for a,b in ((-5.379,-4.159),(-2.941,2.801),(4.019,5.379)):
            cabin.box(s*.996,.328,(a+b)/2,.422,.112,b-a,0x545358)
    # The stairs reach the aisle through a cut-out on the driver's side.
    for x,z,w,d in ((-.454,0,1.504,11.12),(.747,-4.235,.898,2.65),(.747,2.53,.898,6.06)):
        cabin.pad(x,2.34,z,w,.124,d,.312,0x685c54,2)
        cabin.pad(x,2.253,z,w,.059,d,.312,0xaba696,2)
    cabin.pad(0,4.053,0,2.34,.043,10.878,.33,0xc2bcad)
    # True inner lining, independent of the outward-facing painted skins.
    for s in (-1,1):
        spans=((-2.942,-1.99),(-.64,2.802)) if s<0 else ((-5.237,-4.158),(-2.942,2.802))
        for a,b in (*spans,(4.018,5.237)):
            cabin.box(s*1.216,.726,(a+b)*.5,.048,.789,b-a,0x59616a)
        for a,b in (((-4.212,-1.99),(-.64,5.237)) if s<0 else ((-5.237,5.237),)):
            cabin.box(s*1.182,1.107,(a+b)*.5,.089,.046,b-a,0x242835)
        cabin.box(s*1.209,2.662,0,.044,.617,10.493,0x59616a)
        cabin.box(s*1.189,2.972,0,.084,.054,10.508,0x272838)
    for end in (-1,1):
        cabin.skin([perimeter(y,-.065,end<0) for y in (2.297,2.997)],navy,closed=False,reverse=True)
    cabin.skin([perimeter(y,-.055) for y in (.38,2.239)],dark,closed=False,reverse=True)
    cabin.skin([perimeter(y,-.055,True) for y in (.38,.886)],dark,closed=False,reverse=True)
    cabin.box(0,.223,.14,1.88,.16,10.28,ink)
    for z in axles:
        cabin.tube((-1.028,.49,z),(1.028,.49,z),.117,rubber,10)
        for s in (-1,1):
            # Hollow wheel well, open to the outboard face of each hub.
            cabin.box(s*.965,1.036,z,.492,.073,1.215,dark)
            cabin.box(s*.749,.695,z,.046,.614,1.215,dark)
            for end in (-1,1):
                cabin.box(s*.965,.695,z+end*.579,.492,.614,.054,dark)

def sidewall(s, rows, color, target=paint):
    target.skin([[(s*x,y,z) for z,y,x in row] for row in rows],color,closed=False,reverse=s<0)


def skirt(s):
    def panel(a,b):
        # Recessed lower lip and removable service panels.
        ys=[(.221,1.183),(.246,1.24),(.3,1.25),(1.096,1.247),(1.126,1.235)]
        sidewall(s,[[(a,y,x),(b,y,x)] for y,x in ys], [cherry,red,red,red,vermilion])
        paint.box(s*1.242,.305,(a+b)/2,.025,.041,b-a,cherry)
        paint.box(s*1.248,1.019,(a+b)/2,.017,.011,b-a,vermilion)
        if b-a>.48:
            for z in (a+.084,b-.084):
                hardware.box(s*1.255,.923,z,.017,.04,.059,nickel)
                paint.box(s*1.267,.923,z,.009,.018,.04,seal)
    if s<0:
        for a,b in ((-4.22,-4.158),(-2.942,-1.99),(-.64,2.802),(4.018,side)):
            panel(a,b)
    else:
        panel(-side,-4.158)
        panel(-2.942,2.802)
        panel(4.018,side)
    for z in (-2.36,-.18,1.02,2.28,4.57):
        paint.box(s*1.251,.665,z,.004,.692,.012,cherry)
    for z in axles:
        def arch(r,x):
            return [(z-r,.231,x)]+[(z-r*cos(pi*i/20),.49+r*sin(pi*i/20),x)
                                     for i in range(21)]+[(z+r,.231,x)]
        crest = arch(.608,1.247)
        sidewall(s,[crest,[(k,1.126,1.237) for k,_,_ in crest]],red)
        sidewall(s,[arch(.553,1.042),arch(.553,1.253),arch(.562,1.277),
                    arch(.579,1.281),arch(.595,1.272),crest],
                 [seal,seal,cherry,vermilion,red,red])
        cabin.box(s*1.134,.322,z+.568,.205,.451,.03,tyre)
    for z in (-4.142,-2.794,.62,2.65,4.217,5.07):
        paint.box(s*1.256,.376,z,.02,.062,.121,dark)
        display(s*1.27,.376,z,.098,.038,(0,-s),indicator)


def entry(a,b):
    # Hinged inward-folding leaves. Both glazed sections extend down below
    # the saloon sill, with the moving edge picked out in golden yellow.
    mid=(a+b)/2
    for z in (a,mid,b):
        paint.box(-1.234,1.262,z,.066,1.934,.059,seal)
    for k in (-1,1):
        z=mid+k*(b-a)*.25
        width=(b-a)*.5
        paint.box(-1.235,.343,z,.081,.128,width,seal)
        paint.box(-1.232,2.163,z,.083,.12,width,seal)
        paint.box(-1.237,1.038,z,.056,.093,width-.043,seal)
        for y in (.431,.494):
            paint.box(-1.237,y,z,.06,.022,width-.04,dark)
        for low,high in ((.394,1.005),(1.068,2.124)):
            sidewall(-1,[[(z-width*.5,y,1.237),(z+width*.5,y,1.237)] for y in (low,high)],
                     0xffffff,glass)
        hardware.tube((-1.168,.583,z),(-1.168,1.849,z),.018,yellow,6)
        for y in (.591,1.835):
            hardware.tube((-1.23,y,z),(-1.161,y,z),.018,yellow,6)
        for y in (.396,1.935):
            paint.box(-1.274,y,z+k*(width*.5-.03),.035,.129,.046,rubber)
        l,t,r,v=arrow
        display(-1.242,1.325,z,.113,.113,(0,1),arrow if k>0 else (r,t,l,v))
    for z in (a+.055,b-.055):
        hardware.box(-1.269,1.254,z,.009,1.762,.016,nickel)
    hardware.box(-1.22,.271,mid,.15,.053,b-a,silver)
    cabin.box(-1.179,.385,mid,.205,.016,b-a,amber)
    paint.box(-1.12,.299,mid,.235,.147,b-a,dark)


def riverside(s):
    """A tonal cut-vinyl frieze of the Thames between the two window bands."""
    shade,highlight=0x8b1223,0xd94840
    def p(u,y,layer=0):
        return s*(1.262+.002*layer),2.417+y,-.48-s*u
    def silhouette(points):
        for (x,a),(u,b) in zip(points,points[1:]):
            if u>x:
                paint.quad(p(x,0),p(u,0),p(u,b),p(x,a),shade)
    def line(points,w=.012,col=shade):
        for (x,y),(u,v) in zip(points,points[1:]):
            k=w*.5/sqrt((u-x)**2+(v-y)**2)
            a,b=(y-v)*k,(u-x)*k
            paint.quad(p(x-a,y-b,1),p(u-a,v-b,1),p(u+a,v+b,1),p(x+a,y+b,1),col)
    silhouette([(-3.44,.017),(-3.32,.087),(-3.29,.152),(-3.26,.087),(-3.18,.086),
                (-3.18,.229),(-3.15,.213),(-3.09,.213),(-3.06,.229),(-3.06,.091),
                (-2.897,.091),(-2.86,.184),(-2.82,.091),(-2.601,.091),(-2.601,.302),
                (-2.615,.32),(-2.587,.335),(-2.555,.43),(-2.521,.335),(-2.494,.32),
                (-2.512,.302),(-2.512,.051),(-2.38,.045),(-2.23,.022)])
    line([(-2.578,.272),(-2.532,.272)],.043,highlight)
    for i in range(9):
        line([(-3.04+i*.047,.029),(-3.04+i*.047,.074)],.012,highlight)
    # Observation wheel, river piers and the dome.
    line([(-1.828+.18*cos(k*pi/14),.218+.18*sin(k*pi/14)) for k in range(29)],.017)
    line([(-1.924,0),(-1.828,.222),(-1.758,0)],.019)
    for i in range(4):
        a=pi*i/4
        line([(-1.828+j*.175*cos(a),.218+j*.175*sin(a)) for j in (-1,1)],.006)
    silhouette([(-1.384,.033),(-1.262,.085),(-1.198,.071),(-1.138,.156),(-1.086,.089),
                (-.908,.089),(-.872,.217),(-.827,.108),(-.758,.122),(-.758,.194)]
               +[(-.642-.116*cos(i*pi/10),.194+.115*sin(i*pi/10)) for i in range(11)]
               +[(-.526,.114),(-.452,.078),(-.371,.076),(-.295,.018)])
    line([(-.642,.281),(-.642,.376)],.018)
    silhouette([(.198,.021),(.33,.09),(.389,.057),(.551,.093),(.631,.451),
                (.693,.062),(.787,.103),(.91,.071),(1.022,.076),(1.106,.02)])
    for x in (1.519,2.134):
        silhouette([(x-.075,.265),(x-.069,.321),(x-.039,.248),(x,.35),
                    (x+.039,.248),(x+.069,.321),(x+.075,.265)])
    line([(1.13,.058),(2.517,.058)],.022)
    line([(1.519,.227),(2.134,.227)],.023)
    for j in (-1,1):
        line([(1.8265+j*(.308+.375*k/8),.089+.134*(1-k/8)**2) for k in range(9)])
    silhouette([(2.622,.018),(2.713,.076),(2.713,.184),(2.834,.166),(2.834,.075),
                (2.883,.074),(2.91,.264),(2.965,.32),(3.023,.264),(3.029,.072),
                (3.117,.071),(3.117,.189),(3.226,.189),(3.226,.083),(3.451,.016)])
    line([(-3.45,.004),(3.451,.004)],.014)


def sides():
    for a,b in doors:
        entry(a,b)
    for s in (-1,1):
        skirt(s)
        bays=[-5.29,-4.197,-3.025,-1.965,-.632,.62,1.873,3.165,4.465,5.29]
        for deck in range(2):
            lower,upper=(1.115,2.228) if deck==0 else (2.987,4.031)
            # Each bay has a recessed jamb, a fine gasket and a vent above.
            for i,(a,b) in enumerate(zip(bays,bays[1:])):
                if deck==0:
                    if s<0 and i in (0,3):continue
                    if i==8:
                        paint.box(1.217*s,(lower+upper)*.5,(a+b)*.5,.064,upper-lower,b-a,red)
                        paint.box(1.252*s,1.72,4.869,.021,.774,.633,seal)
                        for j in range(15):
                            paint.box(1.27*s,1.364+j*.049,4.869,.024,.025,.638,red)
                        continue
                    sidewall(s,[[(a,y,1.237),(b,y,1.237)] for y in (lower,upper)],0xffffff,glass)
                paint.box(s*1.232,lower+.017,(a+b)*.5,.04,.069,b-a,seal)
                if i in (3,5,6,7) or i==1 and deck:
                    paint.box(s*1.242,upper-.18,(a+b)*.5,.024,.026,b-a,dark)
                    paint.box(s*1.24,upper-.091,(a+b)*.5,.024,.168,.023,dark)
                    hardware.box(s*1.258,upper-.157,(a+b)*.5+.17,.012,.024,.134,nickel)
            for i,z in enumerate(bays):
                w=.105 if i in (0,1,4,9) else .068
                paint.box(s*1.216,(lower+upper)/2,z,.084,upper-lower+.03,w,seal)
                cabin.box(s*1.159,(lower+upper)/2,z,.039,upper-lower,w*.86,0x978d82)
            # Rounded corner quarters: the fritted border of each side light.
            for z,sign in ((bays[0],1),(bays[-1],-1)):
                x=s*1.245
                for j in range(5):
                    def p(k):
                        a=pi*k/10
                        return x,upper-.252+.252*cos(a),z+sign*(.252-.252*sin(a))
                    paint.mesh([(x,upper,z),p(j),p(j+1)],[(0,1,2) if sign*s<0 else (0,2,1)],seal)
        # Applied seams, side route display, fleet marking and marker lamps.
        for z in (-4.204,3.158,4.54):
            paint.box(1.256*s,2.607,z,.006,.573,.012,cherry)
        riverside(s)
        paint.box(s*1.257,2.358,0,.015,.019,10.53,cherry)
        paint.box(s*1.182,2.056,-3.53,.057,.297,1.089,seal)
        display(s*1.214,2.05,-3.53,1.02,.212,(0,-s),route)
        display(s*1.262,2.563,-4.916,.336,.118,(0,-s),fleet)
        for z in (-5.154,5.105):
            display(s*1.257,4.106,z,.084,.045,(0,-s),indicator)


def wheel_pair(batch, twins):
    # Rolled section around X. A recessed two-tone hub, outer flange, vents,
    # ten studs and symmetric sidewall beads all rotate around the same pivot.
    n=32
    for s in (-1,1):
        def spin(rows,colors,steps=n):
            batch.skin([[(s*x,r*cos(tau*i/steps),r*sin(tau*i/steps)) for i in range(steps)] for x,r in rows],
                       colors,reverse=s>0)
        if twins:
            spin([(.779,.125),(.779,.441),(.82,.49),(.963,.49),(1.01,.442),(1.01,.125)],tyre,16)
        spin([(1.019,.134),(1.018,.45),(1.046,.482),(1.069,.49),(1.202,.49),
              (1.234,.479),(1.255,.457),(1.268,.399),(1.267,.365),
              (1.262,.342),(1.264,.33),(1.257,.312),(1.245,.29)],
             [tyre,tyre,rubber,0x29292c,0x29292c,rubber,0x23262c,tyre,0x26282c,
              tyre,0x26282c,0x23242b,seal])
        inset=.061 if twins else 0
        spin([(1.235,.272),(1.259,.31),(1.275,.303),(1.276,.287),(1.249,.275),
              (1.232-inset,.244),(1.24-inset,.144),(1.272-inset,.105),(1.286-inset,.099)],
             [rubber,silver,chrome,silver,nickel,nickel,silver,chrome,silver])
        batch.tube((s*(1.205-inset),0,0),(s*(1.29-inset),0,0),.101,dark,16)
        batch.tube((s*(1.28-inset),0,0),(s*(1.312-inset),0,0),.079,nickel,12,.061)
        for i in range(10):
            a=tau*i/10
            y,z=.217*cos(a),.217*sin(a)
            # The pressed recesses sit flush with the wheel web.
            batch.mesh([(s*(1.241-inset),y+.034*cos(k*pi/4),z+s*.034*sin(k*pi/4))
                        for k in range(8)], [tuple(range(8))], seal)
            y,z=.132*cos(a+pi/10),.132*sin(a+pi/10)
            batch.tube((s*(1.242-inset),y,z),(s*(1.28-inset),y,z),.017,chrome,6)

def screen():
    # Curve the front display and its seal to follow the bow of the nose.
    n=20
    def point(t,y,w,extra):
        x=(.5-t)*w
        return x,y,-5.79+.11*(x/.84)**2-extra
    for w,h,d,col in ((1.933,.51,.008,cherry),(1.907,.487,.014,seal)):
        paint.skin([[point(i/n,2.61+j*h/2,w,d) for i in range(n+1)] for j in (-1,1)],
                   col,closed=False,reverse=True)
    points,uv=[],[]
    for j in (0,1):
        for i in range(n+1):
            points.append(point(i/n,2.414+j*.392,1.826,.021))
            uv.append((480*i/(512*n),.25+.75*j))
    signs.mesh(points,[(i,i+1,i+n+2,i+n+1) for i in range(n)],warm,uv=uv)


def fascia(x,y,d):
    """Project trim onto the bumper bow, including the corner returns."""
    reach=.493-max(.8-y,0)*.08
    if abs(x)<=.849:
        f=reach-.11*(x/.849)**2
    else:
        f=(reach-.11)*sqrt(max(0,1-((abs(x)-.849)/.406)**2))
    return x,y,-side-f-d


def projector(x,y,r,n):
    def lens(radius,d):
        return [fascia(x+radius*cos(i*tau/n),y+radius*sin(i*tau/n),d) for i in range(n)]
    # The bezel follows the recess, with a dark gap around the bright lens.
    hardware.skin([lens(a*r,b) for a,b in ((1.14,.018),(1.07,.034),(.91,.037),(.855,.026))],
                  [nickel,silver,chrome,nickel])
    paint.skin([lens(.86*r,.027),lens(.648*r,.032)],dark)
    heads.skin([lens(.652*r,.032),lens(.43*r,.041)],warm)
    hardware.skin([lens(.432*r,.041),lens(.236*r,.048)],0x304556)
    hardware.mesh(lens(.237*r,.048),[tuple(reversed(range(n)))],0x617785)


def bumper():
    for s in (-1,1):
        # A dark swept recess, with a rounded outer lip instead of projecting pods.
        stations=[(.407,.544,.608),(.424,.475,.664),(.47,.427,.691),(.534,.401,.705),
                  (.648,.383,.709),(.749,.386,.718),(.848,.395,.73),(.926,.422,.744),
                  (.997,.476,.755),(1.063,.542,.771),(1.12,.657,.779),(1.15,.755,.785)]
        def layer(f,d):
            return [fascia(x*s,a+(b-a)*f,d) for x,a,b in stations]
        paint.skin([layer(0,.004),layer(.092,.018),layer(.905,.018),layer(1,.005)],
                   [cherry,seal,seal,dark],closed=False,reverse=s<0)
        hardware.skin([layer(.036,.015),layer(.076,.021)],nickel,closed=False,reverse=s<0)
        heads.skin([layer(.84,.023),layer(.913,.023)],warm,closed=False,reverse=s<0)
        projector(.797*s,.548,.106,20)
        projector(.555*s,.547,.071,16)
        # Subdivide the indicator across the double curvature at the return.
        p=[fascia(s*(x+dx*i/4),y+dy*i/4,.029)
           for x,y,dx,dy in ((.947,.573,.129,.07),(.955,.636,.146,.063)) for i in range(5)]
        signs.mesh(p,[(i,i+1,i+6,i+5)[::-s] for i in range(4)],amber,uv=[(.97,.62)]*10)
    # Five recessed grille slats following the curve of the front skirt.
    def rib(y,width,d):
        return [fascia(i*width/8,y,d) for i in range(-4,5)]
    paint.skin([rib(.342,.737,.007),rib(.398,.768,.013),rib(.608,.652,.013),
                rib(.623,.616,.007)],seal,closed=False)
    for i in range(5):
        y=.375+i*.048
        paint.skin([rib(y,.7-i*.023,.023),rib(y+.017,.7-i*.023,.022)],rubber,closed=False)
    hardware.skin([rib(.657,.621,.008),rib(.666,.575,.009)],nickel,closed=False)
    paint.skin([rib(.274,1.997,.01),rib(.313,1.942,.014)],cherry,closed=False)


def nose():
    screen()
    bumper()
    for s in (-1,1):
        # Top-mounted wiper mechanisms with two articulated parallelogram arms.
        x=s*.482
        def blade(u,h):
            return (u,h,-5.793+.108*(u/.84)**2)
        for d in (-.042,.042):
            paint.tube(blade(x+d+.195,2.21),blade(x-.109+d,2.045),.014,seal,6)
            u,v,w=blade(x+d+.195,2.21)
            paint.tube((u,v,w+.067),(u,v,w-.012),.028,dark,8)
        paint.tube(blade(x-.162,2.047),blade(x-.037,2.044),.022,dark,6)
        for j in range(5):
            def tip(i):
                return blade(x-.446+i*.145,2.026+i*.008)
            paint.tube(tip(j),tip(j+1),.014,seal,5,caps=False)
        # Mirror arm, hinge and convex safety-yellow housing.
        arm=[(1.155*s,2.383,-5.475),(1.353*s,2.424,-5.585),
             (1.454*s,2.402,-5.72),(1.454*s,2.337,-5.838),(1.454*s,2.094,-5.849)]
        for a,b in zip(arm,arm[1:]):
            paint.tube(a,b,.028,dark,7)
        paint.plate(s*1.449,1.982,-5.846,.222,.468,.133,.066,dark)
        paint.plate(s*1.449,1.982,-5.907,.212,.452,.058,.066,0xffbe28)
        hardware.plate(s*1.449,1.982,-5.777,.183,.414,.017,.051,silver)
        paint.box(s*1.449,1.897,-5.773,.2,.014,.023,seal)
        paint.tube((1.454*s,2.243,-5.773),(1.454*s,2.209,-5.939),.041,seal,8)
    # A separate driver's curved dash and the base of the demister.
    cabin.pad(.511,1.032,-5.152,1.124,.242,.655,.224,dark)
    cabin.pad(.511,1.158,-5.152,1.15,.052,.677,.232,ink)
    cabin.box(.515,.659,-5.198,.956,.69,.398,rubber)
    cabin.box(.553,1.215,-5.112,.426,.12,.263,seal)
    for i in range(6):
        cabin.box(.42+.05*i,1.215,-4.981,.024,.029,.018,amber if i%2 else chrome)
    # Column and wheel angle towards the seated driver.
    cabin.tube((.567,.892,-5.066),(.567,1.245,-4.822),.047,seal)
    def grip(i):
        a=tau*i/16
        return (.567+.214*cos(a),1.245+.173*sin(a),-4.822-.12*sin(a))
    for i in range(16):
        cabin.tube(grip(i),grip(i+1),.018,ink,6,caps=False)
        if i in (0,8,12):
            cabin.tube((.567,1.245,-4.822),grip(i),.024,dark,6,caps=False)
    cabin.pad(-.23,1.202,-5.047,.243,.124,.268,.047,dark)
    cabin.tube((-.23,.384,-5.047),(-.23,1.153,-5.047),.046,dark)
    cabin.box(-.23,1.269,-5.047,.169,.012,.168,0x209495)


def engine():
    # The broad rear cover has real openings between the vanes, narrow gasket
    # channels and hinged access doors. No real registration or operator marks.
    paint.plate(0,1.754,5.73,1.76,.761,.081,.096,cherry)
    paint.plate(0,1.754,5.757,1.691,.709,.063,.072,seal)
    for j in range(13):
        y=1.442+j*.052
        paint.box(0,y,5.793,1.622,.025,.044,red)
        paint.box(0,y+.012,5.805,1.608,.004,.013,vermilion)
    for x in (-.425,0,.425):
        paint.box(x,1.741,5.789,.027,.669,.011,dark)
    paint.plate(0,.877,5.732,1.453,.816,.071,.068,cherry)
    paint.plate(0,.875,5.742,1.422,.777,.07,.057,red)
    paint.plate(0,.811,5.774,.91,.251,.027,.06,cherry)
    paint.plate(0,.806,5.784,.856,.199,.02,.035,seal)
    display(0,.806,5.796,.549,.182,(1,0),fleet)
    paint.plate(0,.371,5.739,1.641,.184,.087,.055,cherry)
    paint.plate(0,.368,5.766,1.627,.142,.041,.059,red)
    paint.plate(0,.248,5.71,1.764,.077,.07,.027,dark)
    # Recessed black destination panel. The repeated number is readable
    # through the rear screen even at typical chase-camera distances.
    paint.plate(0,2.608,5.745,1.892,.53,.063,.075,seal)
    display(0,2.608,5.782,1.811,.387,(1,0),route)
    paint.plate(0,3.955,5.694,.805,.087,.081,.025,dark)
    tails.plate(0,3.956,5.739,.742,.048,.026,.018,0xff1515)
    for s in (-1,1):
        x=.917*s
        paint.plate(x,.884,5.696,.283,.995,.135,.131,seal,5)
        paint.plate(x,.879,5.758,.224,.926,.039,.097,0x5e0918,5)
        for j,(y,col) in enumerate(((.582,0xff261a),(.774,0xc5c9c7),(1.006,0xff1107),(1.201,0xff9b29))):
            hardware.tube((x,y,5.775),(x,y,5.794),.084,0x48464a,16)
            obj=tails if j in (0,2) else paint
            obj.tube((x,y,5.787),(x,y,5.821),.071,col,20,.068)
            if j==3:
                display(x,y,5.823,.09,.03,(1,0),indicator)
            for i in (-1,0,1):
                hardware.box(x,y+i*.031,5.824,.096,.004,.006,0x63272a if j!=1 else silver)
        tails.plate(s*1.057,2.538,5.619,.061,.274,.051,.024,0xff0404)
        for y in (.578,1.161):
            hardware.box(.596*s,y,5.78,.096,.044,.023,nickel)
            paint.box(.596*s,y,5.796,.066,.012,.011,seal)
        paint.box(s*.489,.414,5.79,.21,.041,.012,0x9e1c20)
        hardware.box(s*.839,.257,5.704,.09,.049,.029,0x545a63)

def upholstery():
    # The same small atlas supplies the woven seat face and neutral skin
    # shading. Vertex tints supply the actual upholstery and skin colours.
    w=256
    pixels=array('f',[1.])*(w*w*4)
    def pixel(i,j,r,g,b):
        k=4*(i+j*w)
        pixels[k],pixels[k+1],pixels[k+2]=r,g,b
    for j in range(w):
        for i in range(128):
            u,v=i%32,j%32
            a=.94 if (i+3*j)%5 else .86
            col=(.104,.202,.339)
            m=abs(u-16)+abs(v-16)
            if m in (7,8,9):
                col=(.16,.456,.56)
            elif 12<=m<=14 and (u<16)==(v<16):
                col=(.457,.58,.63)
            elif m<4 or m>29:
                col=(.86,.373,.184) if (i//32+j//32)%2 else (.726,.59,.272)
            pixel(i,j,*[p*a for p in col])
    # One face spans 18 x 23 cm. Use the brow, orbital and cheek contours
    # directly on the curved head so no separate eye or lip pieces can float.
    for j in range(128):
        for i in range(128):
            u,v=abs(i-63.5),j-70
            shade=1-.115*(u/64)**2
            if ((u-25)/17)**2+(v/8)**2<1:
                shade*=.898
            col=(shade,shade,shade)
            if abs(v-8+.015*(u-24)**2)<1.55 and abs(u-25)<12:col=(.254,.18,.16)
            if ((u-25)/8)**2+(v/2.95)**2<1:
                col=(1.,1.,1.) if abs(u-25)>3 else (.067,.08,.11)
                if v>1:col=(.117,.093,.086)
            if (u-5)**2+(v+18)**2<5:col=(.49,.405,.368)
            if abs(v+30-.013*u**2)<1.69 and u<16:col=(.59,.277,.283)
            pixel(128+i,128+j,*col)
    tex=bpy.data.images.new('Woven seat and portrait',width=w,height=w,alpha=False)
    tex.pixels.foreach_set(pixels)
    tex.pack()
    return tex


def seat(x,h,z,cloth=navy):
    # Moulded back and separate cushion. The back rolls toward the passenger
    # at the top. Its coloured edging stays visible from the upper front row.
    def back(y,w,d,o):
        return [(x+i*w,h+y,z+o+k*d) for i,k in ((-1,-1),(1,-1),(1,1),(-1,1))]
    cabin.skin([back(.366,.187,.047,.175),back(.56,.21,.051,.185),
                back(1.062,.205,.044,.244),back(1.126,.155,.032,.239)],
               [dark,cloth,cloth,0x58788c],caps=True)
    cabin.box(x,h+.411,z-.027,.407,.096,.425,cloth)
    if cloth==navy:
        cushion=[(x+i*.186,h+y,z+d) for i,y,d in
                 ((-1,.59,.128),(-1,1.048,.193),(1,1.048,.193),(1,.59,.128))]
        cabin.mesh(cushion,[(0,1,2,3)],0xffffff,
                   uv=[(.013,.023),(.013,.967),(.481,.967),(.481,.023)])
    cabin.box(x,h+.22,z+.078,.097,.403,.133,rubber,caps=False)


def rider(x,h,z,index):
    # Shared proportions, varied faces, outerwear, haircuts and seated poses.
    driver=index==0
    coat=(0x243b52,0xa86c30,0x62415a,0x253738,0x836052,0x395986,
          0x6d3742,0x4a545f,0x2f6059,0x76584c,0x4d4c7a)[index%11]
    skin=(0x996345,0xe1ab86,0x814831,0xd19971,0x794330,0xc78551,0xb47e65)[index%7]
    hair=(0x241e1e,0x572e23,0x1a1412,0x51433b,0x201719,0x897365)[index%6]
    pants=0x232739 if index%3 else 0x303742
    reading=index in (1,5,7,10)
    on_call=index in (4,9)
    scarf=index in (2,3,8)
    slouch=.012*(index%4)+(.019 if reading else 0)
    lean=.026*cos(4*index) if not driver else 0
    z-=.039
    def section(y,w,d,offset=0,n=8):
        return [(x+w*cos(tau*i/n),h+y,z+offset+d*sin(tau*i/n)) for i in range(n)]
    def shoulders(y,w,d):
        return [(u+lean,v,b) for u,v,b in section(y-slouch,w,d,-slouch)]
    cabin.skin([section(.43,.145,.114),section(.7,.154,.123),
                shoulders(.901,.206,.128),shoulders(.959,.196,.113),
                shoulders(1.005,.112,.081)],coat,caps=True)
    cabin.tube((x,h+.953-slouch,z-slouch),(x,h+1.099-slouch,z-slouch-.026),.061,skin,7,caps=False)
    if scarf:
        wrap_color=0x30767a if index==2 else 0x97432c
        cabin.skin([shoulders(.938,.129,.147),shoulders(.981,.144,.136),
                    shoulders(1.046,.103,.094)],wrap_color,caps=True)
        cabin.mesh([(x+lean+a,h+b-slouch,z+c-slouch) for a,b,c in
                    ((-.104,.953,-.134),(-.027,.953,-.155),(.051,.704,-.141),(-.027,.689,-.136))],
                   [(0,1,2,3)],wrap_color)
    # Head with a defined chin, cheeks, eye line and a short taper at the nose.
    skull=h+1.166-slouch
    face=z-.041-slouch
    start=len(cabin.points)
    def skullrow(y,w,d,v):
        return section(y+skull-h,w,d,face-z+v,12)
    contours=[(-.125,.043,.043,-.035),(-.079,.077,.086,-.011),
              (.005,.09,.102,0),(.071,.089,.103,.008),(.115,.061,.079,.007)]
    # Unwrap the visible front half. The seam is at the back of the head.
    rows,uv=[],[]
    for y,w,d,v in contours:
        row=skullrow(y,w,d,v)
        rows.append(row[3:]+row[:4])
        for i in range(13):
            u=sin(max(-pi/2,min(pi/2,(i-6)*pi/6)))
            uv.append((.749+.229*u,.5+.49*(y+.125)/.24))
    cabin.skin(rows,skin,closed=False,caps=False,uv=uv)
    cabin.mesh(rows[0][:-1],[tuple(range(12))],skin)
    crown=skullrow(.077,.095,.109,.008)
    for k,(u,v,w) in enumerate(crown):
        crown[k]=(u,v-.067*(1+sin(tau*k/12))-.014*cos(tau*k/12+index),w)
    cabin.skin([crown,skullrow(.093,.087,.102,.008),skullrow(.128,.053,.071,.011)],
               hair,caps=True)
    for s in (-1,1):
        cabin.ellipsoid(x+s*.088,skull-.018,face+.012,.011,.029,.02,skin,5,3)
    if index%4==1:
        cabin.ellipsoid(x,skull-.045,face+.079,.109,.178,.073,hair,9,4)
        for side in (-1,1):
            cabin.ellipsoid(x+side*.086,skull-.044,face+.021,.028,.132,.076,hair,6,4)
    if index%4==2:
        cabin.ellipsoid(x,skull+.112,face+.07,.072,.081,.072,hair,7,3)
    cabin.mesh([(x+a,skull+b,face+c) for a,b,c in ((0,.009,-.099),(-.018,-.029,-.098),
                (0,-.028,-.119),(.018,-.029,-.098),(0,-.037,-.098))],
               [(0,2,1),(0,3,2),(1,2,4),(2,3,4)],skin,True)
    yaw=0 if driver else .51*sin(index*2.47)
    nod=-.357 if reading else .045*sin(index*3.65)
    for k in range(start,len(cabin.points)):
        a,b,c=cabin.points[k]
        dx,dy,dz=a-x,c-skull,-b-face
        dz,dy=dz*cos(nod)+dy*sin(nod),dy*cos(nod)-dz*sin(nod)
        cabin.points[k]=(x+lean+dx*cos(yaw)+dz*sin(yaw),-face-dz*cos(yaw)+dx*sin(yaw),skull+dy)
    if reading:
        # A paperback with separate covers and turned pages.
        for side in (-1,1):
            u=x+side*.119
            cabin.quad((x,h+.74,z-.323),(u,h+.76,z-.287),(u,h+.918,z-.4),
                       (x,h+.896,z-.433),warm)
            cabin.quad((x,h+.739,z-.33),(x,h+.901,z-.445),(u,h+.921,z-.41),
                       (u,h+.754,z-.299),0x825138)
    elif on_call:
        cabin.box(x+.121,h+1.105-slouch,z-.083,.015,.149,.071,ink)
    for s in (-1,1):
        # Hands on the wheel or resting above the knees.
        elbow=(x+lean+s*.201,h+.705,z-.129)
        wrist=(x+s*(.183 if driver else .106),h+(.748 if driver else .596),z-(.346 if driver else .326))
        if reading:
            wrist=(x+s*.114,h+.795,z-.328)
        elif on_call and s>0:
            elbow=(x+.237,h+.789,z-.208)
            wrist=(x+.145,h+1.096-slouch,z-.079)
        cabin.tube((x+lean+s*.157,h+.91-slouch,z-slouch),elbow,.071,coat,7,.05,caps=False)
        cabin.tube(elbow,wrist,.052,coat,6,.04,caps=False)
        cabin.ellipsoid(*wrist,.049,.042,.063,skin,6,3)
        knee=(x+s*.106,h+.446,z-.344)
        cabin.tube((x+s*.076,h+.512,z+.05),knee,.084,pants,6,.067,caps=False)
        cabin.tube(knee,(x+s*.11,h+.083,z-.316),.069,pants,6,.044,caps=False)
        cabin.box(x+s*.11,h+.055,z-.37,.112,.093,.217,ink)
    if driver:
        cabin.mesh([(x-.076,h+.986,z-.112),(x+.076,h+.986,z-.112),
                    (x,h+.82,z-.142)],[(0,1,2)],0x9aafbf)
        cabin.mesh([(x-.019,h+.975,z-.123),(x+.019,h+.975,z-.123),
                    (x,h+.832,z-.146)],[(0,1,2)],0x633945)
        for s in (-1,1):
            v=[(x+s*a,h+b,z+c) for a,b,c in
               ((.084,.995,-.094),(.124,.941,-.114),(.019,.822,-.135))]
            cabin.mesh(v,[(0,1,2)[::s]],0x304a5f)
        cabin.box(x+.104,h+.882,z-.114,.069,.04,.02,warm)


def saloon():
    # Rear floor rises over the twin tyres. Open staircase and landing have
    # matching deck cutouts as well as balustrades at both levels.
    cabin.box(0,.415,2.398,2.406,.229,.357,0x5c5f64)
    cabin.pad(0,.506,4.062,2.406,.341,2.998,.338,0x52565f)
    for y,z in ((.531,2.237),(.683,2.585)):
        cabin.box(0,y,z,2.126,.016,.034,amber)
    for i in range(12):
        z=-2.808+i*.201
        y=.384+(i+1)*2.018/12
        cabin.box(.742,(y+.384)*.5,z,.87,y-.384,.204,0x494e57)
        cabin.box(.742,y,z-.08,.85,.012,.042,amber)
    for x in (.344,1.119):
        cabin.tube((x,1.395,-2.891),(x,3.306,-.518),.024,yellow)
        for i in (0,4,8,11):
            cabin.tube((x,.54+.168*i,-2.804+i*.201),(x,1.452+i*.164,-2.804+i*.201),
                       .019,yellow,6)
    cabin.box(.322,2.706,-1.723,.055,.633,2.423,0x55636b)
    cabin.tube((.307,3.214,-2.868),(.307,3.214,-.517),.025,yellow)
    cabin.box(.75,2.719,-2.892,.856,.639,.083,navy)
    cabin.tube((.305,3.14,-2.892),(1.165,3.14,-2.892),.026,yellow)
    # Cantilevered pairs flank a 56 cm aisle. Omit the four bays over the stairs.
    upper=2.402
    people={(-1,0):1,(1,0):2,(-1,3):3,(1,7):4,(-1,8):5,
            (1,8):6,(1,10):7,(-1,12):8}
    for deck in range(2):
        for j in range(14):
            z=-4.74+j*.76
            for s in (-1,1):
                if deck==1:
                    if s>0 and 3<=j<=5:continue
                    h=upper
                else:
                    if j<7:continue
                    h=.384 if j<10 else .677
                for x in (.514,.955):
                    seat(s*x,h,z)
                cabin.tube((s*.358,h+1.131,z+.232),(s*.62,h+1.131,z+.232),.021,yellow,6)
                person=people.get((s,j)) if deck else {(1,8):9,(-1,10):10,(1,12):11}.get((s,j))
                if person is not None:
                    rider(s*.954,h,z,person)
        for s in (-1,1):
            ceiling=4.026 if deck else 2.209
            for a,b in ((-5.21,-3.019),(-2.84,-.57),(-.4,2.01),(2.19,5.161)):
                if a==-2.84 and s>0 and deck==0:continue
                cabin.box(s*.621,ceiling,(a+b)/2,.162,.042,b-a,0x726e68)
                canopy_strip(s*.621,ceiling-.023,(a+b)/2,.093,b-a-.13)
            for z in (-3.018,-.622,1.864,4.433):
                if deck and s==1 and z==-.622:continue
                h=upper if deck else .384
                cabin.tube((s*.303,h,z),(s*.303,ceiling,z),.018,yellow,6)
            cabin.tube((s*.306,ceiling-.169,-4.893),(s*.306,ceiling-.169,5.03),.018,yellow,7)
    # Door posts, stop-request pads and the wheelchair bay.
    for z in (-4.144,-1.985,-.612):
        cabin.tube((-.974,.379,z),(-.974,2.236,z),.022,yellow)
        cabin.box(-.974,1.272,z,.059,.093,.055,red)
    cabin.box(-1.164,.782,.035,.121,.73,1.055,navy)
    cabin.tube((-1.097,1.189,-.526),(-1.097,1.189,.528),.027,yellow)
    # Full-height driver's partition, cashless validator and raised seat.
    cabin.box(.554,.493,-4.273,1.079,.229,.678,ink)
    cabin.box(.561,1.262,-4.037,1.046,1.724,.066,dark)
    cabin.box(.023,.791,-4.421,.063,.765,.761,dark)
    cabin.tube((-.011,.497,-4.017),(-.011,2.247,-4.017),.021,yellow)
    seat(.567,.584,-4.436,ink)
    rider(.567,.584,-4.436,0)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell()
    sides()
    nose()
    engine()
    saloon()
    wheel_pair(front,False)
    wheel_pair(rear,True)
    paint.object(finish('BusCoachwork',.222,.295))
    cabin.object(finish('BusCabin',.724,.025,glow=0x241c12,strength=.89,diffuse=upholstery()))
    hardware.object(finish('BusHardware',.24,.73))
    glass.object(finish('BusGlass',.094,.31,color=0x415968,alpha=.385,both=True))
    signs.object(finish('BusSigns',.38,image=matrix(),strength=2.18))
    heads.object(finish('BusHeadlamps',.164,color=0xfbe8b6,glow=0xffefd1,strength=4.4))
    tails.object(finish('BusTails',.184,color=0xde0c10,glow=0xff0202,strength=1.27))
    rolling=finish('BusWheels',.426,.264)
    front.object(rolling,axle('BusFrontAxle',axles[0]))
    rear.object(rolling,axle('BusRearAxle',axles[1]))
    save()


if __name__=='__main__':
    build()
