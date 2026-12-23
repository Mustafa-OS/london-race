"""Thames bridges. Local X follows the road from the north bank.

The survey profile is also read by the paving bake, the game and the boat
clearance tests. Do not flatten the concrete crossheads on the approaches.
"""
from common import *
from math import hypot,ceil,atan2
import json

granite='8c8179'
waterline='443c38'
flint='a29480'
silver='b4b6af'
pale='ddd8c8'
steel='35404a'
girder='41403c'
bronze='9f7544'
rail='313739'


def beam(a,b,z,base,base2,h,h2,w,col):
    # A prism whose soffit and top can climb at different rates.
    points=[(x,y,z+j*w/2) for y0,y1 in ((base,base2),(base+h,base2+h2))
            for x,y,j in ((a,y0,-1),(b,y1,-1),(b,y1,1),(a,y0,1))]
    submit(points,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],col)


def pier(x,h,w,traditional,train):
    # Streamlined nose, facing blocks, tidal stain and stone coping.
    half=2.8 if traditional or train else 2.22
    depth=2*(w-.78)
    for y,b,r,col in ((-.8,2.04,half+.26,waterline),(2.04,2.42,half+.17,granite),
                      (2.42,h-3.58,half,flint),(h-3.58,h-3.27,half+.176,granite)):
        box(x,y,0,r*2,b-y,depth,col)
        for side in [-1,1]:
            pin(x,y,side*depth/2,r,b-y,col,18)
    taper(x,h-3.27,0,2*half+.35,1.2,depth-.09,2*half+1.2,depth+.9,flint)
    if train:return
    for side in [-1,1]:
        if traditional:
            z=side*(w-.08)
            pin(x,h-3.27,z,1.83,3.37,granite,16,1.37)
            for a,r,b in [(-3.27,1.996,.26),(-2.92,1.82,.174),(-.268,1.61,.212),(-.056,1.68,.236)]:
                pin(x,h+a,z,r,b,pale,16)
            pin(x,h+.18,z,1.43,.981,flint,16)
            pin(x,h+1.161,z,1.53,.133,pale,16)
        else:
            taper(x,h-3.3,side*(w-2),4.64,1.61,2.7,6.07,3.02,flint)


def crossing(row):
    name=row['id']
    x,z,u,v,w=(row[k] for k in ('x','z','u','v','w'))
    profile=row['heights']
    piers=row['piers']
    length=hypot(v-z,u-x)
    train=name=='jubilee'
    metal=name in ('blackfriars','southwark')
    paint={'waterloo':'bdbab0','blackfriars':'8e302d','southwark':'286459',
           'london':'b2afa5','jubilee':'646d71'}[name]
    edge='dbc18b' if metal else pale
    def height(s):
        k=int(max(0,s)//20)
        return profile[k]+(profile[k+1]-profile[k])*(s/20-k)
    at(x,0,z,atan2(v-z,u-x))
    for s in piers:
        pier(s,height(s),w if not train else 21.42,metal,train)

    def belt(a,b,r,y,h,width,col):
        beam(a,b,r,height(a)+y,height(b)+y,h,h,width,col)

    # Keep the underside continuous through the last span on each bank.
    stops=sorted({0,length,*piers,*range(20,int(length),20)})
    for a,b in zip(stops,stops[1:]):
        belt(a,b,0,-1.043,.936,2*w,granite if not train else steel)
        for side in [-1,1]:
            belt(a,b,side*(w-.18),-1.064,.909,.47,paint)
            belt(a,b,side*(w-.11),-.959,.088,.411,edge)
            belt(a,b,side*(w-.19),-.168,.467,.491,edge)
            if train:
                belt(a,b,side*22.082,-.17,.431,.218,silver)
        # Recessed shadow line and a pair of steel or concrete girders.
        for f in (-.56,.56):
            belt(a,b,f*w,-1.387,.387,1.37,girder if metal or train else granite)

    for a,b in zip(piers,piers[1:]):
        if train:continue
        steps=18 if metal else 12
        for side in [-1,1]:
            radius=w-1.45 if metal else w*.64
            def depth(t):return 1.32+(3.32 if metal else 1.78)*(2*t-1)**2
            for j in range(steps):
                t=j/steps
                s=a+(b-a)*t
                e=s+(b-a)/steps
                y=height(s);q=height(e)
                r=depth(t);k=depth((j+1)/steps)
                if metal:
                    beam(s,e,side*radius,y-r-.67,q-k-.67,.71,.71,.91,paint)
                    beam(s,e,side*radius,y-r-.74,q-k-.74,.092,.092,1.083,edge)
                    if r>1.42:
                        box(s,y-r,side*radius,.203,r-.945,.671,paint)
                        rod((s,y-r,side*radius),(e,q-.98,side*radius),.103,paint,5)
                        rod((e,q-k,side*radius),(s,y-.98,side*radius),.092,paint,5)
                else:
                    beam(s,e,side*radius,y-r,q-k,r-.982,k-.982,w*.52,paint)
                    beam(s,e,side*radius,y-r-.158,q-k-.158,.164,.164,w*.54,granite)

    bays=ceil((length-4)/2.23)
    for side in [-1,1]:
        for offset in ([w-.16,22.09] if train else [w-.16]):
            r=side*offset
            for j in range(bays):
                a=2+(length-4)*j/bays
                b=a+(length-4)/bays
                y=height(a)
                metalwork=paint if metal else silver if train else rail
                box(a,y+.143,r,.116,1.25,.144,metalwork)
                for k in (.448,1.276):belt(a,b,r,k,.084,.131,metalwork)
                if name in ('waterloo','london'):
                    # A broad pale concrete parapet below the handrail.
                    belt(a,b,r,.25,.706,.284,paint)
                    belt(a,b,r,.916,.063,.307,edge)
                else:
                    for j2 in range(1,7):
                        s=a+(b-a)*j2/7
                        box(s,height(s)+.461,r,.041,.823,.036,metalwork)
            box(length-2,height(length-2)+.141,r,.115,1.258,.13,rail)
        if train:continue
        for s in range(14,int(length)-6,29):
            z=side*(w-.34)
            y=height(s)+.16
            pin(s,y,z,.187,1.007,paint,8,.128)
            pin(s,y+1,z,.107,4.96,rail,8,.056)
            if metal:
                pin(s,y+5.84,z,.199,.19,bronze)
                pin(s,y+6.03,z,.198,.481,lit,8,.294)
                pin(s,y+6.51,z,.32,.256,rail,8,.04)
            else:
                beam(s-.076,s+.076,z-.59*side,y+5.884,y+5.884,.101,.101,1.413,rail)
                box(s,y+5.811,z-1.28*side,.347,.172,1.02,rail)
                box(s,y+5.773,z-1.29*side,.291,.048,.918,lit)
    if train:
        # Hungerford's through trusses and twin Golden Jubilee footways.
        for a,b in zip(stops,stops[1:]):
            belt(a,b,0,-.172,.342,42.97,'595754')
            for r in (-17,-11,-5,1,7,13,18):
                for side in [-1,1]:belt(a,b,r+.713*side,.17,.151,.125,rail)
        for side in [-1,1]:
            r=20.37*side
            for a,b in zip(piers,piers[1:]):
                n=round((b-a)/3.2)
                for j in range(n):
                    s=a+j*(b-a)/n
                    t=a+(j+1)*(b-a)/n
                    y=height(s);v=height(t)
                    belt(s,t,r,.02,.72,.857,steel)
                    belt(s,t,r,4.18,.39,.793,steel)
                    box(s,y+.3,r,.22,4.07,.48,steel)
                    rod((s,y+.6,r),(t,v+4.31,r),.135,steel,4)
                    rod((s,y+4.31,r),(t,v+.6,r),.135,steel,4)
            for j,s in enumerate(piers):
                h=height(s)
                r=21.62*side
                mast=(s+4,h+24.46,r+1.92*side)
                rod((s-1,h-3.3,r-1.36*side),mast,.678,pale,12,.294)
                rod((s+2,h-2.3,r-1.36*side),mast,.404,silver,10,.184)
                for k in range(-5,6):
                    t=s+4.11*k
                    if 2<t<length-2:
                        for end in [22.14,w-.02]:
                            rod((t,height(t)-.48,side*end),mast,.061,silver,5)
                        box(t,height(t)-1.26,side*23.81,.26,.728,6.8,pale)
    export('span-'+name)


def build():
    for row in json.loads(Path('src/world/crossings.json').read_text(encoding='utf-8-sig')):
        crossing(row)
