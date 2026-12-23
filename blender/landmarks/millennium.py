"""London Millennium Footbridge. Deck levels in OD and OSM centreline stations."""
from common import *
steel='879294'
silver='c1caca'
dark='464c4d'

def span(a,b,width,main,joining=0):
    x,y,z=a
    u,v,w=b
    for sign in (-1,1):
        if sign==joining:continue
        d=width*sign*.5
        def line(offset,level,r,c,n=6):
            rod((x+d+offset*sign,y+level,z),(u+d+offset*sign,v+level,w),r,c,n)
        # Stainless cap floats above a slim black rebate, resting on bowed
        # supports. Tensioned wire is separate from the heavy bottom grille.
        line(0,-.149,.184,steel,8)
        line(-.088,.018,.086,dark,6)
        line(-.089,.188,.062,silver,8)
        line(.068,1.132,.059,dark,7)
        line(.071,1.213,.096,silver,10)
        for i in range(8):
            t=(i+1)/9
            line(.28*sin(t*pi)+.075*t,.18+.964*t,.0098,steel,4)
        def plate(v0,v1,lo,hi,c):
            pts=[(a+d+q*sign,b+h,s) for a,b,s in (a0,b0) for q,h in [(v0,lo),(v1,lo),(v1,hi),(v0,hi)]]
            submit(pts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)
        a0,b0=a,b
        plate(-.12,.015,-.081,.17,dark)
        plate(-.207,-.06,.17,.205,silver)
        # Perforations in the edge channel. One face per fin.
        count=round(abs(w-z)/.069)
        for k in range(count):
            t=k/count
            xx=x+(u-x)*t+d-.128*sign
            yy=y+(v-y)*t
            zz=z+(w-z)*t
            submit([(xx,yy+dy,zz+dz) for dy,dz in [(.028,0),(.17,0),(.17,.019),(.028,.019)]],[(0,1,2,3)],steel)
        if main:
            def cable(p):
                cx,cy,cz=p
                # Four bundled stay cables on either edge
                t=min(abs(cz+967),abs(cz+1108.3))
                f=max(0,1-t/(70.65 if -1108.3<cz<-967 else (51 if cz>=-967 else 81)))**2
                return cx+sign*(3.75+1.75*f),cy-1.5+3.55*f,cz
            ax,ay,az=cable(a)
            bx,by,bz=cable(b)
            for i in range(4):
                rod((ax,ay-.145*i,az),(bx,by-.145*i,bz),.07,steel,5)
            rod((x,y-.4,z),(ax,ay-.2,az),.22,steel,5,.105)
            rod((ax,ay+.1,z),(ax,ay-.56,z),.11,silver,6)
        n=max(1,round(abs(w-z)/2.37))
        for j in range(n):
            t=j/n
            mx,my,mz=x+(u-x)*t+d,y+(v-y)*t,z+(w-z)*t
            def bow(t):
                return (mx+sign*(.29*sin(t*pi)+.074*t),my+.18+.969*t,mz+.197*(t-1))
            rod((mx-.043*sign,my-.14,mz-.197),bow(0),.073,steel,5)
            for k in range(6):
                rod(bow(k/6),bow((k+1)/6),.049+abs(k-3)*.006,silver,6)
            rod(bow(1),(mx+.074*sign,my+1.218,mz),.091,steel,8)
            for dx in (-.016,.016):
                rod((mx+dx,my+.047,mz-.23),(mx+dx,my+.047,mz-.13),.018,dark,6)
    pts=[(cx+side*width*.5 if side!=joining else 1552.312,cy+h,cz) for h in (-.3,0) for cx,cy,cz,side in
        [(*a,-1),(*a,1),(*b,1),(*b,-1)]]
    submit(pts,[(4,5,6,7),(3,2,1,0)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],steel)
    # Ribbed aluminium planks meet at cover plates along the span.
    for j in range(2):
        t=j/2
        xx,yy,zz=x+t*(u-x),y+t*(v-y),z+t*(w-z)
        left=xx-width*.5 if joining!=-1 else 1552.312
        right=xx+width*.5 if joining!=1 else 1552.312
        rod((left,yy,zz),(right,yy,zz),.013,dark,4)
        if not j:
            for dz in [-.043,.043]:
                rod((left,yy,zz+dz),(right,yy,zz+dz),.027,silver,4)
            for k in [-1,0,1]:
                pin((left+right)*.5+k*.76,yy+.01,zz,.029,.011,steel,6)

def build():
    at(0,0,0)
    for x,y,z in [(1553,12.68,-967),(1555.2,14.17,-1108.3)]:
        taper(x,-5,z,12,y+1,4.6,10,3,'918b80')
        for s in (-1,1):
            rod((x+4*s,y-4,z),(x+s*5.5,y+2,z),1.1,steel,8,.42)
            rod((x+4*s,y-4,z),(x,y-.55,z),1.15,silver,8,.45)
            rod((x+4*s,y-4,z),(x+s*1.7,y-.55,z+6),.71,steel,6,.22)
            rod((x+4*s,y-4,z),(x+s*1.7,y-.55,z-6),.71,steel,6,.22)
    profile=[(916,10.26),(935,11.19),(967,12.68),(980,13.05),(1005.64,13.35),
             (1026.18,13.62),(1053.55,13.91),(1087.77,14.12),(1108.3,14.17),
             (1121.8,13.78),(1155,12.55),(1189.27,11.26)]
    route=[(1552.312+(s-916)*.0144,y,-s) for s,y in profile]
    for path,width,main in [(route,4.2,True),([(1546.94,7.96,-864.68),(1550.79,10.1,-912.5),route[0]],2.35,False),
                          ([(1556.14,7.96,-864.55),(1553.64,10.1,-912.62),route[0]],2.35,False)]:
        for a,b in zip(path,path[1:]):
            n=max(1,round(abs(a[2]-b[2])/5))
            def point(k):return tuple(p+(q-p)*k/n for p,q in zip(a,b))
            for k in range(n):
                joining=(1 if a[0]<1552 else -1) if not main and b==route[0] else 0
                span(point(k),point(k+1),4.2 if joining else width,main,joining)
                x,y,z=point(k)
                if not main and k%3==0:pin(x,3,z,.35,y-3,steel)
    # Join the measured deck to the dry pavement beyond each lower wharf.
    for a,b,width in [(route[-1],(1557.12,10.48,-1250.0),4.2),
                     ((1546.94,7.96,-864.68),(1546.94,5.64,-840),2.35),
                     ((1556.14,7.96,-864.55),(1556.14,5.64,-840),2.35)]:
        def pt(t):return tuple(u+t*(v-u) for u,v in zip(a,b))
        for j in range(8):
            start=pt(j/8)
            span(start,pt((j+1)/8),width,False)
            if j%3==1:pin(start[0],3,start[2],.39,start[1]-3,steel)
    box(1552.24,5,-915,5,4.8,6,'938d86')
    box(1556.25,5,-1189,6,5.96,5,'938d86')
