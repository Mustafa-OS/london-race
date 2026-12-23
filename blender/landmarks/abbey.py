"""West front towers 31071099 / 31071101, nave and transept from OSM 728626184."""
from common import *
lime='b6aa93'
pale='e0d5bd'
grey='837867'
deep='504c47'
roof='47515c'
X,Y,Z,A=-419,4.5,158,.069
def axis(x=0,z=0,a=0):
    at(X+x*cos(A)-z*sin(A),Y,Z+x*sin(A)+z*cos(A),A+a)

def spike(x,y,z,h=4,w=.5):
    box(x,y,z,w*1.6,h*.35,w*1.6,lime)
    box(x,y+h*.32,z,w*1.94,h*.08,w*1.94,pale)
    pin(x,y+.4*h,z,w,.6*h,pale,5,.05)
    pin(x,y+.94*h,z,.11,.06*h,grey,6,.07)

def lancet(x,y,z,w,h,n=3):
    # Recess, pointed hood moulding, stone mullions, and trefoils.
    top=y+h-w*.56
    box(x,y,z,w,top-y,.22,deep)
    box(x,y+.23,z-.14,w*.85,top-y-.25,.13,'1a2331')
    taper(x,top,z-.09,w,w*.58,.26,.01,.26,window)
    for s in (-1,1):
        box(x+s*w*.47,y,z-.23,.19,top-y,.27,pale)
        rod((x+s*w*.47,top,z-.27),(x,top+w*.57,z-.27),.142,pale,5)
    box(x,y,z-.18,w+.3,.23,.42,grey)
    for j in range(n):
        k=x+(j-(n-1)/2)*w*.8/n
        b=w*.34/n
        if j:box(k-w*.4/n,y,z-.26,.112,top-y+.12,.13,lime)
        rod((k,top-.29,z-.32),(k,top-.29,z-.21),b,grey,8)
        rod((k,top-.29,z-.34),(k,top-.29,z-.31),b*.69,window,8)
    rod((x,top+w*.17,z-.34),(x,top+w*.17,z-.31),w*.158,pale,12)
    rod((x,top+w*.17,z-.36),(x,top+w*.17,z-.34),w*.105,window,12)

def tower(z):
    axis()
    box(-72.7,-1,z,10.72,55,10.7,lime)
    for y in [3,18.2,32.4,38.5,50.4,53.4]:
        box(-72.7,y,z,11.44,.45,11.44,pale)
        box(-72.7,y-.32,z,11.02,.32,11.02,grey)
    for u in (-5,5):
        for v in (-5,5):
            box(-72.7+u,0,z+v,1.4,54,1.4,pale)
            spike(-72.7+u,54,z+v,8,1.01)
    for i in range(4):
        axis(-72.7,z,i*pi/2)
        for s in (-1,1):
            box(3.72*s,3,-5.55,.64,50,.81,pale)
            spike(s*3.72,53,-5.5,3,.46)
            lancet(1.64*s,39,-5.48,2.75,10)
            for j in range(7):box(1.64*s,39.6+j*.95,-5.78,2.32,.12,.08,grey)
        if i!=1:
            lancet(0,5,-5.39,6.1,12,4)
            lancet(0,19,-5.39,6.1,12.62,4)
        for j in range(-4,5):box(j*.81,51.04,-5.44,.32,2.32,.31,pale)
        spike(0,53,-5.5,3,.4)

def rose():
    axis(4.1,-32.35)
    box(0,-1,0,25,32,3,lime)
    taper(0,31,0,25,11,3,.22,3,grey)
    taper(0,31,-1.65,23,10,.36,.22,.36,lime)
    for i in (-1,0,1):
        lancet(i*7,0,-1.61,6.5,13.35,4)
        box(i*7,.02,-2.04,4.43,7,.32,'332727')
        for j in range(9):box(i*7+(j-4)*.5,0,-2.21,.063,7,.17,bronze)
        for j in range(6):pin(i*7+(j-2.5)*1.03,13.3,-2,.26,1.8,pale,6,.16)
    for i in (-1,1):
        spike(i*11.6,29,-1.83,10,1.18)
        box(i*11.6,0,-1.92,2.13,29,2,pale)
        rod((0,42,-1.81),(i*12.3,31,-1.81),.34,pale)
    for r,z,c in [(7.6,-2.04,pale),(7,-2.24,deep),(6.6,-2.44,'273649')]:
        rod((0,23.3,z),(0,23.3,z+.25),r,c,48)
    for j in range(16):
        a=j*pi/8
        rod((0,23.3,-2.59),(6.65*cos(a),23.3+6.65*sin(a),-2.59),.128,pale,6)
        x,y=5.35*cos(a+pi/16),23.3+5.35*sin(a+pi/16)
        rod((x,y,-2.59),(x,y,-2.46),1.04,lime,12)
        rod((x,y,-2.68),(x,y,-2.57),.77,window,12)
    rod((0,23.3,-2.72),(0,23.3,-2.62),1.44,pale,20)

def build():
    axis()
    box(-17,-2,0,122,23,30,grey)
    box(-17,19,0,122,13,15,lime)
    taper(-17,32,0,122,8,15.7,122,.24,roof)
    box(4,-1,0,21,32,62,lime)
    taper(4,31,0,21,11,62,.33,62,roof)
    box(60,-1,0,35,24,21,lime)
    taper(60,23,0,35,6,21,34,.24,roof)
    for i in range(2):
        axis(0,0,pi*i)
        s=1-2*i
        for j in range(18):
            x=(-66+6.1*j)*s
            if -9<x*s<16:continue
            lancet(x+3.05*s,3,-15.1,4.71,14,4)
            lancet(x+3.05*s,22.3,-7.6,4.8,8.85)
            box(x,0,-15.23,1.34,21,2.88,pale)
            spike(x,20.6,-15.94,5,.74)
            rod((x,19,-15.7),(x,28,-7.54),.635,lime)
            rod((x,20,-15.7),(x,29,-7.54),.24,pale)
            spike(x,31,-7.45,4,.51)
        for j in range(6):
            x=(46+j*5.55)*s
            lancet(x,2,-10.6,4.6,18,4)
            box(x+2.66,0,-10.91,.72,23,1.51,pale)
            spike(x+2.66,23,-10.91,4.2,.63)
    for z in (-10.5,10.5):tower(z)
    axis(-78,0,-pi/2)
    lancet(0,12,-.18,10.3,18,7)
    lancet(0,0,-.24,9.65,11,4)
    box(0,0,-.66,6.9,6.8,.27,shadow)
    for j in range(-5,6):pin(.91*j,9.1,-.94,.23,2.2,pale,7,.16)
    rose()
    export('abbey')
