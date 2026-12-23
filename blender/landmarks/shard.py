"""Glass fins follow the outer edges of OSM building parts 1332249650–64."""
from common import at,box,pin,rod,submit,glow
from random import Random
import math

X,Y,Z=2403.7,3.2,-478.1
# In clockwise order viewed from above, starting at the NW plane.
PERIMETER=[(2376.62,-493.25),(2399.72,-514.6),(2419.72,-504.97),(2435.26,-487.7),
           (2433,-474.13),(2424.30,-453.26),(2407.47,-441.85),(2386.87,-454.84),(2368.23,-466.58)]
HEIGHTS=[310,252,310,260,290,254,310,235,260]
SKINS=['405975','283948','62859d','8ba6b6','688394','49647e','425773','536f83','839aa3']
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
            ratio=1-.887*h/310
            gap=.028+.09*max(0,h-218)/92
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
            # Stepped shards rise on alternating corners above the open spire.
            for j in range(5):
                y=top-j*(top-253)/5
                a=(4-j)*.095 if i%2 else 0
                b=1 if i%2 else 1-(4-j)*.095
                pane(a,b,y-(top-253)/5,y,SKINS[i],.015)
                rod(point(a,y),point(b,y),.073,SILVER,5)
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
            pane(a,b,y,y+.36,PANEL,.077)
            pane(a,b,y+.36,y+.48,SILVER,.085)
            if level in (11,22,34,49,64,69):
                pane(a,b,y-.5,y,GRAPHITE,.08)
            every=(level<29 and level%4!=0) or level in (35,36,67,68)
            if f>0:
                if level%2==0:pane(a,b,y+.5,y+.71,BRIGHT,.1)
                continue
            for j in range(bays):
                if rng.random()>(.47 if every else .13):continue
                c=rng.choice((BRIGHT,glow,'!e5dbb8','94a4ab')) if rng.random()<(.41 if every else .17) else rng.choice((PANEL,'60798a','43586b'))
                pane((j+.1)/bays,(j+.9)/bays,y+.78,y+2.81,c,.142)
    # Lower annex to the south-east, two stepped glazed volumes.
    for x,z,w,d,h in [(21,39,20,22,70),(30,15,14,20,74)]:
        at(X+x,Y,Z+z,.58)
        box(0,-2,0,w,h+2,d,'455e72')
        for level in range(1,h,4):box(0,level,0,w+.38,.3,d+.38,STEEL)
        for j in range(1,w,2):
            for s in [-1,1]:box(j-w/2,0,s*d/2,.11,h,.31,SILVER)
