from common import *
def build():
    at(-970.91,0,-151.35,1.219)
    def y(x):return 3.66-.002*x*x
    for s in [-1,1]:
        z=s*2
        for i in range(-23,23):
            box(i+.5,y(i+.5)-.37,0,1.01,.37,4.13,'68635b')
            rod((i,y(i)-.16,z),(i+1,y(i+1)-.16,z),.24,'254766')
            for h in (.16,.96):
                rod((i,y(i)+h,z),(i+1,y(i+1)+h,z),.062,'5480a0')
            for j in range(4):
                x=i+j/4
                pin(x,y(x),z,.028,1,'5784a4')
            if i%8==0:
                pin(i,1.26,z,.2,y(i)-.9,slate)
                pin(i,y(i),z,.13,1.07,'294c74')
                pin(i,y(i)+1.07,z,.16,.16,gold,8,.06)
    for i in range(19):
        at(-748+cos(i*1.9)*44,1.66,-220+sin(i)*18,i)
        taper(0,0,0,.27,.22,.59,.32,.42,'f5e6c8')
        pin(0,.14,-.19,.038,.34,'f2e7d3')
        pin(0,.44,-.203,.074,.132,'fff3df')
        box(0,.46,-.3,.074,.06,.12,'ce762b')
    from landmarks.garden import entrance
    entrance(-554.97,2.33,-325.29,1.46)
    entrance(-969.8,4.13,4.3,-.19)
    export('james')
if __name__=='__main__':build()
