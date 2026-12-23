"""St Paul's. Origin from OSM dome part 1329226680, west bell towers 1329248932/1329260776."""
from common import at,box,pin,rod,submit,taper,pi,tau,cos,sin,gold

X,Y,Z,A=1556.8,16.87,-1493.0,-.132
portland='b8afa0'
light='d5cebb'
cap='e6dcc6'
recess='786d5e'
soot='4a453e'
glass='444445'
lead='655f56'
roof='74746f'
rib='92938e'
dark='2e2b29'
worn='9e9381'
bronze='554132'

def place(x=0,z=0,a=0):
    at(X+x*cos(A)-z*sin(A),Y,Z+x*sin(A)+z*cos(A),A+a)

def face(x,y,z,w,h,c):
    u,v=x-w/2,x+w/2
    submit([(u,y,z),(v,y,z),(v,y+h,z),(u,y+h,z)],[(0,1,2,3)],c)

def column(x,y,z,r,h):
    pin(x,y,z,1.34*r,h*.053,portland,10)
    pin(x,y+h*.053,z,r*1.25,h*.015,cap,10,r)
    pin(x,y+.068*h,z,r,h*.824,light,12,r*.84)
    pin(x,y+h*.892,z,r*1.02,h*.016,worn,10)
    pin(x,y+h*.908,z,r*.91,h*.06,cap,10,r*1.44)
    box(x,y+h*.968,z,r*2.95,h*.032,2.95*r,light)
    if h>11:
        for i in range(6):
            a=tau*i/6
            pin(x+r*cos(a),y+h*.918,z+r*sin(a),r*.19,h*.041,portland,5,r*.43)

def figure(x,y,z,h):
    s=1 if round(x)%2 else -1
    box(x,y,z,.32*h,h*.09,.32*h,portland)
    pin(x,y+.09*h,z,.2*h,.49*h,light,6,.105*h)
    pin(x,y+.58*h,z,.105*h,.23*h,light,6,.151*h)
    pin(x-s*h*.019,y+.8*h,z,.069*h,.14*h,cap,7,.086*h)
    pin(x-s*h*.019,y+.94*h,z,.089*h,.06*h,light,7,.03*h)
    rod((x-s*h*.18,y+h*.43,z+.07*h),(x+s*h*.09,y+h*.8,z+.102*h),h*.064,cap,5)
    elbow=x+s*h*(.226 if x>0 else .161)
    rod((elbow,y+h*.59,z+.071*h),(x+s*h*.092,y+h*.803,z),h*.054,light,5)
    rod((elbow,y+h*.59,z+.071*h),(x+s*h*.044,y+h*.579,z+.159*h),h*.048,light,5)
    rod((x+s*h*.104,y+h*.514,z+.072*h),(x+s*h*.136,y+h*.163,z+.122*h),h*.04,cap,5)

def arch(x,y,z,r,c,stone,bar=.23,n=12):
    outer=r+bar
    pts=[(x+radius*cos(pi*j/n),y+radius*sin(pi*j/n),depth)
         for j in range(n+1) for radius,depth in ((r,z),(r,z+.24),(outer,z+.24),(outer,z-.055))]
    submit(pts,[(i,i+4,i+5,i+1) for i in range(4*n) if i%4!=3],stone)
    submit(pts[::4],[tuple(range(n+1))],c)

def window(x,y,z,w,h):
    # Thin leads and radial bars sit inside projecting arch mouldings.
    r=w*.5
    spring=y+h-r
    face(x,y,z,w,h-r,glass)
    arch(x,spring,z,r,glass,light)
    for s in (-1,1):
        box(x+s*(r+.117),y,z,.24,h-r,.49,light)
        box(x+s*(r+.14),spring-.19,z,.49,.26,.61,cap)
    for i in range(-2,3):
        u=i*w/6
        face(x+u,y,z+.043,.053,h-r+(r*r-u*u)**.5,lead)
    for i in range(1,12):
        v=h*i/12
        span=w if v<h-r else 2*(r*r-(v-h+r)**2)**.5
        face(x,y+v,z+.051,span,.059,rib if i%3==0 else lead)
    taper(x,y+h-.25,z+.102,.38,.71,.44,.71,.7,cap)
    box(x,y-.33,z,w+.96,.36,.78,cap)
    box(x,y-.51,z,w+.83,.18,.64,worn)
    # Swags on the spandrel. The sculpted keystone hides the joint.
    pin(x,y-1.28,z+.17,.19,.76,light,5,.38)
    for s in [-1,1]:
        def q(k):
            return (x+w*s*(.04+.102*k),y-.63-.52*sin(k*pi/4),z+.18)
        for j in range(4):
            rod(q(j),q(j+1),.126,light,5)
        pin(x+s*.262*w,y-1.39,z+.226,.103,.388,cap,5,.159)
        taper(x+s*.53*w,y-1.46,z,.28,1.06,.45,.49,.74,portland)

def niche(x,z,w):
    # Blind windows on the upper screen wall, each with a small dark
    # panel below and an individual projecting triangular hood above.
    r=w*.383
    face(x,19.13,z,w,8.34,worn)
    face(x,19.28,z+.027,w-.33,7.75,light)
    box(x,19.4,z+.063,w*.64,1.54,.2,soot)
    for s in [-1,1]:
        face(x+s*w*.148,19.47,z+.196,w*.241,1.364,bronze)
    for k in range(1,4):face(x,19.4+k*.376,z+.242,w*.53,.048,worn)
    face(x,21.6,z+.078,2*r,3.19,worn)
    arch(x,24.79,z+.078,r,worn,portland,.163,8)
    box(x,21.5,z+.083,w*.93,.21,.5,cap)
    for s in (-1,1):
        box(x+s*w*.5,19.07,z,.314,7.72,.55,light)
        rod((x+s*w*.72,27.26,z+.18),(x,28.39,z+.18),.218,cap,5)
        rod((x+s*w*.55,27.4,z+.14),(x,28.18,z+.14),.105,worn,4)
    box(x,26.72,z,w*1.25,.35,.67,light)
    box(x,27.07,z,w*1.44,.22,.91,cap)
    taper(x,20.91,z+.12,.35,.73,.31,.73,.71,light)

def pilaster(x,z):
    for y,h,r in [(1.85,13.56,.92),(18.04,10.87,.86)]:
        box(x,y,z,r,h,.88,light)
        box(x,y,z,r*1.32,.41,1.18,cap)
        box(x,y+h-1.44,z,r*1.12,.14,1,worn)
        taper(x,y+h-1.31,z,r,.94,.985,1.34*r,1.31,portland)
        box(x,y+h-.37,z,r*1.68,.37,1.47,cap)
        for s in (-1,1):
            pin(x+s*.343*r,y+h-1.31,z+.52,.095,.69,light,5,.207)

def course(x,z,l,railing=True):
    for y,d,h,c in [(-1,1.1,2.57,worn),(1.57,1.51,.41,light),(15.4,1.52,.37,light),
                    (15.77,.91,.84,portland),(16.61,1.31,.33,recess),(16.94,1.8,.42,portland),
                    (17.36,2.09,.32,cap),(17.68,1.53,.5,portland),
                    (28.91,1.31,.41,light),(29.32,1.49,.46,recess),(29.78,1.57,.52,light),
                    (30.3,2.17,.46,cap)]:
        box(x,y,z,l,h,d,c)
    n=round(l/.92)
    for i in range(n):
        u=x+l*((i+.5)/n-.5)
        for y in [16.43,29.29]:
            box(u,y,z+.71,.41,.52,.42,light)
        if railing:
            pin(u,30.76,z,.163,1.52,portland,5,.236)
    if railing:
        box(x,32.28,z,l,.45,1.52,light)
        for s in [-1,1]:box(x+s*(l*.5-.65),30.76,z,1.29,1.52,1.14,portland)

def bay(x,z,span):
    window(x,4.61,z+.093,min(3.62,span*.505),9.39)
    niche(x,z+.094,min(3.7,span*.51))
    for s in [-1,1]:pilaster(x+s*(span/2-.73),z)

def portal(x,y,z,w,h):
    # Deep, panelled bronze double doors, stone architrave and transom.
    box(x,y,z,w+1.4,h+1.02,.28,soot)
    box(x,y,z+.18,w,h,.16,dark)
    for s in [-1,1]:
        u=x+s*w*.244
        for i in range(4):
            v=y+(i+.087)*h*.25
            box(u,v,z+.28,.413*w,.204*h,.13,bronze)
            face(u,v+.18,z+.365,.342*w,.204*h-.36,dark)
            face(u,v+.25,z+.39,.31*w,.204*h-.5,bronze)
        box(x+s*(w*.5+.59),y,z+.15,.47,h+1.01,.85,light)
        rod((x+s*.22,y+1.2,z+.48),(x+s*.22,y+1.94,z+.48),.057,gold,6)
    box(x,y+h,z+.18,w+.83,.26,.56,worn)
    box(x,y+h+.26,z+.13,w+1.69,.71,.91,portland)
    box(x,y+h+.97,z+.21,w+2.58,.46,1.323,cap)

def drum():
    place()
    pin(0,25,0,25,13,portland,64,22)
    pin(0,38.3,0,19.6,15.5,soot,64)
    for y,r,h,m in [(34,24,1,light),(35,23.5,1,soot),(36,23.6,1.7,portland),(37.7,23.9,.62,light),
                     (53.6,22.2,1.4,portland),(55,22.84,.68,cap),(55.68,21.88,.56,soot),
                     (56.2,20.6,1.3,light),(57.5,18.6,6.9,portland),(64.4,19.25,.48,soot),(64.88,19.52,.66,light)]:
        pin(0,y,0,r,h,m,64)
    # Paired rings of openings, balustrade and lead ribs.
    for j in range(32):
        a=tau*j/32
        place(0,0,a)
        column(21,38.2,0,.81,15.4)
        if j%4==0:
            box(19.83,38.25,0,2.65,15.38,3.2,portland)
            box(21.2,41,0,.16,10.8,1.8,recess)
        place(0,0,a+pi/32)
        box(19.63,41,0,.18,11.8,2.12,glass if j%5 else bronze)
        for y in (43,48):box(19.8,y,0,.16,.14,2.21,portland)
        box(19.75,41,0,.191,11.8,.093,worn)
        for u in (-1.24,1.24):
            box(19.74,40.87,u,.27,11.75,.32,worn)
        box(18.58,59.4,0,.23,3.83,2.93,light)
        box(18.73,59.83,0,.24,2.95,2.43,recess)
        box(18.9,60.13,0,.15,2.31,1.92,dark)
        for k in range(6):
            pin(21.55,55.61,(k-2.5)*.702,.155,1.24,portland,5)
        box(21.5,56.78,0,.44,.25,4.32,light)
        box(21.53,55.84,2.103,.614,1.18,.62,portland)
        for u in [-1.7,-.85,0,.85,1.7]:
            box(22.237,54.71,u,.4,.389,.459,light)
        for n in range(14):
            def q(m):
                v=m*1.353/14
                return (18.95*cos(v),65.53+19.85*sin(v),0)
            rod(q(n),q(n+1),.215 if j%2==0 else .127,rib,5)
    place()
    for j in range(14):
        a,b=1.353*j/14,1.353*(j+1)/14
        pin(0,65.53+19.85*sin(a),0,18.86*cos(a),19.85*(sin(b)-sin(a)),roof,96,18.86*cos(b))
    for y,r,h,c,r2 in [(84.85,5.04,.95,soot,5.04),(85.8,5.14,.5,cap,5.14),(86.3,4.66,2,portland,4.66),
                        (88.3,3.32,6.2,glass,3.32),(94.5,4.41,.75,light,4.41),(95.25,3.69,3.6,portland,3.69),
                        (98.85,3.91,.43,cap,3.91),(99.28,3.58,2.14,rib,2.71),(101.42,2.71,1.03,roof,.89),
                        (102.45,.96,2.2,gold,.56),(104.65,.57,1.08,gold,1.14),(105.73,1.14,.98,gold,.48),
                        (106.71,.23,4.29,gold,.23)]:
        pin(0,y,0,r,h,c,16,r2)
    for j in range(8):
        place(0,0,j*tau/8)
        column(3.61,88.3,0,.42,6.2)
        box(3.61,96.18,0,.4,1.94,1.37,glass)
        pin(4.31,94.78,0,.26,1.73,portland,7,.035)
    place()
    rod((-1.63,109.44,0),(1.63,109.44,0),.17,gold)
    rod((0,109.44,-1.63),(0,109.44,1.63),.17,gold)


def pediment(z,w,y,h,west=False):
    a=w/2
    pts=[(x,v,z+dz) for dz in [-1.4,1.4] for x,v in [(-a,y),(a,y),(0,y+h)]]
    submit(pts,[(2,1,0),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)],portland)
    box(0,y-.74,z,w+.12,.76,3.27,light)
    for sign in [-1,1]:
        rod((0,y+h,z+1.42),(a*sign,y,z+1.42),.394,cap,6)
        rod((0,y+h-.67,z+1.375),(a*sign,y-.67,z+1.375),.188,recess,5)
        for j in range(1,14):
            x=j*a/14
            box(sign*x,y+h*(1-j/14)-.76,z+1.49,.31,.48,.3,light)
        box(sign*a,y,z,1.35,.52,1.41,portland)
        figure(sign*a,y+.5,z,3.16)
    if west:
        for i in range(-5,6):
            x=i*a/7
            height=(6.16-abs(i))*(.641 if i%2 else .739)
            figure(x,y+.11,z+1.4,height)
            if i%2==0:
                rod((x-1,y+.17,z+1.61),(x+.74,y+height*.62,z+1.67),.37,light)
                figure(x-.71,y+.14,z+1.68,height*.51)
            else:
                rod((x+.72,y+.17,z+1.61),(x-.68,y+height*.37,z+1.67),.28,portland)
        figure(0,y+h,z,4.7)
    else:
        # Phoenix relief in the south pediment.
        for i in range(8):
            for s in [-1,1]:
                rod((s*.19,y+.59,z+1.46),(s*(1+i*.546),y+2.76-i*.182,z+1.52),
                    .38,light if i%2 else cap,6,.06)
        pin(0,y+.2,z+1.49,.88,2.8,light,7,.24)
        figure(0,y+h,z,3.81)

def transept(front):
    place(0,0,0 if front else pi)
    box(0,-1,30.75,35,31.7,11.5,portland)
    course(0,36.5,35.53,False)
    for s in (-1,1):
        bay(12.85*s,36.5,8.6)
        pilaster(s*6.34,36.5)
        # Narrow blind panels flank the broad central window.
        face(s*4.42,20.63,36.61,1.68,5.47,worn)
        arch(s*4.42,26.1,36.61,.84,worn,light,.12,8)
        box(s*4.42,20.37,36.71,2.42,.46,.68,light)
    window(0,20.33,36.59,5.36,8.16)
    portal(0,1.98,36.55,3.83,9.17)
    face(0,13.09,36.62,5.76,1.08,worn)
    # Six columns and an elliptical stepped portico returning into the nave.
    for i in range(6):
        a=(i-2.5)*pi/5
        column(7.49*sin(a),2.1,36.96+6.43*cos(a),.76,14.51)
    for r,y,h,c in [(8.59,16.61,.56,recess),(8.84,17.17,.52,light),(8.59,17.69,.92,portland),
                    (8.71,18.61,.19,soot),(8.97,18.8,.39,light)]:
        pin(0,y,35.03,r+.49,h,c,36)
    pediment(35.42,20.63,30.96,4.49)
    # Carry the plinth beneath the lowest sampled pavement grade.
    pin(0,-1.41,34.99,13.11,.78,worn,40)
    for i in range(-3,10):
        pin(0,.21*i,34.99,12.39-i*.32,.21,light if i%3==1 else portland,40)
    for s in (-1,1):
        place(17.5*s,(30.75 if front else -30.75),-s*pi/2)
        course(0,0,11.5)
        for k in (-1,1):
            pilaster(4.78*k,0)
            pilaster(3.46*k,0)
        window(0,4.62,.095,3.81,9.41)
        niche(0,.1,3.84)

def flat_wall(x,z,theta,length,count):
    place(x,z,theta)
    course(0,0,length)
    step=length/count
    for j in range(count):bay(step*(j+.5)-length/2,0,step)

def apse():
    # Polygonal choir termination. The window axes bisect the arc facets,
    # so the reveal widths and string-course mitres survive a side view.
    radius=10.71
    half=pi/10
    place(59.34,0)
    arc=[(radius*cos(i*half),radius*sin(i*half)) for i in range(-5,6,2)]
    for y,h,scale,c in [(-1,31.7,1,portland),(30.7,3.53,.238,roof)]:
        pts=[(x*k,v,z*k) for k,v in [(1,y),(scale,y+h)] for x,z in arc]
        submit(pts,[(i,i+6,i+7,i+1) for i in range(5)]+[(11,10,9,8,7,6)],c)
    for i in range(-2,3):
        angle=i*2*half
        place(59.34,0,angle-pi/2)
        d=radius*cos(half)
        length=2*radius*sin(half)
        course(0,d,length+.39)
        bay(0,d,length)
    for s in (-1,1):
        flat_wall(59.34,s*13.855,-pi/2,6.29,1)

def oculus(y,z,clock):
    for d,r,h,c in [(0,3.76,.25,worn),(.25,3.53,.23,cap),(.48,3.32,.18,portland),
                    (.66,2.98,.13,light),(.79,2.42 if not clock else 2.86,.05,soot),
                    (.84,2.14 if not clock else 2.72,.053,dark)]:
        rod((0,y,z+d),(0,y,z+d+h),r,c,32)
    n=48
    for i in range(n):
        a=i*tau/n
        rod((3.23*cos(a),y+3.23*sin(a),z+.58),(3.39*cos(a),y+3.39*sin(a),z+.78),.092,light,4)
    if clock:
        for i in range(60):
            a=i*tau/60
            r=2.07 if i%5==0 else 2.407
            rod((r*cos(a),y+r*sin(a),z+.926),(2.52*cos(a),y+2.52*sin(a),z+.926),.077 if i%5==0 else .037,gold,4)
        for a,r in [(.68,1.38),(2.96,2.09)]:
            rod((0,y,z+.961),(r*cos(a),y+r*sin(a),z+.961),.129,gold,6,.054)
        rod((0,y,z+.92),(0,y,z+1.04),.197,gold,8)
    else:
        for i in range(-4,5):
            span=(2.12**2-(i*.474)**2)**.5
            box(0,y+i*.474,z+.89,2*span,.081,.16,soot)
        box(0,y-2.14,z+.89,.083,4.28,.153,soot)

def bell(s):
    place(-77,s*20)
    box(0,-1,0,11.1,38.88,11.1,portland)
    for y,h,d,c in [(1.3,.61,12.4,light),(15.99,.51,12.32,portland),(16.5,.52,12.61,light),
                    (28.89,.44,12.53,recess),(29.33,.52,12.65,light),(29.85,.51,12.87,cap),
                    (37.41,.5,12.18,worn),(37.91,.58,12.47,light)]:
        box(0,y,0,d,h,d,c)
    for j in range(4):
        place(-77,s*20,j*pi/2)
        if j==1 or j==0 and s==1 or j==2 and s==-1:
            for v in (-1,1):
                column(4.56*v,1.9,5.61,.626,14.1)
                column(4.56*v,17,5.61,.59,11.91)
                pilaster(3.17*v,5.52)
                box(4.86*v,30.35,5.6,1.41,7.09,.91,light)
                figure(4.86*v,30.35,6.34,2.47)
            if j==1:
                portal(0,2.08,5.562,2.62,5.16)
                window(0,9.12,5.66,2.97,4.9)
            else:
                window(0,4.62,5.67,3.49,9.44)
            window(0,19.69,5.67,3.23,7.58)
        elif j==3:
            # The east returns project beyond the nave.
            for offset in (-4.84,-3.67,.92,1.94):pilaster(s*offset,5.54)
            window(-1.36*s,4.65,5.67,3.18,9.29)
            niche(-1.36*s,5.66,3.17)
        oculus(33.91,5.6,j==1 and s==1)
    place(-77,s*20)
    for y,r,h,c,r2 in [(38.49,5.9,.65,cap,5.9),(39.14,3.73,9.42,soot,3.73),
                        (48.56,5.62,.73,portland,5.32),(49.29,5.72,.61,cap,5.72),
                        (49.9,4.1,1.18,light,4.1),(51.08,4.38,.45,cap,4.38),
                        (51.53,3.65,3.27,dark,3.65),(54.8,4.5,.52,light,4.5),
                        (55.32,4,1.25,worn,4),(56.57,4.16,.38,cap,4.16),
                        (56.95,4,2.19,rib,2.53),(59.14,2.53,1.14,roof,.51),
                        (60.28,.69,1.21,gold,.51),(61.49,.71,.89,gold,.08)]:
        pin(0,y,0,r,h,c,16,r2)
    for j in range(8):
        place(-77,s*20,j*pi/4)
        column(4.95,39.14,0,.62,9.42)
        column(3.86,51.53,0,.32,3.27)
        pin(5,49.82,0,.47,.58,portland,6,.23)
        pin(5,50.4,0,.51,.91,light,7,.34)
        pin(5,51.31,0,.34,.41,cap,6,.047)
        box(3.78,55.54,0,.43,.74,1.39,recess)
        box(3.97,55.66,0,.15,.49,1.12,portland)
        # Open belfry lights and the smaller arches in the crown.
        place(-77,s*20,(j+.5)*pi/4)
        face(0,40.12,3.812,1.82,6.19,dark)
        arch(0,46.31,3.812,.91,dark,worn,.168,8)
        for sign in [-1,1]:
            box(1.021*sign,40.12,3.803,.246,6.19,.431,worn)
            box(.77*sign,51.57,3.626,.231,2.092,.319,light)
        for i in range(10):box(0,40.17+.566*i,3.83,1.691,.155,.174,lead)
        face(0,51.57,3.71,1.283,2.13,soot)
        arch(0,53.7,3.71,.641,soot,light,.167,8)
        if not j%2:figure(0,49.89,5.09,1.41)

def west():
    place(0,0,pi/2)
    box(0,-1,73,31,31.2,12,worn)
    box(0,-1.28,81.72,49.82,.64,18.47,worn)
    for i in range(-4,13):
        box(0,.16*i,81.72,49.82,.16,15.56-.753*i,portland if i%3 else light)
    for x in (-9.86,0,9.86):
        portal(x,2,79.01,4.25 if x==0 else 3.42,10.69 if x==0 else 8.57)
        window(x,19.64,79.11,4.31 if x==0 else 3.51,8.98)
    for j in range(6):
        x=(j-2.5)*5
        for offset in [-.86,.86]:column(x+offset,2.08,82,.82,14.52)
        column(x,18.31,82,.74,11.89)
        column(x,18.31,80,.71,11.89)
    for y in [16.6,30.2]:
        box(0,y,81,30.7,.96,6.23,portland)
        box(0,y+.96,81,31.1,.31,6.38,worn)
        box(0,y+1.27,81,31.5,.44,6.87,light)
        for i in range(-15,16):box(i,y+.73,84.213,.43,.55,.37,cap)
    pediment(82,30.7,31.91,6.4,True)

def build():
    place()
    box(0,-1,0,48,31.7,50,portland)
    for start,end,w,n in [(-71.45,-24,35,6),(24,59.34,34,4)]:
        place()
        x=(start+end)/2
        l=end-start
        box(x,-1,0,l,31.7,w,portland)
        taper(x,30.7,0,l,4.8,w,l-2,14,roof)
        for s in (-1,1):
            flat_wall(x,s*w/2,0 if s==1 else pi,l,n)
            flat_wall(24*(1 if x>0 else -1),s*(25+w*.5)*.5,-pi*.5 if x>0 else pi*.5,25-w*.5,1)
    for s in (-1,1):
        for v in (-1,1):
            flat_wall(s*20.75,25*v,0 if v==1 else pi,6.5,1)
    apse()
    drum()
    for s in (-1,1):
        bell(s)
        transept(s>0)
    west()
