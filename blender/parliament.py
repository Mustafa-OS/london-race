"""The Palace of Westminster, in the game's local east/up/south frame.
Run from the repository root with blender on the Python path. The three
resolutions share the riverfront rhythm and the outline of every lantern.
"""
from common import at,box,rod,pin,taper,submit,export,pi,tau,cos,sin,gold
import elizabeth_tower

# The late sun already adds amber. Vary the ochre limestone through the
# depth of the carving, and use a warm-grey, low gloss lead on the roofs.
stone='a39279'
washed='bba888'
light='d2bf9d'
drip='756657'
dark='453f36'
soot='312e29'
lead='645d4d'
ridge='827a68'
earth='675343'
ages=(stone,'a7987d','95846d','ac997a','998b73')
glass=('302e2a','332d27','34353b','423932','302f31')
wings=[
    (-192,158,26,260,23,.098),(-199,38,26,64,22,1.67),
    (-232,270,32,89,22,1.67),(-229,87,31,113,23,.098),
    (-253,207,51,110,22,.098),(-229,153,26,77,21,1.67),
    (-251,70,9,23,21,1.67),(-229.66,21,12.8,15,22,.099),
]

def panel(x,y,z,w,h,c):
    """A reveal, glazing or carved inset on the positive X face."""
    a,b=z-w*.5,z+w*.5
    submit([(x,y,a),(x,y+h,a),(x,y+h,b),(x,y,b)],[(0,1,2,3)],c)

def strip(x,y,z,w,h,projection,c):
    # Three exposed sides of a vertical jamb. Suppress the buried back,
    # top and foot where a continuous string course meets the jamb.
    pts=[(x+u,y+v,z+k*w*.5) for v in [0,h]
         for u,k in [(0,-1),(projection,-1),(projection,1),(0,1)]]
    submit(pts,[(i,i+4,i+5,i+1) for i in range(3)],c)

def roll(x,y,z,w,h,projection,c):
    pts=[(x+u,y+v,z+k*w*.5) for k in [-1,1]
         for u,v in [(0,0),(projection,0),(projection,h),(0,h)]]
    submit(pts,[(i,i+1,i+5,i+4) for i in range(3)],c)

def raking(x,y,z,v,q,r,c):
    # Sloping tracery on the face of an opening.
    d=((v-y)**2+(q-z)**2)**.5
    u,t=(q-z)*r/d,(v-y)*r/d
    submit([(x,y-u,z+t),(x,v-u,q+t),(x,v+u,q-t),(x,y+u,z-t)],[(0,3,2,1)],c)

def carved_cap(x,y,z,w,h,lod):
    # Narrow crocket blades rather than ranks of identical pyramids.
    box(x,y,z,w,h*.27,w,washed)
    box(x,y+.25*h,z,w*1.24,h*.057,w*1.24,light)
    taper(x,y+.30*h,z,w*.93,h*.61,w*.93,.076,.076,stone)
    if lod==0:
        box(x,y+.59*h,z,w*.7,h*.048,w*.7,light)
    if lod<2:
        box(x,y+.91*h,z,.119,h*.095,.119,drip)

def opening(x,y,z,w,h,panes,lod,key,illuminated=True):
    # Stone border, dark rebates and warm pools of light. In lit windows
    # the unlit portion above the transom still reflects the sky.
    col=glass[key%len(glass)]
    inner=w*.903
    # A single glazing plane with a clear offset from the backing stone.
    # Avoid stacking almost coincident layers across the river's sightline.
    plane=x+.14
    lit=illuminated and (key%31 in (1,2,11,15,19))
    if lit:
        panel(plane,y+.029,z,inner,h*.627-.029,'!e4a566' if key%3 else '!ffd98b')
        panel(plane,y+.627*h,z,inner,h*.373,col)
    else:
        panel(plane,y+.02,z,inner,h-.02,col)
    if lod==2:return
    for s in [-1,1]:
        strip(x+.016,y,z+s*w*.5,.15,h,.242,washed)
    roll(x,y-.081,z,w+.32,.17,.35,light)
    panel(x+.287,y+.622*h,z,w,.154,washed)
    for j in range(1,panes):
        offset=z+(j/panes-.5)*inner
        if j==2 or panes==2:
            strip(x+.06,y+.025,offset,.127,h-.035,.224,washed)
        else:
            panel(x+.261,y+.026,offset,.083,h-.038,washed)
    if lod or h<3.9:return
    for j in range(panes):
        u=z+((j+.5)/panes-.5)*inner
        for s in (-1,1):
            raking(x+.284,y+h-.65,u+s*inner/(2*panes),y+h-.128,u,.055,light)
    # Thin lead cames and short spandrel ribs.
    for k in [.33,.84]:
        panel(x+.232,y+k*h,z,inner,.049,stone)
    roll(x,y+h-.019,z,w+.33,.131,.41,drip)
    roll(x,y+h+.102,z,w+.38,.105,.432,light)

def covered(index,x,z):
    for i,(cx,cz,w,d,h,a) in enumerate(wings):
        if i==index:continue
        u=(x-cx)*cos(a)+(z-cz)*sin(a)
        v=(z-cz)*cos(a)-(x-cx)*sin(a)
        if abs(u)<w/2-.37 and abs(v)<d/2-1.5:return True
    return False

def wing(index,lod):
    x,z,width,length,height,yaw=wings[index]
    at(x,4.5,z,yaw)
    box(0,-2,0,width,3,length,drip)
    box(0,1,0,width,height-1,length,stone)
    taper(0,height,0,width,5.16,length,width*.51,length-6,lead)
    box(0,height+5.13,0,width*.515,.17,length-6,ridge)
    for y in [3.3,10.2,17.6,height-.7,height]:
        box(0,y,0,width+.95,.37,length+.85,washed)
        if lod<2:
            box(0,y-.29,0,width+.66,.292,length+.65,drip)
    for side in range(4):
        a=yaw+side*pi/2
        at(x,4.5,z,a)
        d,w=(width/2,length) if side%2==0 else (length/2,width)
        count=max(1,round(w/4.16))
        step=w/count
        def hidden(p):
            return covered(index,x+(d+.76)*cos(a)-p*sin(a),z+(d+.76)*sin(a)+p*cos(a))
        for j in range(count+1):
            p=j*step-w/2
            key=23*index+11*side+17*j
            stonework=ages[(key//3)%5]
            main=j%5==0 or j==count
            if not hidden(p):
                if j<count:
                    # A rhythm of deep piers and more slender colonnettes.
                    span=.87 if main else .54
                    relief=1.06 if main else .71
                    box(d+.22,.18,p,relief*1.48,height+.44,span,stonework)
                    if lod<2:
                        strip(d+relief*.74+.2,3.6,p,span*.53,height-3.06,.094,washed)
                        for y in (3.5,10.3,17.8,height):
                            box(d+.21,y,p,relief*1.55+.1,.29,span+.14,light)
                    if main:
                        carved_cap(d+.32,height+.3,p,.95,6.23 if j%10 else 7.1,lod)
                    elif lod<2:
                        carved_cap(d+.31,height+.3,p,.57,3.5,lod)
            if j==count:continue
            mid=p+step/2
            if hidden(mid):continue
            if side%2==0 and abs(mid)<w*.5-3 and lod==0:
                rod((d-.04,height+.102,mid),(d*.51,height+5.21,mid),.052,ridge,4)
            if lod==2:
                panel(d+.047,3.75,mid,step*.68,height-4.5,dark)
                continue
            for f,(y,h) in enumerate(((.69,2.23),(4.13,5.54),(10.94,6.19),(18.36,height-19.51))):
                if h<.85:continue
                opening(d,y,mid,step*(.61 if f==0 else .677),h,4 if f in [1,2] else 2,lod,key+f*7)
                if f in [1,2]:
                    for sign in (-1,1):
                        panel(d+.06,y,mid+step*.394*sign,.211,h,drip)
            if lod==0:
                # Pierced parapet with short balusters and a continuous cap.
                for f in [-1,0,1]:
                    box(d+.21,height+.34,mid+f*step*.252,.413,.915,.24,washed)
                box(d+.28,height+1.198,mid,.62,.165,step,light)
                for y in [3.78,10.65,18.027]:
                    panel(d+.11,y,mid,step*.72,.201,drip)

def octagon(x,y,z,r,h,c,end=None):
    # r is the apothem. Flat faces line up with the eight elevations.
    top=r if end is None else end
    points=[(x+d*cos(a)/cos(pi/8),v,z+d*sin(a)/cos(pi/8))
            for d,v in [(r,y),(top,y+h)] for a in [(i+.5)*pi/4 for i in range(8)]]
    submit(points,[tuple(range(8)),tuple(range(15,7,-1))]+[
        (i,i+8,(i+1)%8+8,(i+1)%8) for i in range(8)],c)

def lantern(x,y,z,r,h,lod):
    # Octagonal crown with an open arcade, a crocketed fleche and finial.
    octagon(x,y,z,r,.085*h,drip,r*1.11)
    octagon(x,y+.084*h,z,1.14*r,.04*h,light)
    n=8 if not lod else 4
    for j in range(n):
        a=(j+.5)*tau/n
        u,v=x+r*.837*cos(a),z+r*.837*sin(a)
        pin(u,y+.121*h,v,r*(.171 if not lod else .24),.332*h,washed,5)
    octagon(x,y+.447*h,z,r*1.08,h*.069,stone,r*.81)
    octagon(x,y+.515*h,z,r*.76,h*.367,stone,.09)
    if not lod:
        octagon(x,y+.631*h,z,r*.677,h*.036,washed,r*.581)
        octagon(x,y+.763*h,z,r*.461,h*.031,light,r*.4)
    pin(x,y+.88*h,z,.109,h*.12,gold,5,.045)

def central(lod):
    # The central ventilation shaft rises out of the crossing. Each of
    # the eight facets opens right through below the tapered stone spire.
    x,z,a=-235,156,.099
    at(x,4.5,z,a)
    octagon(0,0,0,10.64,29.3,stone)
    octagon(0,29.3,0,10.64,11.5,stone,9.03)
    octagon(0,40.8,0,9.04,11.2,drip,7.36)
    for y,r,h,c in [(30,10.9,.53,washed),(39.3,9.76,.68,dark),(40,9.88,.48,light),
                     (48.4,8.08,.61,washed),(50.6,8.32,.59,soot),(51.19,8.5,.69,light)]:
        octagon(0,y,0,r,h,c)
    for i in range(8):
        at(x,4.5,z,a+i*pi/4)
        # Old lobby roof, twin louvred lancets and weathered gabled dormer.
        if lod<2:
            # Inset the vent grids in the sloped shoulders, following
            # the same radial setback as the octagonal shaft.
            def setback(y):
                return 10.64-(y-29.3)*1.61/11.5
            def vent(bottom,top,u,w,c,offset):
                pts=[(setback(y)+offset,y,u+k*w/2) for y,k in [
                    (bottom,-1),(top,-1),(top,1),(bottom,1)]]
                submit(pts,[(0,1,2,3)],c)
            for j in (-1,0,1):
                u=j*2.38
                vent(31.15,38.89,u,1.69,dark,.141)
                vent(31.15,38.89,u,.137,washed,.262)
                if not lod:
                    for k in range(8):
                        y=31.51+.943*k
                        vent(y,y+.193,u,1.71,drip,.193)
                for s in (-1,1):
                    rod((10.58,30.44,u+s*.933),(9.35,39.36,u+s*.933),.131,washed,5)
        for j in [-1,1]:
            opening(9.645,40.52,j*1.78,2.42,7.81,2,lod,i,False)
            if not lod:
                for n in range(7):panel(9.82,41.18+.69*n,j*1.78,2.16,.29,drip)
        box(9.03,40.44,0,1.21,7.95,6.7,stone)
        for j in [-1,1]:
            rod((9.45,47.81,j*3.16),(8.46,51.88,0),.235,washed,5)
        at(x,4.5,z,a+(i+.5)*pi/4)
        # Buttresses project at each change of wall angle.
        rod((11.55,28,0),(9.16,51.62,0),1.006,stone,8,.669)
        rod((12.48,28,0),(9.85,51.62,0),.339,washed,5,.24)
        lantern(10.5,40.4,0,1.02,13.27,lod)
        rod((10.56,43.81,0),(7.64,54.19,0),.41,light,5)
        # Continuous colonnettes with hanging cusp below their hood.
        octagon(7.65,51.8,0,.817,13.59,stone,.59)
        rod((8.18,51.26,0),(7.81,65.54,0),.39,washed,6,.26)
        carved_cap(7.82,63,0,.995,6.45,lod)
        at(x,4.5,z,a+i*pi/4)
        box(7.14,51.51,0,.46,10.05,.38,washed)
        box(7.15,56.14,0,.494,.4,5.82,stone)
        for s in [-1,1]:
            rod((7.09,60.3,s*2.58),(7.07,63.89,0),.33,washed,5)
            if not lod:
                rod((7.2,59.8,s*2.52),(7.2,61.81,s*1.25),.159,light,5)
                rod((7.2,61.81,s*1.25),(7.2,59.8,0),.169,light,5)
        rod((7.11,61.43,0),(7.11,63.65,0),.327,stone,6,.192)
    at(x,4.5,z,a)
    octagon(0,63.31,0,7.32,.63,drip)
    octagon(0,63.94,0,7.65,.44,washed)
    octagon(0,64.38,0,7.39,2.91,stone,4.38)
    octagon(0,67.29,0,4.39,21.74,stone,.192)
    for h,r in [(67.37,4.63),(74.2,3.39),(81.12,1.94)]:
        octagon(0,h,0,r,.527,washed,r-.18)
    for i in range(8):
        at(x,4.5,z,a+(i+.5)*pi/4)
        rod((4.77,67.1,0),(.233,89.16,0),.239,light,6,.092)
        if lod<2:
            for k in range(12):
                t=k/12
                x0=4.62-4.2*t
                rod((x0,67.95+t*20.45,0),(x0+.495-.19*t,68.6+t*20.45,0),.203,washed,5,.084)
    pin(0,88.37,0,.193,3.083,gold,6,.083)
    pin(0,89.02,0,.507,.802,gold,8,.342)

def royal_standard(x,z,y,lod):
    # Wind lifts the free end of the Union flag. All insets are on the
    # same curved fabric, with a slight separation between woven colours.
    pin(x,y,z,.153,25.73,soot,8,.086)
    pin(x,y+25.73,z,.25,.665,gold,8,.032)
    if lod==2:return
    def patch(u0,v0,u1,v1,c,offset):
        def pt(u,v):
            return (x+.9*sin(u*6.32)*u+.14*u*v+offset,y+25-4.11*v-.7*u+.56*sin(u*5.5),z+8.1*u)
        for i in range(9):
            a=u0+(u1-u0)*i/9
            b=u0+(u1-u0)*(i+1)/9
            p=[pt(a,v0(a)),pt(a,v1(a)),pt(b,v1(b)),pt(b,v0(b))]
            submit(p,[(0,3,2,1)],c)
    patch(.01,lambda t:0,1,lambda t:1,'1f334f',0)
    for side in [-1,1]:
        def band(u,v,w,q,c,off):
            patch(u,lambda t:w,v,lambda t:q,c,off*side)
        for direction in [-1,1]:
            for radius,c,d in [(.062,'eee7db',.019),(.028,'a02d32',.04)]:
                patch(.01,lambda t:max(0,.5+(t-.5)*direction-radius),1,
                      lambda t:min(1,.5+(t-.5)*direction+radius),c,d*side)
        band(.01,1,.34,.66,'eee7db',.061)
        band(.42,.58,0,1,'eee7db',.067)
        band(.01,1,.41,.59,'a12a2e',.091)
        band(.453,.547,0,1,'a12a2e',.095)

def victoria(lod):
    x,z,w,h=-276,275,22,82.6
    at(x,4.5,z,.099)
    box(0,-1,0,w,h+1,w,stone)
    for y in (11,21.1,30.3,43.1,55.7,69.35,74.76,79.45,h-.72):
        box(0,y-.61,0,w+.49,.61,w+.49,drip)
        box(0,y,0,w+.95,.48,w+.95,light)
    for i in range(4):
        at(x,4.5,z,.099+i*pi/2)
        for j in [-1,0,1]:
            u=j*5.52
            for n,(y,b) in enumerate([(1.52,8.3),(12.05,7.86),(22.03,7.69),(31.34,10.81),(44.01,10.64),(56.73,11.41)]):
                opening(11.02,y,u,4.14,b,3,lod,n+2*j+5*i,n<4)
                for side in [-1,1]:
                    if lod<2:
                        rod((11.27,y+b-2, u+2.26*side),(11.27,y+b+.18,u),.126,washed,4)
            for q in [-1,1]:
                strip(11.01,1,u+2.5*q,.297,74,.58,washed if q==1 else drip)
        # A pierced, stepped parapet in front of the low lead cap.
        for j in range(-5,6):
            u=1.57*j
            panel(11.077,70.22,u,1.16,3.59,dark)
            panel(11.09,75.47,u,.86,3.21,soot)
            strip(11.07,70,u+.562,.232,13,.36,washed)
            carved_cap(11.18,h-.57,u,.64,3.12 if j%3 else 4.53,lod)
        for j in (-1,1):
            # Angular stone corner towers, open above the parapet.
            d,s=11.0,10.94*j
            if j==1:
                octagon(d,0,s,1.69,h+1.09,stone)
                for y in [3.2,21.1,30.3,43.1,55.7,69.35,74.76,79.45]:
                    octagon(d,y,s,1.91,.481,light)
                lantern(d,h+.89,s,1.81,15.04,lod)
            for dz in [-.64,.64]:
                box(12.695,1.4,s+dz,.29,h-.51,.316,washed)
        # Raised Gothic canopy housing the flagstaff.
        for sign in (-1,1):
            rod((5.23,h,sign*4.93),(0,h+7.62,0),.205,washed,5)
    at(x,4.5,z,.099)
    taper(0,h,0,17.64,3.18,17.64,5.78,5.78,lead)
    royal_standard(0,0,h+2.77,lod)

def pavilion(x,z,w,h,lod,flue=False):
    # Projecting oriels at the ends of the river terrace. A smaller
    # open turret or a vent rises above each flat, battlemented roof.
    d=w/2
    at(x,4.5,z,.098)
    box(0,-1,0,w,h+1,w,stone)
    taper(0,h,0,w,1.35,w,w*.52,w*.52,lead)
    levels=[.57,3.94,10.85,18.19,24.23,h-5.3]
    for y in [3.25,10.21,17.58,23.55,h-5.83,h-.18]:
        box(0,y-.281,0,w+.58,.28,w+.58,drip)
        box(0,y,0,w+.84,.325,w+.84,washed)
    for i in range(4):
        at(x,4.5,z,.098+i*pi/2)
        n=3 if w<=14 else 4
        step=(w-2.48)/n
        for j in range(n):
            u=(j-(n-1)/2)*step
            for f,y in enumerate(levels):
                if i>0 and f<4:continue
                t=(levels+[h])[f+1]-y-1.031
                if t<1:continue
                opening(d,y,u,step*.749,t,2 if step<3.46 else 3,lod,j+f*7+i+round(z),f!=5)
            strip(d,1,u+step*.46,.311,h-.61,.51,washed)
            carved_cap(d+.115,h+.06,u+.36,.467,3.41,lod)
        # Eight-faceted oriel posts ending in an open crown.
        octagon(d,0,d,1.143,h+.484,stone)
        for y in [3.25,10.21,17.58,23.55,h-5.83,h-.18]:
            octagon(d,y,d,1.24,.37,light)
        for j in [-1,1]:
            box(d+1.15,0,j*d,.216,h,.28,washed)
            box(d+.82,0,j*(d-.808),.213,h,.245,washed)
        lantern(d,h+.34,d,1.22,10.74 if not flue else 7.44,lod)
    if flue:
        at(x,4.5,z,.098)
        box(0,h+.95,0,w*.62,4.23,w*.62,drip)
        taper(0,h+5.18,0,w*.68,5.16,w*.68,.55,.55,lead)
        pin(0,h+10.32,0,.128,2.09,gold,5,.04)
        for i in range(4):
            at(x,4.5,z,.098+i*pi/2)
            for j in range(-2,3):strip(w*.31,h+1.25,j*w*.108,.214,3.92,.238,light)

def pointed(x,y,z,w,h,c,trim):
    # Two-centred arch and a rolled label moulding around the opening.
    r=w/2
    def arc(scale):
        pts=[]
        for s in [-1,1]:
            for j in (range(7) if s<0 else range(5,-1,-1)):
                a=pi*j/18
                pts.append((x,y+scale*h*sin(a)/sin(pi/3),z+scale*r*s*(2*cos(a)-1)))
        return pts
    pts=arc(1)+arc(1+.27/r)
    submit(pts[:13],[tuple(range(13))],c)
    submit(pts,[(i,i+13,i+14,i+1) for i in range(12)],trim)

def great_gate(d,width,y,h,light_count,lod):
    # A ribbed timber entrance and large late Gothic window. The sweep
    # of the tracery continues uninterrupted behind the crenellated gable.
    w=width*.496
    panel(d+.117,y,0,w,h,soot)
    pointed(d+.132,y+h,0,w,w*.29,dark,light)
    rolled=d+.22
    roll(d+.14,y+h-.147,0,w+.35,.235,.361,washed)
    # Low steps reach the sunken forecourt around Cromwell Green.
    for j in range(4):
        box(d+.86-.187*j,y-.716+j*.178,0,2.12-.34*j,.181,w+2.45-j*.28,
            stone if j%2 else drip)
    for s in (-1,1):
        pin(d+.247,y,s*w*.497,.325,h,washed,8)
        pin(d+.257,y+h-.227,s*w*.497,.391,.288,stone,8)
        panel(rolled,y,s*w*.242,.468*w,h-.139,'76523d')
        for j in range(7):
            panel(d+.274,y,s*w*(j+.55)*.067,.038,h-.235,dark)
        for v in (.19,.55,.874):
            u=s*w*.25
            box(d+.307,y+h*v,u,.102,.147,.408*w,dark)
            if lod==0:
                for off in [-.169,0,.169]:
                    rod((d+.355,y+h*v+.078,u+w*off),(d+.409,y+h*v+.078,u+w*off),.043,ridge,5)
        rod((d+.181,y+1.38,s*.28),(d+.447,y+1.38,s*.28),.092,gold,6)
        if lod<2:
            for j in range(3):
                raking(d+.273,y+h+.052,s*w*(.17*j+.067),y+h+w*(.23-.045*j),s*w*.171*j,.047,washed)
    foot=y+h+.37*w
    height=8.62 if width>10 else 7.35
    top=width*.416
    pointed(d+.138,foot+height,0,width,top,soot,washed)
    panel(d+.14,foot,0,width,height,soot)
    for j in range(light_count+1):
        u=width*(j/light_count-.5)
        v=((4-(1+abs(u)*2/width)**2)/3)**.5
        strip(d+.065,foot,u,.31 if j%2==0 else .189,height+top*v,.321,washed)
        if j<light_count:
            col=('474949','393b3d','3c3836','4f4941')[j%4]
            panel(d+.195,foot+.131,u+.5*width/light_count,width/light_count-.25,height-.163,col)
            if lod<2:
                for s in [-1,1]:
                    raking(d+.381,foot+height-1.05,u+(.5+s*.5)*width/light_count,
                           foot+height-.17,u+.5*width/light_count,.082,light)
    for v in (.41,1):
        roll(d+.093,foot+height*v,0,width+.3,.293,.347,light)
    if lod<2:
        for j in range(1,14):
            if j==10:continue
            v=(j/10-1)*height/top
            span=width*((4-3*v*v)**.5-1) if v>0 else width
            panel(d+.254,foot+height*j*.1,0,span,.086,ridge)
    roll(d,foot-.46,0,width+.83,.46,.701,washed)
    for s in [-1,1]:
        strip(d,y,s*(width/2+.33),.588,foot+height-y+.41,.82,stone)
        carved_cap(d+.54,foot+height+.38,s*(width/2+.33),.91,4.31,lod)

def crest(d,y,lod):
    # Hanging portcullis relief set in a carved, trefoiled panel.
    pointed(d+.068,y,0,3.32,1.61,drip,washed)
    panel(d+.068,y-2.06,0,3.32,2.06,drip)
    roll(d+.05,y-2.39,0,4.06,.33,.481,washed)
    for s in (-1,1):
        strip(d,y-2.11,1.713*s,.296,2.21,.431,washed)
        carved_cap(d+.174,y+.08,1.713*s,.49,2.08,lod)
        if not lod:
            for j in range(6):
                rod((d+.185,y+.079-j*.341,1.25*s),(d+.37,y+.079-j*.341,1.25*s),.119,stone,6)
    for j in range(-2,3):
        u=j*.389
        box(d+.255,y-1.27,u,.19,1.508,.126,light)
        pin(d+.267,y-1.692,u,.031,.451,washed,4,.173)
    for h in (-.924,-.44,.061):box(d+.244,y+h,0,.23,.133,1.92,washed)
    for u in (-.72,0,.72):
        pin(d+.24,y+.27,u,.061,.602,light,6,.142)
        rod((d+.21,y+.89,u),(d+.375,y+.89,u),.17,light,6)

def hall(lod):
    # Westminster Hall. The OSM footprint axes turn three degrees at
    # the corner of the Commons. The hall has a much steeper lead roof.
    x,z,a=-281.67,103.97,.15
    at(x,4.5,z,a)
    box(0,-4,-1.67,24.28,20.09,77.84,stone)
    box(0,-4,-1.67,24.93,3.74,78.43,drip)
    taper(0,16.09,-.38,24.66,11.85,75.38,.38,75.38,lead)
    box(0,27.94,-.38,.55,.26,75.48,ridge)
    # West aisle and the north-west corner range facing Cromwell Green.
    box(-14.63,-4,4.43,5.76,14.01,62.44,stone)
    box(-14.63,-4,4.43,6.23,3.02,62.53,drip)
    box(-14.63,-1,4.43,6.51,.361,62.55,washed)
    taper(-14.63,10.01,4.43,5.75,1.93,62.44,.29,62.44,lead)
    box(-20.51,-4,-31.98,18.73,14.36,12.18,stone)
    box(-20.51,-4,-31.98,19.19,3.79,12.55,drip)
    taper(-20.51,10.36,-31.98,18.77,4.52,12.47,18.77,.23,lead)
    for y in (2.23,9.92):box(-20.51,y,-31.98,19.37,.48,12.92,washed)
    for sign in (-1,1):
        at(x,4.5,z,a+sign*pi/2)
        # North and south walls of the low side range.
        for j in range(4):
            u=(14.42+4.13*j)*sign
            for y in (2.99,6.67):opening(31.98*-sign+6.09,y,u,2.62,2.83,2,lod,j,False)
            strip(31.98*-sign+6.07,-.21,u+1.864,.421,10.65,.49,washed)
            carved_cap(31.98*-sign+6.21,10.39,u+1.864,.671,2.67,lod)
    for sign in (-1,1):
        at(x,4.5,z,a+(0 if sign==1 else pi))
        for i in range(7):
            u=sign*(5.12+(i-3)*10.78)
            box(12.11,15.81,u,1.26,.41,10.78,washed)
            if i<6:
                v=u+sign*5.39
                opening(12.15,11.89,v,4.33,3.88,3,lod,i,False)
                if sign<0:
                    for s in [-1,1]:
                        opening(17.52,2.369,v+s*2.313,3.082,6.437,3,lod,i*2+s+3)
                        strip(17.46,.13,v+s*2.313+1.96,.403,10.03,.681,washed)
                    for y in (1.67,9.58):roll(17.49,y,v,10.78,.44,.681,light)
                if lod<2:
                    rod((12.35,16.11,v),(.16,28.01,v),.096,ridge,5)
            # Stepped supports rise above the outer chamber roof.
            d=17.43 if sign<0 else 12.08
            box(d+1.7,-4,u,3.83,13.73,1.64,stone)
            box(d+1.7,-4,u,4.13,3.553,1.933,drip)
            box(d+1.7,-.46,u,4.17,.329,1.957,washed)
            strip(d+3.59,-.079,u,.716,9.72,.184,washed)
            for y in (1.69,5.62,9.64):box(d+1.74,y,u,4.09,.371,1.87,washed)
            rod((d+2.99,9.61,u),(12.73,16.04,u),.926,stone,6,.62)
            rod((d+3.54,10.05,u),(12.81,16.82,u),.248,washed,6)
            box(12.44,9.99,u,1.27,7.03,1.63,stone)
            carved_cap(12.56,16.82,u,.814,3.37,lod)
    at(x,4.5,z,a-pi/2)
    # The paired flanking towers stand in front of the gable.
    taper(38.02,16.09,0,5.34,12.42,24.14,5.34,.21,stone)
    for s in (-1,1):
        rod((40.73,16.21,12.06*s),(40.73,28.51,0),.265,light,6)
        box(38.91,-4,10.67*s,8.89,25.91,7.59,stone)
        box(38.91,-4,10.67*s,9.43,3.83,8.13,drip)
        for h in (1.83,7.54,17.07,21.52):
            box(38.91,h,10.67*s,9.45,.42,8.21,washed)
        for j in (-1,1):
            u=10.67*s+j*2.99
            box(43.31,-.17,u,1.109,22.38,.946,washed)
            carved_cap(43.58,21.87,u,1.17,4.02,lod)
            opening(43.39,8.93,10.67*s+j*1.267,1.786,7.51,2,lod,3,False)
        for j in range(-2,3):
            box(43.29,21.91,10.67*s+j*1.397,.693,.84,.8,light)
        for h in (2.37,17.86):
            opening(43.37,h,10.67*s,2.91,3.16,2,lod,7,False)
    great_gate(40.71,11.56,-.79,5.24,8,lod)
    crest(40.76,23.29,lod)
    pin(40.31,27.39,0,.62,2.73,washed,8,.24)
    pin(40.31,30.12,0,.117,5.43,drip,6,.066)

def stephens(lod):
    # St Stephen's Porch and the hall behind it link the medieval hall
    # to the Central Lobby. Keep the turrets clear of the public pavement.
    x,z,a=-275.21,149.42,.152
    at(x,4.5,z,a)
    box(0,-3,0,60.69,24.24,12.12,stone)
    box(0,-3,0,61.05,2.59,12.64,drip)
    taper(0,21.24,0,60.66,6.82,12.46,60.66,.238,lead)
    box(0,28.05,0,60.66,.327,.432,ridge)
    for s in (-1,1):
        at(x,4.5,z,a+s*pi/2)
        for j in range(-4,5):
            if s==-1 and j<0:continue
            u=6.55*j
            opening(6.07,9.74,u,4.72,9.74,4,lod,j+8,False)
            opening(6.07,1.21,u,4.11,6.72,3,lod,j+5)
            for y in (8.58,20.84):roll(6.061,y,u,6.55,.48,.631,light)
            box(6.14,-.51,u+3.23,1.79,22.34,.991,washed)
            carved_cap(6.24,21.51,u+3.23,.94,5.05,lod)
            if lod<2:rod((6.29,21.27,u),(.11,28.16,u),.082,ridge,5)
    at(x,4.5,z,a+pi)
    taper(29.76,21.24,0,1.174,7.47,12.67,1.174,.153,stone)
    great_gate(30.39,8.48,-.37,5.39,6,lod)
    crest(30.41,22.43,lod)
    for s in [-1,1]:
        rod((30.43,21.24,s*6.33),(30.43,28.71,0),.211,light,6)
        u=6.33*s
        octagon(29,-3,u,2.6,26.84,stone)
        octagon(29,-3,u,2.86,2.76,drip)
        for h in (1.9,9.07,19.13,23.66):octagon(29,h,u,2.87,.473,washed)
        for j in (-1,1):
            strip(31.52,1,u+j*.904,.291,22.88,.49,washed)
            strip(30.23,.3,u+j*2.52,.38,23.12,.371,washed)
            pin(30.84,.13,u+j*1.83,.227,23.58,washed,6)
        for h in (4.14,11.21,19.96):
            opening(31.63,h,u,1.4,6.07 if h==11.21 else 2.97,2,lod,5,False)
        lantern(29,24.04,u,2.52,10.24,lod)
    carved_cap(30.23,27.41,0,1.36,5.63,lod)

def build(level):
    for index in range(len(wings)):wing(index,level)
    for z,w,h,d in [(39.4,14.4,32.8,2.06),(61.1,14.4,33.37,2.25),(149.3,17.45,34.26,2.14),
                     (257.2,14.4,31.3,1.88),(278.6,14.4,31.15,1.99)]:
        x=-192+13.06-(z-158)*.0983-w/2+d
        pavilion(x,z,w,h,level)
    pavilion(-247,192,10.71,36,level,True)
    pavilion(-236,76,10.31,33,level,True)
    victoria(level)
    central(level)
    hall(level)
    stephens(level)
    elizabeth_tower.build(level)

if __name__=='__main__':
    for level in range(3):
        build(level)
        export('westminster-'+str(level))
