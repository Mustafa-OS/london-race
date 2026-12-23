from common import *
import elizabeth_tower
import sys
def wing(x,z,width,length,height,yaw,level):
    at(x,4.5,z,yaw)
    box(0,-1,0,width,height+1,length,stone)
    taper(0,height,0,width,4.8,length,width*.49,length-4,slate)
    for y in [3.3,10.2,17.6,height-.7,height]:
        box(0,y,0,width+.95,.45,length+.85,face)
        if not level:box(0,y-.35,0,width+.48,.31,length+.5,bronze)
    for side in range(4):
        at(x,4.5,z,yaw+side*pi/2)
        d,w=(width/2,length) if side%2==0 else (length/2,width)
        count=max(1,round(w/4.2))
        step=w/count
        for j in range(count+1):
            p=j*step-w/2
            box(d,.4,p,1.7,height+.7,.91,face)
            if j%4==0:
                box(d,0,p,2.04,height+1.3,1.77,stone)
                pinnacle(d,height+1,p,1,6.4)
            elif level<2:pinnacle(d,height+.5,p,.52,3.2)
            if j==count:continue
            p+=step/2
            if level==2:
                box(d,4,p,.1,height-5,step*.69,shadow)
                continue
            for floor,(a,b) in enumerate(((.95,2.1),(4.15,5.4),(10.96,6.04),(18.35,height-19))):
                if b<.9:continue
                col=glow if (j*23+side*7+floor*13+int(z))%17 in (1,3,5) else window
                box(d+.05,a,p,.16,b,step*.64,shadow)
                box(d+.15,a+.13,p,.15,b-.33,step*.54,col)
                for v in (-1,1):box(d+.22,a,p+v*step*.32,.28,b,.14,trim)
                box(d+.23,a+b*.62,p,.19,.16,step*.59,face)
                box(d+.24,a,p,.2,b,.145,face)
                if not level and floor in (1,2):
                    for v in (-1,1):
                        box(d+.2,a,p+v*.6,.15,b,.08,stone)
                        rod((d+.29,a+b-1.1,p+v*step*.29),(d+.29,a+b,p),.086,face,4)
            if not level:
                for f in (-1,0,1):box(d+.35,height+.3,p+f*.91,.43,.92,.38,trim)
                box(d+.29,height+1.14,p,.62,.16,step,face)
def tower(x,z,w,h,level):
    at(x,4.5,z,.1)
    box(0,0,0,w,h,w,stone)
    for y in [h*.35,h*.7,h-3,h-1]:box(0,y,0,w+1.6,.9,w+1.6,trim)
    for i in [-1,1]:
        for j in [-1,1]:
            pin(i*w/2,0,j*w/2,w*.105,h+1,face)
            pinnacle(i*w/2,h+1,j*w/2,w*.105,w*.52)
    for s in range(4):
        at(x,4.5,z,.1+s*pi/2)
        for i in range(-3,4):
            box(w/2,1,w*i/8,.85,h,.51,face)
            if i<3:
                for y in [.18,.41,.73]:box(w/2,h*y,w*(i+.5)/8,.21,h*.16,w*.075,shadow)
    if w>16:pin(0,h,0,.13,18,black)
    else:pin(0,h,0,w*.61,w*1.05,slate,8,.14)
def build(level):
    # River front from -164,28 to -190,294. Smaller courtyards behind.
    for args in [(-192,158,26,260,23,.098),(-199,38,26,64,22,1.67),(-232,270,32,89,22,1.67),(-229,87,31,113,23,.098),(-248,203,40,99,22,.098),(-229,153,26,77,21,1.67)]:
        wing(*args,level)
    for args in [(-276,275,20,88.5),(-235,156,12,62),(-182,47,10,38),(-199,158,10,44),(-190,123,9,37),(-197,195,9,36),(-226,71,10,37),(-246,190,9,44),(-206,275,9,39)]:
        tower(*args,level)
    elizabeth_tower.build(level)
if __name__=='__main__':
    for level in range(3):
        build(level)
        export('westminster-'+str(level))
