"""Sports series meshes, metres, Y up. Geometry is built before runtime.
Run .venv/Scripts/python.exe blender/sports.py then node blender/pack.mjs with the printed list.
"""
import json,sys
from types import SimpleNamespace
from math import cos,sin,exp,pi,tau,sqrt
from pathlib import Path
from bodywork import Build,Export,lathe,shift,blend
from player_car import Shape,Coach,seq,soft,rubber,satin,silver,smoke,felt,charcoal,red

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
        self.rounded=d.id in ('arden','nimbus','sirocco','volante')
        self.corners=.21 if self.angular else .72 if self.rounded else .53 if self.gt else .399
        self.brow={'vector':.006,'talon':.011,'raptor':.036,'nimbus':.072,'arden':.083,
                   'meridian':.029,'sirocco':.057,'ember':.017,'flux':.06}.get(d.id,.043)
        self.sill={'vector':.108,'talon':.183,'raptor':.188,'kestrel':.157,'nimbus':.146,
                   'arden':.112,'flux':.154,'aero':.194}.get(d.id,.098)

    # Hold the stock plate mount but fold the lower corners back into the
    # tyre wakes and scoop the centre of the lamp carrier under the lip.
    def face(self,sign,u,y,out=0):
        x,y,z=super().face(sign,u,y,out)
        h=self.belt(sign*self.end)
        if sign>0:
            flare=(.032 if self.angular else .061)*u*u*(1-u**6)
            roll=soft((y-h+.091)/.091)
            waist=exp(-((y-h+.141)/.092)**2)
            slope=soft((.53-y)/.225)
            z+=flare*(roll-waist-slope*1.3)
            z-=self.brow*(1-u*u)*waist
            z+=.031*(1-u*u)*roll
        else:
            z+=self.brow*soft((y-.35)/.26)*(1-u*u)
        return x,y,z

    def cabin_point(self,side,v,t):
        x,y,z=super().cabin_point(side,v,t)
        sweep=sin(pi*t)
        bend=.052 if self.rounded else .016 if self.angular else .034
        # A bubble canopy on the rear-engine car, flatter cut glass on
        # the wedge, and a longer windscreen on the track chassis.
        return (x+side*sweep*(bend-.038),
                y+bend*sweep*(2*v-1)**2,
                z+(2*v-1)*bend*sweep*.89)

    def door_width(self,inside):
        # A rectangular door card must clear the narrowest point of the
        # sculpted air inlet. Leave room for its 41 mm half thickness,
        # interpolation between body rings and the edge of the armrest.
        top=self.s.belt-.051
        clearance=min(self.side(1,z,y)[0] for z in seq(60,-.903,1.245)
                      for y in seq(22,top-.544,top-.022))
        return min(inside,clearance-.053)

    def width(self,z):
        v=super().width(z)
        waist=exp(-((z-.31)/.77)**2)
        if self.d.id=='aero':v-=.058*soft((z-1.77)/.62)
        if self.d.id=='arden':v-=.035*soft((z-1.56)/.52)
        if self.gt:return v+.027*waist
        if self.angular:return v-.018*waist
        return v-(.073 if self.track else .042)*waist

    def side(self,sign,z,y,extra=0):
        x,_,_=super().side(sign,z,y,extra)
        inlet=exp(-((z-.625)/.48)**2-((y-.437)/.205)**2)
        crease=exp(-((y-.567-.08*z)/.081)**2)
        k=0 if self.gt else .082 if self.track else .039
        # Compound curvature on the haunch. Carry the highlight over the
        # wheel arch, taper in at the waist and tuck the valance underneath.
        height=y/self.belt(z)
        shoulder=exp(-((height-.858)/.155)**2)
        flare=exp(-((abs(z)-self.s.axle)/.493)**2)
        fold=soft((.46-height)/.343)*soft((z-self.s.axle-self.arch)/.28)
        add=(.011 if self.rounded else .021)*crease-k*inlet
        add+=self.brow*(.64*shoulder*flare-.42*height**9)
        add-=fold*(self.sill-.052)
        return x+sign*add,y,z

    def belt(self,z):
        y=super().belt(z)
        hip=exp(-((z-self.s.axle)/.384)**2)
        y+=(.063 if self.mid else .014)*hip
        y+=.036*soft(-z/.68) if self.track else 0
        if self.d.id in ('arden','sirocco','nimbus'):
            y-=.051*soft((z-self.s.axle)/.776)
        if self.d.id=='vector':y+=.056*soft((z-.46)/1.49)
        if self.d.id=='ember':y+=.032*soft((z-.99)/.84)
        return y

    def hood(self,end,u,t):
        x,y,z=super().hood(end,u,t)
        arch=sin(pi*t)*(1-u*u)
        if end<0:y+=arch*((.024 if self.gt else -.047)+.038*exp(-((abs(u)-.62)/.141)**2))
        if end>0:
            y-=arch*(.124 if self.mid else .031 if self.gt else .052)
            y+=self.brow*arch*exp(-((abs(u)-.73)/.169)**2)
            y+=.039*(1-u*u)*exp(-(t/.133)**2)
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
                    flare=.273 if not self.angular else .061
                    z=blend(.081+.385*t+flare*(t-.5)**2,a-.078+.026*t,u)
                    h=.183+.446*t+.055*u+.014*sin(t*pi)
                    return self.side(side,z,h,.012+.022*u*u)
                g.grid([[scoop(q,t) for q in seq(14)] for t in seq(16)],'Trim',black,(side,0,0))
                for k in [0,1]:
                    g.pipe([scoop(u,k) for u in seq(18)],.009,'Paint','ffffff')
                # Swept vane at the intake throat, with a painted leading edge.
                g.grid([[shift(scoop(1-q*.256,t),x=side*sin(pi*t)*.069*q) for q in seq(6)]
                        for t in seq(16)],'Paint','eeeeee',(side,0,0))
                g.pipe([shift(scoop(.744,t),x=side*sin(pi*t)*.069) for t in seq(21)],.009,'Trim',weave)
                for k in range(1,5):
                    g.pipe([shift(scoop(q,.182*k+.044*q),x=side*.008)
                            for q in seq(9,.35,.81)],.005,'Trim','51555a')
            if self.gt or self.d.id in ('flux','arden'):
                z0=-a+.032
                for k in range(2 if self.gt else 4):
                    g.pipe([self.side(side,z,.541+k*.041+.068*(z-z0),.009)
                            for z in seq(9,z0,z0+.27-k*.032)],.014,'Trim',graphite)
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
        compact=d.id in ('arden','flux','meridian')
        road=self.gt or d.id in ('arden','vector')
        # Different rear clamshells: body-coloured central panel for grand
        # tourers, shallow smoked strip on the EV, open mesh for the racers.
        if self.gt and d.tail=='twin':
            for sign in [-1,1]:
                panel(1,sign*.354,sign*.983,light-.104,light+.105,'Trim','310a14',.022,.147)
        else:
            drop=.187 if compact else .23 if self.angular else .238
            panel(1,-.993,.993,tail-drop,tail-.019,'Trim',black,.019,.036 if road else .12)
            if not compact and not self.angular:
                honey(1,-.74,.745,light-.065,light+.055,.032,.034)
            line(1,[(-.961,tail-.018),(-.672,tail-.009),(0,tail-.011),(.672,tail-.009),(.961,tail-.018)],
                 .009,'Trim','48484b',.029)
        edge=.57 if self.track else .51 if d.id=='kestrel' else .424 if road else .493
        # Concave valance with a sharp upturned lip at each end of the diffuser.
        def valance(u,t,dist=0):
            ledge=edge-.126*soft((abs(u)-.39)/.38)+.061*abs(u)**7
            y=blend(.091+.084*u*u,ledge,t)
            return self.face(1,u*.985,y,.013+dist+.023*(1-t)**4)
        g.grid([[valance(u,t) for u in seq(47,-1,1)] for t in seq(11)],'Trim',graphite,(0,0,1))
        for sign in [-1,1]:
            for t,r,mat,col in [(1,.011,'Paint','efeff4'),(.97,.009,'Trim',black),(.036,.012,'Trim','555967')]:
                g.pipe([valance(u*sign,t,.008) for u in seq(39)],r,mat,col)
            if not road:
                g.grid([[valance(sign*(.76*q+.15),t,.008) for q in seq(12)] for t in seq(6,.101,.524)],
                       'Trim',black,(0,0,1))
        if not road:panel(1,-.391,.391,.252,.43,'Trim',black,.039,.142)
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
            # Form the outer air channels around the tyre, leaving painted
            # shoulders on the road cars and long louvers on the prototypes.
            if not road:
                for j in range(3 if not self.track else 5):
                    v=tail-.273-.036*j
                    pts=[self.face(1,side*q,v-.091*(q-.61),.033)
                          for q in seq(12,.571+.033*j,.944)]
                    g.pipe(pts,.016,'Trim',black)
                    g.pipe([shift(p,y=.009,z=.011) for p in pts],.005,'Trim','484b55')
            else:
                stripe([(.657,-.275),(.924,-.26)],.018,'Trim',graphite)
                stripe([(.686,-.272),(.915,-.261)],.008,'Trim','bc1621')
            g.pipe([self.side(side,z,.171,.038) for z in seq(12,s.axle+self.arch+.03,self.end)],.024,'Trim',weave)
        positions=[.322,.582] if road else [.182,.37,.574,.707] if self.track else [.265,.481,.671]
        for side in [-1,1]:
            for a in positions:
                x=side*a
                z=s.length-.128*a*a
                height=self.sill*(.79+.63*a)
                # Tapered, chamfered end fences, bonded to the floor.
                profile=[(-.355,.115),(-.163,.176),(.028,height+.082),(.09,height+.042),(.076,.081),(-.31,.08),(-.355,.115)]
                lips=[[(x+dx,y,z+dz) for dz,y in profile] for dx in [-.009,.009]]
                g.grid(lips,'Trim','3c414d')
                for row in lips:
                    g.grid([row,[(row[0][0],.12,z-.126)]*len(row)],'Trim',graphite)
                g.pipe(lips[0][2:5],.005,'Trim','656969')
        g.block((0,.201,s.length+.044),(.134,.047,.022),'Trim','510818',.006)
        for i in range(-4,5):
            g.block((i*.012,.202,s.length+.057),(.006,.024,.005),'Tail',red,.001)
        def exhaust(x,y,r):
            z=s.length-.115*x*x+(.048 if y>.46 else .076)
            g.grid(lathe(x,y,z,[(-.22,r+.029),(-.062,r+.027),(-.043,r+.023),(-.038,r+.006)],'z',36),'Trim',black)
            g.grid(lathe(x,y,z,[(-.12,r),(-.011,r),(.004,.973*r),(.005,.86*r),(-.066,.838*r)],'z',32),'Chrome',titanium)
            g.grid(lathe(x,y,z,[(-.021,r*.933),(-.003,r*.903),(.003,r*.883)],'z',44),'Chrome','746553')
            g.grid(lathe(x,y,z,[(-.074,r*.864),(-.022,r*.88),(-.031,.001)],'z',36),'Trim',black)
        for side in [-1,1]:
            if d.exhaust=='quad':
                for x in [.496,.638]:exhaust(x*side,.287,.064)
            if d.exhaust=='split':exhaust(.574*side,.291,.081)
            if d.exhaust=='high':exhaust(.188*side,light,.079)
            if d.exhaust=='centre':exhaust(side*.103,.524,.086)
        if d.exhaust=='single':exhaust(-.563,.271,.096)
        # Intake splitters, tapered headlamp pockets and projector rings.
        nose=self.belt(-self.end)
        sealed=d.id=='flux'
        mouth=.694 if self.gt else .395 if self.angular else .554
        if sealed:
            panel(-1,-.84,.84,.113,.196,'Trim',graphite,.023,.084)
            line(-1,[(-.46,nose-.085),(0,nose-.088),(.46,nose-.085)],.007,'Beam','e7f7ff',.022)
        elif self.gt:
            panel(-1,-mouth,mouth,.137,nose-.154,'Trim',graphite,.018,.305)
            # Horizontal brightwork on the long-bonnet touring cars.
            for j in range(6):
                span=mouth*(.668+j*.052)
                y=.176+(nose-.363)*j/5
                line(-1,[(-span,y),(0,y+.012),(span,y)],.006,'Chrome',satin,.029)
        else:
            panel(-1,-mouth,mouth,.129,nose-.168,'Trim',black,.017,.164)
            honey(-1,-mouth*.74,mouth*.763,.182,nose-.211,.041,.031)
        for side in [-1,1]:
            inner=.726 if self.gt else .452 if self.angular else .619
            panel(-1,inner*side,.957*side,.158,nose-.194,'Trim',graphite,.021,.18)
            if self.track:
                # A pair of swept blades links the air dam and splitter.
                for j in range(2):
                    line(-1,[(inner*side,.219+.061*j),(.958*side,.163+.092*j)],.014,'Paint','ffffff',.044)
            else:
                for j in range(3):
                    line(-1,[((inner+.048)*side,.19+.046*j),(.915*side,.203+.046*j)],.009,'Trim',weave,.03)
            # Carry the projector buckets and running lights on a tapered
            # surround, with the return meeting the paint at both ends.
            def lens(t,v,depth):
                u=.435+.546*t
                sweep=.012 if self.angular or sealed else .049 if self.gt else .061
                height=.032 if self.angular or sealed else .064
                profile=.97 if self.angular else .49+.51*sin(pi*t)**.56
                y=nose-.123+sweep*t+height*v*profile
                return self.face(-1,side*u,y,depth)
            g.grid([[lens(t,v,.024) for t in seq(20)] for v in [-1,0,1]],'Trim',graphite,(0,0,-1))
            for k in [-1,1]:
                g.grid([[lens(t,k,depth) for t in seq(20)] for depth in [-.006,.024]],'Trim',weave,(0,k,0))
                g.grid([[lens((k+1)/2,v,depth) for v in [-1,1]] for depth in [-.006,.024]],'Trim',graphite,(side*k,0,0))
            if sealed or self.angular:
                # Segmented low-profile optics on the wedge and electric car.
                n=8 if sealed else 5
                for j in range(n):
                    t=.088+j*(.83/(n-1))
                    g.pipe([lens(t-.021,-.59,.03),lens(t+.021,.56,.03)],.006,'Beam','f4feff')
                g.pipe([lens(t,.86,.032) for t in seq(19,.014,.987)],.005,'Beam','ffffff')
                continue
            twins=self.gt or d.id in ('arden','sirocco','raptor')
            for t in ([.412,.692] if twins else [.361,.554,.747]):
                x,y,z=lens(t,-.094,.035)
                r=.041 if twins else .032
                g.grid(lathe(x,y,z,[(.028,r*.8),(-.002,r),(-.005,r*.65)],'z',18),'Chrome',silver)
                g.grid(lathe(x,y,z,[(-.005,r*.65),(-.012,.002)],'z',18),'Beam','ffffff')
            if self.gt:
                g.pipe([lens(t,-.84,.029) for t in seq(20,.103,.946)],.006,'Beam','ffffff')
            else:
                g.pipe([lens(t,.77,.029) for t in seq(21,.022,.985)],.009,'Beam','f4feff')
            if self.mid:g.pipe([lens(t,v,.03) for t,v in [(.977,.77),(.938,-.7),(.737,-.82)]],.008,'Beam','ffffff')
        for end in [-1,1]:
            y=.338 if end>0 else .257
            panel(end,-.389,.389,y-.074,y+.074,'Trim',black,.042,.085)
            pos=self.face(end,0,y,.065)
            g.block(pos,(.522,.126,.018),'Trim',rubber,.009)
        line(1,[(-.205,tail-.012),(.205,tail-.012)],.009)
        # Polished lower leading edge catches the sunlight under the nose.
        line(-1,[(-.975,.101),(0,.114),(.975,.101)],.028,'Trim',weave)
        line(-1,[(-.955,.098),(0,.107),(.955,.098)],.005,'Paint','bbbbbd',.082)

def forged(s,d):
    # Broad shoulders, a separate rolled lip and machined Y spokes. Split the
    # brake bell and swept face so the latter catches a moving highlight.
    g=Build()
    radius=s.tyre
    lip=.776*radius
    classic=d.id in ('vector','ember')
    split=d.id in ('kestrel','arden','sirocco','aero','meridian')
    satin='434651' if not classic else '888990'
    accent='b5bdc5' if not d.id=='raptor' else 'ede4d1'
    def profile(path,mat,col,n=52):
        g.grid(lathe(0,0,0,path,sides=n),mat,col)
    profile([(-.099,.002),(-.103,lip),(-.116,radius-.032),(-.108,radius-.014),
             (-.082,radius),(.075,radius),(.102,radius-.008),(.115,radius-.021),
             (.12,radius-.034),(.124,radius-.049),(.121,lip-.005)],'Rubber','1b1b21')
    for h in [.098,.071,.046,0,-.045,-.083]:
        profile([(h-.003,radius+.0004),(h+.003,radius+.0004)],'Rubber','0d0e10')
    for h,y in [(.121,lip+.008),(.124,lip+.017),(.121,radius-.036)]:
        profile([(h,y),(h+.002,y+.003),(h,y+.005)],'Rubber','292a32')
    for i in range(60):
        a=i*tau/60
        g.grid([[(t,r*cos(a+v+b),r*sin(a+v+b)) for b in [-.009,.009]] for t,r,v in
                [(-.098,radius-.003,.068),(-.054,radius+.0008,.023),(0,radius+.0009,0),
                 (.071,radius+.0008,.034),(.111,radius-.014,.084)]],'Rubber','07080b')
    profile([(-.09,lip-.007),(.102,lip),(.126,lip),(.129,lip-.007),(.118,lip-.014),
             (.036,lip-.022),(.02,.002)],'Rim','272831')
    profile([(.126,lip),(.13,lip-.002),(.13,lip-.005)],'Rim',accent)
    profile([(.054,.055),(.054,lip*.821),(.048,lip*.835)],'Rim','777982')
    for f in [.43,.49,.72,.77,.818]:
        profile([(.055,lip*f),(.055,lip*f+.002)],'Rim','a3a1a6')
    for i in range(26):
        for j in range(2):
            a=tau*(i+.24*j)/26
            r=lip*(.742-.096*j)
            g.grid(lathe(.055,r*cos(a),r*sin(a),[(0,.005),(.001,.0001)],sides=6),'Rubber',felt)
    # U-section arms, concave at the nave and kicked forward into the rim.
    for i in range(d.spokes):
        ang=tau*i/d.spokes
        def spoke(f,u,side,lift=0):
            r=blend(.041,lip-.009,f)
            y=soft((f-.25)/.75)
            sweep=.21*y if not classic else .013
            a=ang+sweep+side*.142*y
            half=(.029 if classic else .022 if not split else .019)-.013*sin(pi*f)+.012*(1-f)**3
            if d.id=='flux':half=.022+.039*f
            offset=half*u
            return (.107+.018*y-.017*sin(pi*f)+lift,
                    r*cos(a)-offset*sin(a),r*sin(a)+offset*cos(a))
        for side in ([-1,1] if split else [0]):
            path=[(-1,-.024),(-1,-.004),(-.83,0),(.83,0),(1,-.005),(1,-.024)]
            g.grid([[spoke(t,u,side,lift) for u,lift in path] for t in seq(14)],'Rim',satin,(1,0,0))
            g.grid([[spoke(t,u,side,.001) for u in [-.83,-.57 if not classic else .83]]
                    for t in seq(12,.093,1)],'Rim',accent,(1,0,0))
    profile([(.053,.078),(.105,.069),(.111,.063),(.112,.036),(.12,.032),(.121,.001)],'Rim','3a3d46',30)
    profile([(.121,.031),(.124,.027),(.124,.023)],'Rim',accent,26)
    for i in range(5):
        a=tau*(i+.5)/5
        g.grid(lathe(.112,.048*sin(a),.048*cos(a),[(0,.01),(.008,.009),(.009,.004)],sides=6),'Rim','b0b4b9')
    return g

def generate(d):
    glb=Export(d.paint)
    special=Special(d)
    shell=special.build()
    s=special.s
    # Calipers are unswept. Attach them to the upright rather than spinning
    # them with the wheel mesh. Carrier points sit just behind the split rim.
    brake=Build()
    colour='f9ac1b' if d.id in ('volante','raptor','meridian','talon') else 'c9151f'
    for i in [-1,0,1]:
        brake.block((.071,.043*i,-.172+.008*abs(i)),(.023,.067,.061),'Trim',colour,.009,-.295*i)
    brake.block((.084,0,-.171),(.004,.046,.008),'Trim','fff8df',.001)
    caliper=glb.mesh('Caliper',brake)
    glb.node(glb.mesh('Shell',shell),'Shell')
    tyre=glb.mesh('Wheel',forged(s,d))
    for side in [-1,1]:
        for axle in [-1,1]:
            name='Tyre'+('F' if axle<0 else 'B')+('L' if side<0 else 'R')
            glb.node(caliper,'Brake'+name[-2:],translation=[side*(s.w-.131),s.tyre,s.axle*axle],
                rotation=[0,1,0,0] if side<0 else [0,0,0,1])
            glb.node(tyre,name,translation=[side*(s.w-.131),s.tyre,s.axle*axle],
                rotation=[0,1,0,0] if side<0 else [0,0,0,1])
    glb.save('gt-'+d.id)

if __name__=='__main__':
    file=Path(__file__).resolve().parents[1]/'src/game/chassis.json'
    cars=json.loads(file.read_text(encoding='utf-8-sig'),object_hook=lambda x:SimpleNamespace(**x))
    for d in cars:
        if len(sys.argv)==1 or d.id in sys.argv:generate(d)
    print(' '.join('gt-'+d.id for d in cars))
