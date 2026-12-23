"""Westminster Abbey. The nave points ESE, the main visitor entrance is
the north rose and the Lady Chapel terminates in three glazed facets.
Plan from OSM 728626184 and towers 31071099 and 31071101.
"""
from common import at,submit,pin,box,taper,rod,sin,cos,tau,pi,gold,export

lime='afa698'
pale='d6cec1'
grey='827b6d'
ochre='a69270'
sand='bead8c'
deep='534e48'
flint='686255'
soot='3a3838'
glass='383a39'
lead='58564e'
roof='626258'
bronze='4d392a'
X,Y,Z,A=-419,4.5,158,.069

def axis(x=0,z=0,a=0):
    at(X+x*cos(A)-z*sin(A),Y,Z+x*sin(A)+z*cos(A),A+a)

def panel(x,y,z,w,h,c):
    submit([(x+i*w/2,y+j*h,z) for i,j in [(-1,0),(-1,1),(1,1),(1,0)]],[(0,1,2,3)],c)

def fluting(outer,inner,z,c,depth=0):
    # A mitred fillet with an optional projecting edge return. Both the
    # curves and their stone liners use identical subdivisions.
    count=len(outer)
    pts=[(x,y,z) for x,y in outer+inner]
    faces=[(k,k+1,k+count+1,k+count) for k in range(count-1)]
    if depth:
        pts.extend((x,y,z+depth) for x,y in outer)
        faces.extend((k,k+count*2,k+count*2+1,k+1) for k in range(count-1))
    submit(pts,faces,c)

def fan(x,y,z,outline,c):
    pts=[(x,y,z)]+[(u,v,z) for u,v in outline]
    submit(pts,[(0,k,k+1) for k in range(1,len(pts)-1)],c)

def circle(x,y,r,n,petals=0):
    def pt(a):
        d=r*(.798+.202*cos(a*petals))
        return (x+d*sin(a),y+d*cos(a))
    return [pt(tau*i/n) for i in range(n+1)]

def foil(x,y,z,r,c=lime,n=4):
    # Leaded cusps within a cinquefoil or quatrefoil stone surround.
    fluting(circle(x,y,r,16),circle(x,y,r*.862,16),z,c)
    fluting(circle(x,y,r*.871,n*5,n),circle(x,y,r*.683,n*5,n),z-.036,sand)

def arch(x,y,r,h,steps=5):
    # Two equal circular arcs meet at a pointed crown.
    def q(j,side):
        t=pi/3*j/steps
        return (x+side*r*(2*cos(t)-1),y+h*sin(t)*1.15470054)
    return [q(j,-1) for j in range(steps+1)]+[q(j,1) for j in reversed(range(steps))]

def lancet(x,y,z,w,h,n=2,colour=glass):
    r=w/2
    crown=min(w*.71,h*.486)
    spring=y+h-crown
    # Dark reveal and a moulded archivolt, surrounding individual lights.
    curve=arch(x,spring,r,crown)
    panel(x,y,z-.024,w,spring-y+.012,colour)
    fan(x,spring-.024,z-.033,curve,colour)
    fluting(arch(x,spring,r+.119,crown+.152),arch(x,spring,r-.16,crown-.19),z-.116,deep,.12)
    fluting(curve,arch(x,spring,r-.142,crown-.162),z-.277,pale,.177)
    for s in [-1,1]:
        box(x+s*(r-.03),y,z-.115,.195,spring-y,.31,pale)
    box(x,y-.093,z-.091,w+.319,.224,.429,grey)
    box(x,y+.04,z-.213,w+.215,.088,.259,pale)
    pitch=(w-.29)/n
    for j in range(n):
        u=x+pitch*(j-(n-1)/2)
        arc=min(pitch*.474,crown*.45)
        fluting(arch(u,spring,pitch*.5,arc,4),arch(u,spring,pitch*.413,arc*.784,4),z-.162,sand)
        if j:box(u-pitch/2,y,z-.122,.148,spring-y+.072,.31,lime)
    foil(x,spring+crown*.55,z-.182,crown*.323,pale)
    if n>=3:
        for s in (-1,1):
            foil(x+s*w*.281,spring+crown*.309,z-.172,crown*.163,lime)
    for j in range(1,max(2,round((spring-y)/1.23))):
        panel(x,y+j*(spring-y)/max(2,round((spring-y)/1.23)),z-.106,w-.188,.056,grey)
    for j in range(n):
        panel(x+pitch*(j-(n-1)/2),y+.125,z-.071,.042,spring-y-.075,grey)
    if h>=8:
        box(x,y+.587*(spring-y),z-.151,w-.15,.193,.251,lime)
        for s in [-1,1]:
            box(x+s*(r+.126),y-.091,z-.088,.122,spring-y+.184,.249,grey)

def blind(x,y,z,w,h):
    spring=y+h*.38
    curve=arch(x,spring,w*.5,h*.62)
    panel(x,y,z-.031,w,h*.38+.009,soot)
    fan(x,spring-.04,z-.043,curve,soot)
    fluting(curve,arch(x,spring,w*.461,h*.579),z-.196,sand,.188)
    for j in [-1,1]:
        box(x+j*w*.49,y,z-.099,.172,h*.38,.225,lime)
        foil(x+j*w*.206,y+h*.275,z-.144,w*.196)
    foil(x,y+h*.602,z-.148,w*.199)

def spike(x,y,z,h=4,w=.5):
    box(x,y,z,w*1.6,h*.35,w*1.6,lime)
    box(x,y+h*.32,z,w*1.94,h*.08,w*1.94,grey)
    pin(x,y+.4*h,z,w,.57*h,pale,6,.049)
    pin(x,y+.94*h,z,.11,.06*h,grey,6,.07)

def statue(x,y,z,h,j):
    # Carved robes, folded arms, head and projecting plinth.
    box(x,y,z,.34*h,h*.113,.34*h,sand)
    pin(x,y+.11*h,z,.173*h,.499*h,pale,7,.109*h)
    pin(x,y+.598*h,z,.106*h,.202*h,lime,7,.157*h)
    pin(x,y+.798*h,z,.074*h,.131*h,pale,8,.085*h)
    pin(x,y+.929*h,z,.085*h,.071*h,pale,8,.044*h)
    s=1 if j%2 else -1
    rod((x+.125*h*s,y+.729*h,z-.057*h),(x+.131*h*s,y+.524*h,z-.082*h),.05*h,pale,5)
    rod((x+.131*h*s,y+.524*h,z-.082*h),(x-.082*h*s,y+.704*h,z-.168*h),.049*h,pale,5)
    rod((x-.102*h*s,y+.785*h,z-.056*h),(x-.132*h*s,y+.371*h,z-.146*h),.064*h,lime,5)

def gate(x,y,z,w,h):
    # Smaller oak doors recessed in a tall portal. Above the lintel,
    # rows of relief figures sit in tiers beneath the pointed orders.
    spring=y+h-.647*w
    curve=arch(x,spring,w*.5,w*.647)
    panel(x,y,z-.045,w,spring-y,grey)
    fan(x,spring-.1,z-.06,curve,grey)
    for j,c in enumerate([deep,pale,grey,lime]):
        r=w*(.58-j*.042)
        f=z-.147-j*.11
        fluting(arch(x,spring,r,r*1.294,8),arch(x,spring,r-.154,r*1.294-.136,8),f,c,.18)
        for s in [-1,1]:
            pin(x+s*r,y,f,.118,spring-y,c,7)
            pin(x+s*r,spring-.161,f,.162,.193,grey,7)
    lintel=min(spring,y+4.41 if h>12 else y+3.87)
    door=lintel-y
    width=min(.65*w,4.12)
    box(x,y,z-.115,width+.34,door,.15,soot)
    for s in [-1,1]:
        u=x+width*.25*s
        box(u,y,z-.201,.486*width,door,.17,'745137')
        for j in range(7):
            panel(u+width*.067*(j-3),y,z-.316,.028,door,soot)
        for k in [.15,.54,.871]:
            box(u,y+k*door,z-.341,width*.415,.126,.092,soot)
            for j in (-1,1):
                v=u+j*width*.178
                rod((v,y+k*door+.059,z-.37),(v,y+k*door+.059,z-.416),.043,bronze,5)
        rod((x+s*.24,y+1.58,z-.3),(x+s*.24,y+1.58,z-.438),.091,gold,6)
        pin(x+s*(width*.5+.23),y,z-.31,.162,door,lime,7)
    if spring>lintel+.5:
        box(x,lintel,z-.315,w*.882,.28,.567,pale)
        rows=3 if h>12 else 2
        tier=(spring-lintel-.28)/rows
        for k in range(rows):
            v=lintel+.28+k*tier
            box(x,v,z-.18,w*.832,tier,.19,sand)
            for j in range(-3,4):
                u=x+w*.11*j
                panel(u,v+.131,z-.299,w*.097,tier-.296,grey)
                statue(u,v+.131,z-.413,tier-.227,j+k)
            box(x,v+tier-.14,z-.331,w*.847,.136,.44,lime)
    box(x,spring,z-.28,w*.864,.162,.474,lime)
    for j in range(-2,3):
        statue(x+j*w*.126,spring+.147,z-.28,w*(.205-.027*abs(j)),j)
    foil(x,spring+.354*w,z-.269,w*.143,pale,4)
    statue(x,spring+.274*w,z-.318,w*.16,1)
    for k in range(3):
        box(x,y-.31+.224*k,z-.837,w*1.04,.235,1.964-.66*k,grey if k<2 else lime)

def tower(z):
    axis()
    box(-72.7,-1,z,10.72,55,10.7,'c3bdb2')
    for y in [3,18.2,32.4,38.5,50.4,53.4]:
        box(-72.7,y,z,11.44,.45,11.44,pale)
        box(-72.7,y-.32,z,11.02,.32,11.02,grey)
    for u in (-5,5):
        for v in (-5,5):
            box(-72.7+u,0,z+v,1.4,54,1.4,pale)
            spike(-72.7+u,54,z+v,8,1.01)
            for k in range(3):
                pin(-72.7+u,58+k*.94,z+v,.93-.176*k,.181,grey,7)
    for i in range(4):
        axis(-72.7,z,i*pi/2)
        for s in (-1,1):
            box(3.72*s,3,-5.55,.64,50,.81,pale)
            box(3.72*s,3,-5.937,.297,47,.086,lime)
            spike(s*3.72,53,-5.5,3,.46)
            lancet(1.64*s,39,-5.375,2.75,10)
            for j in range(8):box(1.64*s,39.6+j*.898,-5.73,2.32,.117,.08,grey)
            if i!=1:
                for y in [3.17,17.84,32.22,37.96,49.76]:
                    box(s*3.72,y,-5.65,.85,.391,.985,lime)
                    box(s*3.72,y+.39,-5.65,.911,.172,1.11,pale)
                for y in (3.83,18.77,32.89):
                    spike(s*3.72,y,-5.973,3.29,.423)
        if i!=1:
            lancet(0,5,-5.389,6.1,12,4)
            lancet(0,19,-5.389,6.1,12.62,4)
        for j in range(-4,5):
            box(j*.81,51.04,-5.44,.32,2.32,.31,pale)
            if i!=1:
                panel(j*.81,51.11,-5.627,.152,1.73,grey)
                foil(j*.81,53.03,-5.632,.29,pale)
        spike(0,53,-5.5,3,.4)
        if z<0 and i==0:
            for r,d,c in [(2.817,.109,grey),(2.635,.235,gold),(2.463,.265,glass)]:
                rod((0,35.61,-5.38-d),(0,35.61,-5.32-d),r,c,36)
            for j in range(12):
                a=j*pi/6
                rod((2.08*cos(a),35.61+2.08*sin(a),-5.71),(2.41*cos(a),35.61+2.41*sin(a),-5.71),.068,gold,5)
            for a in [-2.828,-1.103]:
                rod((0,35.61,-5.723),(1.85*cos(a),35.61+1.85*sin(a),-5.723),.079,gold,6)
        else:
            for j in range(-1,2):
                lancet(j*2,33.56,-5.374,1.75,4.24,2,'877f73')

def rose(s):
    axis(4,s*32.32,0 if s<0 else pi)
    box(0,-1,0,25,32,3,lime)
    taper(0,31,0,25,11,3,.22,3,grey)
    taper(0,31,-1.65,23,10,.36,.22,.36,lime)
    for i in [-1,0,1]:
        u=i*7
        if s<0 or not i:
            gate(u,0,-1.522,5.55,11.15 if i else 12.4)
        else:
            lancet(u,1.97,-1.544,5.17,10.34,3)
        for j in range(5):
            x=u+(j-2)*1.136
            panel(x,12.8,-1.621,.954,2.24,grey)
            statue(x,12.89,-1.896,1.884,j)
            pin(x-.533,12.84,-1.912,.081,2.112,sand,6)
            taper(x,14.6,-1.964,1.102,.369,.875,.616,.39,pale)
    for y,c,d,h in [(12.51,deep,.71,.31),(12.76,pale,.92,.212),(14.85,grey,.81,.231),(15.12,pale,1.01,.235),
                      (30.99,grey,.61,.23),(31.22,pale,.67,.2)]:
        box(0,y,-1.684,22.47,h,d,c)
    for i in [-1,1]:
        spike(i*11.6,29,-1.83,10,1.18)
        box(i*11.6,-1,-1.92,2.13,30,2,pale)
        box(i*11.6,.42,-2.903,.806,27.92,.277,lime)
        for y in (3.53,9.52,15.38,23.67):
            spike(i*11.6,y,-3.086,3.23,.393)
        rod((0,42,-1.81),(i*12.3,31,-1.81),.34,pale)
        for v in [3,9.14,15,23.29,28.7]:
            box(i*11.6,v,-1.96,2.29,.33,2.29,grey)
        for v in [15.77,23.47]:
            lancet(i*9.14,v,-1.522,2.02,6.84,2,'615e5a')
        for v in [0,1]:
            lancet(i*(2.01+v*3.25),32.12,-1.85,2.449,6.26-v*2.94,2,'625c57')
    pin(0,41.95,-1.89,.181,2.63,pale)
    rod((-.904,43.46,-1.89),(.904,43.46,-1.89),.141,pale)
    for r,z,c in [(7.6,-2.034,pale),(7.22,-2.249,deep),(6.88,-2.461,'42464b')]:
        rod((0,23.3,z),(0,23.3,z+.593),r,c,48)
    for j in range(16):
        a=j*pi/8
        rod((0,23.3,-2.531),(6.96*cos(a),23.3+6.96*sin(a),-2.531),.128,pale,6)
        x,y=5.55*cos(a+pi/16),23.3+5.55*sin(a+pi/16)
        foil(x,y,-2.549,1.041,pale)
        rod((x,y,-2.565),(x,y,-2.468),.412,glass if j%3 else '654942',10)
        foil(3.84*cos(a+pi/16),23.3+3.84*sin(a+pi/16),-2.531,.53,lime)
        pin(7.36*cos(a),23.19+7.36*sin(a),-2.077,.179,.253,lime,6,.115)
    for r in [1.79,3.281,4.461]:
        fluting(circle(0,23.3,r,48),circle(0,23.3,r-.194,48),-2.567,pale)
    foil(0,23.3,-2.658,1.658,pale,6)
    rod((0,23.3,-2.707),(0,23.3,-2.422),.441,sand,12)

def string_courses(width,z):
    for y,h,d,c in [(0,.586,.4,grey),(.58,.16,.51,pale),(2.57,.18,.29,grey),(2.761,.18,.33,sand),
                    (12.19,.36,.47,grey),(12.54,.38,.63,lime),(19.16,.24,.48,flint),(19.41,.66,.62,pale)]:
        box(0,y,z,width,h,d*2,c)

def pier(x,z,h,step):
    # Sloping offsets and darker copings sit on the line of every floor.
    mat=[lime,'c0b39c',sand,'b9ae95'][step%4]
    box(x,-.94,z+.131,1.032,h+1.039,2.983,mat)
    box(x,0,z-1.336,.536,h-.643,.169,pale)
    for y in [1,6.4,12.36,18.82,h-.194]:
        box(x,y-.212,z,1.121,.194,2.92,grey)
        taper(x,y,z,1.14,.314,2.913,.94,2.619,pale)
    for k in range(8):
        t=1.68+((k*43+step*29)%47)*.334
        panel(x,t,z-1.429,.477,.42,sand if k%2 else lime)
    spike(x,h,z-.744,5.07,.62)

def aisle(direction,start,end,count):
    a=0 if direction<0 else pi
    mid=(start+end)/2
    width=end-start
    axis(mid,0,a)
    string_courses(width,-15)
    box(0,20.16,-11.37,width,.996,7.28,lead)
    box(0,30.94,-7.53,width,.47,.768,grey)
    box(0,31.39,-7.54,width,.49,.9,pale)
    step=width/count
    for j in range(count):
        x=(j+.5)*step-width*.5
        w=step-1.436
        panel(x,2.96,-15.012,step-.694,16.11,sand if j%3 else ochre)
        lancet(x,3.29,-15.036,w,8.41,3)
        blind(x,13.55,-15.046,w*.94,5.04)
        lancet(x,22.23,-7.528,w,8.23,2)
        for v in [-1,1]:
            u=x+v*step*.431
            panel(u,3.24,-15.041,.124,15.573,grey)
            box(u,21.41,-7.569,.271,9.63,.51,sand)
        for v in [-1,0,1]:
            box(x+v*step*.329,31.79,-7.55,.88,.589,.685,lime)
        if j==0:continue
        u=x-step*.5
        pier(u,-15.32,20.43,j)
        # A web and rounded upper and lower rolls on each flying buttress.
        for y in [16.65,20.19]:
            outer=(u,y,-16.035)
            inner=(u,y+8.752,-7.474)
            rod(outer,inner,.43,lime,6)
            rod((u,y+.276,-16.21),(u,y+9.21,-7.5),.186,grey,5)
            rod((u,y+.534,-16.21),(u,y+9.48,-7.5),.139,pale,5)
        box(u,21,-7.547,.69,10.762,.921,pale)
        spike(u,31,-7.45,4,.51)
        rod((u,32,-7.875),(u,40,-.148),.063,grey,5)

def transept():
    for s in [-1,1]:
        for sign in [-1,1]:
            axis(4+10.5*s,23*sign,s*pi/2)
            string_courses(16,0)
            for y in [20.48,30.23,30.99]:
                box(0,y,-.068,16,.29,.627,grey if y<30.95 else pale)
            for j in [-1,0,1]:
                x=j*5.3333
                panel(x,2.993,-.022,4.737,16.11,sand if j!=0 else ochre)
                lancet(x,3.28,-.041,3.94,8.28,2)
                blind(x,13.5,-.044,4.05,4.975)
                lancet(x,21.417,-.018,3.86,8.216,2)
            for j in [-1,1]:
                x=j*8/3
                pier(x,-.331,20.61,2+j)
                box(x,20,-.125,.813,11.21,.976,lime)
                spike(x,30.97,-.144,4.713,.46)
                rod((x,31,-.014),(x,41.99,10.282),.068,grey,5)
            axis(4+10.5*s,11.25*sign,s*pi/2)
            lancet(0,22.15,-.03,4.193,7.383,2)
            box(0,30.46,-.052,7.5,.519,.429,pale)
            axis(4+12.5*s,32.32*sign,s*pi/2)
            box(0,0,-.19,2.94,31,.47,sand)
            for y in [3,12.5,19.41,25.48,30.62]:
                box(0,y,-.193,3.047,.468,.594,pale)
            for y in [4.14,13.01,20.27]:
                lancet(0,y,-.471,1.91,6.06 if y<20 else 9.34,2,'796f5d')
        rose(s)

def chapel_bay(x,w):
    # Tall divided lights and a second tracery screen in the battlements.
    lancet(x,3.66,-.042,w-1.34,15.53,4 if w>7 else 3)
    for y in [.16,2.967,10.931,19.6,21.448,22.71,23.861]:
        box(x,y,-.051,w,.305,.661,grey if y in [2.967,21.448] else lime)
    for j in range(5):
        u=x+(j-2)*w/5
        panel(u,20.19,-.109,w*.152,1.054,flint)
        box(u,22.91,-.097,w*.056,1.052,.421,pale)
        foil(u,20.737,-.138,.497,lime)
        panel(u,.743,-.126,w*.16,1.88,grey)
        panel(u,.936,-.141,w*.109,1.56,lime)
        if j%2:box(u,24.116,-.103,w*.174,.683,.443,lime)
    for sign in [-1,1]:
        u=x+sign*(w*.5-.473)
        box(u,.241,-.16,.297,22.96,.478,pale)
        for h in [2.6,10.2,19.26]:
            box(u,h,-.25,.472,.413,.608,grey)

def chapel():
    # Truncate the square end of the choir and return the ribs around
    # an octagonal apse. Its top is hipped back to the main ridge.
    x,z=67,10.5
    a=z*(2**.5-1)
    axis()
    box(55.5,-1,0,23,24,z*2,lime)
    taper(55.5,23,0,23,5.54,z*2,23,.05,lead)
    pts=[(x,-1,-z),(x+a,-1,-z),(x+z,-1,-a),(x+z,-1,a),(x+a,-1,z),(x,-1,z)]
    nodes=pts+[(u,23,v) for u,_,v in pts]+[(x,28.54,0)]
    submit(nodes,[(j,j+6,j+7,j+1) for j in range(5)],lime)
    submit(nodes,[(j+6,12,j+7) for j in range(5)],lead)
    for u,_,v in pts[1:-1]:
        rod((u,23,v),(x,28.54,0),.132,grey,6)
    for angle in [pi/4,pi/2,3*pi/4]:
        axis(x+z*sin(angle),-z*cos(angle),angle)
        chapel_bay(0,2*a)
    for s in [-1,1]:
        step=(x+a-44)/5
        for j in range(5):
            u=44+(j+.5)*step
            axis(u,z*s,0 if s<0 else pi)
            chapel_bay(0,step)
        axis()
        for u in [44+j*step for j in range(6)]:
            pts.append((u,-1,z*s))
            if u<x:rod((u,23,z*s),(u,28.54,0),.087,grey,5)
    axis()
    for u,_,v in pts[2:4]+pts[6:]:
        pin(u,-1,v,1.135,25.33,lime,8,.79)
        for h in [0,3.08,10.67,19.58,23.04,24.23]:
            pin(u,h,v,1.24-.0092*h,.364,grey,8)
            pin(u,h+.341,v,1.27-.0092*h,.22,pale,8)
        spike(u,24.37,v,6.697,.837)
        for j in range(4):
            dx,dz=.65*cos(j*pi/2),.65*sin(j*pi/2)
            pin(u+dx,3.47,v+dz,.319,19.449,pale,6,.212)
    # East face of the higher sanctuary, behind the chapel roof.
    axis(44,0,pi/2)
    for s in [-1,1]:
        for i in [0,1]:
            lancet(s*12.77,2.77+i*9.398,-.06,3.307,8.423,2)
        box(s*14.75,-1,-.026,.975,22.014,1.16,pale)
        spike(s*14.75,21,-.079,4.31,.55)
        for j in [1,3]:
            lancet(s*j*1.79,27.9,-.047,3.026,3.936)
    taper(0,32,0,15,8,.44,.124,.441,lime)
    foil(0,35.23,-.242,2.094,pale,6)

def west():
    axis(-78,0,-pi/2)
    gate(0,0,-.09,7.087,8.341)
    box(0,8.25,-.176,10.531,3.971,.64,lime)
    for j in range(10):
        x=(j-4.5)*.989
        panel(x,8.74,-.535,.891,2.214,deep)
        statue(x,8.855,-.85,1.994,j)
        taper(x,10.914,-.89,.972,.884,.89,.243,.311,pale)
        for dx in (-.32,0,.32):
            pin(x+dx,10.747,-1.141,.131,.469,sand,6,.047)
            pin(x+dx,8.482,-1.018,.161,.254,sand,7,.121)
        pin(x-.458,8.69,-.761,.086,2.516,lime,6)
    for y in [8.2,11.22,11.91]:
        box(0,y,-.616,10.524,.178,1.187,pale)
    lancet(0,12.36,-.088,9.9,18.294,6)
    box(0,31,-.066,11.25,.973,.993,pale)
    taper(0,31.972,-.039,15.753,8.081,.494,.232,.498,lime)
    for s in [-1,1]:
        rod((s*7.596,32,-.374),(0,40.1,-.374),.249,pale,6)
    foil(0,35.075,-.374,1.854,grey,6)
    pin(0,39.95,-.09,.147,2.324,pale)
    rod((-.711,41.45,-.09),(.711,41.45,-.09),.104,pale,5)

def build():
    axis()
    box(-17,-2,0,122,23,30,ochre)
    box(-17,19,0,122,13,15,lime)
    taper(-17,32,0,122,8,15.7,122,.24,roof)
    box(-17,40,0,122,.221,.312,grey)
    box(4,-1,0,21,32,62,lime)
    taper(4,31,0,21,11,62,.33,62,roof)
    box(4,41.974,0,.495,.234,64,grey)
    for s in [-1,1]:
        aisle(s,-67.25,-6.5,10)
        aisle(s,14.5,44,5)
        tower(10.5*s)
    transept()
    chapel()
    west()
    export('abbey')
