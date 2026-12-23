"""East front of Buckingham Palace. OSM part 2453509804 and adjoining courtyard."""
from common import *
stone='d3cabc'
shade='ac9e8a'
edge='f2e8d3'
grey='786f69'
glass='28333d'
iron='181a23'
brass='d8a254'
A=.962
def centre(x=0,z=0,a=0):
    at(-1424+x*cos(A)-z*sin(A),6,-33+x*sin(A)+z*cos(A),A+a)
def sash(x,y,z,w,h,warm):
    box(x,y,z,w+.39,h+.39,.31,shade)
    box(x,y+.11,z-.19,w,h,.095,glow if warm else glass)
    for i in [-1,0,1]:
        box(x+i*w*.51,y,z-.28,.071,h+.12,.11,edge)
    for f in (0,.32,.66,1):box(x,y+.05+f*h,z-.29,w+.12,.07,.12,edge)
    box(x,y-.09,z-.24,w+.71,.21,.67,edge)
    box(x,y+h+.19,z-.27,w+.6,.26,.68,edge)
def pediment(x,y,z,w,h):
    taper(x,y,z,w,h,1.1,.02,1.1,shade)
    taper(x,y+.19,z-.57,w*.79,h*.77,.08,.03,.08,stone)
    box(x,y,z,w+.58,.31,1.61,edge)
    for s in (-1,1):
        rod((x,y+h,z-.63),(x+s*w/2,y+.15,z-.63),.11 if w<4 else .28,edge,5)

def court():
    for x,z,a,w in [(0,96,pi,107),(-48,56,-pi/2,89),(48,56,pi/2,89)]:
        centre(x,z,a)
        box(0,-1,9,w,21,18,shade)
        taper(0,20,9,w,4,18,w-6,10,slate)
        for y in [2,7,13,19]:
            box(0,y,9,w+1,.46,19,edge)
            for j in range(-int(w/8),int(w/8)+1):
                if y<18:
                    box(j*3.77,y+1,0,1.91,3.22,.25,glass)
                    box(j*3.77,y+1,-.15,.082,3.22,.09,stone)
                    box(j*3.77,y+.92,-.15,2.34,.17,.51,edge)
                elif j%3==0:box(j*3.77,21,6,1.5,4.2,2.1,shade)

def facade():
    centre()
    box(0,-1.5,10,108,23,20,stone)
    taper(0,21.5,10,105,2.5,18,96,11,slate)
    for y in [1,3,5,6,6.4,19.8,21,22]:
        box(0,y,10,108.94,.27,21.12,shade if y==19.8 else edge)
    for j in range(-70,71):
        box(j*.76,21.4,-.18,.32,.94,.39,stone)
        box(j*.76,19.74,-.31,.34,.35,.45,shade)
    for j in range(-14,15):
        x=j*3.7
        z=-1.44 if abs(j)>=12 else -.16
        if abs(j)>=12:box(x,-.4,z+.83,3.74,21.69,1.8,stone)
        for k in range(9):box(x,.67+k*.563,z,3.68,.53,.23,stone)
        for k,(y,h,w) in enumerate([(1.36,2.62,1.42),(7.4,4.7,1.91),(14.8,3.58,1.87)]):
            sash(x,y,z-.09,w,h,(j*7+k*13)%17==1)
        if abs(j)%2==1:pediment(x,12.66,z-.48,2.76,.81)
        else:box(x,12.76,z-.39,2.86,.33,1,edge)
        if abs(j)>2:
            box(x-1.86,6.72,z-.08,.49,12.81,.43,edge)
            box(x-1.86,18.73,z-.14,.73,.87,.64,shade)
        if 2<abs(j)<12:
            box(x,7.16,z-.87,2.94,.18,1.33,grey)
            for k in range(-4,5):pin(x+k*.32,7.36,z-1.46,.044,1.06,iron,5)
            box(x,8.4,z-1.46,2.88,.1,.088,iron)
    for a,width in [(0,19.6),(-48.33,11.94),(48.33,11.94)]:
        z=-2.53 if a==0 else -2
        box(a,5.68,z+.96,width,.75,2.87,edge)
        box(a,19.22,z+.96,width,.91,2.87,shade)
        box(a,20,z+.83,width+.84,.49,3.45,edge)
        pediment(a,20.5,z,width+.52,3.22 if a==0 else 2.49)
        for j in range(6 if a==0 else 4):
            x=a-width/2+.63+j*(width-1.26)/(5 if a==0 else 3)
            pin(x,6.4,z,.59,12.54,stone,12,.47)
            pin(x,6.19,z,.83,.7,shade)
            pin(x,18.49,z,.84,.65,edge)
            box(x,19,z,1.84,.22,1.84,edge)
        if a==0:
            box(0,6.31,-3.16,11,.64,2.56,stone)
            box(0,8.11,-4.38,10.93,.14,.2,edge)
            for j in range(-15,16):pin(j*.35,6.96,-4.38,.116,1.16,stone)
    pin(0,23.88,3.4,.071,10.5,iron)
    for j in range(-10,11):
        if abs(j)%2:box(j*4.72,21.85,9,1.7,2.98,2.02,grey)

def gates():
    centre()
    for j in range(-6,7):
        x=j*9
        box(x,-.19,-47,1.12,4.4,1.12,stone)
        for y in [.39,3.52,4.07]:box(x,y,-47,1.53,.26,1.53,shade)
        pin(x,4.3,-47,.43,.56,iron)
        pin(x,4.84,-47,.47,.78,lit,8,.3)
        pin(x,5.62,-47,.53,.48,iron,8,.05)
        if j>=6:continue
        for y in [.45,1,2.5,3.12]:
            box(x+4.5,y,-47,8.41,.076,.1,iron)
        for k in range(26):
            a=x+.75+k*.3
            h=3.46+.87*max(0,1-abs(a)/9)
            pin(a,-.2,-47,.034,h+.2,iron,5)
            pin(a,h,-47,.075,.25,gold,6,.01)
        if j in [-1,0]:
            rod((x+4.5,2.56,-47.21),(x+4.5,2.56,-46.81),1.03,brass,12)
            rod((x+4.5,2.56,-47.27),(x+4.5,2.56,-46.75),.87,iron,8)
            rod((x+4.5,2.56,-47.33),(x+4.5,2.56,-46.66),.53,brass,5)
    for s in [-1,1]:
        box(54*s,-.41,-22.5,.89,2.6,50,shade)
        box(54*s,2.11,-22.5,1.04,.27,50,edge)

def memorial():
    at(-1343.1,7.32,-89.29,A)
    for r,y,h in [(16,-1,1.6),(13,.6,.42),(10,1.02,.47),(7,1.47,1.09)]:
        pin(0,y,0,r,h,stone,32)
    for s in (-1,1):
        pin(0,1.03,s*16,7.95,.8,shade,28)
        pin(0,1.78,s*16,7.51,.12,'487879',28)
        taper(s*6,1.16,0,4.3,3,5.4,3,4,stone)
        pin(s*6,4,0,.79,3.6,iron,8,.44)
    taper(0,2.41,0,9,4,8,5.8,5.3,edge)
    taper(0,6.41,0,5.9,10,5.6,2.8,2.8,stone)
    for y,r in [(5.7,4.31),(7.6,3.74),(14.2,2.77),(16,2.7)]:
        pin(0,y,0,r,.61,edge)
    for i in range(4):
        a=i*pi/2
        pin(3.65*cos(a),4.7,3.65*sin(a),1.29,4.3,stone,8,.63)
        pin(3.65*cos(a),9,3.65*sin(a),.54,.96,edge)
    pin(0,16.51,0,1.47,.93,gold)
    pin(0,17.43,0,.98,4.2,gold,10,.43)
    pin(0,21.59,0,.49,.83,brass)
    for s in (-1,1):
        for j in range(7):
            rod((0,20-j*.27,0),(s*(2.54-j*.19),24-j*.65,.5),.29,gold,6,.05)
        rod((0,20.8,0),(1.17*s,21.56,-1.41),.15,gold)
def build():
    court()
    facade()
    gates()
    memorial()
    export('palace')
