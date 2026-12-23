"""Bankside, north curtain, lantern, fluted chimney and faceted south extension."""
from common import *
brick='635042'
edge='766352'
dark='43372f'
frame='837f73'
glass='43565d'
concrete='817767'
joint='343132'
cap='a19783'
opal='839999'
steel='54646a'

def north_wall():
    # A succession of recessed brick panels between slender vertical slots.
    # Deepest plane at -28. Vertical mullions are brick slips on concrete.
    box(0,-3,0,164,28.12,56,brick)
    box(0,-2.7,0,164.4,3.27,57.36,dark)
    box(0,20.38,0,164.22,4.73,57.35,brick)
    box(0,20.16,0,164.28,.27,57.56,dark)
    box(0,25.11,0,164.41,.32,57.82,joint)
    box(0,25.43,0,164.59,.15,57.92,concrete)
    box(-6,0,37,106,22,18,brick)
    for s in (-1,1):
        for j in range(5):
            x=s*(14.24+j*14.5)
            # Bankside elevation, facing the river.
            box(x,1.08,0,6.64,19.22,56.46,'302e2d')
            for k in range(-2,3):
                a=x+1.219*k
                box(a,1.44,0,.94,18.92,56.56,glass if k%3 else '495759')
                for n in range(1,12):
                    box(a,1.55+1.56*n,0,.976,.077,56.63,frame)
                    if n in (3,7,11) and j in (1,3) and k==2*s:
                        box(a,.16+1.56*n,0,.78,1.27,56.65,'8a8066')
            for k in range(6):
                a=x+(k-2.5)*1.219
                box(a,.56,0,.295,19.45,57.42,edge)
                box(a,.77,0,.17,19.15,57.54,brick)
                taper(a,19.99,0,.29,.52,57.41,.29,56.56,brick)
            for d in (-1,1):
                box(x+d*3.36,.57,0,.44,19.62,57.51,dark)
                box(x+d*3.66,.57,0,.26,19.81,57.68,edge)
            # Projected stone sill and lintel.
            box(x,1.13,0,6.81,.23,57.9,concrete)
            box(x,20.19,0,6.62,.3,57.62,joint)
            if j in (0,3):
                box(x,-.65,-28.96,7.13,4.61,.62,joint)
                box(x,3.95,-30.83,7.56,.29,4.05,joint)
                box(x,4.24,-30.83,7.55,.087,4.05,frame)
                box(x,3.91,-32.69,7.21,.06,.11,'!ffe5bf')
                for k in range(-2,3):
                    t=x+k*1.293
                    box(t,-.33,-29.34,1.19,3.08,.11,glass)
                    box(t,2.83,-29.34,1.19,1.02,.11,'!cea371')
                    box(t+.49,1,-29.47,.061,.56,.18,frame)
                for d in (-1,1):rod((x+d*2.67,4.29,-32.54),(x+d*2.67,6.3,-28.65),.034,frame)
            a=x+s*7.27
            w=7.01 if j<4 else 6.35
            if j==4:a=x+s*6.57
            box(a,.53,0,w,19.47,57.14,brick)
            box(a,19.95,0,w+.31,.22,57.67,concrete)
            for dy in [5.2,10.1,15.12]:
                box(a,dy,0,w,.066,57.19,'564739')
            # Rainwater downpipe, elbows and brackets to the back court.
            pin(a+w*.4,.51,28.74,.131,19.68,steel,8)
            for n in range(5):
                box(a+w*.4,n*4.1+1,28.67,.31,.102,.45,frame)
        for k in (-1,1):
            box(s*82,2,k*13,.15,17,17,glass)
            for j in range(18):
                box(s*82.18,2,k*13-8+j*.941,.49,17,.16,edge)
            for j in range(10):
                box(s*82.18,2+j*1.663,k*13,.28,.09,17,frame)
        for z in [-25,0,25]:
            box(s*82,.52,z,.83,24.49,6.51,brick)
            box(s*82,19,z,.88,.16,6.57,dark)

def lightbeam():
    box(-3,25.54,-11,154,8.63,22,opal)
    for j in range(88):
        x=-79.12+j*1.759
        box(x,25.58,-11,.066,8.56,22.29,steel)
        if j%7==1:box(x-.83,25.8,-11,1.48,8.02,22.07,'91a19f')
    for s in [-1,1]:
        for j in range(14):
            box(-3+s*77,25.62,-21.1+j*1.56,.32,8.55,.077,frame)
    for y,h,c in [(25.49,.19,frame),(29.52,.31,'39464b'),(29.84,.129,frame),(34.05,.15,joint)]:
        box(-3,y,-11,154.44,h,22.4,c)
    box(-3,29.31,-11,154.36,.062,22.42,'!d6a365')
    # Service plant and projecting gable at the east end.
    for n in range(3):
        box(55+n*1.37,34.2+n*3.06,-.41,34.24-n*2.74,2.73,15.34,brick)
        box(55+n*1.37,36.93+n*3.06,-.41,34.24-n*2.74,.33,15.34,joint)
        for j in range(16-n):
            box(39.42+n*2.74+j*2.05,37+n*3.06,-8.13,.107,.19,.25,frame)
    box(78,25,-5,6.48,18.17,13.48,glass)
    for i in range(10):box(78,25+1.94*i,-5,6.63,.114,13.72,steel)
    for i in range(5):box(75+i*1.5,25,-5,.147,18.32,13.92,frame)

def stack():
    # The rough, nearly plain stack narrows very slowly. Deep rebates near
    # the corners, capped by a flush recessed band and a dark lip.
    at(1503,5.25,-837,.055)
    taper(0,-1,0,14.33,96,14.33,9.36,9.36,brick)
    for side in range(4):
        at(1503,5.25,-837,.055+side*pi/2)
        def pos(h,x,d):
            w=7.165-(h+1)*2.485/96
            return (w*x,h,-w-d)
        for s in (-1,1):
            for x,r,d,c in [(.78,.286,.063,dark),(.87,.18,.104,edge),(.977,.14,.016,'736351')]:
                rod(pos(.33,x*s,d),pos(91.4,x*s,d),r,c,4,r*.79)
            rod(pos(91.4,.78*s,.1),pos(92,.78*s,.1),.208,dark,4,.018)
        for k in range(1,10):
            h=k*9.49
            rod(pos(h,-1,0),pos(h,1,0),.032,'524638',4)
        box(0,93.41,-4.69,9.47,.17,.207,dark)
        box(0,94.82,-4.7,9.58,.24,.25,concrete)
        box(0,95,-4.44,8.85,.36,.23,steel)
        box(0,95.37,-4.44,8.97,.096,.32,joint)
    box(0,95,0,8.72,.03,8.72,joint)
    pin(0,95.2,0,.135,.46,'!ee4421')

def build():
    at(1502,5.25,-811,.055)
    north_wall()
    lightbeam()
    stack()
    # Former oil tanks and folded brick veil
    at(0,5.25,0)
    corners=[(1415,-742),(1453,-722),(1476,-767),(1425,-785)]
    def level(h):
        t=h/64.5
        return [(x+(xt-x)*t**1.65,h,z+(zt-z)*t) for (x,z),(xt,zt) in
                zip(corners,[(1435,-750),(1458,-743),(1465,-761),(1441,-769)])]
    for k in range(13):
        for off,dy,col in [(0,1,glass if k%3 else '!d4aa76'),(1,3.96,brick if k%2 else '615044')]:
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
