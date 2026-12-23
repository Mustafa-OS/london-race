"""135 m wheel based on OSM 408137748. The hub and capsules are animated separately."""
from common import *
white='e9e4d8'
blue='!759ddc'
at(104.08,0,-293.24,.104)
for s in (-1,1):
    rod((2,71,0),(26,5,s*31),1.63,white,16,2.52)
    rod((19,5,0),(43,5,s*38),1.12,white)
    rod((2,71,0),(47,5,s*45),.18,slate)
    rod((2,71,0),(41,5,s*18),.16,slate)
    box(24,3,s*31,11,3,9,bronze)
box(13,2,0,15,3.45,82,'625d5b')
box(6,5.45,0,13,.7,56,slate)
for i in range(-9,10):
    box(10,6,3*i,.22,4,.21,white)
    rod((9,10,i*3),(-2,12,i*3),.12,white)
box(4,10,0,13,.38,55,'9ca79e')
rod((-6,71,0),(8,71,0),3.8,white,32)
export('eye')
at(0,0,0)
def point(a,r,x):
    return (x,r*cos(a),r*sin(a))
for i in range(128):
    a,b=i*tau/128,(i+1)*tau/128
    rod(point(a,59,0),point(b,59,0),.365,white,8)
    for s in [-1,1]:
        x=s*1.76
        rod(point(a,62,x),point(b,62,x),.22,white,8)
        rod(point(a,59,0),point(a,62,x),.159,white)
        rod(point(a,59,0),point(b,62,x),.105,white)
        rod(point(a,62,x),point(b,62,-x),.085,white)
        if i%2==0:rod(point(a,59,0),(s*4.7,0,0),.083,'b0a9ac',5)
        if i%4==0:rod(point(a,62,x),point(a,64.9,x),.19,slate)
    if i%2==0:rod(point(a,62,-2),point(a,62,-1.81),.45,blue)
export('rim')
at(0,0,0)
rod((-3.8,0,0),(3.8,0,0),1.69,'456482',16)
for i in (-1,1):
    rod((i*3.8,0,0),(i*4.6,0,0),1.69,'5a6981',16,.71)
for i in range(-3,4):
    rod((i-.071,0,0),(i+.071,0,0),1.76,white,16)
box(0,-1.46,0,7.9,.36,2.22,white)
box(0,.88,0,7.3,.128,2.97,lit)
export('capsule')
