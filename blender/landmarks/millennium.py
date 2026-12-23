"""London Millennium Footbridge. Deck levels in OD and OSM centreline stations."""
from common import *
steel='87939e'
silver='c1cbd0'
dark='495866'

def span(a,b,width,main,joining=0):
    x,y,z=a
    u,v,w=b
    for sign in (-1,1):
        if sign==joining:continue
        d=width*sign*.5
        rod((x+d,y-.2,z),(u+d,v-.2,w),.17,steel,6)
        for i in range(1,6):
            h=i*.24
            radius=.056 if i==5 else .016
            rod((x+d+sign*h*.16,y+h,z),(u+d+sign*h*.16,v+h,w),radius,silver,5)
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
        n=3
        for j in range(n):
            t=j/n
            mx,my,mz=x+(u-x)*t+d,y+(v-y)*t,z+(w-z)*t
            rod((mx,my-.27,mz),(mx+sign*.2,my+1.22,mz),.059,silver,5,.033)
    pts=[(cx+side*width*.5 if side!=joining else 1552.312,cy+h,cz) for h in (-.3,0) for cx,cy,cz,side in
        [(*a,-1),(*a,1),(*b,1),(*b,-1)]]
    submit(pts,[(4,5,6,7),(3,2,1,0)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],steel)
    for j in range(8):
        t=j/8
        xx,yy,zz=x+t*(u-x),y+t*(v-y),z+t*(w-z)
        left=xx-width*.5 if joining!=-1 else 1552.312
        right=xx+width*.5 if joining!=1 else 1552.312
        rod((left,yy,zz),(right,yy,zz),.02 if j==0 else .009,dark,4)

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
