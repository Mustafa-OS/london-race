"""Royal park perimeter railings, wayfinding boards, planting and benches."""
from landmarks.royal import *
from math import atan2,hypot
from mathutils.geometry import tessellate_polygon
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
    if name=='HYDE PARK':
        hyde_board()
        return
    w=3.886
    with frame(0,grade(0,0)+1.478,.122):
        box(0,-.429,0,w,.858,.11,pine)
        box(0,-.316,.029,w-.386,.637,.096,'162d2b')
        for i in (-1,1):
            box(0,.389*i-.018,.056,w-.052,.036,.061,'d7b678')
            box(i*(w/2-.057),-.398,.054,.037,.801,.068,'cda557')
            for j in (-1,1):
                egg(i*(w/2-.137),.297*j,.079,.032,.032,.026,gold,6,4)
        inscription(0,0,.099,w-.592,.299,name,'efd89a')

def capitals():
    """Original Roman capitals in hundredths of the cap height. Pairs
    give corners, quadruples give control and end points of quadratics."""
    foot=[(0,0),(33,0),(33,4),(23,4,23,11)]
    left=[(23,89),(23,96,33,96),(33,100),(0,100),(0,96),(9,96,9,89),
          (9,11),(9,4,0,4)]
    bowl=[(23,47),(23,94),(36,94),(59,94,59,71),(59,47,35,47)]
    shoulder=[(74,100,37,100),(0,100),*left[4:]]
    return {
        'H':(92,[foot+[(23,49),(69,49),(69,11),(69,4,59,4),(59,0),(92,0),(92,4),
                (83,4,83,11),(83,89),(83,96,92,96),(92,100),(59,100),(59,96),
                (69,96,69,89),(69,55),(23,55)]+left]),
        'Y':(90,[[(27,0),(62,0),(62,4),(52,4,52,11),(52,44),(76,86),
                (82,96,90,96),(90,100),(61,100),(61,96),(74,96,67,85),(49,52),
                (29,87),(24,96,36,96),(36,100),(0,100),(0,96),(8,96,13,87),
                (38,45),(38,11),(38,4,27,4)]]),
        'D':(89,[[(0,0),(36,0),(89,0,89,51),(89,100,36,100),*left[3:]],
                [(23,7),(23,94),(34,94),(73,94,73,51),(73,6,34,6)]]),
        'E':(74,[[(0,0),(69,0),(74,24),(69,24),(63,6,50,6),(32,6),(23,6,23,13),
                (23,49),(43,49),(53,49,53,37),(57,37),(57,67),(53,67),
                (53,55,43,55),(23,55),(23,94),(48,94),(63,94,64,79),(69,79),
                (68,100),*left[3:]]]),
        'P':(74,[foot+[(23,41),(36,41),(74,41,74,71)]+shoulder,bowl]),
        'A':(94,[[(0,0),(29,0),(29,4),(17,4,21,14),(28,33),(60,33),
                (68,13),(72,4,59,4),(59,0),(94,0),(94,4),(87,4,83,13),
                (48,100),(44,100),(11,14),(7,4,0,4)],[(30,39),(44,78),(58,39)]]),
        'R':(90,[foot+[(23,41),(36,41),(56,12),(63,0,78,0),(90,0),(90,4),
                (81,4,72,15),(51,43),(74,48,74,71)]+shoulder,bowl]),
        'K':(96,[foot+[(23,49),(59,11),(65,4,53,4),(53,0),(96,0),(96,4),
                (87,4,80,11),(37,56),(72,88),(80,96,90,96),(90,100),
                (56,100),(56,96),(69,96,60,87),(23,53)]+left]),
    }

def cast_letters():
    alphabet=capitals()
    def outline(path,x):
        ring=[]
        for pt in path:
            if len(pt)==2:
                ring.append(Vector(pt))
            else:
                a,b,c=ring[-1],Vector(pt[:2]),Vector(pt[2:])
                n=10 if (a-c).length>32 else 4
                for i in range(1,n+1):
                    t=i/n
                    ring.append(a*(1-t)**2+b*(2*t*(1-t))+c*t*t)
        return [((x+u)*.0034,(v-50)*.0034) for u,v in ring]
    text='HYDEPARK'
    gaps=[11,11,11,47,6,11,11,0]
    x=-sum(alphabet[ch][0]+gap for ch,gap in zip(text,gaps))/2
    for ch,gap in zip(text,gaps):
        width,paths=alphabet[ch]
        loops=[outline(path,x) for path in paths]
        top=[(u,v,.095) for ring in loops for u,v in ring]
        submit(top,tessellate_polygon(loops),'f9e4ae')
        for ring in loops:
            n=len(ring)
            pts=[(u,v,d) for d in (.071,.095) for u,v in ring]
            submit(pts,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],'bc8646')
        x+=width+gap

def hyde_board():
    """Enamel panel, rolled edge, gold leaf and a pair of backing straps.
    The backing and face stay inside the original board's dimensions."""
    def rim(inset,z):
        points=[]
        for j,(u,v) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
            for k in range(9):
                a=(j+k/8)*pi/2
                r=.143-inset
                points.append((1.5645*u+r*cos(a),.286*v+r*sin(a),z))
        return points
    with frame(0,grade(0,0)+1.478,.122):
        ring=rim(.014,-.055)
        n=len(ring)
        submit(ring,[tuple(reversed(range(n)))],pine)
        for inset,z,col in [(0,-.037,iron),(0,.053,pine),(.012,.069,'3b5751'),
                (.025,.074,iron),(.033,.086,gold),(.052,.086,'e4bf74'),
                (.06,.077,'916032'),(.069,.072,iron),(.082,.072,'214039'),
                (.091,.072,'ddba79'),(.103,.072,pine)]:
            nxt=rim(inset,z)
            submit(ring+nxt,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],col)
            ring=nxt
        submit(ring,[tuple(range(n))],'183931')
        cast_letters()
        for s in (-1,1):
            x=s*1.517
            # Brass rosettes and domed bolts, visible from both sides.
            for t in (-1,1):
                y=t*.238
                rod((x,y,-.07),(x,y,.079),.032,iron,12)
                rod((x,y,.079),(x,y,.085),.027,gold,12,.024)
                egg(x,y,.085,.016,.016,.009,'e7c993',10,5)
            box(x,-.281,-.12,.072,.562,.146,iron)
            for y in (-.238,.238):
                rod((x,y,-.21),(x,y,-.19),.024,steel,6)
            # Small leaf sprays and tapered rules above and below the name.
            y=s*.253
            for t in (-1,1):
                def point(u,v):return (u*t,y+v*s,.077)
                submit([point(.124,-.004),point(.124,.005),point(1.276,0)],[(0,1,2)],'ddba79')
                for j in range(3):
                    u=.027*j
                    h=.039-.009*j
                    submit([point(u,0),point(u+.031,h*.78),point(u+.061,h),
                            point(u+.038,h*.27)],[(0,1,2,3)],'d9b470')
            rod((0,y,.072),(0,y,.081),.019,gold,4,.011)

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

def blossom(rng,centre,r,petals):
    # Open cups face the sky or lean towards the light. Petal shoulders
    # roll outwards, with a shaded throat below the central pollen disk.
    a=rng.random()*tau
    pitch=rng.uniform(.19,1.42)
    axis=Vector((sin(pitch)*cos(a),cos(pitch),sin(pitch)*sin(a)))
    side=Vector((-sin(a),0,cos(a)))
    out=axis.cross(side)
    def pt(t,w,h):
        return centre+r*(w*cos(t)*side+w*sin(t)*out+h*axis)
    twist=rng.uniform(0,tau)
    for i in range(5):
        t=twist+i*tau/5
        h=rng.uniform(.43,.72)
        submit([centre,pt(t-.73,.61,h),pt(t-.58,.85,h+.12),
                pt(t-.30,1.02,h+.11),pt(t+.12,1.06,h+.06),pt(t+.48,.96,h-.04),
                pt(t+.71,.69,h-.17),pt(t,.58,h*.53)],
               [(i,i+1,7) for i in range(6)]+[(0,7,6)],rng.choice(petals))
    points=[pt(i*tau/6,.258,.48) for i in range(6)]+[pt(0,0,.63)]
    submit(points,[(i,(i+1)%6,6) for i in range(6)],'ebae42')
    submit(points+[centre],[(i,7,(i+1)%6) for i in range(6)],'b87839')

def border(x,z,r,seed,flower=True,trunk=None):
    """Rooted canes with alternating leaflets. Keep the entire spread
    inside the planted strip, clear of the railings and benches."""
    rng=Random(seed)
    radius=.995*r
    if trunk:
        # Split a bed around existing roots, never into the footway.
        X,_,Z,A=common.origin
        dx,dz=trunk[0]-X,trunk[1]-Z
        u=x-dx*cos(A)-dz*sin(A)
        v=z+dx*sin(A)-dz*cos(A)
        d=hypot(u,v)
        overlap=radius+trunk[2]+.035-d
        if overlap>0:
            if d<.01:return
            x+=.43*overlap*u/d
            z+=.43*overlap*v/d
            radius-=.57*overlap
    radius=min(radius,-z-.11,z+2.445)
    petals=rng.choice([('b63542','ce4853','e75858'),('e28b72','efab83','f9c396'),
                        ('f7e4af','f3d699','ffedc9'),('c34a5a','e5717b','efa692')])
    canopy=rng.uniform(.83,1.11)*r
    offset=rng.uniform(0,tau)
    green=('2f4829','384f25','375337','445f24','5e712a','6b8140','82933e')
    def radial(a):
        return Vector((cos(a),0,sin(a)))
    def leaf(base,angle,size,rise,tone,folded=True):
        direction=radial(angle)
        cross=radial(angle+pi/2)
        axis=Vector((0,1,0))
        tip=base+size*(direction+rise*axis)
        rib=base+size*(.41*direction+(.12+.41*rise)*axis)
        tilt=rng.uniform(-.21,.21)
        edge=size*(rng.uniform(.17,.255)*cross+tilt*axis)
        fold=size*.089*axis
        if folded:
            outer=rib.lerp(tip,.49)+size*.055*axis
            submit([base,rib+edge,outer+.64*edge,tip,outer-.63*edge-fold,rib-edge-fold],
                   [(0,1,5),(1,2,5),(2,4,5),(2,3,4)],green[tone])
        else:
            submit([base,rib+edge,tip,rib-edge-fold],[(0,1,2),(0,2,3)],green[tone])
    for j in range(10):
        a=offset+j*2.399
        pos=radial(a)*radius*rng.uniform(.21,.54)
        u,v=x+pos.x,z+pos.z
        root=Vector((u,grade(u,v)-.064,v))
        elbow=root+.35*pos+Vector((0,canopy*rng.uniform(.31,.51),0))
        tube(root,elbow,.011,'615135',3,.008)
        for i in range(3):
            b=a+i*2.094+rng.uniform(-.46,.46)
            tip=elbow+radial(b)*radius*rng.uniform(.17,.42)
            tip.y=root.y+canopy*rng.uniform(.69,1.19)
            # Reserve enough space for the full blade at the end of a shoot.
            d=hypot(tip.x-x,tip.z-z)
            if d>.75*radius:
                tip.x=x+(tip.x-x)*.75*radius/d
                tip.z=z+(tip.z-z)*.75*radius/d
            tube(elbow,tip,.007,'556834',3,.003)
            for k in range(9):
                t=(k+rng.random())*.106
                node=elbow.lerp(tip,t)
                size=radius*rng.uniform(.147,.23)*(1.08-.23*t)
                leaf(node,b+2.4*k,size,rng.uniform(-.43,.74),rng.randrange(1,5)+int(t*3),k>3)
            if flower and rng.random()<.49:
                blossom(rng,tip,rng.uniform(.043,.081),petals)
            else:
                leaf(tip,b,.154*radius,rng.uniform(.33,.94),rng.randrange(3,7))
        for k in range(9):
            leaf(root.lerp(elbow,(k+1)/10),a+k*2.4,radius*.207,
                 rng.uniform(-.12,1.24),rng.randrange(4),False)

def spear(x,y):
    # The raised central ridge catches a thin line of sky along each blade.
    outline=[(-.017,0),(.017,0),(.051,.037),(0,.135),(-.051,.037)]
    pts=[(x+u,y+v,0) for u,v in outline]+[(x,y+.039,-.029),(x,y+.039,.029)]
    submit(pts,[(i,(i+1)%5,6) for i in range(5)]+[(i,5,(i+1)%5) for i in range(5)],iron)

def gatepost(u,g):
    mould(u,g,0,[(-.063,.091),(.04,.089),(.129,.066),(.142,.078),(.172,.06)],steel,8)
    mould(u,g+1.763,0,[(0,.062),(.031,.091),(.058,.089),(.084,.051),(.124,.048),
               (.166,.078),(.208,.074),(.253,.02),(.277,.01)],iron,8)
    for h in (.274,1.483,1.671):
        rod((u,g+h,.051),(u,g+h,.071),.028,'384446',6,.019)

def fence(a,b,name=None,plants=0,ornate=False,trunk=None,joined=False):
    length=hypot(b[1]-a[1],b[0]-a[0])
    at((a[0]+b[0])/2,0,(a[1]+b[1])/2,atan2(b[1]-a[1],b[0]-a[0]))
    n=round(length/2.287)
    pitch=length/n
    for j in range(n+1):
        u=j*pitch-length*.5
        g=grade(u,0)
        if not j and joined:continue
        pin(u,g-.063,0,.059,1.851,steel,8)
        if ornate:gatepost(u,g)
        else:mould(u,g+1.763,0,[(0,.075),(.062,.089),(.116,.052),(.188,.076),(.277,.019)],iron,8)
        if not j:continue
        left=u-pitch
        l=grade(left,0)
        for h,r in ((.274,.04),(1.483,.041),(1.671,.046)):
            rod((left,l+h,0),(u,g+h,0),r,steel,6)
        for k in range(1,14):
            x=left+pitch*k/14
            y=l+(g-l)*k/14
            tube((x,y+.188,0),(x,y+1.759,0),.026,steel,4)
            if ornate:spear(x,y+1.734)
            else:tube((x,y+1.737,0),(x,y+1.864,0),.046,steel,4,.003)
    if name:
        x=length/2-2.427
        with frame(x,0,0):board(name)
        if name=='HYDE PARK':streetlamp(length/2-.195,-.461)
    for j in range(plants):
        x=length/2-1.17-j*.918
        shrub=(x,-1.221-.177*cos(7*j),.847+.146*sin(j*5.6),int(abs(a[0]))+j,j%4!=1)
        if ornate:border(*shrub,trunk=trunk)
        else:cluster(*shrub)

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

