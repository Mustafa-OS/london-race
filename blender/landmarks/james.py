"""St James's Park lake, Blue Bridge and perimeter planting."""
from landmarks.garden import *

ivory='e5e2d6'
blue='48637a'
rim='748b9b'
beam='294557'

def blue_bridge():
    at(-970.91,0,-151.35,1.219)
    def y(x):
        # Matches the footway in pipeline/paving.py.
        return 3.54+.0117*x-.002*x*x
    def section(a,b,z,d,h,t,col):
        points=[(x,y(x)+u,z+v*d/2) for u in (h,h+t) for x,v in ((a,-1),(b,-1),(b,1),(a,1))]
        submit(points,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],col)
    # Anti-slip hardwood and inset metal joints, flush with the walkway.
    for i in range(180):
        a=(i-90)*.2532
        b=a+.252
        y0,y1=y(a)+.032,y(b)+.032
        submit([(a,y0,-1.69),(a,y0,1.69),(b,y1,1.69),(b,y1,-1.69)],[(0,1,2,3)],
               ['786f66','786e67','756b61','716962','786f68','726964'][i%6])
        if i%20==0:
            section(a,a+.047,0,3.351,.027,.017,rim)
        for s in (-1,1):
            pin(a+.1,y0,s*1.469,.018,.009,beam,5)
    for j in range(36):
        a,b=(j-18)*1.266,(j-17)*1.266
        section(a,b,0,3.616,-.246,.267,'766e62')
        for s in (-1,1):
            z=s*1.786
            section(a,b,z,.174,-.466,.501,beam)
            section(a,b,z,.284,-.496,.081,blue)
            section(a,b,z,.268,-.044,.117,blue)
            section(a,b,z,.097,.183,.069,blue)
            section(a,b,z,.106,.958,.111,rim)
            section(a,b,z,.141,1.061,.053,'665143')
            for k in range(7):
                x=a+(b-a)*k/7
                box(x,y(x)+.076,z,.04,.908,.049,blue)
            box(a,y(a)-.396,z+s*.082,.071,.368,.105,blue)
            if j%2==0:
                for t in (.01,.12,.92):
                    box(a,y(a)+t,z,.126,.109,.138,rim)
                box(a,y(a)+.045,z,.087,1.011,.091,beam)
                for t in (.169,.978):
                    rod((a,y(a)+t,z-.078),(a,y(a)+t,z+.078),.023,beam,6)
                box(a,y(a)+1.049,z,.087,.074,.156,'49484a')
                for t in (-.391,-.156):
                    rod((a,y(a)+t,z+.103*s),(a,y(a)+t,z+.155*s),.023,rim,6)
    for x in (-22.789,-13.823,-4.748,4.748,13.823,22.789):
        if abs(x)>20:
            box(x,1.089,0,.579,y(x)-1.208,3.831,joint)
            box(x,1.22,0,.698,y(x)-1.32,3.967,rock)
            box(x,y(x)-.169,0,.617,.197,3.796,light)
            continue
        box(x,y(x)-.619,0,.438,.223,3.878,blue)
        for s in (-1,1):
            z=s*1.457
            pin(x,.897,z,.138,y(x)-1.242,beam,12)
            pin(x,1.253,z,.221,.548,'474946',12)
            pin(x,y(x)-.762,z,.201,.169,blue)
            rod((x,1.846,z),(x,y(x)-.467,-z),.039,beam,6)
            for i in (-1,1):
                rod((x,y(x)-.932,z),(x+.742*i,y(x)-.403,z),.054,blue,7)
    for s in (-1,1):
        x=s*16.461
        z=-s*1.864
        box(x,y(x)+.228,z,.804,.793,.086,'ced5cc')
        box(x,y(x)+.249,z-.044*s,.739,.742,.056,'ce5a36')
        wreath(x,y(x)+.611,z-.1*s,.258,.258,.074,'e98657',22)
        for i in (-1,1):
            box(x+.248*i,y(x)+.561,z-.099*s,.144,.1,.156,ivory)
            box(x,y(x)+.561+.264*i,z-.099*s,.1,.124,.156,ivory)

def bird(x,z,a,kind):
    at(x,1.73,z,a)
    if kind=='swan':
        plumage='ecead9'
        egg(0,.079,0,.243,.188,.534,plumage,9,6)
        for s in (-1,1):
            egg(s*.147,.16,.096,.116,.171,.345,'dedcca')
            rod((s*.167,.191,.173),(s*.171,.301,.486),.122,plumage,8,.026)
        loft([(0,.129,-.246,.144,.164),(0,.254,-.32,.103,.103),(0,.418,-.409,.069,.061),
              (0,.564,-.389,.057,.061),(0,.673,-.326,.06,.056),(0,.731,-.347,.057,.048)],plumage,8)
        egg(0,.718,-.385,.076,.093,.137,plumage)
        egg(0,.709,-.497,.067,.041,.043,iron,7,4)
        rod((0,.697,-.473),(0,.644,-.609),.042,'bb652e',7,.024)
        for s in (-1,1):egg(.066*s,.739,-.436,.014,.015,.015,iron,6,4)
    else:
        dark=kind=='coot'
        c='282e31' if dark else '554b38'
        egg(0,.049,0,.132,.119,.298,c,8,5)
        rod((0,.092,-.139),(0,.183,-.182),.083,c,7,.057)
        egg(0,.196,-.167,.071,.075,.087,c if dark else '2e514b',8,6)
        rod((0,.18,-.249),(0,.151,-.329),.037,'d6d4c7' if dark else 'c99751',7,.016)
        for s in (-1,1):
            egg(.078*s,.077,.061,.076,.079,.204,c if dark else '786e58',7,4)
            rod((.1*s,.106,.137),(.101*s,.126,.318),.046,c,6,.008)

def shingle(x,z,seed):
    rng=Random(seed)
    at(x,1.733,z,-.336)
    for j in range(31):
        u,v=rng.uniform(-2.3,2.3),rng.uniform(-.347,.347)
        h=rng.uniform(.214,.741)
        c=rng.choice(['68823b','69753a','435a27','748143'])
        pin(u,-.14,v,.015,h+.104,c,4,.006)
        if j%3==1:pin(u,h-.031,v,.018,.123,'573e22',5,.023)
        for s in (-1,1):
            dx,dz=rng.uniform(.051,.193)*s,rng.uniform(-.147,.138)
            submit([(u-.03,-.142,v),(u+.023,-.142,v),(u+dx*.56,h*.511,v+dz*.465),
                    (u+dx,h-.017,v+dz)],[(0,2,1),(0,3,2),(1,2,3)],c)
    for j in range(28):
        u,v=rng.uniform(-2,2),rng.uniform(-2.5,-.421)
        r=rng.uniform(.069,.165)
        pin(u,.003+j%3*.005,v,r,.008,rng.choice(['475824','42572e','576331']),7)

def lake():
    d=Random(77)
    used=[]
    for j in range(46):
        x=d.uniform(-1043,-889)
        if -980<x<-965:continue
        z=-151.91-.38*(x+970)+d.uniform(-15,14)
        angle=d.random()*tau
        if any(hypot(x-u,z-v)<1.8 for u,v in used):continue
        used.append((x,z))
        bird(x,z,angle,'swan' if j%8==0 else ('coot' if j%2 else 'duck'))
    for j in range(12):
        bird(-769+d.random()*42,-197-d.random()*12,d.random()*tau,'coot' if j%3 else 'duck')
    for i,(x,z) in enumerate([(-1026,-111.08),(-1021.2,-113.6),(-1003,-121.2),(-986,-126.12),
            (-981,-127.61),(-959,-134.1),(-954.2,-135.6),(-949.4,-137.48),(-918.7,-148.1),(-913,-149.89)]):
        shingle(x,z,35+i)

def build():
    blue_bridge()
    lake()
    from landmarks.lakewillow import willow
    willow(-946,-188.5,5.241,7,2.76)
    willow(-940,-137.5,4.319,18,-.313)
    willow(-913,-146.4,6.432,77,-.326)
    willow(-998,-119.6,4.087,24,-.376)
    fence((-554.04,-317.23),(-556.28,-338.15),"ST JAMES'S PARK",8)
    fence((-985.1,7.27),(-955.47,1.517),"ST JAMES'S PARK",7)
    export('james')

if __name__=='__main__':build()

