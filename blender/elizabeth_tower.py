from common import *
stone='ab9472'
face='beab87'
trim='d9c4a0'
slate='47463e'
shadow='39342c'
bronze='6b5d48'
green='!6d9f76'
X,Y,Z,A=-228.2,4.67,9.12,.099

def crockets(x,y,z,r,h):
    pin(x,y,z,r*.8,h*.47,face,6,r*.66)
    pin(x,y+h*.455,z,r,.08*h,trim)
    pin(x,y+h*.53,z,r*.73,h*.37,stone,6,.063)
    pin(x,y+h*.9,z,.095,h*.1,gold,6,.036)

def build(level):
    at(X,Y,Z,A)
    box(0,-2,0,11.65,63,11.65,stone)
    for y,h,w,col in [(0,3,12.55,bronze),(3,.6,12.8,trim),(14,.65,12.4,face),(28,.46,12.35,trim),(42,.68,12.4,face),(48,.6,12.6,trim),(49,1.2,12.5,bronze),(50.25,.4,12.8,gold),(59.8,1,12.8,trim),(60.8,.45,13.2,bronze),(61.3,.5,13.25,trim),(65.8,1,12.5,slate),(66.6,.48,13,gold)]:
        box(0,y,0,w,h,w,col)
    for i in (-1,1):
        for j in (-1,1):
            box(i*5.68,0,j*5.68,.93,61.5,.93,face)
            crockets(i*5.84,61.5,j*5.84,.68,8.3)
            crockets(i*2.15,79,j*2.15,.247,6.23)
    box(0,61,0,10.8,5,10.8,green)
    taper(0,67,0,12.4,11.7,12.4,4.45,4.45,slate)
    box(0,78.6,0,5.18,.44,5.18,gold)
    box(0,79,0,4,4.4,4,shadow)
    box(0,83.1,0,5.16,.52,5.16,bronze)
    taper(0,83.6,0,5,8.9,5,.32,.32,slate)
    pin(0,92,0,.31,2.1,gold)
    pin(0,94.1,0,.44,.74,gold,8,.28)
    pin(0,94.84,0,.092,1.44,gold,8,.049)
    rod((-.586,95.39,0),(.586,95.39,0),.066,gold)
    rod((0,95.39,-.586),(0,95.39,.586),.066,gold)
    for side in range(4):
        at(X,Y,Z,A+side*pi/2)
        box(5.89,50.7,0,.27,9.1,9.12,black)
        for j in (-1,1):
            box(6.1,50.6,4.52*j,.2,9.3,.17,gold)
            rod((6.2,55.2+4.1*j,-4.1),(6.2,55.2+4.1*j,4.1),.12,gold,5)
            for k in (-1,1):
                rod((6.18,55.2+3.65*k,3.66*j),(6.22,55.2+3.65*k,3.66*j),.72,gold,8)
        rod((6.15,55.2,0),(6.3,55.2,0),4.13,gold,48)
        rod((6.3,55.2,0),(6.4,55.2,0),3.92,lit,64)
        for j in range(-4,5):
            box(5.79,61.65,j*1.19,.98,4.2,.27,face)
            if j<4:
                u=j*1.19+.595
                box(5.69,65.22,u,.65,.66,1.1,bronze)
                for s in (-1,1):
                    rod((6.22,64.66,u+.54*s),(6.22,65.43,u),.141,trim,5)
                box(6.23,65.46,u,.18,.28,.19,gold)
        for j in range(-2,3):box(2.17,79,j*.86,.4,4.35,.18,face)
        # Each elevation owns one of the four shared diagonal seams.
        rod((6.21,67,6.21),(2.25,78.7,2.25),.105,gold)
        rod((2.53,83.6,2.53),(0,92.45,0),.075,gold)
        if level==2:continue
        for row in [14,28,42,48,59.8,61.3]:
            box(6.204,row-.13,0,.225,.14,12.14,bronze)
        for side in (-1,1):
            box(6.146,50.81,side*4.93,.337,9.01,.289,stone)
            box(6.177,50.75,side*5.34,.361,9.15,.178,trim)
        for j in range(-4,5):
            box(6.16,48.73,j*1.05,.21,1.28,.746,shadow)
            for sign in (-1,1):
                rod((6.32,49.58,j*1.05+sign*.44),(6.32,50.06,j*1.05),.071,trim,5)
        for j in range(-5,6):
            z=j*.94
            for y,h in [(3.6,10.4),(14.65,13.35),(28.5,13.5),(42.7,5.3)]:
                box(5.88,y,z,.39,h,.23,trim)
                if j<5:
                    box(5.84,y+.3,z+.47,.055,h-.88,.49,bronze)
                    if j in (-4,-2,1,3):box(5.88,y+.5,z+.47,.09,h*.44,.35,window)
                    if not level:
                        for sign in (-1,1):rod((6,y+h-1,z+.47+sign*.28),(6,y+h-.31,z+.47),.07,face,5)
            if abs(j)==5:box(6,49,z,.64,12.4,.45,trim)
        for row in range(3):
            y=67.5+3.25*row
            for j in range(-2+row,3-row):
                x=6.26-row*1.11
                box(x-.36,y,j*1.85,.92,1.22,.8,gold)
                box(x+.12,y+.1,j*1.85,.08,.96,.61,window)
                taper(x-.3,y+1.22,j*1.85,1.1,.79,1.12,.14,.1,bronze)
        for j in range(17):box(6.26,48.925,(j-8)*.54,.18,.586,.143,gold)
        if level==0:
            for j in (-1,1):
                for k in (-1,1):
                    # Raised gilt rosettes in the four clock spandrels.
                    u,v=j*3.67,55.2+k*3.67
                    rod((6.25,v,u),(6.35,v,u),.528,bronze,10)
                    for n in range(5):
                        a=2*pi*n/5
                        rod((6.33,v,u),(6.37,v+.52*cos(a),u+.52*sin(a)),.114,gold,5,.069)
                    rod((6.37,v,u),(6.424,v,u),.158,gold,8)
