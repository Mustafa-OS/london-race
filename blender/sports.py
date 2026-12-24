"""Sports series meshes, metres, Y up. Geometry is built before runtime.
Run .venv/Scripts/python.exe blender/sports.py then node blender/pack.mjs with the printed list.
"""
import json,sys
from types import SimpleNamespace
from math import cos,sin,exp,pi,tau,sqrt
from pathlib import Path
from bodywork import Export,lathe,shift,blend
from player_car import Shape,Coach,seq,soft,wheel,rubber,satin,silver,smoke,felt,charcoal,red

graphite='10131b'
weave='232630'
black='05060a'
titanium='a19c91'

class Special(Coach):
    bespoke_deck=True
    def __init__(self,d):
        super().__init__(Shape('sport',d.paint,d.w,d.l,d.height,d.belt,d.front,d.rear,d.a,d.b,
                         d.narrow,d.axle,d.r,.096,.234,1,d.spokes),False)
        self.d=d
        self.track=d.wing in ('swan','high')
        self.gt=d.category in ('Grand tourer','Drift coupe')
        self.mid=d.rear<1.46
        self.angular=d.id in ('vector','talon')
        self.corners=.24 if self.angular else .65 if self.gt else .42

    def width(self,z):
        v=super().width(z)
        waist=exp(-((z-.31)/.77)**2)
        if self.gt:return v+.014*waist
        if self.angular:return v-.018*waist
        return v-(.073 if self.track else .042)*waist

    def side(self,sign,z,y,extra=0):
        x,_,_=super().side(sign,z,y,extra)
        inlet=exp(-((z-.625)/.48)**2-((y-.437)/.205)**2)
        crease=exp(-((y-.567-.08*z)/.081)**2)
        k=0 if self.gt else .082 if self.track else .039
        return x+sign*(.015*crease-k*inlet),y,z

    def belt(self,z):
        y=super().belt(z)
        hip=exp(-((z-self.s.axle)/.384)**2)
        return y+(.049 if self.mid else .012)*hip+(.036 if self.track and z<0 else 0)

    def hood(self,end,u,t):
        x,y,z=super().hood(end,u,t)
        arch=sin(pi*t)*(1-u*u)
        if end<0:y+=arch*((.024 if self.gt else -.047)+.038*exp(-((abs(u)-.62)/.141)**2))
        if end>0 and self.mid:y-=arch*.085
        return x,y,z

    def roof(self,u,v):
        x,y,z=super().roof(u,v)
        return x,y-.017*(1-u*u)*sin(pi*v)*cos(4*u),z

    def cabin(self):
        # Keep the original weather seals and supply a bespoke race deck.
        super().cabin()
        g,s,d=self.g,self.s,self.d
        for side in [-1,1]:
            def vent(q,t):
                w=side*(.21+.435*q-.055*t)
                return shift(self.hood(-1,w,.22+t*.484),y=.006)
            if not self.gt or d.id=='ember':
                g.grid([[vent(q,t) for q in seq(12)] for t in seq(14)],'Trim',graphite,(0,1,0))
                for i in range(4):
                    g.pipe([shift(vent(q,.13+i*.219),y=.006) for q in seq(9,.04,.96)],.008,'Trim',weave)
            if self.mid:
                # Flying buttresses descend from the roof rails to the rear shoulders.
                def bridge(u,t):
                    a=self.cabin_point(side,.881+.119*u,1)
                    b=self.hood(1,side*(.959-.24*u),.43+.17*u)
                    return (blend(a[0],b[0],t)+side*.041*sin(pi*t),
                            blend(a[1],b[1],t)+(.065-.053*u)*sin(pi*t),
                            blend(a[2],b[2],t))
                g.grid([[bridge(q,t) for q in seq(9)] for t in seq(22)],normal=(side,1,0))
                for q in [0,1]:
                    g.grid([[shift(bridge(q,t),y=-.059*r*sin(pi*t)) for r in [0,1]] for t in seq(19)],'Paint','cdd2d9')
                def slot(q,t):
                    return shift(self.hood(1,side*(.072+.492*q),.16+.791*t),y=.009)
                g.grid([[slot(u,v) for u in seq(16)] for v in seq(23)],'Trim',black,(0,1,0))
                for k in range(8):
                    f=.034+k*.124
                    g.grid([[shift(slot(q,f+t*.086),y=.022*t) for q in seq(12)] for t in [0,.16,1]],'Trim',weave,(0,1,0))
                    g.pipe([shift(slot(q,f+.086),y=.021) for q in seq(12)],.0037,'Trim','53545b')
            # Recessed side duct and rolled carbon sill
            a=s.axle-self.arch
            if self.mid:
                def scoop(u,t):
                    z=blend(.175+.378*t,a-.102+.044*t,u)
                    return self.side(side,z,.203+.446*t+.037*u,.023+.046*u*u)
                g.grid([[scoop(q,t) for q in seq(14)] for t in seq(16)],'Trim',graphite,(side,0,0))
                for k in [0,1]:
                    g.pipe([scoop(u,k) for u in seq(18)],.018,'Paint','ffffff')
                g.pipe([scoop(1,t) for t in seq(15)],.03,'Trim',weave)
            for lift,size,color in [(0,.025,graphite),(.024,.005,satin)]:
                g.pipe([self.side(side,z,s.skirt+lift+.054*(z/a)**6,.072)
                     for z in seq(32,-a,a)],size,'Trim',color)
        self.aero()

    def aero(self):
        s,g,d=self.s,self.g,self.d
        z=s.length-.185
        if d.wing in ('lip','duck','tail'):
            length={'lip':.72,'duck':.97,'tail':.88}[d.wing]
            def spoiler(u,v):
                q=self.hood(1,u*length,.251*(1-v))
                lift={'lip':.044,'duck':.089,'tail':.029}[d.wing]
                return shift(q,y=(1-u**4)*v*lift+.004,z=.032*v)
            g.grid([[spoiler(u,v) for u in seq(32,-1,1)] for v in seq(10)],normal=(0,1,0))
            g.grid([[shift(spoiler(u,1),y=-.102*v) for u in seq(32,-1,1)] for v in [0,1]],'Trim',graphite,(0,0,1))
            return
        size={'bridge':.132,'swan':.335,'blade':.074,'high':.348}[d.wing]
        width=s.w*(.976 if self.track else .845)
        carbon=d.wing!='bridge'
        mat,col=('Trim',weave) if carbon else ('Paint','ffffff')
        h=self.belt(self.end)+size+.044
        def span(u,t,q=0):
            y=h+(.061 if d.wing=='bridge' else .023)*u*u+.057*t-.031*sin(t*pi)+q
            return u*width,y,z+.262*t-.21-.106*u*u
        for sign in [-1,1]:
            u=sign*(.42 if self.track else .62)
            start=self.hood(1,u,.38)
            tip=span(u,.274)
            if d.wing=='swan':
                points=[start,shift(tip,y=-.09,z=-.113),shift(tip,y=.043,z=-.11),shift(tip,y=.061,z=-.062),shift(tip,y=.022,z=.018)]
            else:points=[start,shift(tip,y=.006)]
            g.grid([[shift(p,z=a) for a in [-.039,.039]] for p in points],mat,col)
            for a in [-.035,.035]:g.pipe([shift(p,z=a) for p in points],.014,mat,col)
            if self.track:
                g.block(shift(span(sign,.5),y=.016),(.019,.168,.337),'Trim',weave,.009,.117)
                g.block(shift(span(sign,.5),y=.051,x=sign*.011),(.004,.017,.295),'Paint','ffffff',.002,.117)
        for q,normal in [(0,1),(-.029,-1)]:
            g.grid([[span(u,t,q) for t in seq(10)] for u in seq(36,-1,1)],mat,col,(0,normal,0))
        for t in [0,1]:
            g.pipe([span(u,t,-.014) for u in seq(36,-1,1)],.016,mat,col,10)
        for u in [-1,1]:g.pipe([span(u,t,-.014) for t in seq(11)],.015,mat,col)

    def fascia(self):
        s,g,d=self.s,self.g,self.d
        tail=self.belt(self.end)
        panel=self.panel
        def line(end,coords,r,mat='Tail',col=red,depth=.056):
            points=[]
            for a,b in zip(coords,coords[1:]):
                for u in seq(8)[:-1]:
                    points.append(self.face(end,blend(a[0],b[0],u),blend(a[1],b[1],u),depth))
            points.append(self.face(end,*coords[-1],depth))
            g.pipe(points,r,mat,col,9)
        def honey(end,x1,x2,y1,y2,size,depth):
            k=0
            while y1<y2:
                x=x1+(k%2)*size
                while x<x2:
                    g.pipe([self.face(end,x+size*cos(a),y1+size*.91*sin(a),depth) for a in seq(3,pi,0)],.0028,'Trim','343842',4)
                    x+=size*2
                k+=1
                y1+=size*.92
        def ring(u,y,r):
            x,_,z=self.face(1,u,y,.092)
            g.grid(lathe(x,y,z,[(-.11,r),(-.031,r+.017),(-.012,r+.012),(-.007,r),(-.006,.001)],'z',52),'Trim',graphite)
            g.grid(lathe(x,y,z,[(-.002,r),(.006,r*.956),(.008,r*.84),(.004,r*.79)],'z',60),'Tail',red)
            g.grid(lathe(x,y,z,[(0,r*.782),(-.003,r*.641),(.003,.003)],'z',44),'Trim','440f1c')
            for a in seq(20,0,tau)[:-1]:
                g.block((x+r*.578*cos(a),y+r*.578*sin(a),z+.002),(.009,.007,.004),'Trim','aa3944',.001,a,2)
        light=tail-.129
        panel(1,-1,1,tail-.258,tail-.018,'Trim',black,.024,.089)
        panel(1,-.96,.96,s.skirt,.388,'Trim',graphite,.025,.11)
        panel(1,-.558,.558,.251,.518,'Trim',rubber,.03,.205)
        honey(1,-.772,.792,light-.069,light+.056,.039,.042)
        # Reverse lamps, rain light, diffuser tunnels, outer strakes.
        for side in [-1,1]:
            def stripe(row,rad=.014,mat='Tail',col=red):
                line(1,[(side*u,light+h) for u,h in row],rad,mat,col,.061)
            def band(row):
                stripe(row,.027,'Trim','5a0912')
                stripe(row,.014)
            kind=d.tail
            if kind in ('halo','iris','quad','twin'):
                if kind=='halo':ring(side*.716,light,.104)
                if kind=='iris':
                    ring(side*.701,light,.085)
                    stripe([(.589,0),(.43,.015),(.306,.046)],.013)
                if kind in ('quad','twin'):
                    ring(side*.792,light,.077 if kind=='quad' else .093)
                    ring(side*.561,light,.077 if kind=='quad' else .056)
            elif kind=='fork':
                band([(.322,.029),(.734,.013),(.955,.084)])
                band([(.734,.013),(.702,-.072)])
            elif kind=='wave':
                stripe([(.323,.056),(.496,.053),(.836,.078),(.943,.021),(.777,-.061),(.463,-.038)],.016)
            elif kind=='rail':
                stripe([(0,.01),(.79,.01),(.953,.049)],.021)
                stripe([(.51,-.032),(.777,-.032),(.92,.011)],.009)
            elif kind=='band':
                for k in range(13):
                    u=.009+.071*k
                    stripe([(u,-.012+u*.037),(u+.045,.021+u*.047)],.013)
                stripe([(0,.062),(.916,.09)],.009)
            elif kind=='bow':
                stripe([(.093,.033),(.59,.051),(.899,.016),(.798,-.048),(.629,-.018)],.016)
            else:
                # Kestrel's rising double blade wraps the quarter panel.
                stripe([(.342,.05),(.511,.065),(.82,.06),(.96,-.022),(.843,-.053),(.744,-.048)],.018)
                stripe([(.354,.021),(.782,.019),(.838,-.009)],.009)
            stripe([(.663,-.21),(.832,-.21)],.009,'Trim','b20316')
            stripe([(.39,-.088),(.478,-.088)],.008,'Trim',silver)
            # Extract hot air into a recess behind the rear tyre.
            panel(1,.62*side,.984*side,.253,tail-.298,'Trim',graphite,.018,.074)
            for j in range(4):
                stripe([(.663,-.207-.037*j),(.937,-.215-.037*j)],.007,'Trim','363942')
            g.pipe([self.side(side,z,.171,.038) for z in seq(12,s.axle+self.arch+.03,self.end)],.024,'Trim',weave)
        for i in range(-4,5):
            if not i:continue
            x=i*.169
            g.block((x,.161,s.length-.054-.089*x*x),(.017,.137+.084*x*x,.41),'Trim',graphite,.005,-.218)
            g.block((x,.142,s.length+.122-.089*x*x),(.02,.096,.021),'Trim','393f44',.003,-.218)
        g.block((0,.201,s.length+.044),(.134,.047,.022),'Trim','510818',.006)
        for i in range(-4,5):
            g.block((i*.012,.202,s.length+.057),(.006,.024,.005),'Tail',red,.001)
        def exhaust(x,y,r):
            z=s.length-.073*x*x+.081
            g.grid(lathe(x,y,z,[(-.12,r),(-.011,r),(.004,.973*r),(.005,.86*r),(-.066,.838*r)],'z',32),'Chrome',titanium)
            g.grid(lathe(x,y,z,[(-.064,r*.904),(-.024,r*.89),(-.029,.001)],'z',30),'Trim',black)
        for side in [-1,1]:
            if d.exhaust=='quad':
                for x in [.496,.638]:exhaust(x*side,.287,.064)
            if d.exhaust=='split':exhaust(.574*side,.291,.081)
            if d.exhaust=='high':exhaust(.188*side,light,.079)
            if d.exhaust=='centre':exhaust(side*.103,.524,.086)
        if d.exhaust=='single':exhaust(-.563,.271,.096)
        # Intake splitters, tapered headlamp pockets and projector rings.
        nose=self.belt(-self.end)
        panel(-1,-.57,.57,.129,nose-.168,'Trim',black,.017,.164)
        honey(-1,-.41,.442,.182,nose-.188,.044,.033)
        for side in [-1,1]:
            panel(-1,.619*side,.957*side,.158,nose-.175,'Trim',graphite,.021,.18)
            for j in range(3):
                line(-1,[(.679*side,.19+.049*j),(.93*side,.18+.049*j)],.009,'Trim',weave)
            def drl(coords,r,mat='Beam',col='f6faff'):
                line(-1,[(side*x,nose+y) for x,y in coords],r,mat,col,.059)
            drl([(.49,-.121),(.81,-.079),(.94,-.072)],.057,'Trim',graphite)
            for k in range(3):
                x,y,z=self.face(-1,side*(.64+.099*k),nose-.096+k*.012,.117)
                g.grid(lathe(x,y,z,[(.04,.026),(-.01,.034),(-.014,.022)],'z',18),'Chrome',silver)
                g.grid(lathe(x,y,z,[(-.014,.022),(-.021,.002)],'z',18),'Beam','ffffff')
            line(-1,[(.449*side,nose-.085),(.804*side,nose-.034),(.971*side,nose-.043)],.011,'Beam','f4feff',.13)
            if self.mid:drl([(.981,-.047),(.842,-.169)],.01)
        for end in [-1,1]:
            y=.338 if end>0 else .257
            panel(end,-.389,.389,y-.074,y+.074,'Trim',black,.042,.085)
            pos=self.face(end,0,y,.065)
            g.block(pos,(.522,.126,.018),'Trim',rubber,.009)
        line(1,[(-.205,tail-.012),(.205,tail-.012)],.009)
        # Polished lower leading edge catches the sunlight under the nose.
        line(-1,[(-.975,.101),(0,.114),(.975,.101)],.028,'Trim',weave)
        line(-1,[(-.955,.098),(0,.107),(.955,.098)],.005,'Paint','bbbbbd',.082)

def generate(d):
    glb=Export(d.paint)
    special=Special(d)
    glb.node(glb.mesh('Shell',special.build()),'Shell')
    s=special.s
    tyre=glb.mesh('Wheel',wheel(s,False))
    for side in [-1,1]:
        for axle in [-1,1]:
            name='Tyre'+('F' if axle<0 else 'B')+('L' if side<0 else 'R')
            glb.node(tyre,name,translation=[side*(s.w-.131),s.tyre,s.axle*axle],
                rotation=[0,1,0,0] if side<0 else [0,0,0,1])
    glb.save('gt-'+d.id)

if __name__=='__main__':
    file=Path(__file__).resolve().parents[1]/'src/game/chassis.json'
    cars=json.loads(file.read_text(encoding='utf-8-sig'),object_hook=lambda x:SimpleNamespace(**x))
    for d in cars:
        if len(sys.argv)==1 or d.id in sys.argv:generate(d)
    print(' '.join('gt-'+d.id for d in cars))
