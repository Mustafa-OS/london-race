"""Wilkins' Gallery, Gibbs' church and the column and pools on their OSM sites."""
from squarekit import *

marble='c9bca9'
granite='92877e'
bronze='44524c'
verdigris='325551'
water='518588'
spray='!617e86'
grey='81786d'
crest='62503f'
church=61468844
gallery_id=2290349012
gallery_y=12.58
gallery_angle=-.2864


def gallery_origin():
    at(-512.91,gallery_y,-867.16,gallery_angle)


def balusters(x,y,z,w,bays):
    # Small recessed balustrades behind a continuous coping, with solid piers.
    box(x,y,z,w,.15,.44,ashlar)
    box(x,y+.75,z,w+.17,.19,.48,quoin)
    for i in range(bays+1):
        u=x+w*(i/bays-.5)
        box(u,y+.11,z,.48,.68,.43,ashlar)
        if i==bays:continue
        for j in range(1,7):
            v=u+j*w/(7*bays)
            # Open ends are embedded in the handrail and its lower course.
            taperline((v,y+.148,z),(v,y+.47,z),.064,weather,4,.128)
            taperline((v,y+.47,z),(v,y+.784,z),.128,quoin,4,.061)


def dome(x,z,base,r,drum,rise,slots):
    # Set the dark grille windows radially on the drum, centred on its faces.
    profile(x,base,z,[(0,r,ashlar),(.3,r+.12,quoin),(.51,r,ashlar),(drum-.37,r,weather),
        (drum-.27,r+.22,quoin),(drum,r+.23,lead),(drum,r+.34,None)],slots*2)
    for j in range(slots):
        a=(j+.25)*tau/slots
        u,v=x+r*cos(a),z+r*sin(a)
        w=r*.17
        h=drum*.63
        y=base+.2*drum
        t,s=-sin(a)*w*.5,cos(a)*w*.5
        submit([(u+t,y,v+s),(u-t,y,v-s),(u-t,y+h,v-s),(u+t,y+h,v+s)],[(0,1,2,3)],graphite)
        u,v=u+.048*cos(a),v+.048*sin(a)
        for f in [-1,0,1]:
            e=.097
            submit([(u+p*t,b,v+p*s) for p,b in ((f+e,y),(f-e,y),(f-e,y+h),(f+e,y+h))],
                   [(0,1,2,3)],ivory)
        u,v=u+.018*cos(a),v+.018*sin(a)
        for k in range(1,6):
            b=y+k*h/6
            submit([(u+p*t,b+g,v+p*s) for p,g in ((1,0),(-1,0),(-1,.058),(1,.058))],
                   [(0,1,2,3)],ashlar)
        rod((u-.13*cos(a),y+h,v-.13*sin(a)),(u+.013*cos(a),y+h,v+.013*sin(a)),w*.51,graphite,10)
    radius=r+.3
    steps=8
    rows=[(rise*sin(j*pi/(2*steps)),radius*cos(j*pi/(2*steps)),lead) for j in range(steps+1)]
    profile(x,base+drum,z,rows,slots*3)
    for j in range(slots):
        a=j*tau/slots
        def p(row):
            h,t=row
            return x+t*cos(a),base+drum+h,z+t*sin(a)
        for k in range(steps):
            taperline(p(rows[k][:2]),p(rows[k+1][:2]),.014*r+.024,weather,4)
    y=base+drum+rise-.11
    profile(x,y,z,[(0,.185*r,lead),(.18*r,.164*r,ashlar),(.38*r,.136*r,lead),
        (.43*r,.17*r,lead),(.58*r,.041*r,gold),(.625*r,0,None)],10)
    for j in range(8):
        a=j*tau/8
        pin(x+.149*r*cos(a),y+.18*r,z+.149*r*sin(a),.022*r,.21*r,graphite,5)


def plain_walls(id,edges,h,stories):
    for i in edges:
        w=edge(id,i)
        if w<2.3:continue
        n=max(1,round(w/4.05))
        moulding(0,h,0,w+.16)
        box(0,-3.8,.025,w,4.04,.22,weather)
        box(0,4.58,.045,w,.23,.32,quoin)
        for j in range(n):
            x=w*((j+.5)/n-.5)
            for k in range(stories):
                y=.52+(h-1.42)*k/stories
                ht=(h-1.42)/stories*.72
                panel(x,y,.03,1.98,ht,recess)
                panel(x,y+.09,.055,1.67,ht-.18,glass if (i+3*j+4*k)%6!=2 else '82684e')
                panel(x,y+.09,.087,.071,ht-.17,weather)
                panel(x,y+ht*.58,.086,1.67,.075,weather)
                shelf(x,y-.05,.081,2.23,.13,.34,quoin,True)
                panel(x,y+ht,.079,2.18,.135,ashlar)


def wilkins_wall(index,n):
    w=edge(gallery_id,index)
    # The surveyed wall bases sit 1.46 m above the paved arrival terrace.
    d=sites[gallery_id][0]-gallery_y
    box(0,-d-2.3,.15,w,5.23,.33,weather)
    box(0,2.72-d,.23,w+.04,.32,.62,quoin)
    box(0,3.04-d,.19,w,.21,.49,ashlar)
    box(0,8.22-d,.16,w,.23,.41,quoin)
    box(0,8.45-d,.15,w,.086,.42,weather)
    box(0,13.81-d,.18,w,.29,.48,quoin)
    moulding(0,15.22-d,0,w+.38)
    balusters(0,15.24-d,.045,w-.45,n)
    for j in range(n):
        x=w*((j+.5)/n-.5)
        bay(x,3.82-d,0,1.84,3.21,glass,False,quoin)
        for s in [-1,1]:panel(x+s*.471,3.89-d,.111,.044,3.09,marble)
        for j in range(4):panel(x,4.528+j*.597-d,.112,1.823,.042,marble)
        box(x,7.13-d,.22,2.53,.14,.59,marble)
        # Shallow upper niches with a recessed blind ashlar centre.
        panel(x,9.25-d,.022,1.56,2.99,recess)
        panel(x,9.33-d,.044,1.32,2.74,'a49480')
        for s in (-1,1):
            box(x+.86*s,9.19-d,.112,.17,3.09,.23,ashlar)
        box(x,12.29-d,.14,2.24,.19,.42,quoin)
        box(x,12.51-d,.09,2.04,.08,.27,weather)
        box(x,9.04-d,.13,1.95,.17,.39,quoin)
    for ax in [-w*.5+.44,w*.5-.44]:
        box(ax,3.13-d,.24,.78,10.66,.47,ashlar)
        box(ax,13.27-d,.33,1.1,.48,.63,quoin)


def entry():
    gallery_origin()
    c=3.14
    # Three doors and high reliefs in the recess behind the portico.
    for j in range(-1,2):
        x=c+5.42*j
        panel(x,2.97,.117,3.36,5.64,recess)
        panel(x,2.98,.131,2.94,5.39,graphite)
        for s in (-1,1):
            panel(x+.69*s,3.21,.169,1.13,4.89,window)
            box(x+1.71*s,3,.14,.26,5.54,.61,quoin)
            panel(x+.26*s,4,.21,.07,1.14,gold)
        box(x,8.39,.21,4.05,.33,.81,ivory)
        panel(x,9.29,.14,3.41,3.14,weather)
        box(x,9.15,.19,3.61,.19,.41,ashlar)
        for s in (-1,0,1):
            taper(x+s*.91,9.36,.19,.71,1.54,.43,.38,.23,quoin)
            pebbles(x+s*.91,11.08,.19,.21,.29,.24,quoin,6,4)
    # OSM 2290348966 / 2290348968–86. Eight columns plus the return pair.
    box(c,-1.72,3.55,21.9,4.61,7.28,granite)
    box(c,2.84,4.04,22.3,.24,8.36,quoin)
    for j in range(9):
        x=c+(j-4)*2.42
        panel(x,-.17,7.21,2.37,2.73,marble)
    for s in (-1,1):
        x=c+s*9.48
        corinthian(x,3.08,4.18,.61,10.34)
        box(x,3.08,6.71,2.45,.11,3.23,quoin)
        for j in range(6):
            pin(x+s*1.13,3.05,.44+1.41*j,.046,.99,graphite,6)
        rod((x+s*1.13,4.04,.44),(x+s*1.13,4.04,7.64),.068,graphite)
    for j in range(8):
        u=c+(j-3.5)*2.707
        corinthian(u,3.08,7.48,.617,10.34)
        for k in range(10):
            a=tau*k/10
            rod((u+.599*cos(a),3.73,7.48+.599*sin(a)),
                (u+.507*cos(a),12.4,7.48+.507*sin(a)),.036,ashlar,4)
    for j in range(17):
        v=14.63-.393*j
        y=-.04+j*.18
        box(c,-1,v,13.33,1.24+y,.421,marble)
        box(c,y+.197,v+.17,13.3,.056,.132,quoin)
        if j%4==0:
            for s in (-1,1):
                pin(c+6.29*s,y+.26,v,.059,1.01,graphite)
    for s in (-1,1):
        x=c+s*6.29
        rod((x,1.218,14.67),(x,4.146,8.30),.077,graphite)
    box(c,13.38,4.02,21.46,1.76,8.85,ashlar)
    box(c,13.43,4.11,21.78,.29,8.98,quoin)
    box(c,13.82,4.11,21.67,.095,8.88,weather)
    moulding(c,15.36,8.53,22.21)
    for j in range(45):
        box(c+.484*(j-22),14.78,8.619,.22,.26,.33,quoin)
    sign('T H E   N A T I O N A L   G A L L E R Y',c,14.36,8.497,15.51,.556,gold)
    gable(c,15.4,8.81,22.39,2.93,8.95)
    # Two textile exhibition flags held clear of the column capitals.
    for s in (-1,1):
        x=c+8.13*s
        box(x,5.17,7.35,1.44,6.94,.078,'a42c33')
        for k in [5.16,12.11]:
            rod((x-.86,k,7.36),(x+.86,k,7.36),.041,bronze)
        for k,char in enumerate('GALLERY'):
            sign(char,x,10.94-.77*k,7.41,.49,.54,ivory)


def north_terrace():
    # Raised balustrades with through passage at the centre and both ends.
    at(-512.91,0,-867.16,gallery_angle)
    for x in (-22.9,29.2):
        box(x,9.21,33,24,3.04,.736,granite)
        box(x,12.13,33,24,.31,.91,marble)
        balusters(x,12.447,33,23.4,6)
        for s in (-1,1):
            u=x+11.63*s
            box(u,9.32,33,.83,3.97,.959,ashlar)
            box(u,13.21,33,.969,.21,1.06,marble)
        for j in [-1,0,1]:
            u=x+7.8*j
            box(u,10.28,33.279,1.18,2.01,.39,weather)
            box(u,12.23,33.31,1.24,.17,.45,quoin)
            box(u,12.38,33.251,.883,.927,.45,ashlar)
            rod((u,12.823,33.472),(u,12.823,33.571),.31,bronze,12)
    # Follow the playable height grid across the 27 m stair, keeping each
    # riser a small fraction of a stride even on the east crossfall.
    grade=[
        [12.0,12.0,12.0,12.1,12.2,12.2,12.2,12.2,12.2,12.2],
        [11.8,11.8,11.7,11.8,11.9,12.0,12.1,12.1,12.1,12.1],
        [11.6,11.5,11.4,11.5,11.5,11.6,11.8,11.9,12.0,12.1],
        [11.4,11.2,11.1,11.1,11.2,11.2,11.3,11.5,11.6,11.9],
        [11.1,10.9,10.8,10.8,10.8,10.8,10.9,11.0,11.2,11.4],
        [10.7,10.5,10.5,10.4,10.4,10.4,10.5,10.6,10.7,11.0],
        [10.4,10.3,10.2,10.2,10.1,10.0,10.1,10.1,10.2,10.5],
        [10.0,10.0,10.0,10.0,9.9,9.9,9.8,9.7,9.8,10.0],
        [9.7,9.8,9.8,9.8,9.8,9.8,9.7,9.6,9.6,9.6]]
    xs=[-10.601,-8,-5,-2,1,4,7,10,13,16.702]
    for j in range(24):
        a=j//3
        b=j%3/3
        y=[v+(w-v)*b+.211 for v,w in zip(grade[a],grade[a+1])]
        z=28+j*2/3
        for i in range(9):
            points=[(xs[u],y[u]+dy,z+v) for u in (i,i+1)
                    for v,dy in [(0,0),(.667,0),(.667,-.56),(0,-.56)]]
            submit(points,[(0,1,5,4)],'b7aa99' if (i+3*j)%7 else 'afa594')
            submit(points,[(2,6,5,1)],granite)
            if i==0:submit(points,[(0,3,2,1)],granite)
            if i==8:submit(points,[(4,5,6,7)],granite)
            if not j:submit(points,[(3,0,4,7)],granite)


def gallery():
    site(gallery_id,13.75,marble)
    plain_walls(gallery_id,[0,1,2,5,7,9,11,13,14,15,16,18,19,20,22,33,35,36,37,39,41,42],13.76,3)
    for i,n in [(21,4),(23,2),(25,7),(27,1),(29,1),(30,7),(32,2),(34,4)]:
        wilkins_wall(i,n)
    entry()
    north_terrace()
    gallery_origin()
    # Girdled lanterns over the outer wings and the central rotunda.
    dome(3.13,-2.51,15.06,4.81,5.38,4.83,12)
    for s in (-1,1):
        x=3.14+s*51.68
        dome(x,-5.55,15.01,1.925,5.23,2.38,8)
        for j in (-1,1):
            corinthian(x+j*3.47,3.12,-.02,.465,10.7)
            corinthian(x+j*1.39,3.12,-.03,.465,10.7)
        box(x,13.78,-.34,9.89,1.16,2.37,marble)
        moulding(x,15.15,.89,10.06)
        box(x,15.22,-.16,6.61,.98,1.99,ashlar)
        # A pair of tetrastyle recessed pavilions on the long wings.
        x=3.14+s*31.74
        box(x,-1.61,-1.21,14.57,4.61,2.83,weather)
        box(x,2.69,-1.12,14.78,.37,3.07,quoin)
        for j in (-1,1):
            for k in (4.13,6.08):
                corinthian(x+j*k,3.05,-.58,.52,10.69)
        box(x,13.74,-.93,14.97,1.16,3.23,ashlar)
        moulding(x,15.06,.67,15.34)
        box(x,15.09,-.45,8.12,1.35,2.26,marble)
        box(x,16.14,-.42,8.58,.32,2.41,quoin)
    # Ridge lanterns: low leaded glass in sawtooth strips on the back rooms.
    for x,z,w in [(-49,-82,28),(-46,-56,33),(-37,-26,38),(-8,-36,16),(38,-23,32),(37,-49,36)]:
        taper(x,15.19,z,w,2.69,14,w-4,3.28,'687477')
        box(x,17.83,z,w-3.71,.27,3.63,lead)
        for u in range(-int(w/2)+3,int(w/2)-2,3):
            rod((x+u,15.21,z+7),(x+u,17.96,z+1.8),.09,lead,4)
    for x in (-54,56):
        box(x,15,-27,4.8,4.05,4.07,ashlar)
        box(x,18.84,-27,5.16,.47,4.63,quoin)
        for j in (-1,1):
            box(x+1.78*j,19.12,-27,.81,1.08,3.77,quoin)


def tower_base():
    at(-409.66,13.84,-890.77,1.5373)
    # Tall square tower with a setback at every stage. The upper register
    # becomes octagonal directly above the clock bonnets.
    for y,w,h,c in [
        (15.17,8.24,6.92,ashlar),(22.01,8.35,4.94,quoin),(26.81,9.06,.42,weather),
        (27.15,9.36,.32,quoin),(27.47,7.69,6.46,marble),(33.77,8.67,.44,weather),
        (34.13,8.97,.29,quoin),(34.36,7.56,2.13,marble),(36.45,6.94,.36,ivory)]:
        box(0,y,0,w,h,w,c)
    profile(0,36.8,0,[(0,3.13,ashlar),(.48,3.29,quoin),(.65,3.23,marble),
        (5.38,3.14,quoin),(5.55,3.54,weather),(5.87,3.54,quoin),(6.41,2.68,marble),
        (7.91,2.58,quoin),(8.13,2.78,weather),(8.31,2.38,ashlar),(19.64,.43,ivory),
        (20.17,.16,gold),(21.26,.09,None)],8,pi/8)
    for j in range(8):
        a=(j+.5)*pi/4
        u,v=cos(a),sin(a)
        pin(3.04*u,37.27,3.04*v,.21,4.39,quoin,8,.168)
        pin(3.04*u,41.48,3.04*v,.29,.46,ivory)
        pin(2.94*u,42.68,2.94*v,.23,.62,ashlar,8,.11)
        pin(2.94*u,43.27,2.94*v,.15,.47,weather,6,.021)
        rod((2.37*u,45.04,2.37*v),(.42*u,56.44,.42*v),.083,quoin,5,.05)
    for j in range(4):
        at(-409.66,13.84,-890.77,1.5373+j*pi/2)
        # Bull's-eye windows and fluted stone louvres below the four dials.
        panel(0,18.84,4.166,1.51,1.96,graphite)
        for i in range(7):panel(0,18.941+i*.259,4.201,1.38,.074,ashlar)
        box(0,18.713,4.151,1.84,.162,.256,quoin)
        box(0,20.841,4.143,1.84,.142,.241,quoin)
        rod((0,24.36,4.12),(0,24.36,4.36),1.42,ivory,24)
        roundel(0,24.36,4.381,1.19,window,24)
        for i in range(-3,4):
            panel(0,24.34+i*.26,4.41,2*sqrt(1.11**2-(i*.26)**2),.07,lead)
        bay(0,28.03,3.855,2.56,4.73,window,True,lead)
        for i in range(12):
            box(0,28.27+i*.264,3.99,2.54,.126,.18,weather)
        for s in [-1,1]:
            box(3.62*s,27.45,3.82,.66,6.02,.53,quoin)
            box(3.62*s,33.23,3.85,.89,.57,.69,ivory)
            pin(3.93*s,34.46,3.93,.28,.45,ashlar)
            pin(3.93*s,34.91,3.93,.42,.66,quoin,8,.165)
            pin(3.93*s,35.57,3.93,.17,.29,ashlar,8,.04)
        clock(0,35.87,4.01,1.48,'236483',gold,ivory)
        arc(0,35.87,4.056,1.78,.19,weather,18)
    for j in range(8):
        at(-409.66,13.84,-890.77,1.5373+j*pi/4)
        bay(0,38.21,2.98,1.28,3.04,window,True,graphite)
        for u in (-1,1):
            box(.991*u,37.64,2.9,.32,4.25,.35,quoin)
        for i in range(4):
            v=44.01+2.79*i
            z=2.45 if not i else (2.38-(v-45.11)*1.95/11.33)*cos(pi/8)+.09
            rod((0,v,z-.23),(0,v,z+.01),.369-.053*i,quoin,10)
            roundel(0,v,z+.045,.284-.048*i,graphite,10)
    pin(0,57.71,0,.046,1.84,gold,6)
    pebbles(0,58.18,0,.21,.21,.21,gold)
    rod((-.89,59.22,0),(.99,59.22,0),.044,gold,6)
    rod((.66,59.22,0),(1.16,59.22,0),.185,gold,6,.02)
    pin(0,59.22,0,.087,.37,gold,6,.02)


def st_martin():
    # The west end of the nave is set behind an open, hexastyle portico.
    site(church,15.04,marble,sites[church][1][2:6])
    for i,bays in ((2,7),(3,5),(4,7)):
        w=edge(church,i)
        box(0,-1.71,.082,w,3.39,.37,weather)
        box(0,1.54,.11,w+.23,.36,.74,quoin)
        box(0,6.16,.12,w,.28,.47,quoin)
        box(0,13.45,.08,w,.36,.65,quoin)
        moulding(0,14.93,0,w+.49)
        balusters(0,15,-.11,w-.3,bays)
        for j in range(bays):
            x=((j+.5)/bays-.5)*w
            bay(x,2.23,0,2.07,3.14,glass,False,weather)
            bay(x,7.15,0,2.43,5.29,window,True,weather)
            for s in [-1,1]:
                panel(x+.63*s,7.21,.073,.06,4.01,weather)
                panel(x+.5*s,2.28,.071,.057,3,ashlar)
            for k in range(4):
                panel(x,7.48+.93*k,.076,2.41,.053,weather)
            box(x,5.61,.14,2.74,.16,.64,quoin)
            box(x,6.72,.14,2.81,.18,.58,quoin)
            x+=w*.5/bays
            box(x,1.86,.12,.86,11.54,.49,quoin)
            box(x,1.81,.18,1.09,.45,.68,ashlar)
            taper(x,12.83,.19,.93,.66,.47,1.29,.65,ivory)
    w=edge(church,5,2)
    taper(0,14.98,-21.06,w-1.21,3.89,41.85,.12,38.33,lead)
    for k in range(1,12):
        for s in (-1,1):
            rod((0,18.87,-k*3.58),(11.77*s,15.05,-k*3.58),.062,graphite,4)
    for s in (-1,1):
        x=10.96*s
        bay(x,7.26,0,1.76,4.88,window,True,weather)
        bay(x,2.29,0,1.69,3.11,window,False,weather)
    for s in (-1,0,1):
        x=s*6.98
        bay(x,1.86,0,2.45,5.54,graphite,False,bronze)
        for k in [-1,1]:
            for j in range(3):
                panel(x+.604*k,2.04+j*1.72,.132,.957,1.45,'614234')
                panel(x+.604*k,2.19+j*1.72,.16,.793,1.206,'3b2c23')
            panel(x+.226*k,3.04,.197,.093,.414,gold)
        box(x,7.44,.29,3.29,.24,.78,quoin)
        gable(x,7.74,.72,3.32,.78,.72)
        bay(x,9.29,0,2.67,3.77,window,True,weather)
    box(0,-1.75,3.39,19.96,3.37,6.81,weather)
    box(0,1.61,3.37,20.09,.26,6.93,quoin)
    for j in range(8):
        v=9.38-j*.345
        box(0,-1.48,v,19.96,2.05+.182*j,.36,ashlar)
        box(0,.511+.182*j,v+.07,20.02,.061,.28,quoin)
    for s in (-1,1):
        for j in range(3):
            pin(s*5.15,.59+j*.64,9.38-1.23*j,.046,1.09,graphite,6)
        rod((s*5.15,1.68,9.43),(s*5.15,3.03,6.76),.071,graphite,6)
        corinthian(8.71*s,1.87,2.16,.663,11.81)
    for j in range(6):
        corinthian((j-2.5)*3.49,1.87,5.82,.671,11.81)
    box(0,13.61,3.24,19.85,1.61,7.29,ashlar)
    box(0,13.87,3.22,20.21,.31,7.58,quoin)
    box(0,14.92,3.28,20.32,.28,7.42,weather)
    for j in range(41):
        box((j-20)*.483,14.81,7.07,.23,.27,.32,quoin)
    gable(0,15.32,7.32,20.37,3.87,8.04)
    sign('ST   MARTIN   IN   THE   FIELDS',0,14.54,6.943,11.12,.418,crest)
    rod((0,16.78,7.36),(0,16.78,7.66),.81,ashlar,10)
    arc(0,16.78,7.69,.612,.091,ivory,12,True)
    for j in [-1,1]:
        box(.37*j,16.38,7.734,.083,.843,.077,quoin)
    box(0,16.38,7.747,.076,.853,.103,ivory)
    box(0,16.91,7.811,.56,.078,.087,ivory)
    pin(0,17.53,7.56,.389,.296,ashlar,7,.511)
    for j in range(5):pin((j-2)*.204,17.79,7.68,.089,.241,quoin,5,.04)
    for s in [-1,1]:
        for j in range(5):
            rod((s*(.46+j*.38),16.11,7.46),(s*(1.2+j*.65),17.3-j*.24,7.55),.17,ivory,6,.098)
    tower_base()


def lion():
    # Cast reclining lions, forepaws down, overlapping locks cut into the mane.
    box(0,1.54,0,3.39,1.67,6.36,granite)
    box(0,1.62,0,3.55,.22,6.45,marble)
    box(0,3.04,0,3.77,.32,6.68,marble)
    for j in [-1,0,1]:
        for s in [-1,1]:
            box(1.688*s,1.93,2*j,.04,.99,1.83,'a59987')
    # Slight green cast selects aged metal in render/patina.ts, keeping
    # mortar lines on the stone plinth and off the cast bronze.
    coat='44514c'
    mane='38433f'
    loft([(-2.98,0,4.14,0,0),(-2.77,0,4.13,.67,.65),(-2.26,0,4.11,1.11,.91),
        (-1.81,0,4.11,1.14,.96),(-.68,0,4.15,.81,.89),(-.04,0,4.32,.98,1.14),
        (.67,0,4.44,1.08,1.19),(1.27,0,4.46,.79,1),(1.62,0,4.12,.18,.26)],coat,12)
    loft([(-.79,0,4.53,.62,.81),(-.48,0,4.91,1.01,1.31),(.24,0,5.21,1.18,1.51),
        (.82,0,5.38,1.13,1.69),(1.24,0,5.56,1,1.51),(1.62,0,5.51,.71,1.18),
        (1.98,0,5.44,0,0)],mane,12)
    loft([(1.16,0,5.84,.79,.83),(1.63,0,5.94,.76,.78),(1.95,0,5.91,.61,.63),
        (2.18,0,5.85,.34,.49),(2.51,0,5.81,.39,.259),(2.65,0,5.78,0,0)],coat,10)
    loft([(1.69,0,5.39,.53,.49),(2.11,0,5.21,.37,.175),(2.43,0,5.24,.28,.15),
        (2.52,0,5.32,.09,.08),(2.58,0,5.33,0,0)],coat,8)
    pebbles(0,5.47,2.32,.36,.14,.22,'231f1c',8,4)
    pebbles(0,5.94,2.57,.26,.128,.122,'251f1b',8,4)
    pebbles(0,4.19,1.217,.65,.919,.473,mane,10,6)
    for s in (-1,1):
        # Folded haunch, lower legs and three rounded claws.
        loft([(-2.83,s*.67,4.06,0,0),(-2.34,s*.81,4.09,.52,.76),
            (-1.89,s*.91,4.13,.51,.85),(-1.31,s*.85,3.96,.47,.61),
            (-.63,s*.79,3.65,.37,.32),(-.38,s*.79,3.58,0,0)],coat)
        loft([(-.31,s*.73,4.46,.31,.81),(.44,s*.83,4.35,.47,.96),
            (1.03,s*.84,4.01,.43,.71),(1.64,s*.79,3.76,.37,.43),
            (2.35,s*.83,3.66,.33,.37),(2.79,s*.86,3.65,.44,.37),
            (3.1,s*.86,3.59,.34,.23)],coat)
        for j in [-1,0,1]:
            pebbles(.86*s+.235*j,3.57,3.018-.038*abs(j),.18,.21,.28,coat,6,4)
        pebbles(s*.88,6.53,1.271,.254,.294,.186,coat,9,5)
        pebbles(s*.892,6.498,1.403,.134,.188,.086,mane,8,4)
        pebbles(s*.21,5.76,2.409,.258,.206,.222,coat,7,5)
        pebbles(s*.354,6.121,2.117,.109,.064,.079,black,6,4)
        taperline((s*.12,6.155,2.167),(s*.59,6.266,1.903),.061,coat,6,.142)
        for j in range(10):
            t=j/9
            x=.23+.52*sin(pi*t)
            z=1.84-t*1.9
            y=6.56+.31*sin(t*1.46*pi)
            mid=((.944+.037*sin(j))*s,y-.281-.059*cos(j*2),z-.146)
            low=((1.076+.064*cos(j))*s,y-.967,z-.289-.114*sin(3*j))
            taperline((x*s,y,z),mid,.138,mane if j%2 else coat,6,.21)
            taperline(mid,low,.227,mane if j%2 else coat,6,.192)
            end=((1.174-.08*cos(8*t))*s,4.323+.391*sin(13*t),z-.556-.092*cos(j*4))
            taperline(low,end,.223,coat if j%3 else mane,6,.028)
            taperline(((1.118+.026*cos(j))*s,y-.367,z-.12),
                      ((1.261+.049*cos(j))*s,y-1.078,z-.296),.052,coat,4,.086)
            taperline(((1.261+.049*cos(j))*s,y-1.078,z-.296),end,.086,mane,4,.01)
        for j in range(5):
            taperline(((.16+.133*j)*s,5.29,1.77-j*.11),((.12+.163*j)*s,3.99+.119*cos(j),1.63-j*.09),.216,mane if j%2 else coat,6,.046)


def relief():
    panel(0,4.11,3.894,6.23,4.51,'303f3b')
    for s in (-1,1):
        box(3.145*s,4.04,3.937,.143,4.68,.19,bronze)
        box(0,6.317+2.263*s,3.937,6.31,.137,.22,bronze)
    # A bas-relief of spars and sails over closely grouped crew.
    for j in range(-2,3):
        a=j*1.28
        d=.62*cos(3.5*j)
        taperline((a,4.62,3.957),(a+d,8.07,3.957),.065,bronze)
        submit([(a,6.28,3.963),(a+d,8.07,3.963),(a+.98,6.76,4.034)],
            [(0,1,2)],'50615a')
    for j in range(-5,6):
        a=j*.519
        s=.32*sin(j*.87)
        y=5.58+.61*cos(j*1.47)
        taperline((a,4.19,4.032),(a+s,y+.44,4.025),.138,bronze,6,.24)
        taperline((a+s,y+.42,4.04),(a+.52,y+.76,4.076),.12,bronze,5,.062)
        pebbles(a+s,y+.627,4.041,.17,.205,.171,'55655b',6,4)
        taperline((a+s,y+.327,4.048),(a-.271,y-.06,4.083),.104,bronze,5,.064)
        taperline((a-.271,y-.06,4.083),(a+.152,y-.17,4.231),.072,bronze,5,.068)
        taperline((a+s-.143,y+.817,4.052),(a+s+.147,y+.752,4.059),.079,bronze,6)
        taperline((a+.42,y+.38,4.05),(a+.17,y+1.73,4.031),.039,bronze,4)
    for j in range(-7,8):
        box(j*.525,9.29,3.999,.257,.367,.481,marble)


def figure():
    # Plinth, coat tails, epaulettes, sword and bicorne in stone.
    profile(0,46.07,0,[(0,1.22,granite),(.15,1.4,marble),(.34,1.27,grey),
        (1.04,1.13,marble),(1.19,1.17,grey),(1.21,0,None)],16)
    for s in [-1,1]:
        pebbles(.309*s,47.38,.19+.26*s,.19,.125,.39,grey)
        taperline((.321*s,47.41,.24*s),(.293*s,48.44,.13*s),.155,grey,7,.213)
        taperline((.293*s,48.44,.13*s),(.241*s,49.24,0),.221,grey,7,.26)
        taperline((.41*s,48.18,-.29),(.329*s,49.56,-.2),.243,grey,6,.178)
        pebbles(.558*s,50.24,0,.247,.15,.242,'998e80')
    profile(0,49.04,0,[(0,.611,grey),(.47,.46,grey),(1.16,.592,grey),(1.28,.38,grey),
        (1.51,.237,grey),(1.73,.201,None)],10)
    taperline((-.57,50.17,0),(-.64,49.49,.25),.191,grey,8,.152)
    taperline((-.64,49.49,.25),(.072,49.86,.52),.157,grey,7,.107)
    taperline((.57,50.21,0),(.812,49.39,.24),.221,grey,8,.131)
    pebbles(.842,49.28,.243,.141,.201,.145,grey)
    rod((.886,49.44,.27),(.642,47.28,.36),.059,graphite,6)
    rod((.66,49.23,.29),(1.12,49.32,.25),.048,grey,6)
    pebbles(0,50.766,.071,.279,.432,.313,grey)
    pebbles(0,50.726,.36,.081,.108,.115,grey,6,4)
    for s in [-1,1]:
        taperline((0,51.26,.02),(.69*s,51.006,.039),.361,grey,8,.058)
        taperline((0,51.33,-.08),(.56*s,51.131,-.11),.307,grey,7,.097)


def monument():
    x,z=-481.26,-769.6
    yaw=-.292
    at(x,9.41,z,yaw)
    for j in range(7):
        w=22.8-j*1.07
        box(0,.266*j-.23,0,w,.48,w,'a39587' if j%3 else granite)
        box(0,.266*j+.171,0,w+.067,.079,w+.067,marble)
    for j in range(4):
        a=pi/4+pi/2*j+yaw
        at(x-9*sin(a),9.41,z+9*cos(a),a)
        lion()
    at(x,9.41,z,yaw)
    for y,h,d,c in [(1.84,.78,10.3,granite),(2.58,.62,9.43,marble),(3.2,6.13,7.7,'a29687'),
            (9.33,.33,8.14,granite),(9.66,.57,8.45,marble),(10.23,.48,7.65,granite),
            (10.71,.5,6.62,marble),(11.21,.79,5.96,granite)]:
        box(0,y,0,d,h,d,c)
    taper(0,3.13,0,9.26,.61,9.26,7.68,7.68,marble)
    for j in range(4):
        at(x,9.41,z,yaw+j*pi/2)
        relief()
    at(x,9.41,z,yaw)
    profile(0,12,0,[(0,2.75,granite),(.21,2.63,weather),(.29,2.65,quoin),
        (.46,2.57,granite),(.62,2.22,ashlar),(.79,2.27,marble),(.92,2.14,weather),
        (1.11,2.06,marble),(31.73,1.627,ashlar),(31.86,1.78,quoin),(32,1.85,bronze),
        (32.35,1.73,bronze),(33.41,2.09,bronze),(33.83,2.61,bronze),(33.91,0,None)],48)
    for j in range(24):
        a=tau*j/24
        u,v=cos(a),sin(a)
        taperline((2.044*u,13,2.044*v),(1.62*u,43.77,1.62*v),.052,weather,5)
        taperline((1.708*u,44.24,1.708*v),(2.349*u,45.32,2.349*v),.115,bronze,5,.201)
        taperline((2.349*u,45.32,2.349*v),(2.666*u,45.18,2.666*v),.202,bronze,5,.063)
        if j%3!=0:continue
        pebbles(2.73*u,45.58,2.73*v,.345,.351,.336,bronze,7,5)
        taperline((1.71*u,44.33,1.71*v),(2.716*u,45.68,2.716*v),.249,bronze,6,.296)
    box(0,45.791,0,5.59,.253,5.59,granite)
    box(0,46.016,0,5.77,.212,5.77,marble)
    figure()


def basin():
    # A square with four projecting semicircular lobes (OSM 10515369/26095439).
    ring=[]
    for j in range(4):
        c,s=cos(j*pi/2),sin(j*pi/2)
        for k in range(15):
            a=pi*(k/14-.5)
            u,v=9+5.11*cos(a),5.11*sin(a)
            ring.append((c*u-s*v,s*u+c*v))
        ring.append((c*9-s*9,s*9+c*9))
    n=len(ring)
    edges=[(-.71,1,granite),(.04,1,marble),(.09,.983,granite),(.38,.971,weather),(.43,.986,ashlar),
           (.52,.991,quoin),(.56,.984,marble),(.58,.954,weather),(.46,.947,grey),(.423,.946,None)]
    for (a,r,c),(b,t,_) in zip(edges,edges[1:]):
        pts=[(x*f,y,z*f) for y,f in ((a,r),(b,t)) for x,z in ring]
        submit(pts,[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)],c)
    # Gently varied normals break up the sky reflection. Start underneath the
    # plinth so no central fan of thin triangles is needed.
    previous=[]
    for j in range(17):
        pts=[]
        for i,(x,z) in enumerate(ring):
            t=.218+(.954-.218)*j/16
            if 0<j<16:t+=.012*cos(3.93*i+j*.24)
            h=.455+.013*sin(j*2.69+i*.44)+.009*cos(j*3.28-i*2.01)
            pts.append((t*x,h,t*z))
        if previous:
            tone='426f72' if j<=2 else ('4d8084' if j%3 else water)
            submit(previous+pts,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],tone)
        previous=pts
    for j in range(4):
        ripple(0,0,3.75+j*1.113,.082+.032*sin(j),j)
        for x in (-8.57,8.57):ripple(x,0,1.73+j*.241,.061,j+x)
    for j in range(4):
        for t in (-1,1):ripple(7.1*t,-.17,.413+.288*j,.036,j,2.7)


def ripple(x,z,r,d,phase,extent=5.8):
    # Broken caustic arcs of alternating bright and dark water.
    for j in range(6):
        a=phase+j*extent/6
        for k in range(3):
            b=a+k*.19
            v=r+.016*sin(j+13*phase)
            q=d*sin((k+.5)*pi/3)
            p=[(x+f*cos(t),.472+.006*(j%2),z+f*sin(t)) for f,t in (
                (v,b),(v,b+.201),(v+q,b+.201),(v+q,b))]
            submit(p,[(0,1,2,3)],spray if j%3==0 else '739aa1')


def triton(s):
    # Paired patinated Tritons on bronze dolphins, tails meeting the waves.
    col='416c65'
    x=10.34*s
    loft([(-1.51,x,1.29,0,0),(-1.31,x,1.21,.332,.239),(-1.04,x,1.03,.488,.388),
          (-.51,x,1.01,.591,.472),(.21,x,.818,.519,.429),(.77,x,.748,.366,.319),
          (1.29,x,.953,.199,.201),(1.619,x,1.345,.116,.133)],col,10)
    for j in (-1,1):
        pebbles(x+.38*j,1.183,-1.081,.067,.058,.079,'284341',7,4)
        taperline((x+.12*j,.78,-.019),(x+.779*j,.832,.418),.153,col,6,.034)
    taperline((x,1.18,-1.079),(x,1.24,-1.667),.158,col,7,.078)
    pebbles(x-.641*s,.74,-.16,.65,.423,.699,col)
    pebbles(x-.22*s,1.059,.297,.402,.378,.441,col)
    # Deliberate counter-twist between waist and shoulders.
    taperline((x-.52*s,.641,.51),(x,1.251,.08),.384,col,9,.196)
    taperline((x,1.17,.105),(x+.088*s,1.67,.111),.234,col,9,.218)
    taperline((x+.061*s,1.49,.11),(x-.088*s,1.929,.098),.218,col,9,.282)
    pebbles(x-.073*s,1.811,.109,.264,.223,.352,col,9,5)
    taperline((x-.102*s,1.894,.111),(x-.149*s,2.157,.131),.163,col,8,.139)
    pebbles(x-.194*s,2.216,.104,.187,.247,.198,col,9,6)
    pebbles(x-.079*s,2.333,.115,.201,.211,.248,'3e5a54',9,5)
    pebbles(x+.088*s,2.235,.117,.145,.221,.226,col,8,4)
    pebbles(x-.371*s,2.177,.077,.069,.069,.081,col,7,4)
    for j in [-1,1]:
        a=(x-.06*s,1.861,.123+.27*j)
        b=(x-.423*s,1.642,.116+.475*j)
        c=(x-.798*s,1.187,.098+.366*j)
        pebbles(*a,.142,.121,.156,col,7,4)
        taperline(a,b,.124,col,7,.092)
        taperline(b,c,.101,col,7,.072)
        pebbles(*c,.09,.12,.072,col,7,4)
        taperline((x,1.343,1.598),(x+.461*j,1.518,1.892),.128,col,7,.035)
        for k in range(3):
            taperline((x+.031*s,2.315,.19*j+.102),
                      (x+.147*s,1.954+.116*k,.171*j+.112),.079,col,5,.036)
    def jet(t):
        return x-.375*s-2.894*t*s,2.112+1.81*t-3.51*t*t,.073-.262*t
    for j in range(14):
        taperline(jet(j/14),jet((j+1)/14),.026+.005*cos(j),spray,4)


def mist(x,y,z,r,h):
    # Tiny vertical spray clusters glint at oblique angles against the sky.
    for j in range(2):
        a=j*pi/2
        u,v=r*cos(a),r*sin(a)
        submit([(x-u,y,z-v),(x,y+h,z),(x+u,y,z+v),(x,y-h,z)],
               [(0,1,2,3)],spray)


def fountain(x,y,z):
    at(x,y,z,-.286)
    basin()
    stone='b18e5c'
    lip='c0a275'
    profile(0,0,0,[(.34,3.59,grey),(.61,3.73,granite),(.74,3.71,stone),(.88,3.23,lip),
        (.99,3.34,stone),(1.36,3.31,lip),(1.41,3.39,lip),(1.52,3.34,stone),(1.62,3.17,lip),
        (1.75,3.27,stone),(1.81,3.14,weather),(1.83,1.64,stone),(2.38,.96,weather),
        (2.53,1.21,stone),(2.71,1.93,stone),(3.02,2.38,lip),(3.15,2.53,lip),
        (3.26,2.56,water),(3.23,0,None)],40)
    # Water overflowing the lip in thin broken groups. Avoid the perfectly
    # regular, solid strips that look like supports under the raised bowl.
    for j in range(97):
        a=tau*j/97+.017*cos(j*73)
        u,v=cos(a),sin(a)
        def strand(t):
            r=2.534+(.482+.041*cos(j*83))*t
            b=(.027+.015*sin(317*j))*(1-.553*t)
            y=3.245-1.515*t*t+.027*sin(313*j)*t
            return [(u*r-v*i,y,v*r+u*i) for i in (-b,b)]
        for k in range(4):
            submit(strand(k/4)+strand((k+1)/4),[(0,2,3,1)],spray if k%3 else 'a9c0c1')
        if j%3==0:
            mist(3.039*u,1.837,3.039*v,.041,.118)
        if j%2:continue
        # Low-frequency head differences and wind drift across the bouquet.
        h=10.91+2.83*sin(j*9.641)+1.37*cos(j*3.114)
        def plume(t):
            r=(.995+.467*sin(6.62*j))*t+.029*sin(t*31+j)
            return u*r+.09*t,3.246+h*t*(1-t),v*r+.162*t
        for k in range(7):
            p=plume(k/7)
            q=plume((k+1)/7)
            taperline(p,q,.046-.004*k,spray if j%3 else 'd4e6e7',3,.037-.004*k)
        mist(*plume(.521),.041,.124)
        mist(*plume(.618),.039,.082)
        if j%4==0:mist(1.107*u,3.416,1.107*v,.061,.2)
    for s in [-1,1]:triton(s)


def build():
    gallery()
    st_martin()
    monument()
    fountain(-514.57,9.79,-795.76)
    fountain(-466.01,9.72,-809.92)
    export('trafalgar')
