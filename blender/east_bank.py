from common import *
def halls():
    for x,z,width,length,a in [(142,-141,29,171,.1),(171,-209,97,24,.1),(156,-62,105,29,.1),(207,-136,19,145,.1)]:
        at(x,4.85,z,a)
        box(0,-1,0,width,32,length,'b0a699')
        taper(0,31,0,width+1,8,length+1,width-12,length-13,'695147')
        for y in (3,7,12,25,30):box(0,y,0,width+1,.73,length+1,face)
        for side in range(4):
            at(x,4.85,z,a+side*pi/2)
            d,w=(width*.5,length) if side%2==0 else (length*.5,width)
            for j in range(int(w/3)):
                k=j*3-w/2+1.52
                for floor in range(7):
                    y=4*floor+1.1
                    box(d,y,k,.23,2.4,1.6,window if (j+floor*4)%7 else glow)
                    box(d,y-.18,k,.57,.2,2,'eee0bd')
                    box(d+.15,y,k,.07,2.4,.08,face)
                if j%4==1:
                    box(d-3.4,32,k,4,9,1.85,bronze)
                    box(d-3.4,41,k,4.4,.42,2.2,face)
            if side==2:
                for j in range(-6,7):
                    pin(d+1,6,j*4,.81,17,'d3c2aa')
                    pin(d+1,22,j*4,1.15,1,face)
                box(d+1,23,0,3.4,2,55,'c9b8a7')
