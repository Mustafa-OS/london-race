"""Royal park perimeter railings, wayfinding boards, planting and benches."""
from landmarks.royal import *
from math import atan2,hypot
from random import Random

pine='1b3531'
nut='764f38'
steel='222b2b'

def inscription(x,y,z,w,h,word,col):
    """Turn Blender's built-in lettering into raised brass type."""
    data=bpy.data.curves.new('Park lettering','FONT')
    data.body=word
    data.align_x='CENTER'
    data.align_y='CENTER'
    data.resolution_u=7
    data.space_character=1.14
    obj=bpy.data.objects.new('type',data)
    bpy.context.collection.objects.link(obj)
    graph=bpy.context.evaluated_depsgraph_get()
    mesh=obj.evaluated_get(graph).to_mesh()
    vs=[v.co for v in mesh.vertices]
    x0,x1=min(v.x for v in vs),max(v.x for v in vs)
    width=x1-x0
    y0,y1=min(v.y for v in vs),max(v.y for v in vs)
    submit([(x+w*((v.x-x0)/width-.5),y+h*((v.y-y0)/(y1-y0)-.5),z) for v in vs],
           [tuple(face.vertices) for face in mesh.polygons],col)

def board(name):
    w=3.415 if name=='HYDE PARK' else 3.886
    with frame(0,grade(0,0)+1.478,.122):
        box(0,-.429,0,w,.858,.11,pine)
        box(0,-.316,.029,w-.386,.637,.096,'162d2b')
        for i in (-1,1):
            box(0,.389*i-.018,.056,w-.052,.036,.061,'d7b678')
            box(i*(w/2-.057),-.398,.054,.037,.801,.068,'cda557')
            for j in (-1,1):
                egg(i*(w/2-.137),.297*j,.079,.032,.032,.026,gold,6,4)
        inscription(0,0,.099,w-.592,.319 if name=='HYDE PARK' else .299,name,'efd89a')

def streetlamp(x,z):
    with frame(x,grade(x,z),z):
        mould(0,0,0,[(-.226,.211),(.167,.223),(.211,.273),(.287,.213),(.419,.146),(.461,.164),(.522,.144),
                        (1.16,.119),(1.214,.146),(1.37,.12),(1.431,.097),(3.762,.055),(3.86,.111),(4.034,.097)],steel,12)
        for y in (.312,1.157,1.425,3.758):
            pin(0,y,0,.171 if y<1.4 else .101,.046,gold,12)
        lamp(0,3.993,0,.946)

def bench(x,z,a):
    with frame(x,grade(x,z)+.07,z,a):
        for s in (-1,1):
            xx=s*.778
            for j in (-1,1):
                zz=j*.176
                rod((xx,grade(xx,zz),zz),(xx,.439,zz*.69),.041,steel,7,.058)
                pin(xx,grade(xx,zz),zz,.078,.053,steel,7)
            rod((xx,.301,-.176),(xx,1.001,-.341),.037,steel,7)
            rod((xx,.411,-.218),(xx,.411,.233),.048,steel,7)
            for j in range(10):
                a0,a1=j*pi/10,(j+1)*pi/10
                rod((xx,.439+.213*sin(a0),-.033+.248*cos(a0)),
                    (xx,.439+.213*sin(a1),-.033+.248*cos(a1)),.026,steel,5)
        for i in range(5):
            box(0,.433+.017*sin(i),-.18+.099*i,1.963,.044,.086,nut if i%2 else '875e44')
        for i in range(4):
            box(0,.571+i*.115,-.184-i*.032,1.982,.106,.038,nut if i%2 else '8c6949')

def cluster(x,z,r,seed,flower=True):
    """Vary the height of the sprays, colour and leaf pitch within a bed."""
    rng=Random(seed)
    y=grade(x,z)
    for j in range(7):
        a=j*2.399
        u,v=x+.469*r*cos(a),z+.416*r*sin(a)
        egg(u,y+.299*r,v,r*.528,r*rng.uniform(.382,.631),r*.484,
            rng.choice(['334923','253c25','3c561f','394c22','475a25']),6,4)
    for j in range(22):
        a=rng.random()*tau
        u,v=cos(a),sin(a)
        d=rng.uniform(.243,.94)*r
        base=(x+u*d,y+r*rng.uniform(.169,.473),z+v*d)
        tip=(x+u*d*1.191,y+r*rng.uniform(.674,1.08),z+v*d*1.106)
        tube(base,tip,.026*r,rng.choice(['486127','576727','54652b','536932']),4,.019*r)
        for s in (-1,1):
            # A folded lanceolate leaf, with a lighter upper edge.
            b=(tip[0]+.19*r*v*s,tip[1]+.103*r,tip[2]-.18*r*u*s)
            q=(tip[0]+.273*r*v*s,tip[1]+.104*r,tip[2]-.288*r*u*s)
            ps=[(tip[0],tip[1]-.084*r,tip[2]),
                (b[0]-.089*r*u,b[1],b[2]-.089*r*v),
                (b[0],b[1]-.047*r,b[2]),q,(b[0]+.089*r*u,b[1],b[2]+.089*r*v)]
            submit(ps,[(0,1,2),(1,3,2),(0,2,4),(4,2,3)],'648032' if j%3 else '7b882e')
        if flower and j%3==0:
            col=rng.choice(['bd473e','ebbf71','d68a6c','ded1a1','ad3a46'])
            egg(*tip,.068*r,.067*r,.081*r,col,5,4)

def fence(a,b,name=None,plants=0):
    length=hypot(b[1]-a[1],b[0]-a[0])
    at((a[0]+b[0])/2,0,(a[1]+b[1])/2,atan2(b[1]-a[1],b[0]-a[0]))
    n=round(length/2.287)
    pitch=length/n
    for j in range(n+1):
        u=j*pitch-length*.5
        g=grade(u,0)
        pin(u,g-.063,0,.059,1.851,steel,8)
        mould(u,g+1.763,0,[(0,.075),(.062,.089),(.116,.052),(.188,.076),(.277,.019)],iron,8)
        if not j:continue
        left=u-pitch
        l=grade(left,0)
        for h,r in ((.274,.04),(1.483,.041),(1.671,.046)):
            rod((left,l+h,0),(u,g+h,0),r,steel,6)
        for k in range(1,14):
            x=left+pitch*k/14
            y=l+(g-l)*k/14
            tube((x,y+.188,0),(x,y+1.759,0),.026,steel,4)
            tube((x,y+1.737,0),(x,y+1.864,0),.046,steel,4,.003)
    if name:
        x=length/2-2.427
        with frame(x,0,0):board(name)
        if name=='HYDE PARK':streetlamp(length/2-.195,-.461)
    for j in range(plants):
        x=length/2-1.17-j*.918
        cluster(x,-1.221-.177*cos(7*j),.847+.146*sin(j*5.6),int(abs(a[0]))+j,j%4!=1)

def white_horse():
    """The closed entrance and its short gravel approach off Knightsbridge."""
    at(-2403.47,0,-150.65,-.433)
    for s in (-1,1):
        x=2.417*s
        g=grade(x,0)
        box(x,g-.456,0,.603,2.837,.603,rock)
        for y,h,w,c in ((.094,.264,.821,recess),(.358,.128,.726,light),(2.163,.121,.689,'d1c9ac'),
                        (2.284,.142,.816,light),(2.426,.069,.739,rock)):
            box(x,g+y,0,w,h,w,c)
        taper(x,g+2.486,0,.611,.244,.611,.164,.164,rock)
        lamp(x,g+2.703,0,.764)
    for i in range(-12,13):
        x=i*.17
        y=grade(x,0)
        h=2.234-.096*x*x
        pin(x,y+.103,0,.026,h-.132,steel,6)
        pin(x,y+h-.05,0,.048,.186,gold,5,.008)
        if i!=-12:
            for k in (0,.242):
                rod((x-.17,grade(x-.17,0)+2.182-.096*(x-.17)**2-k,0),(x,y+h-.051-k,0),.041,steel,6)
    for h in (.223,.647):
        rod((-2.18,grade(-2.18,0)+h,0),(2.18,grade(2.18,0)+h,0),.043,steel,6)

