from common import *
X,Y,Z,A=-228.2,4.67,9.12,.099
def build(level):
    at(X,Y,Z,A)
    box(0,-2,0,11.65,63,11.65,stone)
    for y,h,w,col in [(0,3,12.55,bronze),(3,.6,12.8,trim),(14,.65,12.4,face),(28,.46,12.35,trim),(42,.68,12.4,face),(48,.6,12.6,trim),(49,1.2,12.5,bronze),(50.25,.4,12.8,gold),(59.8,1,12.8,trim),(60.8,.45,13.2,bronze),(61.3,.5,13.25,trim),(65.8,1,12.5,slate),(66.6,.48,13,gold)]:
        box(0,y,0,w,h,w,col)
    for i in (-1,1):
        for j in (-1,1):
            box(i*5.68,0,j*5.68,.93,61.5,.93,face)
            pinnacle(i*5.84,61.5,j*5.84,.68,8.3)
    box(0,61,0,10.8,5,10.8,green)
    taper(0,67,0,12.4,11.7,12.4,4.45,4.45,slate)
    box(0,78.6,0,5.18,.44,5.18,gold)
    box(0,79,0,4,4.4,4,shadow)
    box(0,83.1,0,5.16,.52,5.16,bronze)
    taper(0,83.6,0,5,8.9,5,.32,.32,slate)
    pin(0,92,0,.31,2.1,gold)
    pin(0,94.1,0,.48,1.9,gold,8,.02)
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
            if j<4:box(5.69,65.1,j*1.19+.595,.65,.83,1.1,gold)
        for j in (-1,0,1):box(2.17,79,j*1.64,.4,4.35,.29,face)
        for j in (-1,1):
            rod((6.21,67,6.21*j),(2.25,78.7,2.25*j),.105,gold)
            rod((2.53,83.6,2.53*j),(0,92.45,0),.075,gold)
        if level==2:continue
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
        for j in range(17):box(6.26,49.2,(j-8)*.54,.18,.77,.24,gold)
