"""Tower Bridge in survey space. Axis from OSM 757082420 and the carriageways.
DSM centre samples are only reliable outside the roof and high walkway shadows.
"""
from common import *
from random import Random

X,Z,ROT=3173.07,-615.04,.3721
ashlar='968e85'
warm='b5afa7'
silica='918d87'
cut='ccc8bd'
recess='433f3d'
glass='344451'
rail='70b7d7'
dark='695b50'
cream='dbd3c2'
shale='374044'
blue='388eac'
blue_hi='81bed5'
iron='163d63'
white='edf1e8'
copper='884433'
scarlet='b03431'
base='75665b'
tide='46493a'
deck_mat='45414a'

def reset():
    at(X,0,Z,ROT)

def frame(x,z,a=0):
    at(X+x*cos(ROT)-z*sin(ROT),0,Z+x*sin(ROT)+z*cos(ROT),ROT+a)

def y(s):
    return 13.64-.0137*abs(s)-.0115*max(0,s-46)

def panel(x0,x1,z0,z1,dh,depth,col):
    pts=[(x,y(z)+dh+offset,z) for offset in (-depth,0) for x,z in ((x0,z0),(x1,z0),(x1,z1),(x0,z1))]
    submit(pts,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],col)

def railings(a,b,sign):
    # Narrow blades with a larger section in the direction of traffic.
    # A folded section gives both faces a lit edge, with no buried caps.
    x=5.14*sign
    panel(x-.04,x+.04,a,b,1.27,.073,rail)
    panel(x-.03,x+.03,a,b,.32,.052,blue)
    n=round((b-a)*7)
    for i in range(n):
        z=a+(i+.5)*(b-a)/n
        yy=y(z)
        # Do not embed pales in the thicker support stanchions.
        if abs(z%2-1)<.055:continue
        ring=[(-.019,-.01),(.019,-.01),(.019,.01),(-.019,.01)]
        vs=[(x+dx,yy+h,z+dz) for h in (.317,1.205) for dx,dz in ring]
        submit(vs,[(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],rail)

def carriageway():
    reset()
    spans=[-163,-139,-41,0,41,46,139,158]
    for a,b in zip(spans,spans[1:]):
        panel(-9.15,9.15,a,b,0,1.29,deck_mat)
        for sign in [-1,1]:
            x=sign*7.04
            panel(x-1.93,x+1.93,a,b,.18,.24,'a59584')
            panel(x-2.05,x+2.05,a,b,.065,.22,base)
            for f in [4.64,4.83]:
                panel(sign*f-.055,sign*f+.055,a,b,.016,.01,scarlet)
            for f,height,w,colour in [(8.82,.44,.24,blue),(8.82,1.52,.16,blue_hi),(9.1,-.17,.37,iron),(9.15,-.99,.32,blue)]:
                panel(f*sign-w/2,f*sign+w/2,a,b,height,.21,colour)
            railings(a,b,sign)
            panel(8.8*sign-.037,8.8*sign+.037,a,b,1.33,.922,'bcd2d5')
            panel(8.8*sign-.11,8.8*sign+.11,a,b,1.534,.048,rail)
            panel(8.8*sign-.128,8.8*sign+.128,a,b,.48,.083,blue_hi)
    for j in range(-27,27):
        a=j*6
        panel(-.074,.074,a,a+2.8,.018,.012,cream)
    for s in range(-161,158,2):
        yy=y(s)
        for sign in [-1,1]:
            box(5.14*sign,yy+.12,s,.082,1.153,.076,blue)
            box(5.14*sign,yy+.18,s,.09,.051,.23,iron)
            pin(8.8*sign,yy+.15,s,.094,1.35,blue,8)
            for d in [-1,1]:
                x=8.747*sign
                rod((x,yy+.46,s+d*.11),(x,y(s+d)+1.3,s+d*.92),.07,white,4)
                rod((x,yy+1.3,s+d*.11),(x,y(s+d)+.46,s+d*.92),.07,white,4)
                box(8.726*sign,y(s+d*.5)+.794,s+d*.51,.09,.16,.16,white)
            if s%4==1:
                box(9.22*sign,yy-1.04,s,.28,.82,.28,blue_hi)
                pin(8.83*sign,yy+1.52,s,.109,.108,lit)
            if s%14==1 and abs(s)>5 and abs(abs(s)-41)>6 and abs(s)<136:
                x=8.56*sign
                pin(x,yy+.08,s,.157,1.32,iron)
                pin(x,yy+1.4,s,.115,3.53,blue,8,.073)
                pin(x,yy+4.86,s,.25,.12,gold)
                pin(x,yy+4.98,s,.22,.54,lit,8,.35)
                pin(x,yy+5.52,s,.394,.41,iron,8,.037)
    # Longitudinal bridge girders, plus bascule joints.
    for x in (-8.6,-3,3,8.6):
        for s in (-1,1):
            rod((x,9.1,s*34),(x,12,0),.46,blue,4)
            for a in range(0,33,3):
                rod((x,12-a*.085,s*a),(x,12.15,s*(a+3)),.115,blue_hi,5)
    for z in [-34,0,34]:
        box(0,y(z)+.014,z,10,.009,.138,iron)

def pier(z):
    for band,(offset,h,r,mat) in enumerate([(-2,4.82,1.03,tide),(2.82,.64,1.018,dark),(3.46,7.4,1,base),(10.86,1.22,1.016,ashlar),(12.08,.56,1.04,cream)]):
        n=24
        points=[(cos(tau*j/n)*18.9*r*k,offset+dy,sin(tau*j/n)*10*r*k+z) for k,dy in [(1,0),(.982,h)] for j in range(n)]
        submit(points,[(j,j+n,n+(j+1)%n,(j+1)%n) for j in range(n)]+[tuple(reversed(range(n,n*2)))],mat)
    # Dress the upstream and downstream joints of the caisson with
    # short blocks whose vertical faces follow the ellipse in each course.
    for row in range(8):
        h=3.464+row*.917
        for j in range(32):
            a=tau*(j+.5*(row%2))/32
            k=1.003-.018*(row*.917/7.4)
            def point(angle,dy,dh):
                return 18.9*cos(angle)*dy,h+dh,10*sin(angle)*dy+z
            pts=[point(a+step*tau/32,k+rad,dh) for dh,rad in
                 [(0,-.002),(.047,.005),(.876,.003),(.91,-.004)] for step in (.006,.994)]
            submit(pts,[(0,2,3,1),(2,4,5,3),(4,6,7,5)],['8d8278','948b7e','897f74','968981'][(row*3+j)%4])
    for s in [-1,1]:
        # Glazed control rooms and the small service gallery on the
        # water side, inside the masonry apron.
        x=s*14.12
        box(x,12.619,z,4.394,1.07,8.532,ashlar)
        box(x,13.689,z,4.211,2.517,8.28,glass)
        box(x,16.201,z,4.69,.267,8.713,iron)
        taper(x,16.466,z,4.563,.292,8.644,3.73,7.938,shale)
        for i in (-1,1):
            for h in (13.699,15.733):
                box(x+i*2.151,h,z,.112,.134,8.366,cut)
                box(x,h,z+i*4.162,4.27,.134,.115,cut)
            for j in range(5):box(x-2.11+j*1.055,13.694,z+i*4.163,.118,2.531,.11,warm)
            for j in range(-3,4):box(x+i*2.151,13.694,z+j*1.051,.101,2.531,.101,cut)
        for k in range(14):
            a=pi*(k-7)/21
            b=pi*(k-6)/21
            u,t=x+s*3.906*cos(a),z+6.182*sin(a)
            v,r=x+s*3.906*cos(b),z+6.182*sin(b)
            pin(u,12.523,t,.049,1.253,white,4)
            for h in (13.053,13.763):rod((u,h,t),(v,h,r),.047,cut,4)

def suspension(d):
    reset()
    # Two riveted suspension chains on each side. Lattice narrows over the sag.
    def f(z):
        t=(z-102)/61
        return y(d*z)+5.3+25.35*t*t
    for sign in [-1,1]:
        x=8.13*sign
        for j in range(32):
            z=41+3*j
            for dh in (0,2.46):
                def chain(s):return x,f(s)+dh,d*s
                rod(chain(z),chain(z+3),.368,blue,8)
                rod((x+.27*sign,f(z)+dh+.21,d*z),(x+.27*sign,f(z+3)+dh+.21,d*(z+3)),.113,blue_hi,6)
                # The flanges along the inside of both plates are most
                # visible from the pavement directly below the sag.
                edge=x-.341*sign
                for offset in (-.196,.196):
                    # Thin the lip into the narrow bearing, past the final
                    # lattice joint. The round chain still carries on into
                    # its anchorage inside the masonry.
                    if z>=134:continue
                    end=.704 if z==131 else 1
                    rod((edge,f(z)+dh+offset,d*z),
                        (edge,f(z+3)+dh+end*offset,d*(z+3)),.069,rail,4,.069*end)
                if 79<=z<=125:
                    for jn in range(6):
                        q=z+(jn+.5)*.5
                        rod((x-.324*sign,f(q)+dh,d*q),(x-.409*sign,f(q)+dh,d*q),.043,blue_hi,5,.024)
                for k in (0,.5):
                    s=z+3*k
                    rod((x+.31*sign,f(s)+dh,d*s),(x+.398*sign,f(s)+dh,d*s),.068,iron,6)
            for side in (-1,1):
                i=z+1.5*(1+side)
                # The return diagonal would intersect the back of the
                # recess instead of reaching its lower plate.
                if i>=134:continue
                rod((x,f(i)+.12,d*i),(x,f(z+1.5)+2.46,d*(z+1.5)),.108,white,6)
            for s,h in [(z+1.5,2.19),(z,.26)]:
                if s>=134:continue
                box(x,f(s)+h-.188,d*s,.377,.376,.448,white)
                rod((x-.197*sign,f(s)+h,d*s),(x-.243*sign,f(s)+h,d*s),.061,base,5)
            if j%2 and j>1 and z<134:
                s=z*d
                pin(x,y(s),s,.101,f(z)-y(s),white)
                pin(x,f(z)-.62,s,.224,.85,blue,8)
                pin(x,y(s),s,.216,1.35,blue)
        s=d*101
        rod((x,f(101)+1.22,s),(x+sign*.48,f(101)+1.22,s),1.31,iron,20)
        rod((x+sign*.48,f(101)+1.22,s),(x+sign*.54,f(101)+1.22,s),1.08,white,20)
        box(x+sign*.56,f(101)+.27,s,.11,1.92,.33,scarlet)
        box(x+sign*.57,f(101)+1.12,s,.11,.33,1.91,scarlet)

def arris(x,b,z,width,h,c):
    """Weathered head moulding, chamfered on both exposed edges."""
    taper(x,b,z,width,h*.31,.14,width+.13,.31,c)
    box(x,b+h*.31,z,width+.13,h*.46,.31,c)
    taper(x,b+h*.77,z,width+.13,h*.23,.31,width-.02,.18,c)

def coursing(w,lo,hi,left,right,seed):
    """Hammer-dressed blocks, broken bond. Keep a dark joint at each return."""
    rng=Random(seed)
    n=max(1,round((hi-lo)/.456))
    gap=.016
    for row in range(n):
        b=lo+(hi-lo)*row/n+gap
        t=lo+(hi-lo)*(row+1)/n-gap*.5
        x=left
        while x<right-.2:
            end=x+rng.uniform(.69,1.24)*(.57 if x==left and row%2 else 1)
            if end>right-.39:end=right
            u,v=x+gap,end-gap
            q=w+rng.uniform(.031,.066)
            # Carved stone returns and projecting bays entirely cover some
            # dressed blocks. Omit these buried surfaces before packing.
            if w>5:
                if b>=26.25 and t<=34.47 and u>=-2.47 and v<=2.47:
                    x=end
                    continue
                if b>=27.9 and t<31.22 and u>=-5.3 and v<=5.3:
                    x=end
                    continue
                if b>36.63 and t<41.33 and u>=-2.42 and v<=2.42:
                    x=end
                    continue
                if b>46.43 and t<51.89 and u>=-5.22 and v<=5.22:
                    x=end
                    continue
            pts=[(u,b,w-.012),(v,b,w-.012),(v,t,w-.012),(u,t,w-.012),
                 (u+.021,b+.023,q),(v-.025,b+.018,q-.004),(v-.021,t-.027,q+.008),(u+.024,t-.024,q-.016)]
            color=rng.choice(('9f9b93','aba79e','a6a098','95938d','a19f95','aaa599'))
            submit(pts,[(4,5,6,7),(1,2,6,5),(0,4,7,3),(0,1,5,4),(2,3,7,6)],color)
            x=end

def cusp(x,b,z,width,h,r,c):
    """Pointed trefoil. Backing is recessed into the sill assembly."""
    for sign in (-1,1):
        a=(x+sign*width*.46,b,z)
        for u,v in ((.41,.43),(.27,.77),(0,1)):
            end=(x+sign*width*u,b+h*v,z)
            # Cross sections are visible only from the front and returns.
            ax,ay,_=a
            ex,ey,_=end
            dx=ex-ax;dy=ey-ay
            length=sqrt(dx**2+dy**2)
            q=r*dy/length;p=-r*dx/length
            vs=[(u+q*d,v+p*d,z+e) for u,v in [(ax,ay),(ex,ey)]
                for d,e in [(-1,-r),(1,-r),(0,r)]]
            submit(vs,[(0,2,5,3),(1,4,5,2)],c)
            a=end

def lights(x,b,z,width,h,n,fire=-1,peaked=False):
    """Recessed mullioned lights with pointed stone heads and set-back glass."""
    sill=.24
    box(x,b-.06,z-.085,width+.31,h+.17,.19,recess)
    cell=width/n
    for i in range(n):
        u=x+(i-(n-1)*.5)*cell
        # Warm rooms have a strip of shade behind the tracery.
        if i==fire:
            box(u,b+.07,z+.038,cell-.105,h-.54,.048,'!ad8d6e')
        elif i%3==0:
            box(u,b+.07,z+.038,cell-.092,h-.54,.048,glass)
        cusp(u,b+h-.63,z+.17,cell,.57,.061,cut)
        for s in [-1,1]:
            rod((u+s*cell*.414,b+h-.56,z+.148),(u+s*cell*.215,b+h-.342,z+.156),.028,cut,4)
    for j in range(n+1):
        outer=j==0 or j==n
        u=x+width*(j/n-.5)
        box(u,b,z+.124,.213 if outer else .089,h,.34 if outer else .176,warm if outer else cut)
    for d in ([.403,.694] if h>=3.68 else [.601]):
        box(x,b+h*d,z+.116,width,.091,.188,cut)
    arris(x,b-sill,z+.197,width+.51,sill,cut)
    arris(x,b+h,z+.184,width+.37,.248,cut)
    if peaked:
        for s in (-1,1):
            for g in (0,.137):
                rod((x+s*(width*.52+.09),b+h+.087,z+.13+g),(x,b+h+.83,z+.13+g),.113,cut,5)
            box(x+s*(width*.5+.151),b+h-.41,z+.22,.13,.536,.184,warm)
        pin(x,b+h+.75,z+.189,.082,.44,cream,5)
    else:
        for s in (-1,1):
            u=x+s*(width*.5+.175)
            taper(u,b+h-.041,z+.183,.184,.572,.247,.06,.1,cut)

def gallery(b,z,width,n,openwork):
    """Carved panels and stepped support corbels of a shallow projecting bay."""
    box(0,b,z,width,.96,.54,recess if openwork else '887d72')
    arris(0,b-.18,z+.25,width+.32,.258,cream)
    arris(0,b+.83,z+.241,width+.32,.18,warm)
    cell=width/n
    for i in range(n):
        u=cell*(i-(n-1)/2)
        for s in (-1,1):
            rod((u,b+.086,z+.324),(u+s*cell*.45,b+.834,z+.324),.051,cut,4)
        cusp(u,b+.103,z+.326,cell,.592,.062,warm)
    for i in range(n+1):
        u=cell*(i-n/2)
        if i%2 and i!=n:continue
        box(u,b,z+.309,.168,.907,.205,cut)
        taper(u,b-1.01,z-.048,.174,.846,.25,.43,.893,warm)
        box(u,b-.465,z+.305,.465,.172,.38,cut)
        rod((u,b-.3,z+.484),(u,b-.3,z+.58),.122,warm,6,.074)

def oratory(x,b,w):
    """Polygonal empty statue canopies flanking the lower five-light window."""
    for h,r,m,c in [(0,.39,.237,base),(.237,.48,.38,warm),(.617,.68,.125,dark),(.742,.79,.26,cut)]:
        pin(x,b+h,w+.12,r,m,c,8,r*1.103)
    box(x,b+.987,w+.093,1.33,2.74,.128,'716d64')
    for sign in (-1,1):
        u=x+sign*.602
        pin(u,b+.988,w+.593,.127,2.51,warm,6)
        pin(u,b+3.49,w+.593,.199,.163,cream,6)
        rod((u,b+3.625,w+.548),(x,b+4.749,w+.548),.129,warm,5)
    cusp(x,b+3.01,w+.587,1.31,1.001,.117,cream)
    taper(x,b+3.927,w+.321,1.414,1.081,1.01,.127,.649,cut)
    pin(x,b+4.993,w+.487,.07,.39,warm,6)

def facade(w):
    # A wider pair of bays frames the central oriel on the carriageway faces.
    for b,t in [(23.44,25.249),(26.724,34.836),(36.03,43.929),(45.132,52.827)]:
        coursing(w,b,t,-8.22,8.22,int(t*10))
    for sign in (-1,1):
        oratory(sign*6.532,26.177,w)
        lights(sign*4.025,27.82,w+.173,2.62,3.46,3)
        lights(sign*5.196,36.545,w+.151,1.84,3.168,2,1 if sign>0 else -1)
        u=sign*5.196
        pin(u,39.92,w+.345,.154,.886,warm,6,.041)
        for dh,r in [(.217,.2),(.585,.182)]:
            pin(u,39.92+dh,w+.345,r,.136,cut,6,.09)
        # Corbelled returns of the central oriel.
        box(sign*2.46,25.77,w+.38,.311,8.91,1.072,cut)
        taper(sign*2.46,24.87,w+.38,.224,.914,.433,.43,1.08,warm)
    box(0,26.17,w+.338,4.985,8.4,.874,warm)
    lights(0,27.82,w+.818,4.46,4.118,5,1)
    gallery(26.454,w+.821,4.77,6,False)
    for s in (-1,1):
        box(s*4.091,26.457,w+.352,2.98,1.004,.229,warm)
        for k in range(3):
            cusp(s*(3.11+k*.97),26.579,w+.535,.951,.762,.109,cream)
    # The spandrel doubles as the springing for the balcony corbels.
    for i in (-1,0,1):
        x=1.467*i
        box(x,32.639,w+.812,1.241,1.683,.164,silica)
        for s in (-1,1):
            box(x+s*.652,32.453,w+.943,.146,2.023,.226,cut)
        cusp(x,33.458,w+.994,1.159,.763,.11,cut)
        rod((x,33.433,w+.856),(x,33.433,w+1.08),.441,warm,8,.329)
        for j in range(6):
            angle=pi*j/3
            rod((x,33.433,w+1.083),(x+.415*sin(angle),33.433+.415*cos(angle),w+1.084),.043,cut,4,.114)
    gallery(35.279,w+1.113,5.291,6,True)
    box(0,34.546,w+.473,5.471,.651,1.512,warm)
    box(0,35.139,w+.415,5.703,.232,1.971,cut)
    lights(0,36.46,w+.197,4.792,4.885,5,peaked=True)
    for s in [-1,1]:
        box(s*2.749,35.096,w+1.213,.38,1.46,.481,cut)
        taper(s*2.749,36.556,w+1.213,.425,.551,.566,.081,.113,cream)
        box(s*4.011,46.398,w+.179,2.641,5.997,.431,warm)
        lights(s*4.011,47.169,w+.445,2.036,4.152,2)
    box(0,45.982,w+.471,5.36,6.241,1.01,warm)
    gallery(45.89,w+1.091,5.31,6,True)
    for s in [-1,1]:lights(s*1.31,47.169,w+1.014,2.084,4.152,2)
    for k in [25.224,26.411,34.697,35.693,43.795,44.882,52.736,53.844]:
        arris(0,k,w+.3,17.217,.223,warm if k<40 else cut)

def gothic(x,b,z,w,h,fire=False):
    """Two mullions, blind tracery and a peaked archivolt on a +Z elevation."""
    mat='!ad8d6e' if fire else window
    box(x,b,z,w,h,.17,mat)
    for s in (-1,1):
        box(x+s*(w/2+.083),b,z+.065,.18,h,.23,warm)
        box(x+s*w*.177,b,z+.12,.077,h,.12,cream)
        rod((x+s*w*.58,b+h,z+.11),(x,b+h+.72,z+.11),.122,cream,5)
    box(x,b+h*.64,z+.11,w,.086,.15,cream)
    box(x,b-.23,z+.065,w+.55,.21,.49,cream)
    box(x,b+h,z+.1,w+.33,.13,.22,ashlar)

def barrel(x,z,foot,top,r,depth,width,n,head):
    """Elliptical vault, keyed facing stones and radial joints in the reveal."""
    for j in range(n):
        a,b=j*pi/n,(j+1)*pi/n
        def pt(angle,dr=0):
            return x+(r+dr)*cos(angle),foot+(top-foot+dr)*sin(angle)
        def block(lo,hi,k,l,c):
            points=[(u,v,f) for f in [k,l] for u,v in [lo[0],hi[0],hi[1],lo[1]]]
            submit(points,[(3,2,1,0),(4,5,6,7),(3,0,4,7),(1,2,6,5),(0,1,5,4),(2,3,7,6)],c)
        u,v=pt(a);w,t=pt(b)
        block(((u,v),(w,t)),((u,head),(w,head)),z-depth,z+depth,ashlar)
        for d in (-1,1):
            f=z+d*depth
            key=j==n//2
            joint=.002 if n>12 else .008
            block((pt(a+joint,-.029),pt(b-joint,-.029)),
                  (pt(a+joint,width*(1.3 if key else 1)),pt(b-joint,width*(1.3 if key else 1))),
                  f,f+d*(.32 if key else .226),cream if key or j%4==0 else warm)
            for dr,size,c in [(-.033,.097,cream),(width,.062,cream),(width+.069,.057,dark)]:
                m,h=pt(a,dr);o,p=pt(b,dr)
                rod((m,h,f+.21*d),(o,p,f+.21*d),size,c,7)
        for dz in ([-depth+.23,0,depth-.23] if r<2 else [(depth-.39)*k/3 for k in range(-3,4)]):
            rod((u,v,z+dz),(w,t,z+dz),.106 if r>2 else .049,iron if r>2 else warm,6)
            if r>2:
                rod((u,v-.066,z+dz),(w,t-.066,z+dz),.053,blue,5)
        if j%2==1:rod((u,v,z-depth),(u,v,z+depth),.013,base,4)

def arch(x,z,foot,top,radius,edge,thickness):
    head=top+.4
    barrel(x,z,foot,top,radius,thickness,.51,23,head)
    # Separate pedestrian openings beneath each tower. The masonry footing
    # starts outside each line of railings. Aligned with clearance.ts.
    for s in (-1,1):
        depth=thickness if thickness>5 else 4.555
        low=y(z)+2.76
        barrel(6.96*s,z,low,low+1.15,.96,depth,.28,11,head)
        for a,b in [(radius,6),(7.92,edge)]:
            box(s*(a+b)/2,9.38,z,b-a,head-9.38,2*depth,ashlar)
        for d in (-1,1):
            face=z+depth*d
            for i in range(7):
                base_y=y(z)-.22+.68*i
                for a,b in [(radius,6),(7.93,edge)]:
                    box(s*(a+b)*.5,base_y,face+.036*d,b-a-.022,.65,.172,cream if i==2 else warm)
            box(s*(radius+6)*.5,foot-.27,face+.12*d,6-radius+.18,.28,.351,cream)
            for u in [radius+.07,5.93,7.99]:
                rod((s*u,y(z)+.06,face+.151*d),(s*u,(foot if u<5.85 else low)-.114,face+.151*d),.098,cream,7)
            box(6.96*s,low+1.65,face,2.14,.22,.491,cream)
            for j in range(6):
                box(s*(6.96+(j-2.5)*.32),low+1.887,face+d*.133,.19,.246,.39,warm)
            for j in (0,.34,.68):
                box(s*(radius+6)/2,foot-1.36+j,face+d*.075,6-radius+.05,.174,.28,cut)
            # Bracket lamps to either side of each roadway.
            u=s*5.79
            box(u,foot-1.36,face+.23*d,.24,.71,.26,iron)
            rod((u,foot-1,face+.31*d),(u,foot-1,face+.95*d),.074,iron)
            rod((u,foot-1.21,face+.37*d),(u,foot-.96,face+.8*d),.048,iron)
            pin(u,foot-.98,face+.9*d,.197,.09,gold)
            pin(u,foot-.89,face+.9*d,.16,.473,lit,8,.243)
            pin(u,foot-.417,face+.9*d,.268,.274,iron,8,.05)
        for d in [-.65,.65]:
            # Flush vault lights inside the side passages.
            box(s*6.96,low+.99,z+d*depth,.223,.11,1.06,lit)

def cartouche(x,b,z):
    outline=[(-.61,.95),(0,1.12),(.61,.95),(.54,.21),(.37,-.17),(0,-.54),(-.37,-.17),(-.54,.21)]
    for i,(scale,c) in enumerate([(1.32,base),(1.23,cream),(1.05,iron),(.93,blue)]):
        face=[(x+u*scale,b+v*scale,z+.046*i) for u,v in outline]
        submit(face,[tuple(range(8))],c)
    for j in range(8):
        a=j*pi/4
        p=(x+.35*sin(a),b+.44+.35*cos(a),z+.218)
        rod((x,b+.44,z+.21),p,.055,gold,4,.117)
    rod((x,b+.44,z+.18),(x,b+.44,z+.33),.16,cream,8,.096)

def bearing(x,z):
    """Gothic chain saddle on the river-facing side of each abutment."""
    box(x,21.624,z+.123,1.76,2.851,.243,recess)
    for sign in (-1,1):
        box(x+sign*.924,21.522,z+.154,.274,2.477,.483,warm)
        box(x+sign*.986,23.742,z+.238,.514,.173,.558,cut)
        for a in range(4):
            u=a*pi/8
            v=(a+1)*pi/8
            for r,k,c in [(.814,.059,cream),(.997,.135,warm),(1.182,.086,base)]:
                start=(x+sign*r*cos(u),23.659+r*1.284*sin(u),z+.391)
                end=(x+sign*r*cos(v),23.659+r*1.284*sin(v),z+.391)
                rod(start,end,k,c,6)
    arris(x,21.444,z+.242,2.46,.201,cream)
    box(x,21.711,z+.286,1.396,.245,.579,iron)
    for i in (-1,1):
        box(x+i*.489,21.943,z+.397,.183,.603,.439,blue)
        rod((x+i*.489,22.34,z+.605),(x+i*.489,22.34,z+.701),.088,blue_hi,6)

def gateway(w,z,back):
    # Shoulder pads are deeper than the central arch. The outer portals
    # have paired lights, the inside portals take the suspension chains.
    for s in (-1,1):
        wing=s*8.435
        coursing(w,18.84,24.676,s*8.43-2.6,s*8.43+2.6,int(z)+s)
        for u in [5.749,10.917]:
            box(s*u,11.132,w+.028,.431,13.586,.453,warm)
            for h in [12.4,14.2,17.2,21.37,24.06]:arris(s*u,h,w+.211,.391 if u<6 else .551,.251,cut)
        for u in (8.919,10.027):
            lights(s*u,12.889,w+.155,.684,3.402,1)
        if back:
            bearing(s*8.13,w)
            lights(s*9.981,19.567,w+.146,.746,3.433,1)
        else:
            for dx in (-1.109,1.109):
                lights(wing+dx,19.338,w+.172,1.527,3.791,2,0 if s*dx>0 else -1)
            # A rounded shaft between the two pairs of windows.
            pin(wing,y(z)+.251,w+.112,.279,24.72-y(z)-.251,warm,12)
            for b in (13.454,16.681,18.637,22.307,24.433):
                pin(wing,b,w+.112,.336,.172,cut,12)
            taper(wing,24.228,w+.187,.643,.682,.539,.29,.33,cream)
            pin(wing,24.878,w+.173,.182,1.393,cream,8,.036)
        for k in range(8):
            u=s*(6.026+.691*k)
            if back and abs(abs(u)-8.13)<1.088:continue
            taper(u,24.094,w+.283,.184,.702,.289,.424,.758,warm)
            box(u,24.543,w+.408,.416,.156,.507,cut)
        for k in range(7):
            u=s*(6.22+.734*k)
            box(u,25.45,w-.12,.461,.81,.581,warm)
            box(u,26.26,w-.12,.518,.093,.633,dark)
        for b in (18.451,18.922,24.753,25.388):
            arris(wing,b,w+.294,5.787,.173,cut)
    # Narrow rooms above the arch springings with leaded lights.
    for h,c in [(23.62,dark),(23.82,cream),(24.39,warm)]:
        box(0,h,3.95,11.7,.21,.66,c)
    for k in range(-5,6):
        box(k,24.55,3.81,.63,.71,.72,cream)
        box(k,25.26,3.81,.68,.087,.791,dark)
    for k in [-4.136,4.136]:
        lights(k,21.738,3.998,1.921,1.398,4)
    for k in (-2.47,-1.827,1.827,2.47):
        taper(k,22.731,3.979,.229,.874,.237,.417,.711,warm)
    cartouche(0,22.66,4.18)

def abutment(z):
    reset()
    arch(0,z,15.9,21.6,5.5,11.18,3.83)
    box(0,22,z,22.26,2.52,7.65,ashlar)
    for s in [-1,1]:
        box(8.38*s,22,z,5.57,3.76,9.11,ashlar)
        for u,h,c in [(18.57,.291,warm),(24.68,.31,base),(25,.62,cream)]:
            box(s*8.48,u,z,5.71,h,9.48,c)
        taper(s*8.46,25.62,z,6.08,4.8,9.56,.5,5.23,shale)
        box(s*8.46,30.41,z,.54,.226,5.4,cream)
        for j in [-2.42,2.42]:
            pin(s*8.46,30.63,z+j,.089,.73,gold)
            pin(s*8.46,31.36,z+j,.148,.43,gold,6,.014)
        for dx in [-2.25,2.25]:
            for dz in [-4.08,4.08]:
                pin(s*8.46+dx,24.63,z+dz,.47,1.68,warm)
                pin(s*8.46+dx,26.31,z+dz,.531,1.86,shale,8,.036)
    for j in range(4):
        frame(0,z,j*pi/2)
        if j%2:
            for k in range(-2,3):
                gothic(k*1.51,19.04,11.26,1.03,4.18,k==0)
                box(k*1.51,5.1,11.19,.93,10.09,.36,warm)
            continue
        gateway(4.555,z,(z>0)==(j==2))
    reset()

def spire(x,z):
    for b,r,h,c in [(12.3,1.35,42.7,warm),(26.5,1.53,.5,cream),(35,1.43,.46,cream),(43.5,1.61,.82,warm),(54.3,1.87,.67,cream),(54.97,1.54,2.7,warm),(57.67,1.77,.44,cream)]:
        pin(x,b,z,r,h,c,20 if b<44 else 8)
    for b in (18.8,19.083,25.31,26.18,34.612,35.654,38.65,43.27,44.32,54.036):
        radius=1.515 if b<43 else 1.677
        pin(x,b,z,radius,.109,dark,20)
        pin(x,b+.108,z,radius+.069,.156,cut,20)
        pin(x,b+.264,z,radius,.096,warm,20,1.355)
    pin(x,58,z,1.82,5.32,shale,12,.1)
    for i in range(6):
        a=pi*i/3
        rod((x+1.82*cos(a),58,z+1.82*sin(a)),(x,63.35,z),.058,base,5)
    pin(x,63.32,z,.093,1.9,gold)
    rod((x-.46,64.43,z),(x+.46,64.43,z),.067,gold)
    for i in range(6):
        a=tau*i/6
        pin(x+1.54*cos(a),55.4,z+1.54*sin(a),.134,1.57,window,6)

def tower(z):
    reset()
    pier(z)
    arch(0,z,18,23,5.38,9.91,5.24)
    box(0,23.4,z,19.7,31.17,10.4,ashlar)
    for b,h,c in [(25.3,.62,cream),(26.2,.39,dark),(34.86,.62,cream),(35.55,.17,dark),(43.95,.73,warm),(44.75,.22,dark),(52.85,.73,cream),(53.6,.92,warm)]:
        box(0,b,z,20.7,h,11.2,c)
    for i in (-1,1):
        for j in (-1,1):spire(i*9.48,z+j*4.83)
    taper(0,54.48,z,19.86,11.2,10.7,3.1,2.9,shale)
    box(0,65.68,z,3.35,.62,3.12,shale)
    for i in (-1,1):
        rod((i*1.358,66.23,z),(0,67.862,z),.108,gold,6)
        rod((i*1.281,67.1,z),(0,66.28,z),.066,gold,6)
    pin(0,67.638,z,.128,1.099,gold,7,.036)
    rod((-.35,68.208,z),(.35,68.208,z),.065,gold,6)
    for i in (-1,0,1):
        pin(i*1.3,66.22,z,.16,1.45,gold)
        pin(i*1.3,67.61,z,.292,.5,gold,6,.02)
    for i in range(4):
        frame(0,z,i*pi/2)
        w=5.21 if i%2==0 else 9.86
        # Contrasting courses, corbel table and open parapet below the gable.
        for k in range(-4 if i%2 else -7,5 if i%2 else 8):
            taper(k,51.84,w,.26,.98,.25,.58,.88,warm)
            box(k,53.8,w,.54,.82,.78,cream)
        for k in (16.7,24.5,31.6,40.8,48.6):
            if i%2:box(0,k,w,9,.14,.29,warm)
        if i%2:
            for j in range(-1,2):
                gothic(j*2.1,17,w,1.05,5.4,j==0)
            for side in (-1,1):
                box(side*3.5,14,w,.47,39,.45,warm)
            for b,h in [(27.3,4.81),(36.84,4.62),(46.98,4.36)]:
                box(0,b-.38,w+.021,5.063,h+.69,.81,warm)
                lights(0,b,w+.468,2.32,h,3,1 if b<30 else -1)
                for j in (-1,1):lights(j*2.122,b,w+.431,1.127,h-.48,2)
                box(0,b-.49,w+.501,5.961,.301,.732,cream)
                for j in range(-3,4):
                    taper(j*.866,b-1.351,w+.362,.22,.87,.21,.392,.941,warm)
                    box(j*.866,b-1.029,w+.669,.438,.167,.337,cut)
        else:
            facade(w)
        taper(0,53.81,w-.3,6.8,5.88,1.78,.16,.7,warm)
        for j in (-1,1):
            lights(j*.953,54.341,w+.57,1.407,2.625,2,peaked=True)
            rod((3.435*j,53.881,w+.631),(0,59.894,w+.631),.138,cream,5)
            pin(2.358*j,54.271,w+.459,.173,2.237,warm,6,.104)
        pin(0,58.273,w+.636,.123,1.733,cut,6)
        rod((-.442,59.341,w+.661),(.442,59.341,w+.661),.081,cut,5)
        for j in range(-8,9):
            if abs(j)<4 or (i%2 and abs(j)>4):continue
            box(j,54.52,w,.59,.85,.53,cream)
    reset()

def walkways():
    for s in (-1,1):
        x=7.47*s
        box(x,44.16,0,3.3,1.02,72.2,blue)
        box(x,45.18,0,3.01,3.42,72,window)
        box(x,48.6,0,3.58,.58,72.16,blue_hi)
        for i in (-1,1):
            box(x+i*1.671,44.409,0,.177,.871,72.153,cut)
            box(x+i*1.697,44.223,0,.167,.186,72.153,base)
            for y1 in [45.16,48.55]:
                box(x+i*1.64,y1,0,.18,.21,72.28,white)
            for j in range(-12,12):
                z=j*3
                for d in [-1,1]:
                    rod((x+i*1.66,45.35,z+1.5+d*1.5),(x+i*1.66,48.47,z+1.5-d*1.5),.13,white,5)
                box(x+i*1.766,44.353,z,.114,.871,.146,white)
                if j%4==0:box(x+i*1.69,45.08,z,.22,3.6,.38,blue_hi)
                if -11<=j<=10:
                    for d in [-1,1]:
                        rod((x+i*1.581,45.35,z+d*1.5),(x+i*1.581,48.47,z-d*1.5),.093,cream,4)
            for z in (-24,24):
                box(x+i*1.725,44.347,z,.319,4.81,2.234,cut)
                box(x+i*1.823,44.237,z,.277,.382,2.766,warm)
                box(x+i*1.878,48.711,z,.22,.52,2.548,cream)
                box(x+i*1.912,45.324,z,.193,2.654,1.667,silica)
                for sign in (-1,1):
                    rod((x+i*2.027,45.577,z+.749*sign),(x+i*2.027,47.778,z-.749*sign),.108,cream,5)
        box(x,44.86,0,3.53,4.87,5.8,warm)
        for j in [-1,1]:pinnacle(x,49.71,j*2.11,.64,2.84)
        pin(x,49.71,0,.076,4.81,cream)
        for j in [-24,24]:pin(x,49.05,j,.053,4.5,white)
        rod((x,47.1,0),(x+1.86*s,47.1,0),1.51,iron,12)
        rod((x+1.85*s,47.1,0),(x+1.93*s,47.1,0),1.261,cut,12)
        rod((x+1.93*s,47.1,0),(x+2.079*s,47.1,0),.989,blue,12)
        for j in range(8):
            a=pi*j/4
            rod((x+2.116*s,47.1,0),(x+2.116*s,47.1+sin(a)*.977,cos(a)*.977),.108,gold,5,.233)
        rod((x+2.103*s,47.1,0),(x+2.313*s,47.1,0),.357,cream,8)
        for i in (-1,1):
            for z in (-2.366,2.366):
                box(x+i*1.806,44.78,z,.397,4.999,.439,cream)

def build():
    carriageway()
    for sign in [-1,1]:
        tower(sign*41)
        suspension(sign)
        abutment(138*sign)
    walkways()
    export('towerbridge')
