from common import *
def build():
    # Three masonry arches along the measured Serpentine Bridge axis.
    at(-3578.36,0,-518.3,-1.13)
    for end in (-1,1):
        for i in range(-2,2):
            for j in range(20):
                a,b=j*pi/20,(j+1)*pi/20
                x,y=26*i+13+12.8*cos(a),14.47+4.55*sin(a)
                u,v=26*i+13+12.8*cos(b),14.47+4.55*sin(b)
                z=end*9.1
                submit([(x,y,z),(u,v,z),(u,19.9,z),(x,19.9,z)],[(0,1,2,3),(3,2,1,0)],'ab9480')
                rod((x,y,z),(u,v,z),.42,'cdb999',6)
            box(26*i,13.5,0,2.6,6.3,18.2,'927d69')
        box(0,19.8,end*9,106,.29,.88,'947762')
        box(0,20.96,end*9,106,.22,.81,'c4ac8a')
        for i in range(-95,96):
            pin(.55*i,20,end*9,.135,1,'a29281')
            if i%20==0:
                pin(.55*i,20,end*9,.092,3.1,'252625')
                pin(.55*i,23,end*9,.266,.67,lit)
                pin(.55*i,23.67,end*9,.35,.3,slate,6,.03)
    # Memorial water course on the south shore
    at(-3493.5,15.65,-345.4,.12)
    for i in range(72):
        a,b=i*tau/72,(i+1)*tau/72
        for r,col in [(0,'63acbc'),(2,'d2c4b6'),(-2,'e2daca')]:
            rod(((21+r)*cos(a),.9*sin(a),(36+r)*sin(a)),((21+r)*cos(b),.9*sin(b),(36+r)*sin(b)),1 if not r else .76,col)
    for i in range(12):
        at(-2930+i*8,15.14,-401+sin(i*3)*36,i*7.35)
        taper(0,0,0,1.02,.52,2,1.44,3.05,['bc563b','e1dcce','43578a'][i%3])
        box(0,.5,0,1.2,.04,2.76,'74584a')
        for s in (-1,1):box(0,.57,s*.7,1.41,.09,.28,'c4a56f')
    from landmarks.garden import entrance
    entrance(-2366.88,11.46,-166.28,-.34)
    export('hyde')
if __name__=='__main__':build()
