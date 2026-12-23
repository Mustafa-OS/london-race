"""Shared cut-stone, sculpture and cast-iron details, in game metres."""
from common import *
import common
from contextlib import contextmanager
from functools import lru_cache
from math import floor
import json

rock = 'c9bda9'
light = 'ebe1cc'
joint = '83796c'
recess = '9c907e'
copper = '3c5048'
iron = '172120'

@contextmanager
def frame(x,y,z,a=0):
    X,Y,Z,A=common.origin
    at(X+x*cos(A)-z*sin(A),Y+y,Z+x*sin(A)+z*cos(A),A+a)
    try: yield
    finally: at(X,Y,Z,A)

@lru_cache(None)
def _grid(i,j):
    return json.loads(Path(f'public/tiles/{i}_{j}/collision.bin').read_text('utf8'))['heights']

def grade(u,v):
    X,Y,Z,A=common.origin
    x,z=X+u*cos(A)-v*sin(A),Z+u*sin(A)+v*cos(A)
    i,j=floor(x/250),floor(z/250)
    a=_grid(i,j)
    x,z=x/10-i*25,z/10-j*25
    k=floor(x)+26*floor(z)
    x,z=x%1,z%1
    return (1-z)*((1-x)*a[k]+x*a[k+1])+z*((1-x)*a[k+26]+x*a[k+27])-Y

def loft(rows,col,n=10,pleat=0,caps=True):
    """Profiles give x, y, z, transverse and sagittal radii, bottom to top."""
    pts=[]
    for x,y,z,w,d in rows:
        for i in range(n):
            a=i*tau/n
            r=1-pleat*(i%2)
            pts.append((x+cos(a)*w*r,y,z+sin(a)*d*r))
    fs=[tuple(range(n)),tuple(range(len(pts)-1,len(pts)-n-1,-1))]
    if not caps:fs=[]
    for k in range(len(pts)-n):
        j=k+1 if k%n<n-1 else k+1-n
        fs.append((k,k+n,j+n,j))
    submit(pts,fs,col)

def egg(x,y,z,w,h,d,col,n=8,m=5):
    # Each pole uses one vertex. Hard edges are useful on cut stone.
    pts=[(x,y-h,z),(x,y+h,z)]
    faces=[]
    for i in range(1,m):
        u,v=sin(pi*i/m),cos(pi*i/m)
        start=len(pts)
        for j in range(n):
            a=tau*j/n
            pts.append((x+w*u*cos(a),y-h*v,z+d*u*sin(a)))
            p,q=start+j,start+(j+1)%n
            if i==1:faces.append((0,p,q))
            else:faces.append((p-n,p,q,q-n))
            if i==m-1:faces.append((1,q,p))
    submit(pts,faces,col)

def tube(a,b,r,col,n=5,end=None):
    """Bar whose ends intersect other geometry. Omit invisible end faces."""
    a,b=Vector(a),Vector(b)
    axis=(b-a).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    ring=[u*cos(tau*i/n)+v*sin(tau*i/n) for i in range(n)]
    pts=[a+e*r for e in ring]+[b+e*(end if end is not None else r) for e in ring]
    submit(pts,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],col)

def mould(x,y,z,profile,col,n=10):
    loft([(x,y+v,z,r,r) for v,r in profile],col,n)

def wreath(x,y,z,w,h,r,col=gold,n=16):
    for i in range(n):
        a,b=i*tau/n,(i+1)*tau/n
        rod((x+cos(a)*w,y+sin(a)*h,z),(x+cos(b)*w,y+sin(b)*h,z),r,col,5)

def lamp(x,y,z,r=1,metal=iron):
    def shape(profile,mat=metal):
        mould(x,y,z,[(h*r,b*r) for h,b in profile],mat,6)
    shape([(0,.13),(.1,.15),(.25,.09),(.38,.21),(.46,.215)])
    shape([(.45,.185),(1.14,.317)],lit)
    for j in range(6):
        u,v=r*cos(j*pi/3),r*sin(j*pi/3)
        rod((x+.19*u,y+.45*r,z+.19*v),(x+.32*u,y+1.15*r,z+.32*v),.023*r,metal,5)
    shape([(1.12,.34),(1.18,.39),(1.23,.32),(1.27,.33),(1.41,.12),(1.45,.125),(1.51,.04)])
    shape([(1.5,.04),(1.58,.08),(1.74,.004)],gold)

def shaft(x,y,z,r,h,ionic=False,fluted=True):
    """Plinth, torus, tapered shaft, capital and abacus."""
    box(x,y,z,2.65*r,.32*r,2.65*r,recess)
    mould(x,y,z,[(.29*r,1.24*r),(.41*r,1.3*r),(.51*r,1.26*r),(.57*r,1.07*r),
                 (.77*r,1.05*r),(.86*r,1.18*r),(.97*r,1.16*r),(1.02*r,r)],light,16)
    top=y+h-(1.1 if ionic else 1.93)*r
    loft([(x,y+r,z,r,r),(x,top,z,.83*r,.83*r)],rock,48 if fluted else 16,.045 if fluted else 0)
    mould(x,top,z,[(-.04*r,.89*r),(.07*r,.94*r),(.16*r,.87*r),(.65*r if ionic else 1.54*r,1.19*r)],light,16)
    if not ionic:
        for j in range(10):
            a=tau*j/10
            u,v=r*cos(a),r*sin(a)
            rod((x+.86*u,top+.22*r,z+.86*v),(x+1.17*u,top+.89*r,z+1.17*v),.155*r,rock,6,.245*r)
    for i in (-1,1):
        for j in (-1,1):
            xx,zz=x+i*1.08*r,z+j*.8*r
            yy=y+h-.51*r
            rod((xx,yy,zz-.27*r),(xx,yy,zz+.27*r),.36*r,light,10)
            rod((xx,yy,zz-.295*r),(xx,yy,zz+.295*r),.2*r,recess,10)
            rod((xx,yy,zz-.305*r),(xx,yy,zz+.305*r),.099*r,light,8)
    box(x,y+h-.26*r,z,2.81*r,.26*r,2.81*r,light)

def tunnel(x,y,z,r,rise,top,depth,band=.42,n=23,soffit=recess):
    """Open barrel vault. Separate voussoirs and stepped archivolt both faces."""
    for j in range(n):
        def chord(a,b,offset):
            return [(x+(r+offset)*cos(t),y+(rise+offset)*sin(t)) for t in (a,b)]
        a,b=pi*j/n,pi*(j+1)/n
        p,q=chord(a,b,0)
        for s in (-1,1):
            v=z+s*depth/2
            submit([(*p,v),(*q,v),(q[0],top,v),(p[0],top,v)],[(0,1,2,3) if s<0 else (3,2,1,0)],rock)
            for lo,hi,d,mat in [(0,band,.083,light if j%4 else 'd6cbb9'),(band*.84,band*1.1,.14,light)]:
                key=j==n//2
                o,t=chord(a+.001,b-.001,lo)
                u,w=chord(a+.001,b-.001,hi+(.14 if key else 0))
                points=[(*pt,v+s*f) for f in (-.025,d+(.09 if key else 0)) for pt in (o,t,w,u)]
                faces=[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
                submit(points,faces if s<0 else [f[::-1] for f in faces],mat)
        submit([(*p,z-depth/2),(*q,z-depth/2),(*q,z+depth/2),(*p,z+depth/2)],[(3,2,1,0)],soffit)

def wings(y,w,h,col,fold=1):
    """Shoulders and two overlapping courses of individual primary feathers."""
    for s in (-1,1):
        def pos(u,v,t=0):return (s*u*w,y+v*h,.1+u*fold+t)
        rod(pos(.035,-.15),pos(.56,.57),.14*w,col,8,.065*w)
        for j in range(13):
            k=j/12
            a=pos(.16+.36*(1-k),.47-.71*k)
            b=pos((1-.37*k)*(.96+.05*s),1-1.25*k-.15*k*k+.1*s)
            rod(a,b,w*.091,col,6,.009)
            rod(pos(.05,.14-.43*k,-.11),pos(.61-.23*k,.66-.91*k,-.16),w*.081,col,6,w*.026)

def figure(x,y,z,h,col,pose='robe',angle=0):
    """A hand-shaped allegorical statue, looking down local -Z."""
    with frame(x,y,z,angle):
        def p(a,b,c):return (a*h,b*h,c*h)
        def o(a,b,c,w,d,e,n=7):egg(*p(a,b,c),w*h,d*h,e*h,col,n,5 if n>=9 else 4)
        def limb(a,b,w,r):tube(p(*a),p(*b),w*h,col,7,r*h)
        def drape(rows,n=20):
            loft([tuple(v*h for v in row) for row in rows],col,n,.125)
        seated=pose in ('queen','seated')
        if seated:
            # Bent knees push the cloth well out from the plinth. Pleats fall
            # vertically below them, while the mantle hangs behind the arms.
            drape([(-.011,0,-.183,.316,.196),(.017,.107,-.201,.279,.197),
                   (.026,.234,-.226,.255,.177),(.017,.363,-.211,.221,.214),
                   (0,.416,-.131,.231,.261),(0,.468,-.04,.218,.177),(0,.525,.028,.184,.159)])
            for i in (-1,1):
                o(i*.118,.353,-.328,.101,.108,.084)
                limb((i*.109,.377,-.346),(i*.186,.081,-.346),.087,.049)
                limb((i*.127,.706,.028),(i*.228,.149,-.057),.111,.095)
                limb((i*.142,.442,-.056),(i*.216,.373,-.29),.105,.066)
                limb((i*.244,.351,-.089),(i*.299,.047,-.176),.073,.031)
                o(i*.132,.026,-.364,.087,.041,.105)
        elif pose=='hero':
            for i in (-1,1):
                knee=(i*.096,.281,-.071 if i>0 else .023)
                foot=(i*.131,.062,-.042 if i>0 else .135)
                limb((i*.065,.492,.011),knee,.089,.054)
                limb(knee,foot,.057,.029)
                o(*knee,.058,.057,.054)
                o(i*.131,.03,foot[2]-.044,.049,.039,.103)
            drape([(0,.397,0,.175,.131),(0,.461,0,.156,.139),(-.021,.532,.007,.143,.114)])
            drape([(.094,.108,.107,.137,.061),(.112,.35,.104,.104,.065),(.12,.566,.077,.095,.09),(.119,.806,.021,.073,.039)])
        else:
            drape([(-.045,0,.05,.211,.161),(-.04,.09,.043,.166,.14),(.04,.31,-.044,.132,.106),
                   (0,.49,.012,.148,.11),(-.018,.62,0,.109,.089)])
            for i in (-1,1):o(i*.073,.038,-.098,.056,.039,.108)
        drape([(0,.49,0,.153,.126),(-.023,.627,0,.106,.081),(-.012,.733,-.017,.146,.113),
               (.008,.802,.003,.155,.086),(.01,.825,.002,.079,.065)])
        o(.012,.84,0,.047,.069,.054)
        o(.016,.911,-.029,.064,.077,.068,11)
        o(.018,.935,-.017,.072,.063,.077)
        o(.017,.913,-.09,.014,.019,.019,6)
        if pose in ('queen','seated','hero','angel','robe'):
            o(.017,.886,-.067,.045,.039,.031,7)
            for q in (-1,1):
                o(.015+.031*q,.921,-.082,.023,.011,.012,6)
                o(.017+.046*q,.947,-.063,.029,.037,.037,6)
                o(.012+.045*q,.876,.031,.033,.058,.032,6)
        for s in (-1,1):
            o(.015+s*.043,.901,.02,.029,.078,.049)
            a=(.006+s*.13,.778,0)
            b=(s*.16,.638,-.051)
            c=(s*.082,.575,-.172)
            if pose=='victory' or pose=='peace':
                b=(s*.272,.889 if s==1 else .721,-.083)
                c=(s*.337,1.064 if s==1 else .742,-.181)
            if seated:b,c=(s*.223,.611,.015),(s*.192,.537,-.168)
            if pose=='hero':
                b=(s*.183,.641,-.051)
                c=(.141,.568,-.147) if s==1 else (-.276,.495,-.163)
            if pose=='reins':b,c=(s*.17,.649,-.105),(s*.106,.702,-.248)
            limb(a,b,.056,.036)
            o(*a,.055,.059,.066)
            limb(b,c,.038,.024)
            o(*c,.027,.04,.033)
        if pose=='hero':
            # A broad sash slants across the chest and over the shoulder.
            limb((.133,.78,-.023),(-.077,.611,-.087),.063,.036)
            limb((.142,.754,.018),(.194,.49,-.076),.067,.054)
            o(-.281,.469,-.181,.056,.066,.048)
        if pose=='queen':
            for i in (-1,1):
                limb((i*.137,.794,-.013),(i*.196,.654,-.071),.074,.068)
                limb((i*.188,.652,-.099),(i*.097,.527,-.152),.049,.033)
                o(i*.088,.512,-.178,.043,.036,.055)
            limb((-.088,.466,-.214),(.129,.463,-.202),.037,.029)
            o(.012,.841,.078,.104,.111,.069)
            mould(.016*h,.953*h,-.03*h,[(0,.063*h),(.063*h,.084*h),(.096*h,.013*h)],col)
            limb((.21,.314,-.26),(.165,.84,-.07),.011,.011)
            o(.165,.84,-.07,.026,.032,.026)
        if pose in ('peace','victory','angel'):
            wings(.778*h,(.866 if pose=='peace' else .51)*h,(.498 if pose=='peace' else .59)*h,col,h*.32)
            if pose!='angel':
                limb((.335,1.041,-.178),(.39,1.21,-.211),.008,.007)
                for j in range(5):
                    limb((.34+.011*j,1.072+.025*j,-.18),(.345+(-1)**j*.05+.012*j,1.125+.025*j,-.195),.014,.003)

