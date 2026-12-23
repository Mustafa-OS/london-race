"""Tower of London, built in metres around the survey footprint centres."""
from common import *
from math import hypot,atan2

ragstone='ae9f8a'
dressed='d3bf9f'
chalk='ecddc2'
grit='907f6b'
granite='74695d'
timber='47352b'
lead='4a5257'
brick='95563b'
lawn='758349'
outer=[(2989,-864),(3037,-991),(3138,-1008),(3211,-977),(3212,-802),(3192,-803),(3151,-803),(3057,-826)]
inner=[(3012,-866),(3028,-921),(3047,-974),(3088,-977),(3128,-982),(3159,-976),(3188,-965),(3188,-924),(3189,-883),(3190,-828),(3137,-820),(3075,-842),(3065,-850)]

def merlons(w,b,z,d):
    n=max(1,round(w/2.55))
    for j in range(n):
        x=w*((j+.5)/n-.5)
        box(x,b,z,1.57,1.02,d,ragstone)
        box(x,b+1.02,z,1.63,.16,d+.15,dressed)

def curtain(path,b,w):
    for n,(x,z) in enumerate(path):
        u,v=path[(n+1)%len(path)]
        length=hypot(u-x,v-z)
        at((x+u)/2,0,(z+v)/2,atan2(v-z,u-x))
        box(0,-1,0,length,b+1,w,ragstone)
        taper(0,0,0,length,6,w+2,length,w,grit)
        box(0,b-.74,0,length,.47,w+.46,dressed)
        box(0,b-.27,0,length,.27,w+.12,granite)
        for j in (-1,1):
            merlons(length,b,j*(w/2-.37),.83)
            for i in range(5,int(length)-2,8):
                px=i-length/2
                taper(px,0,j*w/2,1.76,b-.76,3.2,1.44,.9,grit)
                box(px+2,b-3,j*w/2,.26,1.46,.26,window)
                box(px+2,b-2.61,j*w/2,.82,.18,.25,window)

def drum(x,z,b,r):
    n=round(tau*r/2.55)
    at(x,0,z)
    pin(0,-1,0,r,b+1,ragstone,n)
    pin(0,0,0,r+1.3,7,grit,n,r)
    pin(0,7,0,r+.24,.62,dressed,n)
    pin(0,b-1,0,r+.49,.54,dressed,n)
    pin(0,b-.46,0,r+.25,.46,granite,n)
    for i in range(n):
        a=tau*(i+.5)/n
        at(x,0,z,a)
        box(0,b,r-.22,1.62,1.27,1.16,ragstone)
        box(0,b+1.27,r-.22,1.68,.15,1.23,dressed)
        if i%2==0:
            for y in ([b-4,b-8] if b>17 else [b-4]):
                box(0,y,r-.09,.74,1.97,.4,grit)
                box(0,y+.13,r+.09,.38,1.68,.12,window)
                box(0,y-.12,r,.96,.2,.54,dressed)

def norman(x,y,z,w,h,litup=False):
    box(x,y,z,w+.46,h+.13,.5,grit)
    box(x,y,z+.24,w,h,.11,glow if litup else window)
    box(x,y-.31,z+.14,w+.81,.32,.88,chalk)
    for j in range(8):
        def point(k):return (x+(w/2+.18)*cos(k*pi/8),y+h+(w/2+.18)*sin(k*pi/8),z+.23)
        rod(point(j),point(j+1),.19,chalk,5)
    rod((x,y+h,z),(x,y+h,z+.28),w/2,window,16)
    box(x,y,z+.33,.11,h+w*.45,.16,dressed)
    box(x,y+h*.7,z+.33,w,.12,.16,dressed)

def keep():
    x,z,a=3115.6,-898.3,.078
    at(x,0,z,a)
    box(0,4,0,30,29.6,35,dressed)
    taper(0,4,0,34,10,39,30,35,ragstone)
    for y in (14,20.2,26.3,32.1,33.3):box(0,y,0,30.84,.37,35.84,chalk)
    for i in range(4):
        at(x,0,z,a+i*pi/2)
        w,d=(35,15) if i%2 else (30,17.5)
        merlons(w,33.65,d,1.13)
        for j in range(-2,3):
            u=j*(w-6)/5
            for k in [-1,1]:
                box(u+k*(w-6)/10,11,d,1.13,22.5,1.23,chalk)
            norman(u,15.32,d,.78,2.1)
            norman(u,21.68,d,1.36,2.67)
            norman(u,27.43,d,1.74,2.82,i==2 and j==1)
    at(x,0,z,a)
    for u in (-7,7):
        taper(u,33.64,0,13.45,2.44,32,.28,23,lead)
    for u in (-13.6,13.6):
        for v in (-16,16):
            if u>0 and v<0:
                pin(u,7,v,3.16,31,chalk,16)
                pin(u,37.73,v,3.47,.6,ragstone,16)
            else:
                box(u,8,v,4.56,30,4.56,chalk)
                box(u,37.71,v,5.16,.58,5.16,ragstone)
                for j in (-1,1):
                    box(u+j*2.17,35,v,.38,1.61,.45,window)
                    box(u,35,v+j*2.17,.45,1.61,.38,window)
            for y,r,h,end in [(38.3,2.91,.44,2.91),(38.74,2.56,1.1,2.99),(39.84,2.99,1.06,2.76),(40.9,2.76,1.13,1.92),(42.03,1.92,1.11,.45)]:
                pin(u,y,v,r,h,lead,16,end)
            pin(u,43,v,.086,2.15,gold)
            pin(u,43.18,v,.41,.44,gold)
            box(u+.66,44.37,v,1.52,.57,.086,gold)
    # St John's chapel projects east from the south end of the keep.
    pin(14,7,10,6.52,22,ragstone,16)
    pin(14,29,10,6.76,.66,chalk,16)
    pin(14,29.66,10,6.71,4.3,lead,16,.1)
    for i in range(-3,4):
        angle=-pi/2+i*pi/8
        at(x+14*cos(a)-10*sin(a),0,z+14*sin(a)+10*cos(a),a+angle)
        norman(0,23,6.49,.92,3.11)
    # Wooden forebuilding steps and landing.
    at(x,0,z,a)
    box(7,8,19,6.6,6.42,3.21,grit)
    box(7,14.4,17.61,2.3,3.55,.38,timber)
    for i in range(22):
        box(4-i*.4,8,19,.41,6.42-i*.235,2.93,timber)
        for j in (-1,1):
            if i%3==0:pin(4-i*.4,14.4-i*.235,19+j*1.43,.073,1.1,timber,4)
    for j in (-1,1):
        rod((4,15.5,19+j*1.43),(-4.4,10.57,19+j*1.43),.09,timber,4)

def house(x,z,w,d,b,a=0,tudor=False):
    at(x,0,z,a)
    box(0,4,0,w,b-4,d,chalk if tudor else ragstone)
    taper(0,b,0,w+.84,4.9,d+.84,w*.78,.21,lead)
    for j in (-1,1):
        box(j*w*.34,b+1,0,1.41,5.3,1.26,brick)
        box(j*w*.34,b+6.3,0,1.68,.43,1.51,grit)
    for i in range(4):
        at(x,0,z,a+i*pi/2)
        span,front=(w,d/2) if i%2==0 else (d,w/2)
        n=round(span/3.8)
        for y in range(b-4,7,-4):
            box(0,y+3.61,front,span,.34,.46,timber if tudor else dressed)
            for k in range(n):
                u=span*((k+.5)/n-.5)
                box(u,y+.47,front,1.5,2.32,.34,window)
                box(u,y+.25,front,1.86,.26,.72,chalk)
                box(u,y+.47,front+.18,.14,2.32,.14,chalk)
                if tudor:
                    box(u-span/n/2,y,front,.32,4,.58,timber)
                    for s in (-1,1):rod((u,y,front+.17),(u+s*span/n/2,y+1.37,front+.17),.1,timber,4)
        if not tudor:merlons(span,b,front,.65)
        elif i%2==0:
            for k in range(0,n,2):
                u=span*((k+.5)/n-.5)
                taper(u,b,front-1.36,4.13,3.5,3.34,.09,3.34,chalk)
                for j in (-1,1):
                    rod((u+2.1*j,b,front+.36),(u,b+3.5,front+.36),.21,timber,4)
                box(u,b+.36,front+.36,1.38,1.33,.13,window)
                box(u,b+.36,front+.45,.12,1.33,.1,chalk)

def build():
    # Clip the gravel court to the inner curtain footprint. The local datum
    # steps down to the river outside the walls.
    at(0,0,0)
    points=[(x,y,z) for y in (2,8.92) for x,z in inner]
    n=len(inner)
    points.append((3113,8.92,-895))
    faces=[]
    for i in range(n):
        j=(i+1)%n
        faces.extend([(i,n+i,n+j,j),(2*n,n+j,n+i)])
    submit(points,faces,'b3a184')
    at(3113,0,-895)
    for x,z,w,d in [(-48,-8,37,57),(42,11,21,96),(1,-37,66,11),(1,40,60,12)]:
        box(x,4,z,w,5.14,d,grit)
        box(x,9.14,z,w-.7,.12,d-.7,lawn)
    curtain(outer,12,3.35)
    curtain(inner,16,3.84)
    for i,p in enumerate(outer):drum(*p,[18,15,14,16,14,13,14,18][i],7 if i in (0,1,3,7) else 4.4)
    for i,p in enumerate(inner):drum(*p,[22,23,21,20,23,21,23,22,20,23,23,25,21][i],8.1 if i in (0,2,6,11) else 6.52)
    keep()
    house(3119,-956,82,18,23,-.037)
    for u in (3082,3109,3129,3156):
        house(u,-947,7,7,26)
    house(3023,-883,13,35,16,.24,True)
    house(3046,-859,31,16,17,.27,True)
    house(3058,-950,27,16,19)
    house(3177,-858,24,44,19)
    house(3171,-896,15,26,17)
    house(3173,-926,21,27,18)
    house(3108,-832,51,17,16,.29,True)
    house(3057,-826,31,12,15,.29)
    export('fortress')

