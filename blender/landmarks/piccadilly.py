"""The Circus. Original theatre, concert and shop artwork on surveyed frontages."""
from squarekit import *

lights=307323618
pavilion=738490816
criterion=298346918
clothiers=307323566
quadrant=579321048
arcade=307323582
hotel=580812000
navy='!111c44'
indigo='!1956b8'
coral='!e51f3e'
peach='!ff8926'
ice='!24b4bc'
cream='!fff1d8'
moss='5e8f7b'
crest='79532f'
pearl='dfd9ce'
marble='cebfab'
gunmetal='323338'
ruby='853432'

# Circular fillet tangent to the two long faces of OSM 307323618. Distances
# along the unfolded wall are in metres, to place signs clear of joints.
radius=11.58
west=23.9
east=west+(1.948-.399)*radius
end=east+15.94


def screen(s,y,z):
    u=max(west,min(east,s))
    a=1.948-(u-west)/radius
    return (-949.22+(radius+z)*cos(a)+(s-u)*sin(a),y,
            -1045.23+(radius+z)*sin(a)-(s-u)*cos(a))


def patch(l,r,y,h,c,z=0):
    # Keep the tangent wings planar. Only the arc needs subdivision.
    marks=[l]+[west+(east-west)*i/32 for i in range(33) if l<west+(east-west)*i/32<r]+[r]
    pts=[screen(s,t,z) for s in marks for t in (y,y+h)]
    submit(pts,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(marks)-1)],c)


def graphic(x,y,z,pts,c):
    points=[screen(x+a,y+b,z) for a,b in pts]
    # Permit either winding in a flat illustration.
    direction=sum(a*d-b*t for (a,b),(t,d) in zip(pts,pts[1:]+pts[:1]))
    indices=range(len(pts))
    submit(points,[tuple(indices if direction>0 else reversed(indices))],c)


def disc(x,y,z,r,c,ry=None):
    n=32 if r>.21 else 5
    graphic(x,y,z,[(r*cos(tau*i/n),(ry or r)*sin(tau*i/n)) for i in range(n)],c)


def text(title,x,y,z,w,h,col,slant=0):
    sign(title,x,y,z,w,h,col,screen,slant)


def streak(l,r,y0,y1,h,c,z,freq):
    n=1+round((r-l)*2)
    pts=[]
    for i in range(n+1):
        t=i/n
        y=y0+t*(y1-y0)+1.33*sin(freq*t)
        for dy in [0,h*sin(pi*t)**.7]:
            pts.append(screen(l+t*(r-l),y+dy,z))
    submit(pts,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],c)


def screens():
    # The returned frame follows the entire wrap, overhanging the shops.
    at(0,sites[lights][0],0)
    for y,h in [(6.12,.34),(20.34,.38)]:
        for j in range(90):
            l,r=end*j/90,end*(j+1)/90
            pts=[screen(t,v,d) for t in (l,r) for d in (-1.31,.93) for v in (y,y+h)]
            submit(pts,[(2,6,7,3),(0,4,6,2),(1,3,7,5)],gunmetal)
    for s in [0,end]:
        pts=[screen(s,y,z) for y in (6.14,20.64) for z in (-1.36,.89)]
        submit(pts,[(0,1,3,2),(0,2,3,1)],gunmetal)
    patch(0,end,6.42,13.96,navy,.39)
    # An original night theatre campaign. A ringed planet over a city.
    disc(7.89,15.23,.5,3.84,indigo)
    disc(8.94,15.35,.554,2.87,ice)
    disc(9.61,15.66,.6,2.51,navy)
    for i in range(34):
        a=1.05+(i*3.82)%13.76
        b=12.13+(i*2.331)%7.54
        if (a-8.2)**2+(b-15.31)**2>8:
            disc(a,b,.66,.047+.029*sin(i*7),cream)
    for i in range(19):
        a=i*.79+.47
        h=.56+((i*3.14)%1.93)
        patch(a-.39,a+.39,6.46,h,indigo,.62)
        for k in range(int(h*2)):
            patch(a-.14,a+.12,6.67+k*.47,.15,ice,.66)
    streak(.61,15.55,11.69,18.49,.36,cream,.72,1.29)
    text('ORBITAL',7.99,11.35,.77,13.32,2.11,cream,.125)
    text('T H E   M U S I C A L',7.99,9.63,.79,8.86,.62,cream)
    text('AT THE CRITERION',7.99,7.58,.79,6.69,.46,cream)
    # The top ribbon spans the curve. A hand-constructed citrus can and
    # individual slices keep the artwork sharp at any viewing distance.
    patch(15.77,end,12.42,7.91,coral,.445)
    streak(16.19,56.93,13.93,14.01,2.31,peach,.481,7.14)
    streak(16.49,57.65,18.42,15.93,.48,peach,.506,7.11)
    for x,y,r in ((19.08,16.11,2.43),(23.58,17.99,1.23),(51.73,16.53,2.43),(55.37,14.43,1.34)):
        disc(x,y,.63,r,peach)
        disc(x,y,.68,r*.92,cream)
        for i in range(9):
            a=i*tau/9
            graphic(x,y,.715,[(q*r*cos(a+j),q*r*sin(a+j)) for q,j in
                    ((.12,.29),(.82,.028),(.85,.34),(.82,.65))],peach)
    def can(pts,col,z):
        graphic(21.08,16.34,z,[(a-.22*b,.22*a+b) for a,b in pts],col)
    can([(-1.07,-2.95),(1.11,-2.95),(1.38,-2.57),(1.38,2.38),
         (1.15,2.84),(-1.19,2.87),(-1.44,2.41),(-1.44,-2.43)],coral,.784)
    for v in [-2.96,2.85]:
        can([(-1.22,v-.12),(1.23,v-.12),(1.23,v+.12),(-1.22,v+.12)],cream,.814)
    can([(-1.41,-2.34),(-1.21,-2.64),(-1.15,2.48),(-1.34,2.22)],peach,.811)
    can([(-.88,.49),(.77,1.54),(.88,.68),(-.14,.08),(.89,-.37),(-.87,-1.41),
         (-.79,-.66),(-.21,-.41),(-.91,-.08)],cream,.847)
    text('SUNRILL',35.48,17.26,.815,18.35,3.44,cream,.15)
    text('B L O O D   O R A N G E',35.51,14.35,.802,11.24,.81,cream)
    for j in range(5):
        x=46.56+j*.45
        graphic(x,17.04,.684,[(0,0),(.87,.89),(1.67,1.04)],cream)
    can([(.98,-2.39),(1.25,-2.59),(1.27,2.42),(1.06,2.59)],peach,.818)
    can([(-.783,1.86),(.73,1.86),(.73,1.971),(-.783,1.971)],cream,.827)
    can([(-.632,-2.06),(.621,-2.06),(.621,-1.91),(-.632,-1.91)],cream,.827)
    # Low panoramic advertising: a pair of opposing mountain ranges.
    patch(15.77,37.15,6.43,5.93,indigo,.451)
    for i in range(7):
        graphic(19.82+i*.411,9.62,.652,[(0,-2.51),(.32,-.15),(-1.92,1.51),
          (-1.55,1.81),(.76,.04),(.26,-2.47)],ice if i<4 else cream)
    text('VOLTROOM',29.24,9.93,.831,12.53,1.62,cream,.161)
    text('S O U N D   S Y S T E M S',29.24,8.13,.823,9.19,.56,cream)
    patch(37.25,end,6.43,5.93,ice,.459)
    disc(52.87,9.53,.631,2.11,peach)
    # Subdivide the range at short intervals. A single triangle chord
    # disappears behind the curved panel near the west end of this graphic.
    for i,h in enumerate([1.94,2.61,2.42,3.36,2.41]):
        x=37.35+i*3.84
        w=min(5.11,end-x-.19)
        pts=[]
        for k in range(12):
            t=k/11
            ridge=h*min(2.5*t,(1-t)/.6)
            pts.extend([screen(x+t*w,y,.693+.019*i) for y in (6.48,6.54+ridge)])
        submit(pts,[(2*j,2*j+2,2*j+3,2*j+1) for j in range(11)],indigo)
    text('F A T H O M',45.79,10.44,.821,13.22,1.51,navy)
    for y in (6.46,20.28):patch(0,end,y,.07,graphite,.855)
    for y in (6.43,12.38,20.32):patch(15.73,end,y,.051,navy,.872)
    # Pixel modules on long shallow seams, kept below the type.
    for i in range(1,13):patch(.01,end,6.46+1.06*i,.019,navy,.562)
    for j in range(1,13):
        x=4.47*j
        patch(x,x+.014,6.45,13.84,navy,.563)


def display(x,y,w,theme):
    # Interior props sit behind the faceted cast door surrounds. Shirts, books,
    # prints, hanging lights and shelving are kept in the wall's material batch.
    for s in (-1,1):
        u=x+s*w*.302
        scale=w*.298
        variant=(theme+(1 if s>0 else 0))%4
        c=[ruby,marble,'416577','545276'][variant]
        panel(u,y-1.13,-.03,scale,1.46,'493c36')
        shelf(u,y+.283,-.43,scale,.071,.847,ashlar)
        panel(u,y+.151,.012,scale*.91,.032,glow)
        if variant==0:
            # Illustrated print with a crescent and two lines of type.
            panel(u,y+.421,-.451,scale*.79,1.427,quoin)
            panel(u,y+.47,-.426,scale*.691,1.302,navy)
            roundel(u,y+1.338,-.401,scale*.279,indigo,10)
            roundel(u+.051,y+1.382,-.381,scale*.189,ice if theme%3==1 else peach,9)
            panel(u,y+.776,-.371,scale*.55,.093,cream)
            panel(u,y+.616,-.371,scale*.36,.052,cream)
        elif variant==1:
            for j in range(3):
                b=y+.361+j*.464
                shelf(u,b,-.587,scale,.067,.633,weather)
                for k in range(3):
                    panel(u+(k-1)*scale*.249,b+.069,-.418,scale*.221,.29+.056*sin(4*k+j),
                          [quoin,ruby,copper,crest][(j+k)%4])
                    panel(u+(k-1)*scale*.249,b+.196,-.391,scale*.11,.056,marble)
        else:
            # A garment cut around a mannequin, with a brass support.
            width=min(.87,scale)
            panel(u,y+.361,-.391,.049,1.39,weather)
            panel(u,y+1.619,-.372,.129,.132,ashlar)
            panel(u,y+1.7,-.326,.154,.048,gold)
            # A folded waist, shoulder yoke and neck trim break up the colour.
            taper(u,y+.624,-.381,width*.74,.531,.261,width*.269,.179,c)
            taper(u,y+1.149,-.381,width*.269,.371,.179,width*.539,.237,c)
            panel(u,y+1.127,-.221,width*.327,.056,crest)
            panel(u,y+1.134,-.201,.065,.043,gold)
            for t in (-1,1):
                stripe(u+width*.24*t,y+1.47,-.314,u+width*.342*t,y+1.157,.103,c)
                stripe(u+width*.218*t,y+1.517,-.229,u,y+1.388,.049,quoin)
                stripe(u+width*.076*t,y+1.067,-.241,u+width*.174*t,y+.66,.026,lead)
            shelf(u,y+.392,-.279,scale*.726,.128,.272,pearl)
        panel(u,y+1.956,-.72,scale*.921,.053,cream)


def shop(x,y,z,w,h,theme=0,arch=False,title='',display_id=0):
    tone=[navy,'564537','483032','404854',ruby][theme%5]
    r=w/2
    lintel=y+h-(r if arch else 0)
    panel(x,y-1.42,z-.981,w+.23,lintel-y+1.46,'392d29')
    panel(x,y+.172,z-.949,w-.15,lintel-y-.38,['695646','88684e','65605c','825745'][display_id%4])
    shelf(x,lintel-.299,z-.392,w+.21,.319,.912,tone)
    if lintel<3.39:panel(x,lintel-.24,.041,w,3.69-lintel,ashlar)
    if lintel>3.49:
        panel(x,3.083,z+.054,w,lintel-3.057,glass)
        panel(x,3.053,z+.089,w,.075,gunmetal)
        panel(x,3.136,z+.082,w-.141,.043,glow)
        for s in (-1,1):panel(x+s*w*.326,3.076,z+.087,.045,lintel-3.079,weather)
    if arch:
        submit([(x+r*cos(i*pi/12),lintel+r*sin(i*pi/12),z+.062) for i in range(13)],
               [tuple(range(13))],tone)
        arc(x,lintel,z+.091,r,.114,weather,12)
        arc(x,lintel,z+.116,r+.114,.136,quoin,12)
        for s in [-1,1]:
            stripe(x,lintel,z+.116,x+s*r*.707,lintel+r*.707,.074,quoin)
        taper(x,lintel+r-.12,z+.152,.22,.391,.31,.32,.38,ivory)
        panel(x,lintel,z+.122,.06,r,quoin)
    panel(x,lintel-.479,z+.143,w-.063,.498,tone)
    if title:
        sign(title,x,lintel-.262,z+.189,w*.734,.277,cream)
    else:
        panel(x,lintel-.418,z+.178,w-.194,.048,glow)
    display(x,y,w,display_id)
    for i in (-1,1):
        # Glazed leaves of the entrance pair.
        u=x+i*w*.071
        panel(u,y-.43,-.178,w*.139,lintel-y-.072,glass)
        panel(u,y+.192,-.15,w*.112,lintel-y-.932,'423f40')
        panel(u,y+.421,-.112,w*.109,.052,weather)
        panel(u,y+1.899,-.108,w*.109,.051,weather)
        panel(u,y+1.022,-.115,.042,.373,gold)
        panel(x+i*w*.146,y-.327,z+.076,.095,lintel-y+.287,gunmetal)
        box(x+i*(w*.499+.12),y-1.17,z-.319,.331,lintel-y+1.21,.876,weather)
    panel(x,y-.4,z+.053,.066,lintel-y+.369,gunmetal)
    shelf(x,lintel-.071,z+.18,w+.079,.116,.243,gunmetal)


def sash_window(x,y,z,w,h,light,frame=quoin,back=False):
    # Sash muntins on one plane, deep splayed reveal at the sill.
    panel(x,y,z+.023,w+.183,h+.17,recess)
    panel(x,y+.09,z+.046,w,h-.09,light)
    tone=[('463e3c','705240'),('474d51','60564a'),('2d3847','3b4142'),('3a3c42','353c48')][int(abs(x+2*y))%4]
    if not back:
        panel(x,y+.127,z+.059,w-.083,(h-.22)*.516,tone[0])
        panel(x,y+h*.741,z+.061,w-.09,h*.24,tone[1])
    panel(x,y+.09,z+.074,.064,h-.092,frame)
    for dy in (.36,.69):
        panel(x,y+h*dy,z+.075,w,.067,frame)
    if back:
        panel(x,y-.074,z+.088,w+.37,.16,quoin)
    else:
        shelf(x,y-.074,z+.065,w+.37,.159,.357,quoin,True)
        panel(x,y+h+.161,z+.05,w+.363,.116,quoin)


def service(id,index,h,floors,ground=0):
    w=edge(id,index)
    if w<1.75:return
    moulding(0,h,0,w+.11)
    n=max(1,round(w/4.07))
    delta=(h-5.97)/floors
    box(0,4.85,.07,w,.32,.45,ashlar)
    panel(0,4.418,.043,w,.31,weather)
    for j in range(n):
        x=w*((j+.5)/n-.5)
        # Service doors and loading lights beneath the narrow back elevation.
        panel(x,ground-1.55,.04,2.46,5.53-ground,graphite)
        panel(x,ground-.46,.061,.092,4.21-ground,weather)
        panel(x,3.43,.073,2.44,.12,weather)
        if j%3==1:panel(x,3.71,.079,2.19,.115,glow)
        for k in range(floors):
            light='906d51' if (k*13+j*11)%7==3 else window
            sash_window(x,5.71+k*delta,0,1.58,delta*.701,light,ashlar,True)
        if j%3==2:
            box(x,h,-1.76,1.54,2.37,1.31,weather)
            box(x,h+2.22,-1.76,1.76,.33,1.62,quoin)


def parapet(x,y,z,w,n):
    box(x,y,z,w,.117,.39,ashlar)
    box(x,y+.801,z,w,.142,.47,quoin)
    for i in range(n+1):
        a=x+w*(i/n-.5)
        box(a,y+.102,z,.41,.781,.384,quoin)
        if i!=n:
            for j in range(1,6):
                u=a+w*j/(n*6)
                taperline((u,y+.12,z),(u,y+.816,z),.068,weather,4,.119)


def urn(x,y,z,r):
    profile(x,y,z,[(0,r*.72,weather),(.34*r,r*.43,quoin),(.74*r,r*.61,ashlar),
                   (1.29*r,r,ashlar),(1.93*r,r*.81,ivory),(2.11*r,r,ashlar),
                   (2.48*r,.43*r,quoin),(2.97*r,.242*r,quoin),(3.36*r,0,None)],6)


def lights_block():
    site(lights,19.93,ashlar,fronts=range(6,13))
    for i in range(6,13):
        w=edge(lights,i)
        n=max(1,round(w/3.82))
        for j in range(n):
            x=w*((j+.5)/n-.5)
            shop(x,-.14,0,w/n-.549,5.59,1+(i+j)%2,True,
                 {6:'A R C',8:'S I L K',10:'N O V A',12:'V E R V E'}.get(i,'') if j==n//2 else '',i+j)
            box(x-w/(2*n),-.86,.151,.426,6.96,.489,quoin)
            box(x-w/(2*n),3.79,.196,.59,.27,.641,ivory)
        box(0,5.83,.021,w+.31,.359,.63,marble)
        moulding(0,6.11,0,w+.23)
    screens()


def pavilion_side(i,n,front):
    w=edge(pavilion,i)
    d=w/n
    moulding(0,5.61,0,w+.14)
    moulding(0,16.09,0,w+.29)
    moulding(0,19.33,0,w+.34)
    box(0,11.41,.12,w,.24,.42,quoin)
    box(0,13.83,.15,w,.42,.48,ashlar)
    parapet(0,5.62,.53,w,n)
    for j in range(n):
        t=j-n//2
        x=t*d
        shop(x,-.37,0,d-.81,5.05,4,True,'TICKETS' if t==0 else '',j)
        if abs(t)<=1:
            bay(x,6.72,0,d-.91,7.13,glass,True,quoin)
            panel(x,7.03,.151,.12,5.76,ashlar)
            for k in range(4):panel(x,7.45+k*1.31,.162,d-.89,.093,quoin)
        else:
            bay(x,6.62,0,1.83,3.94,window,False,marble)
            box(x,10.57,.175,2.53,.217,.47,quoin)
            rod((x,12.438,.061),(x,12.438,.197),.816,weather,14)
            roundel(x,12.438,.22,.604,window,16)
            arc(x,12.438,.241,.626,.134,ivory,14,True)
            arc(x,12.04,.277,d*.398,.117,weather)
            arc(x,12.04,.292,d*.398+.122,.14,quoin)
            for s in (-1,1):
                box(x+s*d*.416,6.63,.15,.37,5.46,.44,quoin)
                box(x+s*d*.416,11.83,.19,.58,.38,.51,ivory)
            sash_window(x,14.425,.22,1.24,1.15,window,ashlar)
            panel(x,17.04,.021,d-.38,1.28,weather)
            panel(x,17.14,.049,d-.59,1.071,quoin)
        box(x-d*.5,-.92,.139,.55,5.92,.421,marble)
        box(x-d*.5,4.59,.141,.84,.31,.55,quoin)
    for s in (-1,1):
        for k in (1.53,2.04):
            corinthian(s*d*k,5.71,.682,.439,9.41)
        box(s*(w*.5-.313),5.71,.153,.917,10.17,.659,quoin)
        urn(s*(w*.5-1.181),19.32,-.36,.412)
    width=4.74*d
    box(0,15.08,.471,width,1.13,1.561,quoin)
    moulding(0,16.15,1.239,width+.2)
    gable(0,16.19,1.344,width,3.53,1.68)
    sign('LONDON',0,18.011,1.445,4.58,.51,ruby)
    sign('PAVILION',0,17.23,1.448,6.26,.62,ruby)
    for s in (-1,1):
        sign('P A V I L I O N',s*(w*.5+width*.5)*.5,16.46,.112,6.582,.36,ruby)
    # Slate mansard with oculi and iron terminals at the roofline.
    taper(0,19.23,-4.63,w,3.39,9.28,w-3.52,5.91,lead)
    box(0,22.59,-4.64,w-3.46,.27,5.97,graphite)
    for j in range(-n//2+1,n//2+1):
        if abs(j)<2:continue
        x=j*d
        rod((x,20.71,-1.39),(x,20.71,-.016),.884,graphite,12)
        roundel(x,20.71,.017,.608,glass)
        arc(x,20.71,.03,.599,.115,weather,12,True)
        panel(x,20.132,.049,.069,1.15,ashlar)
        for k in (-1,1):
            pin(x+k*.914,19.24,-.211,.119,.61,weather,6,.04)
    if front:
        for s in [-1,1]:
            pin(13.4*s,19.32,-.726,.052,5.26,ashlar)
            for k in range(4):
                y=23.29+.112*sin(k*1.99)
                box(13.4*s-.17-k*.36,y,-.736,.363,.963,.078,ruby)


def london_pavilion():
    site(pavilion,19.25,'d2c0a5',fronts=(1,6,11))
    for i in (0,2,3,4,5,7,8,9,10,12,13,14):
        w=edge(pavilion,i)
        for y in (5.6,16.08,19.28):
            moulding(0,y,0,w+.32)
        box(0,5.71,.088,min(.53,w*.57),9.81,.257,quoin)
        box(0,15.087,.14,w*.81,.501,.337,ivory)
        box(0,5.797,.13,w*.758,.269,.411,ashlar)
        for j in range(7):panel(0,.059+j*.731,.046,w,.05,weather)
    pavilion_side(11,11,True)
    pavilion_side(1,13,False)
    pavilion_side(6,13,False)
    edge(pavilion,11)
    taper(0,19.25,-14.31,25,3.12,15,16,12,lead)
    taper(0,19.22,-25.62,11,3.18,12,5,4.77,lead)


def copper_dome(x,y,z,r,h,col):
    profile(x,y,z,[(0,r,weather),(.39,r*1.031,quoin),(.61,r,marble),(1.47,r,ashlar),
        (1.62,r+.12,gunmetal),(1.82,r+.34,col),(1.96,r+.25,None)],24)
    rows=[(h*sin(i*pi/16),(r+.22)*cos(i*pi/16),col) for i in range(9)]
    profile(x,y+1.94,z,rows,32)
    for j in range(16):
        a=j*tau/16
        for k in range(8):
            def p(i):
                dy,v,_=rows[i]
                return x+v*cos(a),y+1.94+dy,z+v*sin(a)
            taperline(p(k),p(k+1),.044,graphite,4)
    box(x,y+h+1.85,z,1.18,.36,1.18,lead)
    taper(x,y+h+2.17,z,1.05,.61,1.05,.56,.56,col)
    pin(x,y+h+2.74,z,.314,.63,gold,10,.16)
    pebbles(x,y+h+3.43,z,.34,.42,.34,gold)


def marquee():
    # Projecting marquee and footlight bulbs above the double doors.
    x=0
    for y,r,h,c in [(4.21,4.66,.16,gunmetal),(4.35,4.71,.11,copper),(4.46,4.58,.68,navy),
                    (5.14,4.7,.1,gold),(5.24,4.76,.21,gunmetal)]:
        pin(x,y,-1.63,r,h,c,40)
    def curve(s,y,z):
        return x+(4.59+z)*sin(s/4.59),y,-1.63+(4.59+z)*cos(s/4.59)
    sign('C R I T E R I O N',-2.96,4.804,.131,3.89,.416,cream,curve)
    sign('T H E A T R E',2.86,4.804,.131,3.82,.416,cream,curve)
    for i in range(-19,20):
        px,py,pz=curve(i*.289,4.221,.09)
        pebbles(px,py,pz,.068,.081,.071,cream,6,4)
    rod((0,5.17,3),(0,5.17,3.21),.67,copper,12)
    arc(0,5.17,3.234,.545,.074,gold,16,True)
    pebbles(0,5.19,3.19,.271,.367,.206,weather,8,5)
    for s in [-1,1]:
        for i in range(3):
            taperline((.29*s,5.23,3.17),(s*(.68+i*.211),5.79-.23*i,3.09),.126,gold,5,.027)
    # Key art repeated from the LED wall across the circus.
    box(0,5.41,.388,6.04,6.83,.801,navy)
    roundel(0,9.82,.815,2.02,indigo,24)
    roundel(.37,10.15,.84,1.37,ice,24)
    roundel(.83,10.29,.867,1.19,navy,24)
    rod((-2.51,8.39,.883),(2.41,11.44,.883),.091,cream,6,.021)
    sign('ORBITAL',0,7.89,.943,5.69,1.09,cream,None,.147)
    sign('THE  MUSICAL',0,6.78,.945,4.32,.453,cream)
    for s in (-1,1):
        box(3.07*s,5.52,.73,.141,6.69,.18,gold)


def the_criterion():
    site(criterion,20.96,pearl,fronts=(0,))
    service(criterion,2,20.83,4,-.81)
    w=edge(criterion,0)
    for y in [5.69,12.55,17.88,20.88]:moulding(0,y,0,w+.37)
    d=w/5
    for j in [-2,-1,0,1,2]:
        x=j*d
        shop(x,1.03,0,d-.76,3.82,0,False,'TICKETS' if j==-2 else '',j*2)
        if j:
            bay(x,6.51,0,2.31,4.99,window,True,quoin)
            for s in [-1,1]:
                box(x+1.38*s,6.12,.13,.263,5.23,.43,quoin)
                urn(x+1.38*s,10.53,.441,.266)
            arc(x,10.31,.263,1.31,.219,ashlar)
            box(x,5.87,.32,3.37,.41,.79,marble)
            box(x,6.31,.372,3.49,.184,.87,ivory)
        bay(x,13.43,0,2.09,3.33,glass,False,quoin)
        gable(x,16.91,.34,2.44,.56,.49)
        sash_window(x,18.48,0,1.37,1.61,window)
        for k in range(4):
            panel(x-1.71,6.9+k,.063,.042,.91,weather)
    for s in (-1,1):
        box(s*(w*.5-.43),-.67,.149,.832,18.26,.43,quoin)
        corinthian(s*3.23,5.87,.371,.376,6.26)
    gable(0,12.31,.698,7.82,1.73,.75)
    marquee()
    mansard(0,20.9,-6.41,w-.13,12.89,4.14)
    parapet(0,20.88,-.13,w,5)
    for k in [-1,0,1]:
        x=k*5.3
        box(x,20.94,-.88,2.11,2.51,1.73,ashlar)
        bay(x,21.68,0,1.24,1.58,window,False,lead)
        gable(x,23.48,.17,2.34,.71,1.81)


def festoon(x,y,z,w):
    """Swags of Portland stone with a ribbon in the centre."""
    def drape(t):
        return x+w*(t-.5),y-.391*sin(pi*t),z
    for i in range(5):
        taperline(drape(i/5),drape((i+1)/5),.067+.047*sin((i+.5)*pi/5),quoin,5)
    for s in (-1,1):pebbles(x+w*.49*s,y,z,.116,.149,.121,ashlar,6,3)
    pebbles(x,y-.421,z,.173,.192,.16,quoin,6,4)


def attic():
    box(0,25.57,-.712,5.4,.61,1.471,marble)
    box(0,26.12,-.711,3.943,.539,1.439,quoin)
    for s in [-1,1]:
        taperline((s*.47,26.74,-.54),(s*1.452,26.84,-.55),.377,ashlar,7,.194)
        taperline((s*.217,26.64,-.15),(s*.251,27.694,-.521),.269,quoin,6,.201)
    taperline((0,27.39,-.56),(0,28.341,-.611),.266,quoin,8,.364)
    pebbles(0,28.671,-.511,.223,.279,.216,ashlar)
    pin(0,28.842,-.612,.261,.217,lead,8,.094)
    rod((.339,27.118,-.021),(.339,27.11,.148),.521,quoin,12)
    arc(.339,27.124,.18,.386,.068,weather,12,True)
    taperline((-.283,28.213,-.591),(-.933,28.05,-.482),.113,ashlar,6,.088)
    pin(-.866,26.827,-.472,.038,3.079,weather,5)
    pin(-.866,29.893,-.471,.117,.528,ashlar,5,.012)


def terrace(id,i,n,h,stories=3,shopname=None,round_top=False,grade=0):
    # Rusticated Portland street elevations. Taller central order flanked by
    # narrow quoin strips, sash windows, wrought rails and roof dormers.
    w=edge(id,i)
    d=w/n
    top=h-4.11
    sill=6.3 if id!=clothiers else 5.88
    first=sill+.93
    delta=(top-first-.37)/stories
    for y in (sill,top,h-.08):moulding(0,y,0,w+.13)
    for y in (sill+.31,top-.72,top+.21):
        box(0,y,.076,w,.175,.34,quoin)
    for j in range(n):
        x=(j+.5-n*.5)*d
        shop(x,grade,0,d-.78,sill-grade-.71,1+(j+i)%3,id!=clothiers,'',i+j)
        box(x-d*.5,grade-1.63,.123,.54,sill-grade+1.41,.374,ashlar)
        if id!=clothiers and j%2==0:
            bay(x,first,0,d*.57,delta*1.74,window,True,ivory)
            for s in [-1,1]:
                panel(x+s*.517,first+.121,.118,.056,delta*1.74-1.239,quoin)
            for k in range(4):
                panel(x,first+.59+1.23*k,.127,d*.57,.063,quoin)
            box(x,first-.31,.241,d*.797,.21,.689,quoin)
            box(x,first+.72,.579,d*.76,.061,.081,gunmetal)
            for k in range(-4,5):
                panel(x+d*.088*k,first-.11,.61,.053,.86,gunmetal)
            floor=2
        else:floor=0
        for k in range(floor,stories):
            y=first+k*delta
            sash_window(x,y,0,.494*d,delta*.687,window if (i+5*j+k*11)%13 else 'a58061')
            if k==0:
                box(x,y+delta*.731,.132,d*.675,.158,.508,quoin)
                if id!=clothiers:gable(x,y+delta*.781,.373,d*.721,.659,.51)
        if j%2==0:
            box(x-d*.469,sill+.386,.12,.419,top-sill-1.06,.296,marble)
            for k in range(stories*3):
                panel(x-d*.469,sill+.781+k*delta/3,.281,.484,.039,weather)
        if j!=n//2 or not round_top:
            sash_window(x,top+.68,0,d*.449,2.24,window)
            arc(x,top+2.07,.073,d*.422,.094,ashlar,8)
        if (id==hotel and i==3) or (id==quadrant and i==5):
            for u in [-1,1]:festoon(x+d*.201*u,h-.65,.268,d*.366)
            if j!=0:
                for k in range(4):
                    pebbles(x-d*.5,top+1.16+k*.491,.296,.124,.183,.113,quoin,6,3)
        if j%2 and (id!=arcade or abs(x)>10.3) and (not round_top or j!=n//2):
            box(x,h-.06,-.91,2.07,2.33,1.76,marble)
            panel(x,h+.418,.059,1.31,1.63,window)
            panel(x,h+.42,.086,.069,1.61,quoin)
            gable(x,h+2.36,.11,2.31,.729,1.91)
        box(x-d*.5,top+.29,.118,.223,3.129,.219,quoin)
    for s in (-1,1):
        u=s*(w*.5-.471)
        box(u,sill+.392,.17,.87,top-sill-.91,.512,ashlar)
        box(u,top-.987,.17,1.19,.542,.74,quoin)
        urn(u,h-.051,-.43,.419)
    for j in range(n*3):
        x=w*((j+.5)/(n*3)-.5)
        box(x,top-.69,.339,.241,.34,.37,quoin)
    if round_top:
        clock(0,top+1.951,.191,1.342,ivory,graphite,quoin)
    if shopname:
        box(0,sill-1.21,.21,w*.727,.761,.41,gunmetal)
        sign(shopname,0,sill-.853,.471,min(w*.631,13.1),.472,cream)
    taper(0,h-.2,-4.51,w-.27,3.78,8.94,w-4.44,5.18,lead)
    box(0,h+3.44,-4.49,w-4.11,.24,5.51,graphite)


def retail():
    # North-facing block, formerly a hotel, with three copper drum dormers.
    site(arcade,22.82,'d8c8af',fronts=(0,))
    terrace(arcade,0,9,22.79,3,'T H E   O R C H A R D   R O O M S',False,.91)
    edge(arcade,0)
    copper_dome(0,25.08,-6,4.61,3.42,weather)
    for j in [-2,-1,0,1,2]:
        x=j*4.612
        rod((x,24.36,-1.71),(x,24.36,.12),1.48,lead,16)
        roundel(x,24.36,.142,1.093,window)
        arc(x,24.36,.17,1.128,.184,moss,12)
        panel(x,23.27,.19,.097,2.19,ashlar)
        panel(x,24.14,.196,2.09,.082,ashlar)
        box(x,22.81,-.266,2.626,.292,1.46,lead)
    for i in (3,4,5,6):service(arcade,i,22.71,4,-.56)
    # Narrow white-stucco corner facing the fountain and Regent Street.
    site(clothiers,23.22,pearl,fronts=(0,2,8))
    terrace(clothiers,2,3,23.18,3,'C O U R T   &   C L U B',False,1.042)
    terrace(clothiers,0,2,23.18,3,None,False,.79)
    terrace(clothiers,8,9,23.18,3,None,False,-.18)
    service(clothiers,1,23.1,4,.61)
    service(clothiers,6,23.1,4,-.79)
    # Clock above the arcade on the eastern end of the hotel.
    site(hotel,25.77,marble,fronts=(3,4,6,7,8,9))
    terrace(hotel,3,3,25.74,3,None,True,-.49)
    terrace(hotel,4,5,25.74,3,'R O Y A L   C O U R T',False,-.49)
    edge(hotel,3)
    copper_dome(-1.9,27.67,-7.31,4.92,2.91,moss)
    attic()
    for s in (-1,1):
        x=-1.9+5.91*s
        box(x,25.73,-6.42,1.69,5.74,2.31,ashlar)
        box(x,30.77,-6.42,1.917,.54,2.61,quoin)
        box(x,31.21,-6.42,1.74,.843,2.42,marble)
    for i,n in [(6,4),(7,3),(8,4),(9,5)]:
        terrace(hotel,i,n,25.74,4,None,False,-.17)
    for i in (0,1,2,11,12,13):service(hotel,i,25.65,5)
    # Regency stone across the road, with a taller central clock attic.
    site(quadrant,24.07,ashlar,fronts=(3,4,5))
    terrace(quadrant,5,5,24.02,3,'M E R C E R   H O U S E',False,.06)
    edge(quadrant,5)
    for s in [-1,1]:
        x=8.71*s
        box(x,23.761,-1.853,1.837,4.01,2.189,marble)
        box(x,27.557,-1.847,2.079,.297,2.438,quoin)
        urn(x,27.809,-1.82,.647)
    terrace(quadrant,4,5,24.02,3,None,False,.439)
    terrace(quadrant,3,4,24.02,3,None,False,.461)
    for i in (0,1,2,6,7):service(quadrant,i,23.98,4,-.29)


cast='303432'
patina='46554f'
dark='232623'
silver='4b4c4d'


def strand(a,b,c,r0,r1,r2,col):
    taperline(a,b,r0,col,7,r1)
    taperline(b,c,r1,col,7,r2)
    pebbles(*b,r1,r1,r1,col,7,4)


def shaftesbury():
    # Hold the stepped base on the registered walkable platforms.
    at(-930,20.1,-1000,-.948)
    for j in range(7):
        r=6.8-.55*j
        pin(0,.17*j-.53,0,r,.591,weather,12)
        pin(0,.17*j+.006,0,r+.028,.054,ashlar,12)
    profile(0,0,0,[(1.026,0,cast),(1.04,3.18,cast),(1.16,3.32,dark),(1.24,3.18,patina),
        (1.45,3.06,cast),(1.51,2.65,patina),(1.61,2.51,cast),(1.69,2.67,dark),
        (1.74,2.31,cast),(1.93,2.18,patina),(2.03,2.29,cast),(2.13,2.04,dark),
        (2.44,1.71,cast),(2.77,1.44,patina),(2.91,1.57,cast),(3.01,1.42,cast),
        (3.26,.94,patina),(3.61,1.08,cast),(3.82,1.43,dark),(4.04,2.29,patina),
        (4.14,2.42,cast),(4.21,2.39,cast),(4.44,2.46,patina),(4.47,2.53,cast),
        (4.52,2.52,cast),(4.58,1.76,dark),(4.59,1.03,cast),(4.71,1.02,patina),
        (4.79,1.19,cast),(4.92,1.12,cast),(5.18,.813,cast),(5.21,.93,dark),
        (5.32,.92,patina),(5.42,.61,cast),(5.63,.54,cast),(5.89,.68,patina),
        (6.02,.59,cast),(6.09,.47,cast),(6.24,.49,patina),(6.29,.67,cast),
        (6.42,.76,patina),(6.54,.66,cast),(6.64,.43,cast),(6.68,0,None)],24)
    # Winged finials and sea creatures around the foot, between cast volutes.
    for j in range(8):
        at(-930,20.1,-1000,-.948+j*pi/4)
        box(0,4.093,2.37,.932,.33,.091,patina)
        panel(0,4.151,2.43,.811,.226,cast)
        for i in [-1,0,1]:
            roundel(.266*i,4.291,2.45,.057,weather,7)
        arc(0,4.38,2.458,.271,.053,patina,9)
        for s in [-1,1]:
            stripe(0,4.57,2.456,.443*s,4.34,.048,patina)
            stripe(.443*s,4.34,2.459,.627*s,4.51,.048,patina)
        pebbles(0,2.34,1.926,.309,.38,.348,cast,7,4)
        pebbles(0,2.66,2.057,.294,.273,.264,patina,10,6)
        pebbles(0,2.776,1.912,.359,.291,.209,cast,10,6)
        taperline((0,2.62,2.163),(0,2.524,2.472),.157,patina,6,.079)
        pebbles(0,2.512,2.468,.106,.076,.083,dark,6,3)
        pebbles(0,1.938,2.51,.262,.197,.356,patina,10,5)
        rod((0,1.954,2.787),(0,1.954,2.938),.139,cast,10,.156)
        roundel(0,1.954,2.947,.101,dark)
        for s in [-1,1]:
            taperline((.14*s,2.423,2.08),(.547*s,2.036,2.573),.114,cast,5,.199)
            taperline((.211*s,2.303,2.19),(.632*s,2.661,1.94),.124,patina,5,.081)
            taperline((.34*s,2.987,1.373),(.147*s,3.81,1.472),.158,cast,6,.074)
            pebbles(.17*s,2.711,2.249,.057,.051,.069,dark,6,4)
            pebbles(.529*s,2.041,2.513,.193,.223,.224,patina,8,5)
            taperline((.046*s,2.811,2.262),(.211*s,2.837,2.183),.048,patina,6,.053)
            for k in range(4):
                taperline((.13*s,2.851,1.961),((.19+.03*k)*s,3.271-.079*k,1.542),.058,patina,6,.023)
            for i in range(3):
                taperline((.19*s,2.526,1.931),((.47+i*.057)*s,3.014-i*.129,1.606),
                          .077,patina,4,.021)
        for i in range(8):
            a=i*pi/4
            def p(t):return .299*cos(t),2.927+.281*sin(t),1.587
            taperline(p(a),p(a+pi/4),.083,patina,4)
        pin(0,4.728,.813,.116,.361,cast,6,.047)
        pin(0,5.328,.552,.054,.441,patina,6,.073)
    at(-930,20.1,-1000,-.948)
    angel()


def angel():
    # Bronze support beneath a single poised foot, weight on the bent knee.
    pebbles(0,6.66,0,.31,.19,.293,cast)
    pebbles(.018,6.771,0,.118,.129,.166,silver)
    strand((.007,6.846,.036),(.219,7.226,.044),(.482,7.553,.029),.074,.141,.112,silver)
    strand((.501,7.55,.036),(.279,7.831,.029),(.163,8.14,.017),.117,.166,.17,silver)
    # Rear leg extended just above the sweep of the wings.
    strand((.131,8.117,-.129),(-.362,8.007,-.188),(-.739,8.027,-.113),.211,.171,.12,silver)
    strand((-.729,8.03,-.115),(-1.053,8.101,-.107),(-1.462,8.203,-.115),.131,.139,.067,silver)
    taperline((-1.443,8.184,-.116),(-1.732,8.201,-.117),.073,silver,7,.047)
    pebbles(-1.687,8.187,-.117,.11,.076,.07,silver,7,4)
    pebbles(.134,8.048,.008,.306,.249,.284,silver,10,6)
    strand((.177,8.117,.027),(.459,8.28,.047),(.814,8.581,.099),.225,.187,.281,silver)
    pebbles(.788,8.539,.083,.309,.267,.339,silver,10,6)
    taperline((.861,8.62,.069),(1.077,8.764,.141),.121,silver,7,.144)
    # Face angled toward the string, with a swept mass of curls.
    pebbles(1.174,8.827,.152,.213,.256,.216,silver,10,6)
    pebbles(1.279,8.711,.171,.142,.161,.166,silver,7,5)
    pebbles(1.39,8.774,.208,.059,.065,.049,silver,7,4)
    pebbles(-.741,8.034,-.111,.139,.129,.117,silver,8,5)
    for j in range(11):
        a=tau*j/11
        pebbles(1.104+.193*cos(a),8.964+.091*cos(a),.126+.194*sin(a),
                .116,.116+.046*sin(3*a),.111,cast,6,4)
    pebbles(1.111,9.072,.131,.191,.121,.168,cast)
    # Front arm holds the recurved bow. The release arm trails behind.
    strand((.843,8.568,-.169),(1.38,8.354,-.154),(2.006,8.186,-.121),.133,.105,.062,silver)
    pebbles(2.024,8.146,-.109,.093,.142,.079,silver)
    strand((.767,8.639,.316),(.931,8.097,.449),(.521,7.722,.411),.143,.107,.056,silver)
    pebbles(.494,7.661,.41,.088,.127,.069,silver,7,5)
    bow=[(1.593,7.422,-.139),(1.893,7.633,-.151),(1.986,7.921,-.128),
         (2.023,8.155,-.133),(2.189,8.437,-.14),(2.246,8.731,-.144),(2.184,8.972,-.149)]
    for a,b in zip(bow,bow[1:]):taperline(a,b,.032,cast,6)
    taperline(bow[0],bow[-1],.012,cast,4)
    # Two staggered ranks of flight feathers, with drawn-out tapered tips.
    for s in [-1,1]:
        root=(.596,8.649,.083+s*.141)
        mid=(.432,9.093,.077+s*.399)
        tip=(-.473,9.699,.021+s*1.331)
        strand(root,mid,tip,.118,.164,.038,silver)
        for i in range(10):
            t=i/9
            u=.63-.32*t
            v=9.17-.512*t
            p=(u,v,s*.33)
            q=(-.19-.42*t,9.599-.751*t,s*(.914-.23*t))
            r=(-.606-.62*sin(2.8*t),9.906-1.373*t,s*(1.466-.718*t))
            taperline(p,q,.104,silver,6,.119)
            taperline(q,r,.122,silver,6,.018)
            web=tuple(a*.263+b*.737 for a,b in zip(q,r))
            if i:
                submit([last_p,last_q,last_r,web,q,p],[(0,1,4,5),(1,2,3,4),(4,1,0,5),(3,2,1,4)],cast)
            last_p,last_q,last_r=p,q,web
            taperline((u,v-.03,s*.27),(-.171-.412*t,9.612-.74*t,s*1.07),.095,cast,5,.028)


def build():
    lights_block()
    london_pavilion()
    the_criterion()
    retail()
    shaftesbury()
    export('piccadilly')


if __name__=='__main__':build()
