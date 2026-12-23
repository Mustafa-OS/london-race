"""Surveyed London Eye, OSM 408137748. The rim turns. The capsule floors stay level."""
from common import *

white='e6e7e2'
bone='c9ced0'
steel='828d99'
cool='3f5061'
soot='253543'
blue='!6f9af1'
lamp='!ffe9bc'
deck='7e7367'

def ring(x,y,z,r,t,colour,n=32,dx=0):
    pts=[(x+dx*cos(a),y+(r+t*sin(a))*cos(b),z+(r+t*sin(a))*sin(b))
         for b in (tau*j/n for j in range(n)) for a in (tau*i/6 for i in range(6))]
    def ix(j,i):return (j%n)*6+i%6
    submit(pts,[(ix(j,i),ix(j+1,i),ix(j+1,i+1),ix(j,i+1)) for j in range(n) for i in range(6)],colour)

def spindle():
    def sleeve(x,w,r,end,col):
        rod((x,71,0),(x+w,71,0),r,col,40,end)
    # Two bearings and stepped inner hubs. No solid glowing disc at the axle.
    sleeve(-6,15,2.51,2.51,bone)
    sleeve(-7.9,2.6,.85,2.62,white)
    sleeve(-8.28,.42,.39,.97,steel)
    for x in (-5.62,4.53):
        sleeve(x,1.28,3.06,3.06,cool)
        for dx in [-.08,.22,1.21]:sleeve(x+dx,.18,3.28,3.28,white)
        for j in range(32):
            a=j*tau/32
            y,z=71+2.84*cos(a),2.84*sin(a)
            rod((x-.14,y,z),(x+1.5,y,z),.115,steel,6)
    for x in [-6.57,-5.25,4.78]:ring(x,71,0,2 if x<-6 else 3.3,.059,lamp,48,.054)

def legs():
    for s in (-1,1):
        a=Vector((7.42,71,0));b=Vector((24.2,4.57,s*27.8))
        rod(a,b,1.07,white,28,2.02)
        for n in range(1,12):
            d=n/12
            rod(a.lerp(b,d),a.lerp(b,d+.0021),1.08+d*.955,bone,24)
        rod((20,4.27,0),(24.2,4.27,s*28),1.04,bone)
        for i in range(3):
            rod((7.53,70.2,s*(.64+i*.22)),(39.8,4.46,s*(31+i*1.2)),.074,steel)
        # Bolted spread footing and ribbed base collar.
        box(24,.67,s*27.8,6.15,4.79,6.86,'8e8479')
        box(24,5.46,s*27.8,5.4,.28,6.17,steel)
        for k in range(16):
            pin(24+2.43*cos(k*pi/8),5.74,s*27.8+2.43*sin(k*pi/8),.077,.21,white)
    for i in range(-2,3):
        rod((7.41,70.6,i*.35),(42,4.1,i*1.53),.114,cool,8)
        rod((39.91,8.1,i*1.47),(42,4.1,i*1.53),.205,steel,8)

def boarding():
    # Capsule floor near the bottom of its circuit sits at 4.0 m OD.
    # Keep the station canopy east of the rotating truss and sweep envelope.
    for s in [-1,1]:
        box(9,-1.55,s*33.5,20,5.77,4.15,'575551')
        for j in range(7):
            pin(-1+j*3.34,-2,s*35.61,.354,6.31,soot,10)
    # Timber fenders and a tidal band along the river-facing edge.
    box(9.68,-1.62,0,12,5.36,68.8,'464748')
    for k in range(-12,13):
        z=k*2.52
        box(3.58,.95,z,.21,1.26,2.48,'383f3b')
        box(3.59,2.21,z,.19,1.38,2.48,'64666a' if k%3 else '53575b')
        if k%2==0:
            box(3.3,1.04,z,.45,2.55,.48,'272e32')
            for h in (1.89,3.25):
                box(3.26,h,z,.58,.104,.62,steel)
                for d in [-.16,.16]:rod((2.95,h+.054,z+d),(3.04,h+.054,z+d),.041,bone,6)
    box(3.57,3.59,0,.54,.17,64.8,'818181')
    for s in [-1,1]:
        for k in range(5):
            x=.15+k*1.77
            box(x,1,s*31.38,1.73,2.91,.155,'424649')
            if k%2==0:pin(x,1,s*31.14,.22,3.05,soot,8)
        for k in range(-2,4):
            z=s*33.45+k*.74
            box(-1.09,1,z,.238,3.05,.72,'444442')
        box(-1.13,4.01,s*33.5,.33,.19,4.39,steel)
    box(11.67,3.71,0,13.96,.31,65.7,steel)
    for i in range(-13,14):
        z=i*2.35
        box(4.94,3.99,z,.47,.08,2.28,'c59f58')
        if i%2:
            pin(14.3,4.02,z,.137,4.47,steel)
            rod((14.3,7.5,z),(6.26,9.18,z),.081,white)
            rod((14.3,7.5,z),(17.4,8.27,z),.081,white)
        rod((5.33,9.49,z),(17.4,8.27,z),.075,white)
        rod((5.37,9.35,z),(17.33,8.14,z),.032,lamp)
        if abs(i)>5:
            box(5.6,4,z,.123,1.21,2.26,cool)
            box(5.6,5.21,z,.155,.054,2.28,white)
    for x in (5.3,7.9,10.6,13.3,15.9,17.4):
        box(x,9.448-(x-5.3)*.101,0,.113,.19,61.83,white)
    for i in range(9):
        x=6.0+i*1.34
        box(x,9.409-(x-5.3)*.101,0,1.34,.11,61.6,'7898ac')
        if i%2==0:box(x,9.283-(x-5.3)*.101,0,.063,.082,61.6,lamp)
    box(5.26,9.4,0,.3,.43,62.1,cool)
    box(5.1,9.45,0,.056,.065,61.95,blue)
    for i in range(-17,18):
        z=i*1.8
        pin(17.7,4,z,.05,1.46,steel)
        if abs(i)<5:continue
        box(17.56,4.05,z,.12,1.3,1.68,'647786')
    for height in (4.32,5.41):box(17.61,height,0,.18,.077,62,white)
    for i in range(-5,6):
        z=i*4.55
        box(12.3,4,z,.53,.75,.71,steel)
        box(12.3,4.75,z,.68,.21,.82,cool)
        box(12.65,4.82,z,.04,.061,.53,blue)

def point(a,r,x):return x,r*cos(a),r*sin(a)

def wheel():
    # Circular triangular space truss with bolted nodes and paired bearings.
    for i in range(128):
        a,b=i*tau/128,(i+1)*tau/128
        rod(point(a,59.85,0),point(b,59.85,0),.285,white,8)
        for s in [-1,1]:
            x=s*1.69
            rod(point(a,62,x),point(b,62,x),.207,white,8)
            rod(point(a,59.85,0),point(a,62,x),.125,bone,6)
            rod(point(a,59.85,0),point(b,62,x),.089,white,6)
            rod(point(a,62,x),point(b,62,-x),.062,bone,5)
            if i%4==0:
                for k in (-1,1):
                    rod(point(a+k*.031,62,x),point(a,64.67,x),.13,bone,6)
                rod(point(a,64.51,x-.17),point(a,64.51,x+.17),.32,cool,8)
            if i%2==0:
                rod(point(a,60.17,x),point(a,60.34,x),.24,lamp,8)
                rod(point(a,60.32,x),point(a,62,x),.037,steel,5)
            # Opposite sides terminate on separate hub flanges, staggered
            # half a bay. Keep slender spokes separate from the white truss.
            if (i+(s+1))%4==0:
                p=Vector(point(a,59.89,0));q=Vector(point(a+.29*s,3.12,s*5.22))
                rod(p,q,.071,steel,5)
                rod(p,p.lerp(q,.032),.131,bone,8)
                rod(p.lerp(q,.027),p.lerp(q,.033),.17,cool,8)
        if i%4==2:
            rod(point(a,62.17,-1.91),point(a,62.17,-1.73),.178,blue)

def cabin():
    # A glazed barrel, double-curved end panes, steel rotating rings. The
    # glass receives its own transparent, reflective finish at load time.
    sections=[(-4.04,.11),(-3.92,.68),(-3.54,1.14),(-3.16,1.4),(-2.63,1.57),
              (-1.7,1.66),(0,1.69),(1.7,1.66),(2.63,1.57),(3.16,1.4),(3.54,1.14),(3.92,.68),(4.04,.11)]
    panes=[point(tau*i/24,r,x) for x,r in sections for i in range(24)]
    def pt(j,i):return j*24+i%24
    submit(panes,[(pt(j,i),pt(j,i+1),pt(j+1,i+1),pt(j+1,i))
                  for j in range(len(sections)-1) for i in range(24)],window)
    for x,r in [(-3.16,1.41),(-2.61,1.57),(-1.7,1.69),(-.64,1.69),(.64,1.69),(1.7,1.69),(2.61,1.57),(3.16,1.41)]:
        ring(x,0,0,r,.05,bone,20,.064)
        if 1.6<abs(x)<2:ring(x,0,0,r+.07,.062,steel,24,.105)
    for a in [1.14,1.84,2.33,3.95,4.44,5.143]:
        for (x,r),(u,s) in zip(sections,sections[1:]):
            rod(point(a,r,x),point(a,s,u),.031,steel,5)
    box(0,-1.27,0,6.41,.16,1.86,steel)
    box(0,-1.107,0,6.15,.069,1.87,'c18a58')
    for s in [-1,1]:
        box(0,1.22,.48*s,5.95,.044,.136,lamp)
        box(0,-1.09,.96*s,6.14,.14,.19,white)
        box(0,-.94,1.08*s,5.95,.04,.13,blue)
    box(0,-1.04,0,2.31,.46,.39,'9f6340')
    for x,s in [(-2.3,-1),(1.72,1),(.13,-1),(2.38,-1)]:
        pin(x,-1.04,s*.55,.142,.84,cool,6)
        pin(x,-.21,s*.55,.212,.61,'59636a' if x>0 else '694036',7,.162)
        pin(x,.4,s*.55,.124,.29,'bd8d70')

at(104.08,0,-293.24,.104)
spindle();legs();boarding();export('eye')
at(0,0,0)
wheel();export('rim')
cabin();export('capsule')
