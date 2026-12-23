from common import *
from east_bank import halls
def portcullis():
    # Surveyed roof vent centres are used directly.
    import json
    at(-250,5,-60,.019)
    box(0,-1,0,72,26,49,'695047')
    taper(0,24,0,75,6,52,55,38,'333637')
    for i in range(4):
        at(-250,5,-60,.019+pi*i/2)
        d,w=(36,49) if i%2==0 else (24.5,72)
        for f in range(6):
            box(d+.1,4*f+.7,0,.81,3,w,'1c2730')
            box(d+.24,4*f+3.65,0,1.25,.35,w+1,'a09480')
        for j in range(round(w/3)+1):
            z=w*(j/round(w/3)-.5)
            box(d+.32,0,z,.96,24,.72,'b49777')
            for f in range(6):
                box(d+.52,4*f+1.2,z+1.5,.08,2.21,1.73,glow if (j+f*3)%14==0 else '263643')
                box(d+.66,4*f+.71,z+1.5,.1,2.9,.16,'43392e')
                box(d+.68,4*f+2.92,z+1.5,.14,.17,2.18,'71645c')
            if j%2==0:
                rod((d+.6,24,z),(d-9,30.2,z),.16,black)
        for j in range(38):
            z=w*(j/37-.5)
            rod((d+.9,24,z),(d-9,30.2,z),.074,'55676b',5)
    at(0,0,0)
    for i,p,y,h,name in json.loads((OUT/'footprints.json').read_text()):
        if i not in range(2293021700,2293021727):continue
        x=sum(a for a,b in p)/len(p)
        z=sum(b for a,b in p)/len(p)
        taper(x,30,z,5,10,5,3.6,3.6,'373b40')
        for j in range(5):box(x,37+j*.62,z,4.22,.31,4.22,'181d21')
def bank():
    at(-179,0,157,.098)
    box(0,0,0,10,5,272,'5d4f48')
    for j in range(-42,43):
        box(3,1.15,j*3.2,5.7,3.61,3.185,'887364' if j%3 else '7e6658')
        box(3,1.08,j*3.2,5.84,1.02,3.2,'35403c')
        if j%2==0:pin(5,4.85,j*3.2,.14,1.22,black)
    box(5,4.95,0,2,.24,273,'bcad94')
    box(5,6,0,.17,.1,272,black)
    at(-173,0,-179,.097)
    box(0,0,0,12,5.3,289,'716961')
    for j in range(-44,45):
        pin(5.5,5.25,j*3.2,.085,1.12,black)
        if j%4==0:
            pin(5,5.25,j*3.2,.125,4.6,black)
            pin(5,9.85,j*3.2,.31,.81,lit)
            pin(5,10.66,j*3.2,.43,.42,black,8,.01)
    box(5.5,6.3,0,.14,.16,284,black)
if __name__=='__main__':
    halls()
    portcullis()
    bank()
    export('banks')
