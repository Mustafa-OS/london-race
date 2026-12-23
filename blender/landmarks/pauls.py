"""St Paul's. Origin from OSM dome part 1329226680, west bell towers 1329248932/1329260776."""
from common import at,box,pin,rod,submit,taper,pi,tau,cos,sin,gold,glow
X,Y,Z,A=1556.8,16.87,-1493.0,-.132
portland='b8ac96'
light='dccfb6'
cap='efdfc5'
recess='746859'
soot='4b4742'
glass='323440'
roof='56616c'
rib='848987'
dark='2a2a30'

def place(x=0,z=0,a=0):
    at(X+x*cos(A)-z*sin(A),Y,Z+x*sin(A)+z*cos(A),A+a)

def column(x,y,z,r,h):
    pin(x,y,z,1.34*r,h*.068,portland,10)
    pin(x,y+.067*h,z,r,h*.827,light,10,r*.84)
    pin(x,y+h*.893,z,r*.91,h*.075,cap,10,r*1.44)
    box(x,y+h*.968,z,r*2.95,h*.032,2.95*r,light)

def figure(x,y,z,h):
    box(x,y,z,.32*h,h*.1,.32*h,portland)
    pin(x,y+.1*h,z,.18*h,.5*h,light,6,.098*h)
    pin(x,y+.59*h,z,.108*h,.24*h,light,6,.14*h)
    pin(x,y+.81*h,z,.067*h,.19*h,cap,8)
    rod((x-h*.18,y+h*.44,z),(x+h*.12,y+h*.82,z),h*.061,light,5)

def drum():
    place()
    pin(0,25,0,25,13,portland,64,22)
    pin(0,38,0,17.4,17.2,recess,64)
    pin(0,38.3,0,19.6,15.5,soot,64)
    for y,r,h,m in [(34,24,1,light),(35,23.5,1,soot),(36,23.6,1.7,portland),(37.7,23.9,.62,light),
                     (53.6,22.2,1.4,portland),(55,22.84,.68,cap),(55.68,21.88,.56,soot),
                     (56.2,21,1.3,light),(57.5,18.6,6.9,portland),(64.4,19.25,.48,soot),(64.88,19.52,.66,light)]:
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
        box(19.63,41,0,.18,11.8,2.12,glass if j%5 else glow)
        for y in (43,48):box(19.8,y,0,.16,.14,2.21,portland)
        box(18.58,59.4,0,.23,3.83,2.93,light)
        box(18.73,59.83,0,.24,2.95,2.43,recess)
        box(18.9,60.13,0,.15,2.31,1.92,dark)
        for k in range(6):
            pin(21.55,55.61,(k-2.5)*.702,.105,1.24,portland,5)
        box(21.5,56.78,0,.44,.25,4.32,light)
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

def pediment(z,w,y,h):
    a=w/2
    pts=[(x,v,z+dz) for dz in [-1.4,1.4] for x,v in [(-a,y),(a,y),(0,y+h)]]
    submit(pts,[(2,1,0),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)],portland)
    for s in [-1,1]:
        rod((0,y+h,z+1.42),(a*s,y,z+1.42),.53,cap,6)
        rod((0,y+h-.77,z+1.37),(a*s,y-.77,z+1.37),.22,recess,5)
        figure(s*a,y+1,z,3.51)
    for i in range(-6,7):figure(i*a/8,y+.18,z+1.4,(7-abs(i))*.46)
    figure(0,y+h,z,4.7)

def transept(front):
    place(0,0,0 if front else pi)
    box(0,-1,30,35,32,14,portland)
    for i in range(-4,5):
        a=i*pi/8
        column(9.9*sin(a),2.1,36.6+6.68*cos(a),.71,14.3)
    pin(0,16.4,34.5,10.7,.72,soot,48)
    pin(0,17.12,34.5,11.32,.75,light,48)
    for i in range(-3,4):
        column(3.95*i,18,37.2,.64,12.3)
    for i in range(-2,2):
        x=3.97*i+2
        box(x,19,37.1,2.36,9,.35,recess)
        box(x,19.15,37.33,2.03,8.61,.17,glass)
    box(0,30.3,36,31,1.53,5.2,light)
    pediment(36.5,29,31.83,6.25)
    for i in range(10):box(0,.21*i,40,25-i*.44,.215,13-.5*i,portland)

def side(x,length,width,theta):
    place(x,0,theta)
    d=width/2
    for y,depth,h,col in [(1.3,1,.7,light),(15.97,1.3,1.52,portland),(17.5,1.75,.58,light),(29,1.58,.62,soot),(29.62,2.04,1.08,cap),(32.3,1.63,.46,light)]:
        box(0,y,d,length,h,depth,col)
    count=round(length/7.8)
    step=length/count
    for j in range(count):
        u=(j+.5)*step-length/2
        for s in [-1,1]:
            for offset in (.75,1.68):
                xx=u+s*(step/2-offset)
                box(xx,1.91,d,.81,13.84,.91,light)
                box(xx,18,d,.79,10.93,.92,portland)
                for y in (2,15.11,18,28.25):
                    box(xx,y,d,1.13,.61,1.28,cap)
        box(u,4.3,d,3.59,8.44,.28,recess)
        box(u,4.7,d,3.01,7.99,.4,glass)
        rod((u,12.69,d),(u,12.69,d+.19),1.54,glass,20)
        for k in range(8):
            def q(i):return (u+1.66*cos(pi*i/8),12.69+1.66*sin(pi*i/8),d+.34)
            rod(q(k),q(k+1),.14,light,5)
        for y in (6.1,8.2,10.3,12.4):box(u,y,d+.26,3.17,.09,.17,rib)
        box(u,4.62,d+.29,.12,9.37,.17,rib)
        box(u,19,d,3.32,8,.26,recess)
        box(u,19.38,d+.14,2.76,7.2,.14,portland)
        figure(u,20,d+.31,4.63)
        for k in range(8):box(u+(k-3.5)*step/8,30.64,d,.24,1.67,.46,light)

def bell(s):
    place(-77,s*20)
    box(0,-1,0,11.1,37,11.2,light)
    for y in (3,16,29,35):box(0,y,0,12.5,1,12.46,portland)
    for j in range(4):
        place(-77,s*20,j*pi/2)
        for v in [-1,1]:
            column(5*v,1.3,5.63,.64,14.7)
            column(5*v,17,5.63,.59,12)
        box(0,5.3,5.62,4.3,8,.37,glass)
        rod((0,32,5.48),(0,32,6.15),3.66,portland,24)
        rod((0,32,6.11),(0,32,6.34),2.82,dark,24)
        if j==1 and s==1:
            for k in range(12):
                a=k*pi/6
                rod((2.15*cos(a),32+2.15*sin(a),6.36),(2.5*cos(a),32+2.5*sin(a),6.36),.085,gold,5)
            for a in [.68,2.96]:rod((0,32,6.4),(1.9*cos(a),32+1.9*sin(a),6.4),.11,gold)
    place(-77,s*20)
    for y,r,h,c,r2 in [(36,6,1.2,light,6),(37.2,3.93,10.1,soot,3.93),(47.3,5.6,1.4,portland,5.3),(48.7,3.87,4.6,dark,3.87),(53.3,4.5,.8,light,4.5),(54.1,4,2.3,rib,2.9),(56.4,2.9,1.54,roof,.53),(57.94,.69,1.96,gold,.51),(59.9,.51,1.1,gold,.08)]:
        pin(0,y,0,r,h,c,16,r2)
    for j in range(8):
        place(-77,s*20,j*pi/4)
        column(4.91,37.2,0,.62,10.1)
        column(3.97,48.7,0,.32,4.6)
        pin(5,48.5,0,.47,2.7,light,6,.047)

def build():
    place()
    for x,l,w in [(-48,54,35),(42,46,34)]:
        box(x,-1,0,l,31.7,w,portland)
        taper(x,30.7,0,l,4.8,w,l-2,14,roof)
        side(x,l,w,0)
        side(x,l,w,pi)
        place()
    pin(57,0,0,13,31,portland,24)
    box(0,-1,0,48,32,50,portland)
    drum()
    for s in (-1,1):bell(s);transept(s>0)
    place(0,0,pi/2)
    box(0,0,73,36,31,12,soot)
    for i in range(13):box(0,.16*i,82,35,.16,15-.83*i,light)
    for j in range(6):
        x=(j-2.5)*5
        for offset in [-.86,.86]:column(x+offset,2,82,.82,14.6)
        column(x,17.93,82,.74,12.3)
    for y in [16.6,30.2]:box(0,y,81,30.7,1.43,6.23,light)
    pediment(82,30.7,31.63,6.4)
