"""Westminster Bridge, aligned with OSM way 38612925 and the 1 m deck scan."""
from common import *
iron='548676'
pale='789c8a'
dark='264c48'
edge='38695f'
gilt='dda742'
rock='887d74'
granite='aea59c'
brass='845637'
soot='171e26'
frost='!fff0b4'
span=250/7
def deck(u):return 10.59-.000114*(u+5)**2
def lantern(x,y):
    pin(x,y,0,.135,.1,dark)
    pin(x,y+.1,0,.18,.48,frost,8,.253)
    for i in range(8):
        a=i*pi/4
        rod((x+.181*cos(a),y+.09,.181*sin(a)),(x+.255*cos(a),y+.59,.255*sin(a)),.016,soot,5)
    pin(x,y+.575,0,.281,.057,gilt)
    pin(x,y+.63,0,.29,.22,soot,8,.055)
    pin(x,y+.85,0,.042,.185,gilt)
    rod((x-.08,y+.96,0),(x+.08,y+.96,0),.022,gilt)
def lamp(u,v):
    at(-35+u-.019*v,deck(u)+.22,-11.8+v+.019*u,.019)
    for y,r,h,col,top in [(0,.34,.19,dark,.34),(.19,.27,.9,iron,.2),(1,.29,.1,gilt,.26),(1.08,.21,.38,iron,.13),(1.46,.135,2.33,iron,.092),(3.73,.18,.13,gilt,.16),(3.86,.12,.63,dark,.09),(4.49,.11,.53,dark,.06)]:pin(0,y,0,r,h,col,12,top)
    for i in range(10):
        x,z=.218*cos(i*pi/5),.218*sin(i*pi/5)
        pin(x,.2,z,.048,.83,pale,6)
        pin(x*.72,3.78,z*.72,.029,.21,gilt,5,.01)
    lantern(0,4.96)
    for side in [-1,1]:
        x=side*.81
        lantern(x,4.42)
        for k in range(9):
            a,b=k*pi/18,(k+1)*pi/18
            for dy,col,r in [(0,iron,.057),(-.064,gilt,.016)]:
                rod((x*(1-cos(a)),3.85+.56*sin(a)+dy,0),(x*(1-cos(b)),3.85+.56*sin(b)+dy,0),r,col)
            rod((x*cos(a),4.45+.51*sin(a),0),(x*cos(b),4.45+.51*sin(b),0),.037,dark)
            if k>1:pin(x*(1-cos(a)),3.69+.56*sin(a),0,.024,.11,gilt,5)
    for i in range(16):
        a,b=i*pi/8,(i+1)*pi/8
        rod((.198*cos(a),4.47+.198*sin(a),.065),(.198*cos(b),4.47+.198*sin(b),.065),.027,gilt,6)
def quatrefoil(x,y,z):
    # Four rounded lobes cut all the way through a cast panel.
    for k in range(32):
        def pt(i):
            a=i*tau/32
            r=.174+.04*cos(4*a)
            s=.256/max(abs(cos(a)),abs(sin(a)))
            return (x+r*cos(a),y+r*sin(a)),(x+s*cos(a),y+s*sin(a))
        (a,b),(c,d)=pt(k)
        (e,f),(g,h)=pt(k+1)
        submit([(a,b,z-.063),(c,d,z-.063),(g,h,z-.063),(e,f,z-.063),(a,b,z+.063),(c,d,z+.063),(g,h,z+.063),(e,f,z+.063)],[(3,2,1,0),(4,5,6,7),(0,4,7,3)],iron)
def arch(u):
    for k in range(32):
        a,b=k*pi/32,(k+1)*pi/32
        x,y=u+16.95*cos(a),3.25+(deck(u)-4.64)*sin(a)
        xx,yy=u+16.95*cos(b),3.25+(deck(u)-4.64)*sin(b)
        for z in [-12.2,-9,-6,-3,0,3,6,9,12.2]:
            rod((x,y,z),(xx,yy,z),.42,iron if abs(z)>11 else dark,6)
        for s in [-1,1]:
            z=s*12.5
            rod((x,y+.41,z),(xx,yy+.41,z),.12,pale)
            if k%2==0 and y<deck(x)-1.6:
                pin(x,y+.3,z,.074,deck(x)-y-.9,iron)
                rod((x,y+.3,z),(xx,deck(xx)-.65,z),.089,pale)
    for s in [-1,1]:
        for d in [-1,1]:
            rod((u+d*14,deck(u)-2.1,s*12.45),(u+d*14,deck(u)-2.1,s*12.62),.62,gilt,8)
            rod((u+d*14,deck(u)-2.1,s*12.62),(u+d*14,deck(u)-2.1,s*12.7),.5,'8a2726',6)
def build():
    at(-35,0,-11.8,.019)
    for j in range(7):arch((j-3)*span)
    for j in range(8):
        u=-125+span*j
        box(u,-1,0,2.35,deck(u)+.68,25.6,rock)
        for side in [-1,1]:
            z=side*12.66
            pin(u,-1,z,1.41,3,'484d44',10)
            pin(u,2,z,1.34,deck(u)-2,granite,10,1.09)
            for y in [2,3,deck(u)-.74]:pin(u,y,z,1.4,.24,rock,10)
            box(u,deck(u),z,1.35,1.4,1.17,granite)
            box(u,deck(u)+1.35,z,1.54,.19,1.33,rock)
    for side in [-1,1]:
        v=side*12.41
        for j in range(490):
            x=-125+(j+.5)*250/490
            y=deck(x)
            quatrefoil(x,y+.91,v)
            box(x,y-.3,v,.154,.18,.35,gilt)
        for j in range(125):
            x=-124+2*j
            y=deck(x)
            box(x,y-.75,side*11,2.03,.86,3.15,dark)
            box(x,y-.15,side*11,1.99,.36,3.15,granite if j%3 else rock)
            box(x,y+.2,v,2.02,.45,.25,edge)
            box(x,y+1.16,v,2.02,.14,.27,iron)
            rod((x-1,deck(x-1)+1.32,v),(x+1,deck(x+1)+1.32,v),.109,pale)
            box(x,y+.26,v,.14,1.05,.32,iron)
            box(x,y-.56,v,2.02,.23,.48,pale)
            box(x,y+.015,side*9.42,2,.18,.28,'a9a098')
            if j%2==0:
                pin(x,y,side*6.59,.086,1.03,soot,10,.068)
                for h in [.74,.87]:pin(x,y+h,side*6.59,.076,.051,'deddd8',10)
        for j in range(14):
            lamp((j-6.5)*span/2,side*11.88)
        at(-35,0,-11.8,.019)
    export('iron')
if __name__=='__main__':build()
