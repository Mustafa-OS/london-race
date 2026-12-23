"""Tower of London, built in metres around the survey footprint centres."""
from common import *
from math import hypot,atan2

ragstone='ae9f8a'
dressed='d3bf9f'
chalk='ecddc2'
grit='907f6b'
granite='74695d'
timber='47352b'
lead='4e4b47'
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
    if b>19:pin(0,10.63,0,r+.12,.249,dressed,n)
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
                taper(0,y+1.85,r,.93,.26,.45,1.13,.53,dressed)
                for s in (-1,1):
                    box(s*.297,y+.08,r+.071,.153,1.78,.2,dressed)
                box(0,y+1.164,r+.144,.642,.133,.07,window)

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

def sash(u,b,z,w,h,n,c,lit=False):
    box(u,b,z,w+.19,h+.16,.154,'51483e')
    box(u,b+.061,z+.082,w,h,.154,'!e1bc83' if lit else '24363f')
    box(u,b-.088,z+.081,w+.27,.164,.321,c)
    box(u,b+h+.04,z+.052,w+.3,.115,.187,c)
    for i in range(n+1):
        box(u+(i/n-.5)*w,b+.03,z+.197,.071 if i%2==0 else .032,h,.098,c)
    for i in range(1,4):
        box(u,b+.04+h*i/4,z+.191,w,.063 if i==2 else .031,.078,c)

def entrance(u,y,z,wide):
    w=1.24 if not wide else 1.97
    box(u,y-.82,z,w+.27,3.62,.21,granite)
    box(u,y-.84,z+.127,w,3.52,.12,'283933')
    for side in [-1,1]:
        box(u+side*(w*.5+.102),y-.23,z+.132,.196,3.14,.31,chalk)
        for j in range(3):
            box(u+side*.239*w,y+.17+j*.733,z+.19,.4*w,.641,.08,'40534b')
            box(u+side*.239*w,y+.23+j*.733,z+.24,.32*w,.537,.04,'28362e')
    box(u,y+2.21,z+.256,w,.406,.12,window)
    for j in range(5):box(u+.206*w*(j-2),y+2.21,z+.32,.034,.41,.06,chalk)
    box(u,y+2.701,z+.071,w+.52,.185,.49,dressed)
    box(u,y+2.87,z+.205,w+.57,.157,.73,chalk)
    for j in [-1,1]:
        box(u+j*(w*.5+.08),y+2.55,z+.179,.31,.179,.41,chalk)
    rod((u+.32*w,y+1.24,z+.189),(u+.32*w,y+1.24,z+.36),.058,gold)
    box(u,y-.155,z+.21,w+.68,.211,.71,granite)
    box(u,y-.366,z+.45,w+.85,.211,1.24,dressed)

def house(x,z,w,d,b,a=0,tudor=False):
    at(x,0,z,a)
    residence=w>10 and w<53 and b<22
    c=chalk if tudor else '76503b' if residence else ragstone
    cornice=timber if tudor else dressed
    roof='46413c' if residence else lead
    box(0,4,0,w,b-4,d,c)
    box(0,4,0,w+.12,5.22,d+.12,'756451' if tudor else grit)
    box(0,9.16,0,w+.24,.29,d+.24,granite)
    taper(0,b,0,w+.76,4.63,d+.76,w*.78,.21,roof)
    box(0,b+4.61,0,w*.78+.33,.16,.31,grit)
    for j in (-1,1):
        u=j*w*.34
        box(u,b+1,0,1.41,5.38,1.26,brick)
        for h in [5.23,5.96,6.24]:box(u,b+h,0,1.67,.166,1.48,'694633')
        for dx in [-.36,0,.36]:
            pin(u+dx,b+6.38,0,.157,.73,'673c2d',7)
            pin(u+dx,b+7.04,0,.19,.12,grit,7)
    for i in range(4):
        at(x,0,z,a+i*pi/2)
        span,front=(w,d/2) if i%2==0 else (d,w/2)
        n=max(2,round(span/(4.12 if tudor else 3.62)))
        levels=max(1,round((b-9.2)/3.39))
        pitch=(b-9.16)/levels
        bay=span/n
        box(0,b-.31,front,span+.22,.32,.53,cornice)
        box(0,b+.01,front+.22,span+.45,.097,.32,roof)
        door=n//2 if n<7 else n//3
        for k in range(levels):
            y=9.16+k*pitch
            box(0,y,front+.026,span+.14,.197,.31,cornice if k else granite)
            if tudor and k>0:
                box(0,y+.16,front+.035,span,.217,.52,timber)
                box(0,y+.4,front,span,pitch-.56,.24,chalk)
            for j in range(n):
                u=(j+.5)*bay-span/2
                if k==0 and (j==door or n>=10 and j==n-door-1):
                    entrance(u,9.2,front+.075,n>=5 and not i%2)
                else:
                    hh=min(1.85,pitch*.55)
                    ww=min(2.53 if tudor else 1.49,bay*.6)
                    f=front+(.164 if k and tudor else .059)
                    sash(u,y+.64,f,ww,hh,6 if tudor else 4,chalk,(i+j*7+k*3)%19==2)
                    if not tudor:
                        taper(u,y+hh+.82,f+.047,ww+.31,.24,.23,ww+.51,.21,'ab8566' if residence else grit)
                if tudor:
                    for side in [-1,1]:
                        if side==1 and j<n-1:continue
                        t=u+side*bay*.5
                        box(t,y,front+.155,.197,pitch,.29,timber)
                    if k:
                        for side in [-1,1]:
                            v=u+side*bay*.5
                            rod((v,y+pitch-.13,front+.232),(v-side*.72,y+pitch-1.08,front+.232),.102,timber,4)
                            box(u+side*bay*.33,y+.24,front+.146,.134,pitch-.24,.233,timber)
                    if k or j!=door:
                        box(u,y+.493,front+.212,bay,.121,.131,timber)
                    box(u,y+pitch-.22,front+.153,bay,.175,.27,timber)
        if not tudor and not residence:merlons(span,b,front,.65)
        elif i%2==0:
            for k in range(0,n,2):
                u=bay*(k+.5)-span*.5
                r=min(2.13,bay*.49) if tudor else 1.42
                h=3.38 if tudor else 2.61
                taper(u,b,front-1.36,2*r,h,3.34,.09,3.34,roof)
                if tudor:taper(u,b,front+.314,2*r,h,.027,.09,.027,chalk)
                for s in (-1,1):
                    rod((u+r*s,b,front+.36),(u,b+h,front+.36),.143,timber if tudor else grit,4)
                    if tudor:rod((u+r*s,b,front+.36),(u+s*.53,b+1.551,front+.36),.081,timber,4)
                if tudor:
                    box(u,b+1.7,front+.34,2*r*.524,.129,.155,timber)
                    box(u,b+1.7,front+.34,.133,h-1.72,.155,timber)
                sash(u,b+.24,front+.354,r*.66,1.25,4,chalk)
        for dx in [-.493,.493]:
            pin(dx*span,8.98,front+.34,.069,b-8.87,'443934',6)
            for h in range(10,b,2):pin(dx*span,h,front+.34,.088,.122,grit)


def postern():
    # Timber stair at the mapped one-way crossing 55342479. The inner
    # half of the survey line lies inside the authored curtain wall.
    at(3095.54,0,-814.69,atan2(23,94))
    box(0,5.12,-.13,3.09,2.51,.81,grit)
    box(0,5.46,.282,2.31,2.08,.172,window)
    rod((0,7.49,-.42),(0,7.49,.37),1.153,window,28)
    for k in range(18):
        a,b=pi*k/18,pi*(k+1)/18
        x=-1.08+(k+.5)*.12
        box(x,5.48,.393,.115,2.01+sqrt(1.16-x*x),.1,timber if k%3 else '5b412c')
        def voussoir(t):return (1.303*cos(t),7.49+1.303*sin(t),.3)
        rod(voussoir(a),voussoir(b),.203,dressed if k%2 else chalk,6)
    for sign in [-1,1]:
        for i in range(6):
            box(sign*1.293,5.44+i*.343,.216,.383,.336,.476,dressed if i%2 else chalk)
        box(sign*1.293,7.408,.216,.514,.145,.592,chalk)
        for y in (5.87,6.8,7.38):
            box(sign*.686,y,.465,.95,.088,.052,black)
            for x in (.31,.63,.95):pin(sign*x,y+.027,.5,.018,.027,granite,6)
    for z in (1.14,3.05,5.37,7.45):
        h=5.46-max(0,z-3.03)*.469
        for sign in [-1,1]:
            box(sign*.785,.21,z,.239,h-.36,.239,timber)
            box(sign*.785,1.19,z,.345,1.375,.345,grit)
        box(0,h-.363,z,2.29,.188,.28,timber)
    # Closed low wicket at the street. Pedestrians stay on the quay.
    for k in range(25):
        z=.42+k*.294
        h=5.48-.157*max(0,k-9)
        box(0,h-.169,z,2.064,.17,.292,'614433' if k%3 else timber)
        if k>=9:box(0,h-.027,z+.124,2.083,.033,.052,'86654e')
    for sign in (-1,1):
        x=.982*sign
        for j in range(9):
            z=.42+j*.882
            h=5.48-.157*max(0,j*3-9)
            box(x,h-.286,z,.119,1.455,.119,timber)
            box(x,h+1.109,z,.147,.054,.147,lead)
        for y in (.056,.573,1.087):
            rod((x,5.48+y,.428),(x,5.48+y,3.066),.063,timber)
            rod((x,5.48+y,3.066),(x,3.125+y,7.476),.063,timber)
        rod((x,2.14,1.19),(x,5.16,3.031),.128,timber)
    for j in range(-7,8):box(j*.122,3.167,7.545,.065,1.032,.052,timber)
    for y in (3.222,4.073):box(0,y,7.512,1.945,.093,.071,lead)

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
    postern()
    export('fortress')

