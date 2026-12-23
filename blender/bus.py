from common import *
red='bb121e'
glass='152633'
frame='24282f'
def body(y,h,w,d,colour):
    corners=[]
    for x,z,a in [(1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,1.5*pi)]:
        for i in range(5):
            corners.append(((w/2-.3)*x+.3*cos(a+i*pi/8),(d/2-.3)*z+.3*sin(a+i*pi/8)))
    n=len(corners)
    submit([(x,v,z) for v in [y,y+h] for x,z in corners],[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],colour)
def build():
    body(.28,4.02,2.48,11.5,red)
    body(1.22,1.19,2.51,11.54,glass)
    body(2.91,1.19,2.51,11.54,glass)
    body(4.25,.08,2.33,11.4,'d8d5ce')
    body(2.37,.07,2.54,11.56,frame)
    for s in [-1,1]:
        for z in (-3.55,3.41):
            rod((s*1.04,.49,z),(s*1.29,.49,z),.51,'111116',28)
            rod((s*1.28,.49,z),(s*1.31,.49,z),.32,'7b7872',24)
            rod((s*1.30,.49,z),(s*1.32,.49,z),.19,frame,16)
        for j in range(9):
            z=(j-4)*1.3
            for y in [1.24,2.92]:
                box(s*1.255,y,z,.026,1.17,.072,frame)
                box(s*1.256,y+.93,z+.58,.02,.032,1.2,'938b73')
        for y in [.6,1.12,2.55,4.1]:
            box(s*1.25,y,0,.034,.034,10.8,'d93924')
        box(s*.81,.58,-5.775,.58,.19,.066,lit)
        box(s*.92,.59,5.768,.33,.63,.07,'!ff180a')
        box(s*.91,.86,-5.765,.33,.09,.05,glow)
        rod((s*.97,2.31,-5.74),(s*1.48,2.19,-5.88),.046,frame)
        box(s*1.46,1.86,-5.89,.2,.39,.12,frame)
        for z in [1.45,4.45]:
            box(-1.255,.38,-z,.04,2,1.2,frame)
            for i in [-1,1]:box(-1.29,.58,-z+i*.28,.02,1.62,.47,glass)
    for i in range(8):box(0,.5+i*.04,-5.764,.78,.019,.036,black)
    box(0,2.43,-5.78,1.86,.39,.055,black)
    for i in range(-12,13):box(i*.047,2.57,-5.812,.032,.11,.032,glow)
    for i in range(12):box(0,1.29+i*.068,5.79,1.87,.047,.043,black)
    export('bus')
if __name__=='__main__':build()
