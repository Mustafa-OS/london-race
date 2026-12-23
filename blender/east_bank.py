"""County Hall. River crescent and corner pavilions following OSM 3579933.
Stations are (east,south). West windows face the outside, local -Z.
"""
from common import *
from math import atan2
from mathutils.geometry import tessellate_polygon

lime='c5b7a4'
soffit='796958'
mortar='9c8b76'
ivory='e2d4c0'
glazing='384450'
grille='504d4b'
tile='704a41'
clay='865949'
cap='af785d'
lead='565759'
line=[(106.69,-36.81),(114.58,-106.26),(109.08,-106.89),(110.65,-121.82),
      (119.79,-121.06),(123.31,-122.63),(126.77,-125.33),(129.78,-128.26),
      (131.91,-131.41),(134.07,-135.07),(135.92,-138.93),(137.05,-143.63),
      (137.56,-147.77),(137.47,-151.97),(136.57,-156.08),(135.53,-159.74),
      (133.64,-163.85),(130.3,-168.13),(126.05,-172.11),(122.13,-175.07),
      (116.35,-177.97),(117.66,-190.96),(122.19,-190.53),(129.31,-261.68),
      (234.21,-244.28),(183.16,-23.96)]

def joins():
    # Intersect neighbouring eaves at each corner instead of overlapping
    # orthogonal boxes. At the crescent these extend into a fan.
    p=[Vector(v) for v in line]
    tangent=[(b-a).normalized() for a,b in zip(p,p[1:]+p[:1])]
    normals=[Vector((-v.y,v.x)) for v in tangent]
    return [(a+b)/max(.55,1+a.dot(b)) for a,b in zip(normals[-1:]+normals[:-1],normals)]

def bands():
    at(0,4.72,0)
    travel=joins()
    n=len(line)
    def profile(y,offset):
        return [(x+t.x*offset,y,z+t.y*offset) for (x,z),t in zip(line,travel)]
    def sweep(a,b,col):
        submit(a+b,[(j,j+n,(j+1)%n+n,(j+1)%n) for j in range(n)],col)
    for a,b,d,c in [(-4,2.13,0,mortar),(2.13,30.82,0,lime),
                    (2.04,2.44,-.29,soffit),(5.73,5.98,-.28,mortar),
                    (6,6.41,-.53,ivory),(6.45,6.66,-.32,soffit),
                    (7.6,7.88,-.25,ivory),(22.23,22.6,-.41,soffit),
                    (22.6,23.3,-.7,ivory),(23.3,23.76,-.4,lime),
                    (26.55,26.73,-.28,mortar),(29.61,29.91,-.51,soffit),
                    (29.91,30.32,-.7,ivory),(30.34,30.81,-.41,lime)]:
        # Horizontal returns under every projecting moulding.
        sweep(profile(a,d),profile(b,d),c)
        if d:
            sweep(profile(a,.025),profile(a,d),soffit)
            sweep(profile(b,d),profile(b,.025),c)
    sweep(profile(30.8,-.12),profile(37.4,5.35),tile)
    sweep(profile(37.4,5.35),profile(37.69,5.35),lead)
    top=profile(37.69,5.35)
    triangles=tessellate_polygon([[Vector((x,z,0)) for x,y,z in top]])
    submit(top,triangles,lead)

def window_bay(x,y,w,h,lit_room,main):
    colour='!e7b978' if lit_room else glazing
    box(x,y,-.054,w+.19,h+.2,.16,soffit)
    box(x,y+.11,-.143,w,h-.11,.062,colour)
    for s in [-1,1]:
        box(x+s*w*.53,y-.02,-.161,.137,h+.31,.24,lime)
    box(x,y-.115,-.194,w+.43,.158,.42,ivory)
    box(x,y+h+.14,-.112,w+.45,.165,.27,mortar)
    box(x,y+.13,-.214,.083,h-.15,.105,grille)
    box(x,y+h*.594,-.209,w,.091,.102,grille)
    if main:
        box(x,y+h*.82,-.208,w,.047,.083,grille)
        for s in [-1,1]:box(x+s*w*.254,y+.13,-.19,.04,h-.17,.06,grille)
        taper(x,y+h+.12,-.273,.22,.34,.086,.36,.14,ivory)

def column(x):
    box(x,6.42,-.66,1.69,1.11,1.63,lime)
    for y,r,h,col in [(7.48,.997,.18,soffit),(7.66,.91,.19,ivory),(7.85,.76,.15,mortar),
                      (21.59,.73,.18,soffit),(21.77,.82,.18,ivory),(21.95,.95,.17,lime)]:
        pin(x,y,-.83,r,h,col,12)
    pin(x,7.98,-.83,.707,13.65,lime,16,.58)
    for j in range(5):
        y=8.53+j*2.88
        pin(x,y,-.83,.71-j*.026,.047,mortar,16)
    box(x,22.1,-.83,1.96,.48,1.96,ivory)
    for d in [-.78,.78]:rod((x+d,21.96,-1.43),(x+d,21.96,-1.73),.18,mortar,10)
    box(x,22.58,-.86,2.08,.58,2.05,soffit)

def chimney(x):
    box(x,32.2,3.1,2.07,6.38,3.8,clay)
    box(x,37.95,3.1,2.31,.26,4.08,tile)
    box(x,38.43,3.1,2.45,.32,4.15,cap)
    for s in [-.45,.45]:
        for j in [-1,0,1]:
            pin(x+s,38.74,3.1+j*.97,.24,.78,tile,8,.18)
            pin(x+s,39.42,3.1+j*.97,.238,.168,cap,8)

def halls():
    bands()
    for i,((x,z),(u,v)) in enumerate(zip(line,line[1:]+line[:1])):
        at(x,4.72,z,atan2(v-z,u-x))
        length=sqrt((u-x)**2+(v-z)**2)
        curve=4<=i<19
        pavilion=i in (2,20)
        n=1 if curve else max(1,round(length/3.24))
        bay=length/n
        if curve or pavilion:
            box(length/2,6.32,-.56,length+.42,.39,2.38,ivory)
            box(length/2,22.5,-.79,length+.35,1.17,2.45,lime)
            box(length/2,23.67,-.72,length+.42,.31,2.69,ivory)
        if pavilion:
            for j in [.72,3.04,length-3.04,length-.72]:column(j)
        if curve:
            column(.11)
            if i==18:column(length-.17)
        for j in range(n):
            k=(j+.5)*bay
            entry=pavilion and j==n//2 or curve and i in (10,11,12) or n>7 and j%9==5
            if entry:
                box(k,-.46,-.166,2.43,5.98,.373,'423d34')
                for s in [-1,1]:
                    box(k+s*.496,-.39,-.41,.832,3.62,.12,'25333e')
                    box(k+s*.491,3.33,-.416,.832,1.86,.13,'!c5925e')
                    box(k+s*.13,1.19,-.525,.054,.88,.12,'b19762')
                    box(k+s*1.25,-.17,-.29,.266,5.71,.67,ivory)
                box(k,5.53,-.76,3.15,.2,1.97,soffit)
                box(k,5.74,-.7,3.18,.17,2.16,lead)
            else:
                for d in [-.54,.54]:box(k+d,.49,-.085,.114,.65,.19,soffit)
                box(k,.72,-.145,1.17,.19,.11,grille)
            for f,(y,h) in enumerate([(2.72,2.39),(8.01,3.78),(13.22,3.3),(18.56,2.99),(24.14,1.85),(27.16,1.85)]):
                if f==0 and entry:continue
                window_bay(k,y,min(bay*.588,2.26),h,(j*3+f*7+i*2)%13==4 or (curve and f==1),1<=f<=3)
            if curve or pavilion:
                for m in range(5):
                    box(k+(m-2)*bay/5,6.68,-1.48,.133,.96,.183,mortar)
                box(k,7.56,-1.48,bay+.12,.174,.27,ivory)
            elif j%5==0:
                box(k-.43*bay,6.63,-.16,.47,15.69,.39,'d4c4ae')
            if n>6 and 2<=j<n-1 and j%4==2:
                chimney(k)
            elif j%2 and (n>5 or curve):
                box(k,31.11,1.48,1.78,2.59,2.31,lead)
                box(k,31.29,.293,1.35,2.24,.14,window)
                box(k,31.29,.183,.088,2.24,.11,ivory)
                taper(k,33.68,1.48,2.15,.88,2.6,.1,2.6,lead)
        if pavilion:
            # Square attic over each projecting end of the crescent.
            box(length*.5,30.22,4.585,length+1.06,4.34,9.17,lime)
            for j in range(4):window_bay(length*(j+.5)/4,30.92,1.6,2.64,False,False)
            box(length*.5,34.33,4.38,length+1.42,.29,9.74,ivory)
            taper(length*.5,34.61,4.35,length+1.7,5.59,9.92,length-4,4.51,tile)
            box(length*.5,40.14,3.9,length-3.85,.26,4.65,lead)
