from common import *
from east_bank import halls
from margaret import church
def portcullis():
    # Surveyed roof vent centres are used directly.
    at(-250,5,-60,.019)
    box(0,-1,0,72,26,49,'695047')
    taper(0,24,0,75,6,52,55,38,'333637')
    box(0,23.88,0,75.6,.37,52.6,'22292d')
    box(0,29.88,0,55.8,.31,38.8,'393e3d')
    for i in range(4):
        at(-250,5,-60,.019+pi*i/2)
        d,w=(36,49) if i%2==0 else (24.5,72)
        for f in range(6):
            box(d+.1,4*f+.7,0,.81,3,w,'1c2730')
            box(d+.24,4*f+3.65,0,1.25,.35,w+1,'a09480')
        for j in range(round(w/3)+1):
            z=w*(j/round(w/3)-.5)
            box(d+.32,0,z,.96,24,.72,'b49777')
            if j<round(w/3):
                mid=z+w*.5/round(w/3)
                for f in range(6):
                    box(d+.52,4*f+1.2,mid,.08,2.21,1.73,glow if (j+f*3)%14==0 else '263643')
                    box(d+.66,4*f+.71,mid,.1,2.9,.16,'43392e')
                    box(d+.68,4*f+2.92,mid,.14,.17,2.18,'71645c')
            if not j%2:
                box(d+.84,0,z,.24,23.87,.19,'604b3d')
                for f in range(6):
                    box(d+.92,f*4+3.4,z,.31,.36,.37,'b59e80')
        # Ribs end at the hip line. Constant-z ribs projected beyond the
        # narrowing roof and appeared to float above the gable in profile.
        lower,upper,top=(37.5,27.5,38) if i%2==0 else (26,19,55)
        count=round(w/1.4)
        for j in range(count+1):
            t=j/count-.5
            p=(lower,24.15,t*(w+3));q=(upper,30.18,t*top)
            rod(p,q,.092 if j%4 else .164,'414746' if j%4 else black,6)
        for j in range(1,6):
            t=j/6
            size=(w+3)*(1-t)+top*t
            box(lower*(1-t)+upper*t,24.07+6*t,0,.145,.103,size,'545c60')
    at(0,0,0)
    # Survey 2293021700–26. Using the source centres also works when
    # clipping the roof parts leaves less than 20 m² in the building export.
    vents=[(-236.3,-40.2),(-250.7,-40.4),(-265,-40.8),(-281,-41.1),
           (-280.7,-53.4),(-280.4,-67.7),(-280.2,-80),(-264.3,-79.7),
           (-249.9,-79.4),(-235.4,-79),(-219.6,-78.8),(-219.9,-66.4),
           (-220.2,-52),(-220.5,-39.8)]
    for x,z in vents:
        at(x,0,z,.019)
        taper(0,29.1,0,5.54,7.11,5.54,4.17,4.17,'353b3a')
        box(0,36.2,0,3.9,2.44,3.9,'151c1e')
        for j in range(7):box(0,36.1+j*.394,0,4.6-j*.048,.175,4.6-j*.048,'474b47')
        for u in [-1,1]:
            for v in [-1,1]:
                rod((2.58*u,29.4,2.58*v),(2*u,38.49,2*v),.166,'242829',6)
        taper(0,38.46,0,4.33,.44,4.33,3.9,3.9,'313739')
def bank():
    at(-179,0,157,.098)
    box(0,0,0,10,5,272,'5d4f48')
    for j in range(-42,43):
        box(3,1.15,j*3.2,5.7,3.61,3.185,'887364' if j%3 else '7e6658')
        box(3,1.08,j*3.2,5.84,1.02,3.2,'35403c')
        if j%2==0:pin(5,4.85,j*3.2,.14,1.22,black)
    box(5,4.95,0,2,.24,273,'bcad94')
    box(5,6,0,.17,.1,272,black)
    # North of the bridge, quay.ts follows the actual terrain and pier approach.
if __name__=='__main__':
    halls()
    church()
    portcullis()
    bank()
    export('banks')
