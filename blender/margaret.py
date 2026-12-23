"""St Margaret’s Church, adjoining the Abbey. OSM tower, aisle and nave extents."""
from common import *
from landmarks.abbey import lancet,foil
from math import atan2

pale='d3c9bb'
body='bbb1a4'
course='9d9487'
grit='8c8277'
dull='666050'
roof='554f4b'
glass='232931'
iron='3d3c3a'
floor=4.78
angle=-.04

def crown(x,z,width,height,n):
    for j in range(n):
        u=x+width*((j+.5)/n-.5)
        box(u,height,z,width/n*.58,.54,.45,body)
        box(u,height+.54,z,width/n*.6,.069,.49,pale)

def belfry():
    x,z=-393.72,90.35
    for side in range(4):
        at(x,floor,z,angle+pi*side/2)
        if side==0:
            box(0,-1,0,8.16,31.15,8.16,body)
            for y in [1.1,10.45,15.5,21.77,28.94]:
                box(0,y,0,8.51,.31,8.51,course)
                box(0,y+.31,0,8.72,.144,8.72,pale)
            box(0,29.44,0,8.54,.6,8.54,body)
            box(0,30,0,8.74,.13,8.74,pale)
            box(0,30.12,0,6.71,.22,6.71,roof)
            # Octagonal clock turret and surveyed lead dome (2299947266).
            pin(0,30.28,0,1.78,1.58,course)
            pin(0,31.86,0,1.54,4.38,body)
            pin(0,32.47,0,1.61,.26,pale)
            pin(0,35.99,0,1.73,.33,pale)
            for k in range(8):
                t=pi*(k+.5)/4
                h,v=cos(t),sin(t)
                rod((1.37*h,34.3,1.37*v),(1.53*h,34.3,1.53*v),.42,glass)
                pin(1.58*cos(k*pi/4),32.55,1.58*sin(k*pi/4),.116,3.57,pale)
            for k in range(7):
                a=k*pi/14;b=a+pi/14
                pin(0,36.32+1.53*sin(a),0,1.64*cos(a),1.53*(sin(b)-sin(a)),roof,16,1.64*cos(b))
            pin(0,37.78,0,.079,1.87,iron)
            pin(0,38.17,0,.213,.29,gold)
            rod((-.62,39.39,0),(.62,39.39,0),.054,gold,6)
        crown(0,-4.16,8.4,30.11,6)
        for d in [-1,1]:
            box(d*3.52,0,-4.055,.85,30.08,.63,'c7bdaf')
            for j in range(11):
                box(d*3.52,.8+j*2.64,-4.27,.91,.21,.41,course)
            lancet(d*1.26,22.87,-4.09,1.95,5.46,2)
            for j in range(10):
                box(d*1.26,23.36+j*.35,-4.21,1.67,.116,.145,grit)
            lancet(d*1.36,11.42,-4.085,1.57,3.88,2)
        if side!=2:
            lancet(0,2.08,-4.08,3.49,7.91,3)
            for r,c,depth in [(1.997,course,.26),(1.83,gold,.29),(1.73,'173a56',.31)]:
                rod((0,18.79,-4.08),(0,18.79,-4.08-depth),r,c,24)
            for j in range(12):
                t=j*pi/6
                rod((1.24*sin(t),18.79+1.24*cos(t),-4.42),(1.63*sin(t),18.79+1.63*cos(t),-4.42),.068,gold,5)
            for t,r in [(pi*1.4,1.57),(pi*1.116,1.05)]:
                rod((0,18.79,-4.44),(sin(t)*r,18.79+cos(t)*r,-4.44),.081,gold)
        pin(3.54,29.6,-3.54,.59,2.07,body)
        pin(3.54,31.64,-3.54,.69,.28,course)
        pin(3.54,31.91,-3.54,.6,1.74,body,8,.075)
        pin(3.54,33.6,-3.54,.12,.52,pale)

def church():
    x,z=-373.12,103.76
    at(x,floor,z,angle)
    box(0,-1,0,44.2,16.09,8.22,body)
    taper(0,15.07,0,44.2,1.31,8.3,44.2,.23,roof)
    box(0,16.34,0,44.45,.094,.39,course)
    box(-1.36,-1,0,41.84,11.87,21.36,body)
    box(-1.36,10.87,0,41.84,.21,21.31,roof)
    box(-1.36,-.84,0,42.14,2.16,21.69,grit)
    for i in [0,1]:
        at(x,floor,z,angle+i*pi)
        centre=(-1 if i==0 else 1)*1.36
        for y,d,length in [(1.25,-10.79,42.13),(9.5,-10.74,42.05),(10.81,-10.72,42.05),(14.77,-4.13,44.34)]:
            box(centre if y<11 else 0,y,d,length,.21,.489,pale)
            box(centre if y<11 else 0,y-.155,d+.018,length,.155,.34,course)
        crown(centre,-10.7,41.91,11,29)
        crown(0,-4.08,44.32,15.04,31)
        for j in range(10):
            u=(j-4.5)*4.132+centre
            lancet(u,2.14,-10.69,2.86,7.04,3)
            lancet((j-4.5)*4.37,11.52,-4.123,3.27,2.99,4)
            for k in (-1,1):
                if j and k==-1:continue
                b=u+2.066*k
                taper(b,.24,-10.93,.86,9.67,1.25,.68,.62,body)
                for h in [2,5.76,8.32,9.88]:box(b,h,-11,.92,.193,1.18,pale)
                pin(b,10.04,-10.91,.46,1.51,course,4,.075)
        at(x,floor,z,angle+(1 if i==0 else -1)*pi*.5)
        lancet(0,2.85,-22.12,6.08,11.83,5)
        for sign in [-1,1]:
            lancet(sign*7.35,2.01,-(22.3 if i==0 else 19.59),3.94,7.5,3)
            box(sign*4.12,.51,-22.11,.62,15.09,.71,pale)
            pin(sign*4.12,15.51,-22.11,.5,1.82,body,5,.058)
        pin(0,16.32,-22.11,.078,1.4,grit)
        rod((-.36,17.26,-22.11),(.36,17.26,-22.11),.078,grit,6)
        if i==0:
            box(0,-1,-24.22,7.27,6.21,4.22,body)
            box(0,5.21,-24.22,7.77,.33,4.72,course)
            lancet(0,.04,-26.35,3.23,4.81,2,'532f21')
    belfry()
