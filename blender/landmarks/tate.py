"""Bankside, north curtain, lantern, fluted chimney and faceted south extension."""
from common import *
brick='865949'
edge='ac775d'
dark='54382f'
frame='a5a39a'
glass='526271'

def build():
    at(1502,5.25,-811,.055)
    box(0,-1,0,164,26,56,brick)
    # Splayed parapet and horizontal masonry courses above the stone footing.
    box(0,-1,0,164.4,1.69,56.46,dark)
    for k in range(1,25):
        box(0,k,0,164.06,.052,56.06,'714738')
    box(0,25,0,164.4,.42,56.4,dark)
    box(-6,0,37,106,22,18,brick)
    for s in (-1,1):
        for j in range(5):
            x=s*(15+j*14)
            box(x,2,0,9,21,56.2,dark)
            box(x,2.3,0,8,20,56.4,glass if j%3 else 'aca08a')
            for m in range(-5,6):
                box(x+.75*m,2,0,.11,20.6,56.6,frame)
            for m in range(12):
                box(x,2+m*1.8,0,8.4,.087,56.64,dark)
            for m in (-1,1):
                box(x+4.52*m,0,0,.77,25,57,edge)
                box(x+5.55*m,0,0,.74,25,56.6,brick)
            box(x,.25,-28.5,7,.48,.9,dark)
            if j in (0,4):
                box(x,.65,-28.24,6,3.42,.5,'263442')
                box(x,4.12,-29.6,7,.29,3,'423939')
                for m in range(-2,3):
                    box(x+1.22*m,.68,-28.58,.12,3.43,.21,frame)
        box(s*82,2,-12,.15,20,15,glass)
        for j in range(21):
            box(s*82.18,2,-19+j*.71,.31,20,.16,edge)
        for j in range(4):
            box(s*82.2,0,1+j*7,.84,25,1.57,edge)
    # Rooftop light beam
    box(-3,25,-10,154,9,19,'a1b6be')
    for j in range(79):box(-80+j*1.97,25,-10,.14,9,19.22,'e1e1d8')
    for j in range(7):box(-3,25+j*1.48,-10,154.3,.17,19.4,frame)
    box(-3,29.72,-10,154.4,.28,19.6,'!fbd191')
    at(1503,5.25,-837,.055)
    taper(0,0,0,14,95,14,8,8,brick)
    for side in range(4):
        at(1503,5.25,-837,.055+side*pi/2)
        for j in range(-4,5):
            rod((j*1.5,0,-7),(j*.88,95,-4),.66,edge if j%2 else dark,4,.36)
        for j in range(10):box(0,95+j*.4,-4,8,.16,.5,frame)
    box(0,95,0,7.8,4,7.8,'!e1bb84')
    # Former oil tanks and folded brick veil
    at(0,5.25,0)
    corners=[(1415,-742),(1453,-722),(1476,-767),(1425,-785)]
    def level(h):
        t=h/64.5
        return [(x+(xt-x)*t**1.65,h,z+(zt-z)*t) for (x,z),(xt,zt) in
                zip(corners,[(1435,-750),(1458,-743),(1465,-761),(1441,-769)])]
    for k in range(13):
        for off,dy,col in [(0,1,glass if k%3 else '!d4aa76'),(1,3.96,brick if k%2 else '7b5041')]:
            y=k*4.96+off
            pts=level(y)+level(y+dy)
            submit(pts,[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],col)
            for i in range(4):
                rod(pts[i],pts[(i+1)%4],.13,edge,4)
                if dy>1:
                    # Recessed brick weave and perforated screens on the slopes.
                    a,b,c,d=[Vector(pts[j]) for j in [i,(i+1)%4,(i+1)%4+4,i+4]]
                    normal=(b-a).cross(d-a).normalized()
                    for row in range(5):
                        start=a.lerp(d,(row+.5)/5)
                        end=b.lerp(c,(row+.5)/5)
                        rod(start,end,.066,edge,4)
                        along=end-start
                        count=round(along.length/1.45)
                        for j in range(count):
                            p=start+along*((j+.25+(row%2)*.5)/count)+.056*normal
                            r=along*.24/count
                            h=(d-a)*.036
                            submit([p-r-h,p+r-h,p+r+h,p-r+h],[(0,1,2,3)],dark)
    submit(level(64.48),[(0,1,2,3)],dark)
