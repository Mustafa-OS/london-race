"""Hyde Park, from Apsley Gate to the Serpentine and its south bank."""
from landmarks.garden import *
ashlar='cfc6b6'

def serpentine():
    """Five barrel vaults, tapering towards the shores. Kerbs run up to the
    tile road deck. Its surveyed camber is about 0.3 m over the 106 m span."""
    at(-3578.36,0,-518.3,-1.13)
    def deck(x):return 20.359-.0000841*(x+3.8)**2
    for x,r,h in ((0,10.751,4.265),(-22.093,9.221,3.936),(22.093,9.221,3.936),(-41.057,7.383,3.568),(41.057,7.383,3.568)):
        tunnel(x,14.897,0,r,h,19.82,18.61,.519,27,'716451')
        for s in (-1,1):
            for j in range(-10,11):
                a,b=(j+10)*pi/21,(j+11)*pi/21
                rod((x+r*cos(a),14.91+h*sin(a),s*8.641),(x+r*cos(b),14.91+h*sin(b),s*8.641),.121,recess,6)
    for x,w in ((11.81,2.176),(32.49,2.413),(50.97,5.073)):
        for s in (-1,1):
            u=x*s
            box(u,13.41,0,w,6.474,18.61,rock)
            for t in (-1,1):
                z=t*9.297
                for y,h,r,c in ((13.751,2.41,1.336,joint),(16.161,.281,1.408,rock),(16.442,2.821,1.167,rock),
                                (19.263,.311,1.274,light),(19.574,.326,1.386,ashlar)):
                    pin(u,y,z,r,h,c,12)
                box(u,19.887,z,2.586,deck(u)-18.935,1.929,ashlar)
                box(u,deck(u)+.936,z,2.673,.176,2.067,light)
                box(u,deck(u)+1.103,z,2.737,.103,2.138,recess)
                street_pier(u,deck(u)+1.2,z)
                for k in range(7):
                    v=pi*(k+.5)/7
                    rod((u+1.174*cos(v),16.511,z+t*1.174*sin(v)),(u+1.174*cos(v),19.247,z+t*1.174*sin(v)),.063,ashlar,6)
    # An undertray closes the space between the generated pavement strips.
    box(0,19.794,0,106.336,.124,18.648,recess)
    for s in (-1,1):
        z=s*9.179
        for j in range(-53,53):
            u=j+.5
            y=deck(u)
            box(u,19.835,z,1.002,y-19.804,1.419,rock)
            box(u,y+.031,z,1.003,.133,.817,ashlar)
            box(u,y+.164,z,1.002,.072,.628,recess)
            for k in (-.25,.25):
                mould(u+k,y,z,[(.233,.129),(.329,.143),(.417,.101),(.513,.123),(.78,.074),(.895,.131),(.947,.136)],ashlar,6)
            box(u,y+.933,z,1.003,.123,.542,rock)
            box(u,y+1.056,z,1.003,.094,.618,light)
            box(u,19.596,z,1.009,.177,.767,light)
            for t in (.425,-.425):
                box(u,19.683,z+t*.413,1.007,.126,.119,ashlar)
        # Narrow verge connecting the stone parapet to the last foot path.
        for j in range(-53,53):
            y=deck(j+.5)
            box(j+.5,19.787,7.226*s,1.007,y-19.826,3.098,'67635f')
            if s>0:
                # Infill between two mapped walkways, without covering the
                # street finish beneath the road wheels.
                for k in (-1,1):
                    z=6.152-.00356*j+k*.243
                    box(j+.497,y-.138,z,.984,.158,.473,'74685e' if j%5 else '796d65')

def street_pier(x,y,z):
    mould(x,y,z,[(0,.204),(.131,.203),(.21,.142),(.911,.111),(1.091,.131),
                 (1.191,.087),(2.368,.052),(2.441,.112),(2.559,.104)],iron)
    lamp(x,y+2.555,z,.947)

def fountain():
    """The annular memorial's surveyed inner and outer edges, relative to
    -3493.5, -345.4. The granite follows the hillside, a 3 m change in level."""
    at(-3493.5,0,-345.4)
    outer=[(-25.89,-9.69),(-25.32,-2.51),(-23.61,6.79),(-21.18,14.15),(-18.31,20.71),(-12.37,30.09),
           (-9.64,33.66),(-5.21,37.61),(-2.46,39.11),(2,40.13),(7.4,38.86),(11.74,35.31),(15.26,30.73),
           (20.14,20.92),(22.75,13.45),(25.7,0),(25.35,-13.06),(23.05,-20.66),(17.25,-27.53),(12.54,-30.99),
           (5.47,-34.73),(-.79,-37.65),(-9.56,-40.05),(-13.24,-40.27),(-15.79,-39.71),(-19.52,-37.48),
           (-22.94,-32.58),(-25.1,-24.01)]
    inner=[(-23.36,-7.73),(-22.14,-18.68),(-20.54,-23.75),(-17.21,-29.55),(-15.12,-31.44),(-11.98,-32.96),
           (-5.65,-33.95),(1.75,-32.77),(8.36,-29.96),(14,-26.63),(16.96,-23.85),(19.46,-20.47),(22.08,-13.78),
           (23.12,-4.27),(22.58,5.01),(18.51,19.71),(13.98,28.15),(9.64,33.36),(5.31,36.06),(1.2,36.7),
           (-4.21,34.48),(-7.25,32.29),(-9.73,29.5),(-15.13,21.47),(-19.03,14.13),(-21.91,3.99)]
    def rad(a,path):
        u,v=cos(a),sin(a)
        for (x,z),(r,t) in zip(path,path[1:]+path[:1]):
            k=u*(t-z)-v*(r-x)
            if abs(k)<.000001:continue
            distance=(x*t-z*r)/k
            if distance>0 and -.0001<=(v*x-u*z)/k<=1.0001:return distance
        raise ValueError('Missing granite profile')
    def strip(a):
        p,q=rad(a,inner),rad(a,outer)
        def pt(r,h):
            x,z=r*cos(a),r*sin(a)
            return x,grade(x,z)+h,z
        return [pt(r,h) for r,h in [(p-.161,-.338),(p,.349),(p+.478,.324),(p+.561,.234),
                         (q-.561,.234),(q-.478,.317),(q,.348),(q+.169,-.27)]]
    for j in range(192):
        a=strip(tau*j/192)
        b=strip(tau*(j+1)/192)
        for i,c in enumerate([recess,light,rock,'4d8487',rock,light,recess]):
            col='d2c9bb' if c==light and j%3==1 else c
            submit([a[i],a[i+1],b[i+1],b[i]],[(3,2,1,0)],col)
        if j%5==1:
            for p in (2,5):
                tube(a[p],a[3 if p==2 else 4],.021,'76928e',4)
        if j%13==1:
            for k in range(5):
                x,y,z=(Vector(a[3])*(k+1)+Vector(a[4])*(8-k))/9
                egg(x,y+.008,z,.052,.019,.078,'90afac',6,4)
        if j in (19,83,132):
            left,right=a[1],a[6]
            cx,cz=(left[0]+right[0])/2,(left[2]+right[2])/2
            width=hypot(left[0]-right[0],left[2]-right[2])
            with frame(cx,0,cz,atan2(right[2]-left[2],right[0]-left[0])):
                for k in range(8):
                    x=(k-3.5)*width/8
                    box(x,grade(x,0)+.267,0,width/8+.011,.171,1.424,rock if k%3 else ashlar)

def boats():
    for i in range(12):
        at(-2930+i*8,15.19,-401+sin(i*3)*36,i*7.352)
        c=['903933','ccc2a9','3a5377'][i%3]
        # Rowing skiffs with rising bow, gunwales and oars.
        rings=[(.073,-1.933,.436),(.419,-1.426,.352),(.662,-.716,.29),(.72,0,.271),
               (.713,.711,.284),(.602,1.268,.311),(.411,1.674,.368)]
        for j in range(6):
            w,z,y=rings[j]
            a,b,h=rings[j+1]
            for s in (-1,1):
                p=(s*w,y,z)
                q=(s*a,h,b)
                pts=[p,q,(a*.639*s,-.167,b),(w*.639*s,-.167,z)]
                submit(pts,[(0,1,2,3) if s==1 else (3,2,1,0)],c)
                submit(pts,[(3,2,1,0) if s==1 else (0,1,2,3)],'837565')
                rod(p,q,.029,light,6)
            submit([(-w*.794,.054,z),(-a*.794,.054,b),(a*.794,.054,b),(w*.794,.054,z)],[(0,1,2,3)],'66574a')
        box(0,-.114,1.655,.808,.476,.074,c)
        box(0,-.076,-1.874,.153,.518,.132,c)
        for s in (-1,1):
            box(0,.222,.644*s,1.368,.049,.294,nut)
            rod((.31*s,.314,-1.161),(.433*s,.306,.921),.037,nut,6)
            box(.431*s,.26,1.086,.16,.07,.429,nut)

def build():
    serpentine()
    fountain()
    boats()
    fence((-2425,-140.2),(-2405.61,-149.641))
    white_horse()
    fence((-2401.344,-151.643),(-2366.52,-166.43),'HYDE PARK',14)
    fence((-2366.52,-166.43),(-2331.5,-176.15))
    at(-2366.52,0,-166.43,-.271)
    for j in range(10):cluster(.873+j*.918,-1.277,.831,100+j,j%3==0)
    bench(6.2,-3.246,pi)
    bench(12.21,-3.246,pi)
    export('hyde')

if __name__=='__main__':build()

