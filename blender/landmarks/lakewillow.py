"""Lightweight asymmetric willow crowns over the park's lake."""
from landmarks.royal import *
from random import Random

def willow(x,z,r,seed,a):
    at(x,0,z,a)
    y=grade(0,0)+.082
    rng=Random(seed)
    bark='534536'
    shade=['354927','425723','485b29','455d26']
    leaves=['657e32','859441','5e772a','58792a','7c8f34','68812c']
    def point(u,v,w):return u*r,y+v*r,w*r
    trunk=[point(0,-.21,0),point(-.036,.22,-.02),point(.081,.528,-.106),point(.13,.657,-.174)]
    for j in range(3):
        tube(trunk[j],trunk[j+1],r*(.113-.029*j),bark,8,r*(.086-.027*j))
    for j in range(10):
        theta=tau*j/10
        u,v=cos(theta),sin(theta)
        l=rng.uniform(.18,.596)
        h=1.097-l*.606+rng.uniform(-.114,.107)
        elbow=point(u*l*.47,h*.758,v*l*.47-.152)
        tip=point(u*l,h,v*l-.218)
        tube(trunk[1],elbow,r*.049,bark,6,r*.022)
        tube(elbow,tip,r*.026,bark,6,r*.009)
        # Pendulous sprays arch upwards at the crown and bend towards
        # the water. Broken edges catch light along individual leaflets.
        for k in range(39):
            phi=theta+rng.uniform(-2.857,2.857)
            m,n=cos(phi),sin(phi)
            w=rng.uniform(.017,.049)
            drop=rng.uniform(.35,.978) if k%3 else rng.uniform(.12,.31)
            d=rng.uniform(.14,.363)
            rise=rng.uniform(.027,.242)
            xx=u*l
            zz=v*l-.218
            f=rng.uniform(-.071,.062)
            chain=[]
            for q in range(7):
                t=q/6
                radius=d*(1-(1-t)**4)+.025*t
                bx=xx+m*radius+f*t*t+rng.uniform(-.011,.011)*t
                bz=zz+n*radius-.02*t*t+rng.uniform(-.011,.011)*t
                by=max(.015,h*(1-drop*t*t)+rise*sin(pi*t**.58))
                wid=w*(1-.88*t*t)
                for s in (1,-1):
                    spread=wid*(1 if (q+s)%3 else .38)*s
                    chain.append(point(bx+spread*n,by+wid*rng.uniform(-.716,.716),bz-spread*m))
            faces=[(i,i+1,i+3,i+2) for i in range(0,12,2)]
            submit(chain,faces,rng.choice(leaves))
            submit(chain,[face[::-1] for face in faces],rng.choice(shade))
            for q in range(2,6):
                i=q*2+q%2
                a1=chain[i]
                a2=chain[i+2]
                s=1 if q%2==0 else -1
                ax,ay,az=a1
                side=point(ax/r+w*n*s*1.267,(ay-y)/r-rng.uniform(.034,.124),az/r-w*m*s*1.267)
                submit([a1,a2,side],[(0,1,2)],rng.choice(leaves))
                submit([a1,a2,side],[(2,1,0)],rng.choice(shade))

