"""Glass fins follow the outer edges of OSM building parts 1332249650–64."""
from common import at,box,pin,rod,submit,glow
from random import Random
import math

X,Y,Z=2403.7,3.2,-478.1
# In clockwise order viewed from above, starting at the NW plane.
PERIMETER=[(2376.62,-493.25),(2399.72,-514.6),(2419.72,-504.97),(2435.26,-487.7),
           (2433,-474.13),(2424.30,-453.26),(2407.47,-441.85),(2386.87,-454.84),(2368.23,-466.58)]
HEIGHTS=[310,252,310,260,290,254,310,235,260]
SKINS=['47596a','34424c','5b7483','92a7ae','697e86','516272','475662','60747b','7a8c92']
SILVER='acbec2'
STEEL='698395'
GRAPHITE='28303b'
PANEL='2c4151'
BRIGHT='!ffd79a'
def build():
    rng=Random(2512)
    at(X,Y,Z)
    box(0,-2,0,15,218,16,GRAPHITE)
    box(0,215,0,10,33,10,PANEL)
    for level in range(249,300,4):
        r=4.62-(level-249)*.041
        box(0,level,0,r*2,.35,r*2,STEEL)
        for d in [-1,1]:
            for s in [-1,1]:
                rod((r*d,level,r*s),((r-.16)*d,level+4,(r-.16)*s),.125,SILVER,5)
            rod((-r,level,d*r),(r-.16,level+4,d*(r-.16)),.079,STEEL,5)
            rod((d*r,level,-r),(d*(r-.16),level+4,r-.16),.079,STEEL,5)
    pin(0,295,0,.18,11.3,GRAPHITE)
    pin(0,306.3,0,.22,.34,'!ef3621')
    # Each facet stays planar and is split at its own top. The upper steelwork
    # remains exposed through the slots between the blades.
    for i,(x,z) in enumerate(PERIMETER):
        u,v=PERIMETER[(i+1)%len(PERIMETER)]
        dx,dz=u-x,v-z
        length=math.hypot(dx,dz)
        nx,nz=dz/length,-dx/length
        def point(t,h,bias=0):
            ratio=1-.912*h/310
            gap=.008+.085*max(0,h-218)/92
            d=gap+t*(1-2*gap)
            return ((x-X+dx*d)*ratio+nx*bias,h,(z-Z+dz*d)*ratio+nz*bias)
        def pane(a,b,y,h,col,bias=0):
            pts=[point(a,y,bias),point(a,h,bias),point(b,h,bias),point(b,y,bias)]
            submit(pts,[(0,1,2,3)],col)
            if not bias or bias<.02:
                # A separately inset inner surface keeps the crown visible
                # from within the spire without duplicate indexed faces.
                submit([(x-.08*nx,y,z-.08*nz) for x,y,z in pts],[(3,2,1,0)],PANEL)
        top=HEIGHTS[i]
        pane(0,1,-2,min(253,top),SKINS[i])
        if top>253:
            # Continuous diagonal glass blades and fine steel edge seams.
            h=top-253
            for j in range(12):
                lo,hi=j/12,(j+1)/12
                a,b=(lo*.38,1) if i%2 else (0,1-lo*.38)
                c,d=(hi*.38,1) if i%2 else (0,1-hi*.38)
                pts=[point(a,253+h*lo),point(c,253+h*hi),point(d,253+h*hi),point(b,253+h*lo)]
                submit(pts,[(0,1,2,3)],SKINS[i])
                rod(pts[1],pts[2],.054,SILVER,5)
                for k in (1,2):
                    rod(point(a+(b-a)*k/3,253+h*lo,.024),point(c+(d-c)*k/3,253+h*hi,.024),.038,STEEL,5)
        for n in (0,1):
            t=min(253,top)
            rod(point(n,-1),point(n,t),.176,SILVER,6,.085)
            if top>253:rod(point(n,t),point((.38 if n==0 else .62) if n!=i%2 else n,top),.085,SILVER,6,.055)
            if top<290:rod(point(n,top),point(n,294),.108,STEEL,5,.046)
        bays=round(length/1.44)
        for j in range(1,bays):
            rod(point(j/bays,0,.042),point(j/bays,min(top,253),.042),.048,STEEL,4,.015)
        for level in range(90):
            y=1.22+level*3.46
            if y+3>top:break
            f=max(0,(y-250)/(top-250)) if top>250 else 0
            a,b=(f*.4,1) if i%2 else (0,1-f*.4)
            if y>=253:break
            pane(a,b,y,y+.22,PANEL,.077)
            pane(a,b,y+.22,y+.289,STEEL,.085)
            if level in (11,22,34,49,64,69):
                pane(a,b,y-.5,y,GRAPHITE,.08)
            # Keep occupied offices in contiguous suites.
            if level<29 and level%5!=3:
                start=rng.randrange(bays)
                length=rng.randint(3,8)
                col=rng.choice(('60727b','526571','3f505e','!a18f6d'))
                for j in range(start,min(bays,start+length)):
                    pane((j+.03)/bays,(j+.97)/bays,y+.46,y+2.88,col,.102)
                    if j%3!=2:pane((j+.13)/bays,(j+.89)/bays,y+2.8,y+2.94,'!cfbf97',.149)
            elif level in (35,36,67,68):
                pane(.014,.98,y+.34,y+.52,'!dbc299',.141)
                for j in range(bays):
                    pane((j+.048)/bays,(j+.952)/bays,y+.63,y+2.6,'536574' if j%3 else '7f8584',.14)
            elif 36<level<62 and rng.random()<.48:
                start=rng.randrange(bays-2)
                for j in range(start,start+2):
                    pane((j+.11)/bays,(j+.89)/bays,y+.52,y+2.79,'!baa882',.139)
        for j in range(bays):
            l=(j+.06)/bays;r=(j+.94)/bays
            pane(l,r,.23,4.3,PANEL if j%4 else '657780',.28)
            pane(l,r,4.48,6.51,'!a98e69' if j%4 else '576469',.34)
            rod(point(l,.01,.33),point(l,7,.33),.073,SILVER,6)
            if j%3==0:rod(point(l,8,.32),point(l,4.16,2.82),.053,STEEL,6)
            submit([point(l,4.13,.33),point(l,4.13,2.91),point(r,4.13,2.91),point(r,4.13,.33)],[(0,1,2,3)],'6b8088')
        rod(point(0,4.13,2.92),point(1,4.13,2.92),.127,SILVER,6)
    # Lower annex to the south-east, two stepped glazed volumes.
    for x,z,w,d,h in [(21,39,20,22,70),(30,15,14,20,74)]:
        at(X+x,Y,Z+z,.58)
        box(0,-2,0,w,h+2,d,'455e72')
        for level in range(1,h,4):box(0,level,0,w+.38,.3,d+.38,STEEL)
        for j in range(1,w,2):
            for s in [-1,1]:box(j-w/2,0,s*d/2,.11,h,.31,SILVER)
