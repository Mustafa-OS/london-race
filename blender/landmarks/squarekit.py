"""Stonework, glazing and lettering shared by the two West End squares."""
from common import *
from math import atan2, hypot

# OSM offsets in metres from the London origin, in the order used by the map
# collision outlines. Retain the unsimplified corners and clock tower returns.
sites = {
    61468844: (13.84, [
        (-422.33, -899.64), (-414.8, -899.89), (-414.91, -903.14), (-373.18, -904.54),
        (-372.33, -879.44), (-414.39, -878.03), (-414.49, -880.95), (-421.7, -880.71),
    ]),
    298346918: (18.47, [
        (-926.71, -981.05), (-908.53, -990.57), (-887.31, -952.89), (-908.9, -940.57),
        (-924.05, -967.05), (-920.14, -969.28),
    ]),
    307323566: (18.44, [
        (-939.38, -964.73), (-932.52, -968.92), (-936.35, -975.61), (-926.71, -981.05),
        (-920.14, -969.28), (-924.05, -967.05), (-908.9, -940.57), (-919.46, -934.56),
        (-922.61, -935.42),
    ]),
    307323582: (18.67, [
        (-908.53, -990.57), (-870.72, -1008.9), (-867.98, -1009.13), (-866.47, -1008.34),
        (-848.78, -984.04), (-852.3, -981.7), (-850.29, -978.11), (-888.57, -955.13),
    ]),
    307323618: (20.74, [
        (-978.71, -1058.09), (-978.19, -1067.57), (-945.1, -1072.9), (-945.59, -1079.13),
        (-939.71, -1079.78), (-941.0, -1058.64), (-932.89, -1055.42), (-939.84, -1038.96),
        (-942.08, -1036.05), (-944.67, -1034.74), (-947.74, -1034.1), (-951.33, -1034.1),
        (-954.62, -1035.06), (-975.72, -1043.42), (-973.92, -1057.73),
    ]),
    579321048: (20.29, [
        (-1027.77, -969.03), (-1021.51, -971.11), (-1018.3, -973.24), (-1023.11, -985.02),
        (-1006.87, -991.38), (-988.99, -1000.52), (-977.09, -980.08), (-1020.61, -956.48),
    ]),
    580812000: (21.64, [
        (-1081.54, -1044.27), (-1080.15, -1048.78), (-1011.51, -1044.97), (-983.02, -1039.15),
        (-980.11, -1029.11), (-996.25, -1020.09), (-997.98, -1022.66), (-1015.52, -1015.04),
        (-1029.49, -1009.78), (-1046.68, -1005.75), (-1068.51, -1002.0), (-1071.0, -1003.39),
        (-1074.58, -1012.31), (-1066.24, -1013.61),
    ]),
    738490816: (20.4, [
        (-923.96, -1031.36), (-923.25, -1033.75), (-907.31, -1073.13), (-906.27, -1074.13),
        (-905.05, -1074.16), (-904.11, -1073.83), (-903.39, -1073.16), (-881.74, -1031.84),
        (-881.59, -1030.72), (-882.03, -1029.44), (-883.01, -1028.8), (-884.41, -1028.64),
        (-921.85, -1029.31), (-922.54, -1029.44), (-923.5, -1030.12),
    ]),
    2290349012: (14.04, [
        (-605.77, -912.37), (-616.69, -950.34), (-574.11, -962.79), (-567.03, -937.63),
        (-565.96, -937.98), (-564.81, -934.31), (-558.28, -936.23), (-558.83, -937.93),
        (-554.4, -939.16), (-553.98, -937.6), (-548.05, -939.4), (-547.68, -937.77),
        (-539.89, -939.96), (-539.51, -938.36), (-528.32, -941.78), (-523.58, -942.95),
        (-520.95, -933.73), (-469.44, -948.72), (-466.92, -947.57), (-455.5, -907.49),
        (-448.27, -909.69), (-443.35, -893.86), (-457.62, -890.0), (-456.19, -884.6),
        (-464.87, -882.03), (-465.43, -883.88), (-494.81, -875.0), (-494.16, -872.71),
        (-499.96, -870.98), (-525.87, -863.35), (-526.55, -865.84), (-555.71, -857.04),
        (-555.21, -855.44), (-564.27, -852.75), (-565.78, -857.81), (-579.46, -853.65),
        (-584.09, -869.32), (-581.24, -870.18), (-589.28, -896.49), (-592.7, -895.47),
        (-597.37, -911.48), (-594.74, -912.12), (-595.72, -915.31),
    ]),
}

ashlar='c5b9a7'
ivory='ecdfc5'
weather='978978'
quoin='d7cbba'
recess='75685d'
graphite='46403f'
lead='595858'
sash='465057'
glass='2e3638'
copper='477366'


def site(id,h,material,ring=None,fronts=()):
    base,outline=sites[id]
    ring=ring or outline
    at(0,base,0)
    n=len(ring)
    pts=[(x,y,z) for y in (-4,h) for x,z in ring]
    submit(pts,[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n) if i not in fronts],material)
    submit(pts[n:],[tuple(reversed(range(n)))],lead)
    # Keep the street line on the survey. Recess glazed ground floors by a
    # metre, with a returned reveal at each end, for proper shop interiors.
    for i in fronts:
        w=edge(id,i)
        panel(0,3.21,0,w,h-3.21,material)
        panel(0,-4,-1.03,w,7.24,graphite)
        box(0,3.16,-.54,w,.13,1.09,weather)
        for s in (-1,1):
            box(s*(w/2-.044),-4,-.55,.101,7.23,1.103,material)


def edge(id,i,j=None):
    """Local X runs right as seen from the street, local Z projects outward."""
    base,ring=sites[id]
    x,z=ring[(i+1)%len(ring) if j is None else j]
    u,v=ring[i]
    at((x+u)/2,base,(z+v)/2,atan2(v-z,u-x))
    return hypot(u-x,v-z)


def panel(x,y,z,w,h,c):
    submit([(x-w/2,y,z),(x+w/2,y,z),(x+w/2,y+h,z),(x-w/2,y+h,z)],[(0,1,2,3)],c)


def stripe(x,y,z,u,v,w,c):
    """Applied linework such as leaded glazing or metal fretwork."""
    d=hypot(v-y,u-x)
    if d<.001:return
    a,b=(v-y)*w/(2*d),(x-u)*w/(2*d)
    submit([(x+a,y+b,z),(u+a,v+b,z),(u-a,v-b,z),(x-a,y-b,z)],[(0,1,2,3)],c)


def shelf(x,y,z,w,h,d,c,ends=False):
    """Returned ledge with the hidden back face omitted."""
    pts=[(x+a*w/2,y+b*h,z+t*d/2) for a in (-1,1)
         for b,t in [(0,-1),(0,1),(1,1),(1,-1)]]
    faces=[(0,4,5,1),(1,5,6,2),(2,6,7,3)]
    if ends:faces.extend([(0,1,2,3),(4,7,6,5)])
    submit(pts,faces,c)


def pebbles(x,y,z,rx,ry,rz,c,n=8,k=5):
    points=[]
    for j in range(k+1):
        b=pi*(j/k-.5)
        for i in range(n):
            a=i*tau/n
            points.append((x+rx*cos(b)*cos(a),y+ry*sin(b),z+rz*cos(b)*sin(a)))
    faces=[]
    for j in range(k):
        for i in range(n):
            a=j*n+i
            b=j*n+(i+1)%n
            faces.append((a,a+n,b+n) if j==0 else
                         (a,a+n,b) if j==k-1 else (a,a+n,b+n,b))
    submit(points,faces,c)


def profile(x,y,z,rows,n=12,phase=0):
    # Stepped, flared or curved masonry, turned about Y. Each row supplies
    # elevation, radius, and the finish of the band rising to the next row.
    for (a,r,c),(b,t,_) in zip(rows,rows[1:]):
        if not c:continue
        vertices=[(x+radius*cos(phase+i*tau/n),y+h,z+radius*sin(phase+i*tau/n))
                  for h,radius in ((a,r),(b,t)) for i in range(n)]
        if r<.0001 or t<.0001:
            outer=vertices[:n] if t<.0001 else vertices[n:]
            pole=vertices[n] if t<.0001 else vertices[0]
            submit(outer+[pole],[(i,n,(i+1)%n) if t<.0001 else (n,i,(i+1)%n) for i in range(n)],c)
        else:
            submit(vertices,[(i,i+n,n+(i+1)%n,(i+1)%n) for i in range(n)],c)


def bead(x,y,z,w,rows):
    """Swept cornice profile with crisp drip courses and real overhang."""
    for (a,d,c),(b,e,_) in zip(rows,rows[1:]):
        if not c:continue
        pts=[(x+s*w/2,y+h,z+offset) for h,offset in ((a,d),(b,e)) for s in (-1,1)]
        submit(pts,[(0,1,3,2)],c)


def moulding(x,y,z,w):
    bead(x,y,z,w,[(-.45,-.02,recess),(-.45,.14,quoin),(-.38,.14,weather),(-.25,.33,ashlar),
                  (-.17,.33,recess),(-.17,.56,ivory),(-.02,.56,weather),(.08,.39,lead),(.08,-.03,None)])


def sign(text,x,y,z,w,h,col,project=None,slant=0):
    """Use Blender's built-in type, then bake as faces in the same batch."""
    curve=bpy.data.curves.new('sign','FONT')
    curve.body=text
    curve.resolution_u=4
    obj=bpy.data.objects.new('sign',curve)
    bpy.context.collection.objects.link(obj)
    mesh=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    pts=[v.co for v in mesh.vertices]
    x0,x1=min(v.x for v in pts),max(v.x for v in pts)
    y0,y1=min(v.y for v in pts),max(v.y for v in pts)
    points=[]
    for v in pts:
        u=(v.x-(x0+x1)/2)/(x1-x0)*w
        t=(v.y-(y0+y1)/2)/(y1-y0)*h
        p=x+u+t*slant,y+t,z
        points.append(project(*p) if project else p)
    submit(points,[tuple(p.vertices) for p in mesh.polygons],col)


def roundel(x,y,z,r,c,n=12):
    submit([(x+r*cos(i*tau/n),y+r*sin(i*tau/n),z) for i in range(n)],[tuple(range(n))],c)


def arc(x,y,z,r,band,c,n=10,whole=False):
    sweep=tau if whole else pi
    pts=[(x+q*cos(i*sweep/n),y+q*sin(i*sweep/n),z) for i in range(n+1) for q in (r,r+band)]
    submit(pts,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],c)


def clock(x,y,z,r,base,detail,frame):
    rod((x,y,z-.18),(x,y,z),r*1.16,frame,24)
    roundel(x,y,z+.025,r,base,32)
    arc(x,y,z+.049,r*.71,r*.025,detail,32,True)
    for i in range(12):
        a=i*pi/6
        rod((x+r*.77*cos(a),y+r*.77*sin(a),z+.051),
            (x+r*.94*cos(a),y+r*.94*sin(a),z+.051),.045*r,detail,4)
    for r1,a in ((.57,2.41),(.86,1.03)):
        rod((x,y,z+.11),(x+r*r1*cos(a),y+r*r1*sin(a),z+.11),.065*r,detail,6,.038*r)
    roundel(x,y,z+.19,r*.1,detail)


def bay(x,y,z,w,h,tone=glass,arch=False,frame=sash):
    # Recessed casement with masonry shoulders and sill. The centre of the
    # semicircular fanlight is h-w/2 above the sill.
    r=w*.5
    top=y+h-(r if arch else 0)
    panel(x,y,z+.023,w+.23,top-y+.09,recess)
    panel(x,y+.07,z+.053,w,top-y-.04,tone)
    panel(x,y+.17,z+.066,w-.11,(top-y)*.23,'393d46')
    panel(x,y+.22,z+.075,w-.14,.052,weather)
    if arch:
        pts=[(x+r*cos(i*pi/10),top+r*sin(i*pi/10),z+.053) for i in range(11)]
        submit(pts,[tuple(range(11))],tone)
        arc(x,top,z+.081,r,.135,weather)
        arc(x,top,z+.105,r+.135,.09,quoin)
        for i in (1,2,3):
            a=i*pi/4
            stripe(x,top,z+.111,x+r*cos(a),top+r*sin(a),.074,frame)
        taper(x,top+r-.09,z+.109,.16,.31,.25,.28,.25,ivory)
    else:
        shelf(x,top+.07,z+.103,w+.49,.13,.39,quoin,True)
    panel(x,y,z+.092,.082,top-y,frame)
    panel(x,y+(top-y)*.64,z+.091,w,.078,frame)
    for k in (-1,1):
        box(x+k*(r+.088),y,z+.091,.16,top-y+.065,.22,ashlar)
    if arch:panel(x,top-.085,z+.092,w,.095,frame)
    shelf(x,y-.13,z+.124,w+.47,.18,.45,quoin,True)


def corinthian(x,y,z,r,h):
    box(x,y,z,2.7*r,.3*r,2.7*r,quoin)
    profile(x,y,z,[(.27*r,1.29*r,weather),(.45*r,1.32*r,ivory),(.59*r,1.1*r,ashlar),
        (.79*r,1.09*r,weather),(.86*r,r,quoin),(h-1.78*r,.84*r,weather),
        (h-1.68*r,.99*r,ivory),(h-1.52*r,.92*r,ashlar),(h-.27*r,1.3*r,quoin),
        (h-.27*r,0,None)],12)
    for i in range(8):
        a=i*pi/4
        taperline((x+.74*r*cos(a),y+h-1.53*r,z+.74*r*sin(a)),
            (x+1.25*r*cos(a),y+h-.46*r,z+1.25*r*sin(a)),.14*r,ivory,4,.27*r)
    box(x,y+h-.32*r,z,2.63*r,.32*r,2.63*r,ivory)


def gable(x,y,z,w,h,d):
    taper(x,y,z-d/2,w,h,d,.04,d,ashlar)
    if h<1.2:
        for s in (-1,1):stripe(x,y+h,z+.029,x+s*w*.51,y,.085,ivory)
        panel(x,y-.02,z+.042,w+.13,.086,ivory)
        return
    submit([(x-w*.436,y+.19,z+.029),(x+w*.436,y+.19,z+.029),(x,y+h-.31,z+.029)],
           [(0,1,2)],quoin)
    for s in (-1,1):
        rod((x,y+h,z+.06),(x+s*w*.51,y-.03,z+.06),min(.21,.064*h),ivory,6)
        rod((x,y+h-.24,z+.064),(x+s*w*.44,y,z+.064),min(.105,.04*h),weather,6)
    box(x,y-.09,z,w+.34,.19,.55,ivory)


def mansard(x,y,z,w,d,h):
    taper(x,y,z,w,h,d,w-2*h*.42,d-2*h*.42,lead)
    box(x,y+h,z,w-2*h*.42+.18,.16,d-2*h*.42+.18,graphite)


def taperline(a,b,r,c,n=5,end=None):
    """Uncapped pipe, for handrails, stems and ribs passing into other geometry."""
    a,b=Vector(a),Vector(b)
    w=(b-a).normalized()
    u=w.orthogonal().normalized()
    v=w.cross(u)
    ring=[u*cos(tau*i/n)+v*sin(tau*i/n) for i in range(n)]
    points=[p+l*axis for p,l in ((a,r),(b,r if end is None else end)) for axis in ring]
    submit(points,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],c)


def loft(rows,c,n=9):
    """Sculpture skin along the local Z axis in (Z, X, Y, width, height) rings."""
    pts=[(x+a*cos(tau*i/n),y+b*sin(tau*i/n),z) for z,x,y,a,b in rows for i in range(n)]
    faces=[]
    for j in range(len(rows)-1):
        for i in range(n):
            a=j*n+i
            b=j*n+(i+1)%n
            faces.append((a,b+n,a+n) if not rows[j][3] else
                         (a,b,a+n) if not rows[j+1][3] else (a,b,b+n,a+n))
    if rows[0][3]:faces.append(tuple(reversed(range(n))))
    if rows[-1][3]:faces.append(tuple(range(len(pts)-n,len(pts))))
    submit(pts,faces,c)
