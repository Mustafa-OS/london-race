"""Four original silhouettes. Rebuild with .venv/Scripts/python.exe blender/player_car.py
and node blender/pack.mjs hatch sport electric taxi. Exterior seams follow the surfaces.
"""
from bodywork import *
from dataclasses import dataclass
from math import exp,atan2

@dataclass
class Shape:
    name:str
    paint:str
    w:float
    length:float
    height:float
    belt:float
    front:float
    rear:float
    roof_a:float
    roof_c:float
    narrow:float
    axle:float
    tyre:float
    skirt:float
    radius:float
    pillars:int
    spokes:int

cars=[
    Shape('hatch','1167a2',.917,2.036,1.485,.946,-1.144,1.889,-.441,1.384,.739,1.31,.334,.146,.207,2,6),
    Shape('sport','dd401c',.978,2.218,1.248,.813,-1.157,1.746,-.227,.791,.709,1.405,.343,.107,.242,1,5),
    Shape('electric','a9bcbf',.992,2.293,1.724,1.058,-1.268,2.094,-.534,1.472,.775,1.482,.383,.193,.241,3,8),
    Shape('taxi','20232d',.957,2.354,1.883,1.072,-1.236,2.166,-.79,1.895,.84,1.532,.374,.18,.265,3,9),
]

def seq(n,a=0,b=1):
    return [blend(a,b,i/n) for i in range(n+1)]
def soft(x):
    x=min(1,max(0,x))
    return x*x*(3-2*x)

rubber='11151c'
satin='858e9b'
silver='b7bec5'
smoke='26303b'
felt='10131b'
charcoal='23232a'
red='bd1322'

class Coach:
    def __init__(self,s,low):
        self.s=s
        self.taxi=s.name=='taxi'
        self.fast=s.name=='sport'
        self.suv=s.name=='electric'
        self.low=low
        self.g=Build(low)
        self.arch=s.tyre+(.047 if self.fast else .056)
        self.rim=s.tyre-.012
        self.end=s.length-(.051 if self.taxi else .111)
        self.corners=.435 if self.fast else .312
    def count(self,n):
        return max(2,round(n*.426)) if self.low else n
    def width(self,z):
        s=self.s
        f=abs(z)/self.end
        # Pinched waist between the wheel openings, wide hips at the rear.
        flare=exp(-((abs(z)-s.axle)/.471)**2)
        k=.965+(.041 if self.fast else .031)*flare
        if z<0 and self.taxi:k-=.029*soft((-z-.68)/.64)
        if z>0 and self.fast:k+=.011*flare
        u=max(0,1-(self.end-abs(z))/self.corners)
        return s.w*k-.172*(1-sqrt(max(0,1-.941*u*u)))-.018*f**7
    def belt(self,z):
        s=self.s
        a=abs(z)/self.end
        rise=.031 if self.taxi else .068
        bow=exp(-((abs(z)-s.axle)/.403)**2)
        end=.088 if self.taxi else .148 if self.fast else .106
        return s.belt+rise*z/self.end+(.075 if self.fast else .023)*bow-end*a**7*(1 if z<0 else .381)
    def cut(self,z):
        d=abs(abs(z)-self.s.axle)
        if d>self.arch:return self.s.skirt
        return self.rim+sqrt(max(0,self.arch**2-d*d))
    def side(self,sign,z,y,extra=0):
        s=self.s
        u=y/self.belt(z)
        mould=.068*soft((u-.873)/.128)+.064*soft((.443-u)/.29)
        mould+=.019*exp(-((u-.602)/.128)**2)
        mould-=.008*exp(-((u-.788)/.039)**2)
        if self.fast:mould+=.067*exp(-((z-.653)/.35)**2-((u-.492)/.258)**2)
        return sign*(self.width(z)-mould+extra),y,z
    def face(self,sign,u,y,out=0):
        # Rounded bumper end, joining the longitudinal shell at |u|=1.
        z=sign*self.end
        x=self.side(1,z,y)[0]
        y0=self.belt(z)
        camber=(1-u*u)
        d=(self.s.length-self.end)*(.74+.26*sin(pi*y/y0))-.066*soft((.44-y/y0)/.27)
        return x*u,y,sign*(self.end+d*camber+out)
    def panel(self,sign,ua,ub,ya,yb,mat,col,out=.009,taper=0,tilt=0):
        rows=[]
        for v in [-1,-.83,-.55,0,.55,.83,1] if not self.low else [-1,0,1]:
            row=[]
            for u in [-1,-.973,-.928,-.82,-.5,0,.5,.82,.928,.973,1]:
                a,b=rounded(u,v,.19)
                x=blend(ua,ub,.5+.5*a*(1-taper*(1-b)*.5))
                y=blend(ya,yb,.5+.5*b)+tilt*(x-(ua+ub)*.5)
                row.append(self.face(sign,x,y,out+.006*(1-u*u)*(1-v*v)))
            rows.append(row)
        self.g.grid(rows,mat,col,(0,0,sign))
    def sidework(self):
        s=self.s
        g=self.g
        station=set(seq(self.count(42),-self.end,self.end))
        for side in (-1,1):
            station.update(side*(self.end-t) for t in [.004,.012,.028,.07,.12,.209,.275])
            c=side*s.axle
            for t in seq(self.count(24),0,pi):
                station.add(c+cos(t)*self.arch*.99999)
            for sign in (-1,1):
                station.add(c+sign*(self.arch+.0001))
                station.add(c+sign*(self.arch+.027))
        positions=sorted(z for z in station if abs(z)<=self.end and
            (abs(abs(z)-s.axle)>=self.arch or abs(abs(z)-s.axle)<self.arch-.000001))
        for sign in [-1,1]:
            levels=[0,.15,.41,.69,.894,1] if self.low else [0,.022,.083,.165,.229,.342,.464,.592,.661,.705,.731,.764,.843,.901,.94,.973,1]
            rows=[]
            for z in positions:
                bottom=self.cut(z)
                top=self.belt(z)
                rows.append([self.side(sign,z,blend(bottom,top,u)) for u in levels])
            g.grid(rows,normal=(sign,0,0))
            for end in (-1,1):
                centre=end*s.axle
                c,r=self.rim,self.arch
                # Return the arch into the inner tub, with a narrow lip and moulding.
                path=[(-r,s.skirt,0,-1)]+[(r*cos(t),c+r*sin(t),cos(t),sin(t)) for t in seq(self.count(28),pi,0)]+[(r,s.skirt,0,-1)]
                tub=[];lip=[]
                for dz,y,a,b in path:
                    z=centre+dz
                    x,_,_=self.side(sign,z,y)
                    tub.append([(x,y,z),(sign*(s.w-.413),y,z)])
                    clip=.035 if self.suv or self.taxi else .018
                    lip.append([self.side(sign,z+(a or (-1 if dz<0 else 1))*bump,
                             y+max(0,b)*bump,depth) for bump,depth in [(0,.003),(.006,.016),(clip*.79,.013),(clip,.002)]])
                g.grid(tub,'Trim',rubber)
                g.grid(lip,'Trim' if self.suv else 'Paint','222734' if self.suv else 'f8f8ff',(sign,0,0))
                g.grid([[(sign*(s.w-.395),y,centre+dz),(sign*(s.w-.39),.132,centre+dz)] for dz,y,a,b in path],'Trim',felt,(sign,0,0))
            def groove(start,end,y,r,mat,col):
                g.pipe([self.side(sign,z,y(z),.005) for z in seq(self.count(28),start,end)],r,mat,col)
            for a,b in [(-self.end,-s.axle-self.arch),(-s.axle+self.arch,s.axle-self.arch),(s.axle+self.arch,self.end)]:
                g.grid([[self.side(sign,z,s.skirt+v,extra) for v,extra in [(.083,-.012),(.054,.033),(.008,.018),(-.013,-.064)]]
                    for z in seq(self.count(13),a,b)],'Trim',rubber,(sign,0,0))
            if not self.low:
                groove(-s.axle+self.arch+.014,s.axle-self.arch-.014,lambda z:s.skirt+.067,.011,'Chrome' if not self.fast else 'Paint',silver)
                groove(s.front+.12,s.rear-.057,lambda z:self.belt(z)*.819,.005,'Paint','b7c3c7')
                if self.fast and not getattr(self,'bespoke_deck',False):
                    g.grid([[self.side(sign,blend(.432+.05*v,.916-.137*v,u),.241+.312*v,.019) for u in seq(6)] for v in seq(6)],'Trim',rubber,(sign,0,0))
                    for i in range(4):
                        g.pipe([self.side(sign,z,.276+i*.078,.036) for z in seq(9,.502,.867-.031*i)],.014,'Trim',smoke)
                self.doors(sign)
        g.block((0,s.skirt+.034,0),(s.w*1.38,.063,self.end*1.975),'Trim',rubber,.01)
        for end in [-1,1]:
            # Blend the rocker caps into the front and rear valances.
            for side in [-1,1]:
                y=s.skirt+.03
                a=self.side(side,end*(self.end-.072),y,.019)
                b=self.face(end,.913*side,y,.022)
                corner=shift(self.side(side,end*self.end,y,.016),z=.018*end)
                g.pipe([a,corner,b],.042,'Trim',rubber,10)
            # Turn the entire fascia around the corners in several height bands.
            h=self.belt(end*self.end)
            g.grid([[self.face(end,u,y) for u in seq(self.count(28),-1,1)] for y in seq(self.count(19),s.skirt,h)],normal=(0,0,end))
            g.grid([[self.face(end,u,y,blend(extra,d,soft((1-abs(u))/.21))) for u in seq(self.count(28),-1,1)] for y,d,extra in
                    [(s.skirt-.014,-.006,.006),(s.skirt-.01,.034,.016),(s.skirt+.042,.029,.014),(s.skirt+.073,0,.006)]],'Trim',rubber,(0,0,end))
    def doors(self,sign):
        s=self.s;g=self.g
        split=.18 if self.taxi else .275
        seams=[s.front+.05,split,s.rear-.451] if not self.fast else [s.front+.121,.912]
        for i,top in enumerate(seams):
            line=[]
            for t in seq(20,0,1):
                z=top
                if i==0:z=blend(max(top,-s.axle+self.arch+.06),top,t**3)
                elif i==len(seams)-1:z=blend(s.axle-self.arch-.048,top,t**2.6)
                y=blend(s.skirt+.073,self.belt(z),t)
                if y<self.cut(z)-.002:continue
                line.append(self.side(sign,z,y,.002))
            if len(line)>1:g.pipe(line,.0049,'Trim','0a0e15')
        for z in ([.756] if self.fast else [split-.16,seams[-1]-.493]):
            y=self.belt(z)*.858
            p=self.side(sign,z,y,.005)
            g.block(p,(.024,.056,.215),'Trim',rubber,.02)
            g.block(shift(p,x=sign*.023,y=.004),(.039,.032,.186),'Chrome' if self.taxi else 'Paint',silver if self.taxi else 'fdfdfd',.013)
        if self.taxi:
            g.pipe([self.side(sign,z,.631,.009) for z in seq(21,-.69,.84)],.023,'Chrome',silver)
            g.block((sign*.975,.157,0),(.158,.103,2.016),'Trim',felt,.034)
        if sign==1 and not self.taxi:
            flange=[]
            z0=s.axle+.276
            for a in seq(25,0,tau):
                z=z0+.081*cos(a)
                y=self.belt(z)-(.108 if self.fast else .186)+.065*sin(a)
                flange.append(self.side(sign,z,y,.004))
            g.pipe(flange,.004,'Trim',charcoal)
    def cabin_point(self,side,v,t):
        s=self.s
        base=blend(s.front,s.rear,v)
        head=blend(s.roof_a,s.roof_c,v)
        z=blend(base,head,t)
        x=self.side(1,base,self.belt(base))[0]
        rim=s.narrow*s.w-.039*(2*v-1)**4
        h=s.height-.048-(.098 if self.fast else .06)*(2*v-1)**4
        return (side*(blend(x,rim,t)+.036*sin(pi*t)),blend(self.belt(base),h,t),z)
    def endglass(self,end,u,t):
        s=self.s
        x,y,z=self.cabin_point(1,(end+1)/2,t)
        bow=1-u*u
        return (x*u,y+bow*blend(.029,.048,t),z+end*(.107 if self.fast else .063)*bow*(1-t)*(.74+.37*t))
    def roof(self,u,v):
        x,y,z=self.cabin_point(1,v,1)
        return x*u,y+.048*(1-u*u),z
    def hood(self,end,u,t):
        x,y,z=self.endglass(end,u,0)
        a,b,c=self.face(end,u,self.belt(self.end*end))
        d=blend(c,z,t)
        crown=1-u*u
        val=blend(b,y-.029*crown,t)+crown*(.029*t+.037*sin(pi*t))
        if end<0:
            val+=sin(pi*t)*.026*exp(-((abs(u)-.61-.17*t)/.076)**2)
        edge=blend(end*self.end,self.s.front if end<0 else self.s.rear,t)
        edge_height=self.belt(edge)
        mid_h=blend(b,self.belt(self.s.front if end<0 else self.s.rear),t)
        return self.side(1,edge,edge_height)[0]*u,val+edge_height-mid_h,d
    def cabin(self):
        s=self.s;g=self.g
        count=self.count
        for end in [-1,1]:
            g.grid([[self.hood(end,u,t) for u in seq(count(33),-1,1)] for t in seq(count(16 if end<0 else 7))],normal=(0,1,0))
            side=(0,.27,end)
            glass=lambda u,t:self.endglass(end,u,t)
            g.grid([[glass(u,t) for u in seq(count(19),-1,1)] for t in seq(count(8))],'Glass','ffffff',side)
            for edge in [-1,1]:
                pillar=[glass(edge,t) for t in seq(count(13))]
                pillar[0]=shift(pillar[0],y=-.024,x=-.017*edge,z=-.035*end)
                pillar[-1]=shift(pillar[-1],x=-.009*edge,z=-.011*end)
                g.pipe(pillar,(.037 if self.fast else .043) if end<0 else .047,'Paint','ffffff',12)
                if not self.low:
                    g.pipe([glass(edge*.938,t) for t in seq(12)],.015,'Trim',rubber)
                    g.pipe([self.hood(end,edge*.84,t) for t in seq(18)],.0041,'Trim',felt)
            for t in [0,1]:
                g.pipe([glass(u,t) for u in seq(count(14),-1,1)],.022,'Trim',rubber)
            if not self.low:
                # Screen wipers with pivots and short return arm.
                for k in [-.51,.34] if end<0 else [.21]:
                    a,b=(k-.34,k+.42) if end<0 else (-.36,.38)
                    line=[shift(glass(u,.091+.039*u),z=end*.014) for u in seq(12,a,b)]
                    g.pipe(line,.011,'Trim',felt)
                    g.pipe([glass(k-.28,.005),shift(glass(k,.091),z=end*.028)],.009,'Trim',charcoal)
                if end>0:
                    for j in range(1,8):
                        g.pipe([shift(glass(u,j*.103+.045),z=.004) for u in seq(8,-.916,.916)],.0017,'Trim','5b4c47',4)
        g.grid([[self.roof(u,v) for u in seq(count(14),-1,1)] for v in seq(count(16))],
            'Trim' if self.suv else 'Paint','22242c' if self.suv else 'ffffff',(0,1,0))
        for sign in [-1,1]:
            n=(sign,0,0)
            window=lambda v,t:self.cabin_point(sign,v,t)
            g.grid([[window(v,t) for v in seq(count(19))] for t in seq(count(8))],'Glass','ffffff',n)
            for t in (0,1):
                g.pipe([window(v,t) for v in seq(count(19))],.023 if not t else .036,'Trim' if not t else 'Paint',rubber if not t else 'ffffff')
            if self.taxi or self.suv:
                g.pipe([shift(window(v,0),x=.018*sign) for v in seq(count(19))],.012,'Chrome',silver)
            if self.suv:
                g.pipe([shift(self.roof(.853*sign,v),y=.015+.066*sin(pi*v)**.48) for v in seq(count(21),.005,.995)],.026,'Chrome',silver,8)
            elif self.taxi:
                g.pipe([self.roof(.83*sign,v) for v in seq(count(21))],.015,'Paint')
            # Black frits and painted C pillars delineate the individual lights.
            b=(.191-s.front)/(s.rear-s.front)
            posts=[(-.005,.018),(.828,1.003)] if self.fast else [(-.004,.022),(b-.022,b+.026),(.845,1.002)]
            if s.pillars==3:posts[-1:]=[(.794,.822),(.921,1.002)]
            for lo,hi in posts:
                mat='Paint' if hi>=1 else 'Trim'
                r=hi-lo
                g.grid([[shift(window(hi-r*(1-u)*(1+.29*t),t),x=.006*sign) for u in seq(count(5))] for t in seq(count(7))],
                    mat,'ffffff' if mat=='Paint' else '191a20',n)
                g.pipe([window(lo-.29*r*t,t) for t in seq(count(11))],.012,'Trim',rubber)
            # Mirror stem, painted upper cap, lens and indicator.
            attach=window(.056,.084)
            pivot=(sign*(s.w+.077),attach[1]+.054,attach[2]+.088)
            g.pipe([attach,pivot],.034,'Trim',rubber)
            # Streamlined mirror housing with recessed silver glass and gasket.
            def mould(rows,mat,col):
                star=lambda q: abs(q)**.702*(-1 if q<0 else 1)
                rings=[]
                for d,w,h in rows:
                    points=[]
                    for a in seq(count(26),0,tau):
                        u,v=star(cos(a)),star(sin(a))
                        points.append(shift(pivot,x=w*u,y=h*v+.014*u*sign,z=d+.011*(1-u*u)))
                    rings.append(points)
                g.grid(rings,mat,col)
            mould([(-.112,.001,.001),(-.103,.061,.039),(-.082,.095,.056),
                   (-.041,.119,.069),(.026,.134,.077),(.049,.135,.076)],'Paint','ffffff')
            mould([(.047,.135,.077),(.061,.131,.074),(.068,.112,.057)],'Trim',rubber)
            mould([(.064,.113,.061),(.065,.001,.001)],'Chrome','afc1d6')
            if not self.low:
                g.pipe([shift(pivot,x=u*sign,y=.009*u,z=-.107+4.8*u*u) for u in seq(10,-.046,.115)],.006,'Beam','fff8ec')
            if not self.low and self.taxi:
                g.pipe([window(v,.77) for v in seq(14,.465,.795)],.022,'Trim',rubber)
        if self.taxi:
            h=s.height+.061;z=s.roof_a+.239
            g.block((0,h,z),(.598,.218,.24),'Trim',charcoal,.068)
            g.block((0,h,z-.118),(.516,.147,.027),'Amber','fff6c4',.012)
            g.block((0,h,z+.12),(.492,.142,.024),'Amber','f8ba49',.01)
            for i,letter in enumerate(['111010010010010','010101111101101','101101010101101','111010010010111']):
                for j,filled in enumerate(letter):
                    if filled!='1':continue
                    dx=(1.5-i)*.106+(1-j%3)*.023
                    dy=h+(2-j//3)*.022
                    for face in (-1,1):
                        g.block((-dx*face,dy,z+face*.136),(.024,.023,.009),'Trim','131312',0)
        elif not getattr(self,"bespoke_deck",False):
            x,y,z=self.roof(0,.78)
            g.block((x,y+.027,z),(.067,.087,.16),'Trim',rubber,.023,-.29)
            x,y,z=self.roof(0,1)
            span=s.w*(1.44 if not self.fast else 1.281)
            if self.fast:x,y,z=self.hood(1,0,.133)
            g.block((0,y-.014,z+.043),(span,.059,.178),'Paint','ffffff',.031,.114)
            g.block((0,y-.039,z+.133),(.614,.027,.025),'Tail','ff1512',.009)
    def door_width(self,inside):
        return inside

    def cabin_trim(self):
        if self.low:return
        s=self.s;g=self.g
        def panel(p,size,color=charcoal,r=.023,rot=0):
            g.block(p,size,'Cabin',color,r,rot)
        # World-standard right hand drive, bench or two rear places.
        seat=.314 if self.fast else .415 if self.taxi or self.suv else .368
        well=0 if self.fast else .048
        top=s.belt-.051
        inside=s.w*.811
        lining=self.door_width(inside)
        panel((0,.249,0),(lining*2,.1,3.08),rubber)
        panel((0,top-.176,s.front+.214),(inside*1.976,.358,.513),'242834',.134)
        panel((0,top-.05,s.front+.348),(inside*1.96,.085,.281),'393940',.04)
        panel((0,top-.173,s.front+.488),(inside*1.91,.047,.037),'756554' if self.taxi else '90979c')
        panel((0,.444,.066),(.27,.303,1.49),'181b22',.063)
        panel((0,.592,.1),(.265,.061,.48),'45454b',.031)
        for x in [-.548,-.208,.21,.56]:
            panel((x,top-.078,s.front+.49),(.149,.049,.023),felt)
            for k in [-1,1]:panel((x,top-.078+k*.012,s.front+.505),(.131,.006,.007),satin,.002)
        panel((0,top-.012,s.front+.487),(.308,.199,.052),'121621',.022,-.18)
        panel((0,top-.012,s.front+.517),(.266,.151,.014),'41647a',.005,-.18)
        for x in [-.076,-.023,.034,.091]:panel((x,top-.011,s.front+.533),(.039,.055,.012),'75d6cb',.004,-.18)
        wheel=(.382,top-.004,s.front+.687)
        g.pipe([wheel,shift(wheel,z=-.321,y=-.059)],.055,'Cabin',felt)
        panel((0,s.height-.194,s.roof_a+.045),(.242,.084,.049),rubber)
        g.pipe([(0,s.height-.194,s.roof_a+.045),(0,s.height-.028,s.roof_a+.099)],.011,'Cabin',charcoal)
        leather='592f21' if self.fast else '726957' if self.suv else '2d333a'
        for sign in [-1,1]:
            panel((sign*lining,top-.283,.171),(.082,.522,2.148),rubber)
            panel((sign*(lining-.057),top-.221,.169),(.104,.067,1.89),leather)
            for row in range(1 if self.fast else 2):
                x=sign*.374
                z=well+(.097 if row else -.008)+row*(1.10 if self.taxi else .906)
                height=.523 if self.fast else .713 if self.suv or self.taxi else .61
                y=seat+.075
                panel((x,seat,z-.142),(.528,.168,.564),leather,.073)
                panel((x,y+height*.5,z+.077),(.512,height,.15),leather,.073,-.186)
                panel((x,y+height*.5,z+.012),(.374,height*.795,.097),'322f2e' if self.fast else '46494b',.046,-.186)
                for hand in [-1,1]:
                    panel((x+.209*hand,y+height*.46,z+.017),(.112,height*.915,.199),leather,.054,-.174)
                    g.pipe([(x+.067*hand,y+height-.061,z+.12),(x+.067*hand,y+height+.087,z+.12)],.012,'Chrome',silver)
                panel((x,y+height+.101,z+.125),(.283,.181,.145),leather,.07,-.08)
                for i in range(4):
                    f=.176+i*.124
                    panel((x,y+height*f,z-.093+height*f*.186),(.29,.006,.011),charcoal,.002)
        panel((0,s.belt-.211,s.rear-.209),(s.w*1.342,.314,.219),felt,.058)
    def fascia(self):
        s=self.s
        g=self.g
        panel=self.panel
        tail=self.belt(self.end)
        nose=self.belt(-self.end)
        def line(end,ua,ub,y,offset,r,mat,col,tilt=0):
            g.pipe([self.face(end,u,y+tilt*(u-(ua+ub)/2),offset) for u in seq(13,ua,ub)],r,mat,col)
        for side in [-1,1]:
            lo,hi=(.792,.963) if self.taxi else (.467,.948) if self.fast else (.487,.953)
            top=tail-.048
            low=top-(.425 if self.taxi else .106 if self.fast else .164)
            mid=(low+top)/2
            panel(1,side*lo,side*hi,low,top,'Trim','310f19',.019,.075,.037*side)
            panel(1,side*(lo+.024),side*(hi-.023),low+.012,top-.012,'Trim','8d0f1e',.027,.085,.037*side)
            if self.taxi:
                for i in range(3):
                    y=top-.074-i*.125
                    for mat,r,d,col in [('Chrome',.068,.032,silver),('Trim',.059,.045,'781320'),('Tail' if i!=1 else 'Amber',.043,.051,'ff3933')]:
                        x,y,z=self.face(1,.877*side,y,d)
                        g.grid(lathe(x,y,z,[(-.011,r),(.002,r),(.007,.89*r),(.012,.001)],axis='z',sides=20),mat,col)
                    if not self.low:
                        # Recessed central reflector surrounded by the red lens.
                        g.grid(lathe(x,y,z,[(.007,.029),(.013,.027),(.014,.001)],'z',20),'Trim','59121b')
                        for a in seq(6,0,tau*5/6):
                            g.block((x+.02*cos(a),y+.02*sin(a),z+.015),(.006,.006,.003),'Chrome','f5ba9a',0)
            elif self.fast:
                for i in [-1,1]:line(1,side*(lo+.044),side*(hi-.047),mid+.022*i,.041,.009,'Tail','f42424',.037*side)
                panel(1,.956*side,.988*side,mid-.05,mid+.047,'Tail',red,.027)
            elif self.suv:
                line(1,0,.897*side,mid+.039,.042,.014,'Tail','fb1216')
                line(1,.889*side,.912*side,mid-.018,.042,.013,'Tail','fa1013',3.493*side)
                for i in range(5):
                    line(1,side*(.552+.066*i),side*(.588+.066*i),mid-.028,.041,.012,'Tail','fc242b',.42*side)
            else:
                for i in range(3):
                    a,b=lo+.057+.124*i,lo+.143+.124*i
                    line(1,side*a,side*b,mid+.021,.042,.018,'Tail','ff2531',.28*side)
                line(1,side*(lo+.082),side*(hi-.046),mid-.036,.04,.01,'Tail','f7161b',.036*side)
            if not self.taxi:
                lip=self.face(1,hi*side,mid,.025)
                wing=[lip]+[self.side(side,z,self.belt(z)-.108,.019) for z in seq(11,self.end-.017,self.end-.379)]
                g.pipe(wing,.038,'Trim','58131d',12)
                g.pipe([shift(q,x=.035*side,y=.009,z=.011) for q in wing],.012,'Tail','ef1018',7)
            y=.343 if not self.suv else .38
            line(1,.586*side,.863*side,y,.033,.017,'Trim','a9222e')
            if not self.suv and (not self.taxi or side<0):
                for i in range(2 if self.fast else 1):
                    x,y,z=self.face(1,(.696-.183*i)*side,s.skirt+.063,.001)
                    g.grid(lathe(x,y,z,[(-.034,.063),(.05,.063),(.067,.058),(.068,.048)],'z',22),'Chrome',satin)
                    g.grid(lathe(x,y,z,[(.068,.048),(.032,.044),(.024,.001)],'z',21),'Trim',felt)
            if self.taxi:
                # Hooded round projector lenses and chromed bezels.
                y=nose-.193
                x,y,z=self.face(-1,.719*side,y,.011)
                for mat,r,d,col in [('Chrome',.148,.024,silver),('Trim',.128,.038,smoke),('Beam',.094,.047,'ffefe3'),('Chrome',.071,.054,satin)]:
                    g.grid(lathe(x,y,z,[(.028,r),(-d,r*.948),(-d-.012,r*.801),(-d-.018,.001)],'z',27),mat,col)
                panel(-1,.595*side,.847*side,.309,.373,'Beam','fff6e8',.033)
                line(-1,.624*side,.865*side,.407,.027,.017,'Amber','ff9533')
            else:
                front_y=nose-(.104 if self.fast else .141)
                tip=.139 if self.fast else .078
                panel(-1,.438*side,.978*side,front_y-.069,front_y+.064,'Trim',rubber,.014,.213,tip*side)
                panel(-1,.493*side,.955*side,front_y-.053,front_y+.048,'Chrome','7d8c9a',.022,.185,tip*side)
                line(-1,.478*side,.951*side,front_y+.031,.035,.013,'Beam','fff6ed',tip*side)
                for i in range(2 if self.suv else 3):
                    x,y,z=self.face(-1,(.606+i*.107)*side,front_y-.013+(i-.93)*.01,.042)
                    g.grid(lathe(x,y,z,[(.016,.042),(-.007,.041),(-.012,.038),(-.012,.026)],'z',15),'Trim','191b21')
                    g.grid(lathe(x,y,z,[(-.01,.029),(-.014,.025),(-.016,.001)],'z',15),'Beam','fff8fa')
                line(-1,.946*side,.981*side,front_y+.013,.03,.011,'Amber','ef913f')
                if self.suv:
                    panel(-1,.667*side,.911*side,.282,.572,'Trim',rubber,.023)
                    line(-1,.769*side,.814*side,.419,.038,.023,'Beam','f2eff3',4.5*side)
                elif self.fast:
                    panel(-1,.584*side,.963*side,.171,.381,'Trim',rubber,.02,.23)
                    for i in range(3):line(-1,.658*side,.911*side,.211+i*.057,.035,.015,'Trim',smoke,.05*side)
                else:
                    panel(-1,.702*side,.898*side,.222,.367,'Trim',rubber,.023)
                    line(-1,.769*side,.842*side,.326,.037,.014,'Beam','fffef7')
            if not self.low:
                # Boot lid shut line and reflector tucked under each tail.
                seam=[self.face(1,.513*side,y,.004) for y in seq(16,.457,tail)]
                g.pipe(seam,.006,'Trim',felt)
        if self.taxi:
            panel(-1,-.452,.452,.262,nose-.021,'Chrome',silver,.033,.057)
            panel(-1,-.429,.429,.291,nose-.051,'Trim',felt,.043,.04)
            for i in range(-8,9):
                g.pipe([self.face(-1,.048*i,y,.051) for y in seq(9,.316,nose-.063)],.009,'Chrome',silver)
        else:
            panel(-1,-.568,.568,s.skirt+.069,.407 if self.fast else .439,'Trim',rubber,.021,.092)
            if not self.suv:
                panel(-1,-.438,.438,nose-.216,nose-.107,'Trim',felt,.017,.211)
                line(-1,-.381,.381,nose-.132,.03,.011,'Chrome',satin)
            else:
                line(-1,-.567,.567,nose-.103,.022,.008,'Beam','faffff')
            if not self.low:
                for i in range(4):line(-1,-.51,.51,s.skirt+.106+.036*i,.031,.007,'Trim',smoke)
        panel(1,-.913,.913,s.skirt-.008,s.skirt+.149,'Trim',rubber,.023,.053)
        if self.fast:
            panel(1,-.535,.535,tail-.159,tail-.059,'Trim',rubber,.016)
            line(1,-.56,.56,tail-.092,.033,.008,'Tail',red)
            for x in range(-3,4):g.block((x*.111,.151,s.length-.087),(.021,.149,.261),'Trim',charcoal,.005,-.128)
        # Recessed plinths. The browser supplies original reflective registration lettering.
        for end in [-1,1]:
            y=self.plate(end)
            panel(end,-.377,.377,y-.089,y+.081,'Trim','171a21',.03,.055)
            x,y,z=self.face(end,0,y,.041)
            g.block((0,y,z),(.513,.121,.029),'Trim','ffe596' if end>0 else 'dbdfe3',.012)
            if end==1:
                line(1,-.348,.348,y+.13,.029,.014,'Chrome' if self.taxi else 'Trim',silver if self.taxi else rubber)
                g.block((0,y+.118,z+.006),(.13,.013,.031),'Beam','ffeed7',.005)
    def plate(self,end):
        if end==1:return .59 if self.suv or self.taxi else .441 if self.fast else .518
        return .41 if self.suv else .349 if self.taxi else .339
    def build(self):
        self.sidework()
        self.cabin()
        self.fascia()
        self.cabin_trim()
        return self.g
def wheel(s,low):
    g=Build(low)
    r=s.tyre
    width=.123 if s.name=='sport' else .112
    band=r-.029
    lip=r*(.755 if s.name=='sport' else .67 if s.name!='taxi' else .612)
    segments=20 if low else 42
    def profile(path,mat,col,n=segments):
        g.grid(lathe(0,0,0,path,sides=n),mat,col)
    profile([(-width*.77,.003),(-width*.88,lip),(-width,band-.015),(-width*.913,r-.008),(-width*.74,r),(.081,r),
             (width*.85,r-.007),(width,band),(width+.003,lip+.016),(width,lip),(.08,lip-.024)],'Rubber','191b21')
    profile([(-.095,lip),(.107,lip+.004),(.117,lip-.004),(.114,lip-.014),(.074,lip-.021),(.062,lip-.087),(.064,.001)],'Rim','454852')
    if not low:
        for d in [.091,.047,0,-.047,-.09]:
            profile([(d-.004,r+.0004),(d+.003,r+.0004)],'Rubber','09090c')
        for rad in [lip+.009,band-.017]:
            profile([(.114,rad),(.116,rad+.002),(.114,rad+.004)],'Rubber','34353a')
        for k in range(38):
            a=tau*k/38
            g.grid([[(t,r1*sin(a+offset),r1*cos(a+offset)) for offset in [-.014,.014]]
                    for t,r1 in [(-.092,r-.0033),(0,r+.00067),(.085,r+.00122)]],'Rubber','101116')
        profile([(.079,.047),(.079,lip*.826),(.077,lip*.84)],'Rim','626876')
        profile([(.082,lip*.8),(.082,lip*.823)],'Rim',silver)
        for i in range(18):
            a=tau*i/18
            y,z=lip*.711*sin(a),lip*.711*cos(a)
            g.grid(lathe(.081,y,z,[(0,.005),(.003,.0001)],sides=5),'Rubber',felt)
        g.block((.088,0,lip*.599),(.03,.168,.062),'Trim','b03c28' if s.name=='sport' else '383f48',.009)
    profile([(.102,lip-.008),(.117,lip-.008),(.117,lip)],'Rim','b8bcc1')
    for i in range(s.spokes):
        a=tau*i/s.spokes
        if low:
            g.block((.104,.507*lip*cos(a),.507*lip*sin(a)),(.032,lip*.858,.034),'Rim','878b90',0,a)
        else:
            for yaw in ([-1,1] if s.name in ('sport','hatch') else [1]):
                radius=.581*lip
                pos=(.104,radius*cos(a),radius*sin(a))
                g.block(pos,(.029,lip*.811,.045 if s.name!='electric' else .071),'Rim','92979d',.009,a+yaw*.204)
                g.block(shift(pos,x=.015),(.004,lip*.751,.011),'Rim','dadde0',0,a+yaw*.204)
    profile([(.074,.076),(.105,.076),(.122,.064),(.123,.031),(.13,.026),(.131,.001)],'Rim','666977',22)
    if not low:
        for i in range(5):
            a=tau*i/5
            g.grid(lathe(.123,.046*sin(a),.046*cos(a),[(0,.009),(.009,.008),(.011,.001)],sides=6),'Rim','e1e2e6')
    return g

def make(spec):
    glb=Export(spec.paint)
    for low in [False,True]:
        key='Park' if low else ''
        body=Coach(spec,low)
        glb.node(glb.mesh(key+'Shell',body.build()),key+'Shell')
        wh=glb.mesh(key+'Wheel',wheel(spec,low))
        for side in [-1,1]:
            for axle in [-1,1]:
                name=key+'Tyre'+('F' if axle<0 else 'B')+('L' if side<0 else 'R')
                glb.node(wh,name,translation=[side*(spec.w-.131),spec.tyre,spec.axle*axle],
                    rotation=[0,1,0,0] if side<0 else [0,0,0,1])
    glb.save(spec.name)

if __name__=='__main__':
    import sys
    for spec in cars:
        if len(sys.argv)==1 or spec.name in sys.argv:make(spec)
