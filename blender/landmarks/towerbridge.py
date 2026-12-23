"""Tower Bridge in survey space. Axis from OSM 757082420 and the carriageways.
DSM centre samples are only reliable outside the roof and high walkway shadows.
"""
from common import *
from math import atan2,hypot

X,Z,ROT=3173.07,-615.04,.3721
ashlar='a69d92'
warm='b7afa2'
dark='695b50'
cream='dbd3c2'
shale='374044'
blue='317a9c'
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
            for v in [.52,.92,1.24]:
                rod((5.14*sign,y(a)+v,a),(5.14*sign,y(b)+v,b),.031,blue,6)
    for j in range(-27,27):
        a=j*6
        panel(-.074,.074,a,a+2.8,.018,.012,cream)
    for s in range(-161,158,2):
        yy=y(s)
        for sign in [-1,1]:
            pin(5.14*sign,yy+.12,s,.045,1.16,blue_hi,6)
            pin(8.8*sign,yy+.15,s,.094,1.35,blue,8)
            for d in [-1,1]:
                x=8.79*sign
                rod((x,yy+.44,s+d*.11),(x,y(s+1)+1.32,s+d*.91),.052,white,4)
                rod((x,yy+1.32,s+d*.11),(x,y(s+1)+.44,s+d*.91),.052,white,4)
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
    for x in [-14,14]:
        pin(x,12.61,z,2.1,1.5,ashlar,10)
        pin(x,14.09,z,2.2,.21,warm,10)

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
                for k in (0,.5):
                    s=z+3*k
                    rod((x+.31*sign,f(s)+dh,d*s),(x+.398*sign,f(s)+dh,d*s),.068,iron,6)
            for side in (-1,1):
                i=z+1.5*(1+side)
                rod((x,f(i)+.12,d*i),(x,f(z+1.5)+2.46,d*(z+1.5)),.108,white,6)
            if j%2 and j>1:
                s=z*d
                pin(x,y(s),s,.093,f(z)-y(s),white)
                pin(x,f(z)-.62,s,.224,.85,blue,8)
                pin(x,y(s),s,.216,1.35,blue)
        s=d*101
        rod((x,f(101)+1.22,s),(x+sign*.48,f(101)+1.22,s),1.31,iron,20)
        rod((x+sign*.48,f(101)+1.22,s),(x+sign*.54,f(101)+1.22,s),1.08,white,20)
        box(x+sign*.56,f(101)+.27,s,.11,1.92,.33,scarlet)
        box(x+sign*.57,f(101)+1.12,s,.11,.33,1.91,scarlet)

def gothic(x,b,z,w,h,fire=False):
    """Two mullions, blind tracery and a peaked archivolt on a +Z elevation."""
    mat=glow if fire else window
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
        for dz in [-depth+.22,0,depth-.22]:
            rod((u,v,z+dz),(w,t,z+dz),.114 if r>2 else .049,warm,6)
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

def abutment(z):
    reset()
    arch(0,z,15.9,21.6,5.5,11.18,3.83)
    box(0,22,z,22.26,2.52,7.65,ashlar)
    for s in [-1,1]:
        box(8.38*s,22,z,5.57,3.76,9.11,ashlar)
        for u,h,c in [(18.57,.291,warm),(21.47,.16,cream),(24.68,.31,base),(25,.62,cream)]:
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
        for s in (-1,1):
            for k in [-1,0,1]:
                gothic(s*8.42+k*1.28,19.1,4.61,.89,4.3,k==0 and s==1)
            for k in (8.34,10.66):
                box(s*k,11.16,4.539,.416,13.38,.53,warm)
                for h in [12.4,14.2,17.2,21.37,24.06]:box(s*k,h,4.68,.668,.24,.5,cream)
            for k in (8.98,10.03):
                gothic(s*k,12.81,4.661,.58,3.8)
            for k in range(8):taper(s*(6.03+.68*k),23.96,4.59,.157,.81,.21,.42,.66,warm)
            for k in range(7):box(s*(6.22+.74*k),25.45,4.38,.46,.81,.58,warm)
        for h,c in [(23.62,dark),(23.82,cream),(24.39,warm)]:
            box(0,h,3.95,11.7,.21,.66,c)
        for k in range(-5,6):box(k,24.55,3.81,.63,.71,.72,cream)
        for k in [-4.6,-3.15,3.15,4.6]:
            box(k,21.06,3.88,.91,2.22,.16,dark)
            gothic(k,21.2,4.03,.56,1.47)
        cartouche(0,22.66,4.18)
    reset()

def spire(x,z):
    for b,r,h,c in [(12.3,1.35,42.7,warm),(26.5,1.53,.5,cream),(35,1.43,.46,cream),(43.5,1.61,.82,warm),(54.3,1.87,.67,cream),(54.97,1.54,2.7,warm),(57.67,1.77,.44,cream)]:
        pin(x,b,z,r,h,c,12)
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
    box(0,65.68,z,3.35,.62,3.12,gold)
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
            if k<21 and i%2==0:continue
            box(0,k,w,9 if i%2 else 17.8,.14,.29,warm)
        if i%2:
            for j in range(-1,2):
                gothic(j*2.1,17,w,1.05,5.4,j==0)
            for side in (-1,1):
                box(side*3.5,14,w,.47,39,.45,warm)
        else:
            for s in [-1,1]:
                for j in range(8):
                    box(s*6.53,13.3+j*1.21,w,1.93,.089,.21,warm)
                taper(s*6.37,12.6,w+.68,1.51,6.81,1.59,.19,.21,warm)
                pin(s*6.37,19.41,w+.68,.14,.49,gold)
                for k in range(3):
                    box(s*(5.56+.21*k),13,w,.17,7,.43,cream if k%2 else warm)
                    gothic(s*(4.1+k*1.32),27.4,w,1,4.7,k==1 and s>0)
                    gothic(s*(4.1+k*1.32),36.86,w,1,4.66)
        for b,h in [(27.3,5.16),(36.84,5.42),(46.4,4.73)]:
            box(0,b-.66,w,5.39,h+.97,.81,warm)
            for j in (-1,0,1):gothic(j*1.55,b,w+.45,1.21,h,j==0 and b<30)
            box(0,b-.61,w+.5,5.7,.38,.83,cream)
            for j in [-2,-1,0,1,2]:
                taper(j,b-1.48,w+.45,.25,.91,.2,.5,.48,dark)
        taper(0,53.81,w-.3,6.8,5.88,1.78,.16,.7,warm)
        for j in (-1,0,1):gothic(j*1.34,54.12,w+.5,.86,2.84-abs(j)*.74)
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
            for y1 in [45.16,48.55]:
                box(x+i*1.64,y1,0,.18,.21,72.28,white)
            for j in range(-12,12):
                z=j*3
                for d in [-1,1]:
                    rod((x+i*1.66,45.35,z+1.5+d*1.5),(x+i*1.66,48.47,z+1.5-d*1.5),.13,white,5)
                if j%4==0:box(x+i*1.69,45.08,z,.22,3.6,.38,blue_hi)
        box(x,44.86,0,3.53,4.87,5.8,warm)
        for j in [-1,1]:pinnacle(x,49.71,j*2.11,.64,2.84)
        pin(x,49.71,0,.076,4.81,cream)
        for j in [-24,24]:pin(x,49.05,j,.053,4.5,white)
        rod((x,47.1,0),(x+1.86*s,47.1,0),1.51,iron,12)
        rod((x+1.85*s,47.1,0),(x+1.93*s,47.1,0),1.16,gold,6)

def build():
    carriageway()
    for sign in [-1,1]:
        tower(sign*41)
        suspension(sign)
        abutment(138*sign)
    walkways()
    export('towerbridge')
