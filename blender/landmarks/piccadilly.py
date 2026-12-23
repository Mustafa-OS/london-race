"""Circus. Wrap OSM 307323618 in original abstract lights without branding."""
from common import *
from math import atan2,hypot
sand='c8b79d'
pale='e7d9bd'
ash='8d7e6f'
patina='455f5d'
cast='202729'
red='!d90923'
blue='!194fa4'
pink='!fa4053'
white='!e7edda'

def screens():
    curve=[(-976,-1042),(-955,-1034),(-952,-1033.4),(-949,-1033.2),(-946,-1033.6),(-943,-1034.6),(-940,-1036),(-938.7,-1038.7),(-932,-1054)]
    distance=0
    for (x,z),(u,v) in zip(curve,curve[1:]):
        d=hypot(u-x,v-z)
        at(x,20.74,z,atan2(v-z,u-x))
        box(d/2,-1,-1,d+.25,21.3,2.2,black)
        for y in [4.33,5.46,6.02,19.98]:
            box(d/2,y,.22,d+.24,.32,.51,cast)
        n=round(d/3)
        for j in range(n):
            a=d*(j+.5)/n
            box(a,-.25,.16,d/n-.32,4.5,.33,'445367')
            box(a,3.64,.37,d/n-.51,.48,.08,lit)
            box(a,0,.37,.075,3.68,.11,black)
            box(a-d/n/2,-.5,.43,.33,6.1,.52,ash)
        # Continuous graphic across the changing curvature, layered ribbons of colour.
        n=round(d*2)
        for j in range(n):
            a=d*(j+.5)/n
            s=distance+a
            col=red if s<21 else blue if s<38 else '!118aab'
            box(a,6.26,.18,d/n+.013,13.59,.19,col)
            if s<21:
                for k in range(3):
                    y=9.47+2.61*sin((s-5)*.271)+k*2.71
                    box(a,y,.3,d/n+.01,.67+.39*cos(s*.37),.08,[pink,white,pink][k])
            elif s<38:
                b=abs(s-29.65)
                if b<5.53:
                    h=sqrt(5.53**2-b**2)
                    box(a,13.06-h,.29,d/n+.01,2*h,.08,'!fb7940')
                for k in range(5):
                    box(a,6.5+k*.99,.38,d/n+.01,.52,.1,blue)
            else:
                for k in range(2):
                    box(a,8.1+abs((s-38)%7.6-3.8)+3.7*k,.3,d/n+.01,1.33,.08,['!52dbc5',white][k])
        for y in range(1,10):box(d/2,6.28+1.35*y,.46,d,.022,.033,cast)
        distance+=d

def victorian(n,h,mat):
    w=3.6*n
    box(0,-1,-2.5,w,h+1,5,mat)
    for y in [4.16,5,10.1,h-.8,h]:
        box(0,y,-1.9,w+.38,.32,5.1,pale)
    taper(0,h+.31,-4,w,4.6,8,w-2,3.9,slate)
    for j in range(n):
        x=(j-(n-1)/2)*3.6
        box(x,0,.08,3.27,4.19,.34,window)
        box(x,3.59,.31,3.13,.41,.16,lit)
        for k in (-1,0,1):
            box(x+k,0,.31,.09,3.56,.17,cast)
        for i in range(2 if h<18 else 3):
            y=5.81+4.76*i
            box(x,y,.06,1.98,3.35,.32,ash)
            box(x,y+.12,.22,1.79,3.03,.21,glow if (i*5+j)%13==3 else window)
            box(x,y,.36,.09,3.17,.11,pale)
            box(x,y+2.06,.36,1.79,.1,.13,pale)
            box(x,y-.16,.32,2.36,.24,.91,pale)
            box(x,y+3.21,.32,2.49,.23,.75,pale)
            if not i:taper(x,y+3.41,.32,2.56,.75,.7,.12,.7,pale)
        pin(x-1.6,5.3,.39,.25,h-6,pale,8,.182)
        box(x-1.6,h-1.33,.39,.74,.63,.73,pale)
        if j%2:
            box(x,h,-.93,2,2.29,1.44,mat)
            box(x,h+.51,-.12,1.29,1.51,.31,window)
            taper(x,h+2.29,-.93,2.19,.85,1.8,.06,1.8,pale)
        else:box(x,h+2.21,-5.71,1.71,4.11,1.27,ash)
    box(0,3.3,1.44,w,.16,2.51,cast)
    box(0,3.47,2.59,w,.15,.11,glow)
    taper(0,h,-.71,11,3.31,2.14,.1,2.14,pale)
    for r,c,z in [(1.19,ash,.39),(.98,lit,.48)]:
        rod((0,h+1.14,z),(0,h+1.14,z+.11),r,c,24)
    for a in (.7,2.96):
        rod((0,h+1.14,.62),(.74*cos(a),h+1.14+.74*sin(a),.62),.044,black)
    pin(0,h+2.3,-3.26,2.05,3.47,pale,12)
    for j in range(6):
        a,b=j*pi/12,(j+1)*pi/12
        pin(0,h+5.74+3*sin(a),-3.26,2.44*cos(a),3*(sin(b)-sin(a)),patina,16,2.44*cos(b))
    pin(0,h+8.36,-3.26,.19,2.22,gold,6,.02)

def shaftesbury():
    at(-930,20.1,-1000,-.62)
    for k in range(7):pin(0,.17*k-.23,0,6.8-.55*k,.29,ash,12)
    for r,y,h,b in [(3.32,1.07,.44,3.1),(2.86,1.51,.5,1.22),(1.22,2.01,1.58,.82),(.82,3.59,.77,2.34),(2.34,4.36,.27,2.34),(.56,4.63,1.78,.33),(.32,6.41,.32,.78)]:
        pin(0,y,0,r,h,cast,16,b)
    for j in range(8):
        a=j*pi/4
        rod((2.42*cos(a),1.53,2.42*sin(a)),(1.43*cos(a),4.32,1.43*sin(a)),.25,cast,7,.13)
        pin(1.94*cos(a),2.22,1.94*sin(a),.31,.45,cast,7,.16)
    for a,b,r in [((0,6.58,0),(.39,7.93,0),.119),((.39,7.93,0),(-.91,8.01,0),.143),((.39,7.93,0),(1.22,8.66,0),.245),((1.22,8.66,0),(1.56,8.89,0),.209),((1.22,8.66,0),(2.21,8.25,0),.096),((2.04,7.69,0),(2.44,8.82,0),.036)]:
        rod(a,b,r,cast)
    for s in (-1,1):
        for i in range(9):
            rod((.89,8.52,0),(-.35+i*.14,9.67+i*.1,s*(1.45-i*.082)),.16,cast,6,.04)

def build():
    screens()
    at(-903,20.4,-1028.4,.01)
    victorian(11,15.4,sand)
    # Follow the Criterion edge rather than extending into the square.
    at(-917.24,19.33,-985.14,pi-.483)
    victorian(6,19.67,'cfb189')
    shaftesbury()
    export('piccadilly')

if __name__=='__main__':build()
