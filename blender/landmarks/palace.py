"""Buckingham Palace. East range and forecourt follow the OSM building parts
and ironwork survey. Local -Z faces the Mall. All lengths are metres.
"""
from landmarks.royal import *
from math import atan2,hypot

A=.962
ivory='f0e8d8'
warm='!bb925c'
shadowstone='a89f8e'
ashlar='d4cabc'
smoke='5c504a'
sable='15171a'
patinated='354443'
gilt='e4bb51'

def palace_axes():
    at(-1424,6.469,-33,A)

def sash(x,y,z,w,h,k,style=None):
    """Reveal, small-pane timber sashes and folded curtains."""
    box(x,y-.173,z-.053,w+.544,h+.433,.218,shadowstone)
    box(x,y-.04,z-.135,w+.189,h+.161,.102,joint)
    glass=('535867','4d5363','464f58','626265','4b5057','4e535b')[k%6]
    box(x,y,z-.194,w,h,.061,glass if k%13 else warm)
    if h>1.4 and k%13:
        # A darker lower sash and thin highlight below the transom.
        box(x,y,z-.226,w,h*.487,.011,'363f48' if k%3 else slate)
        box(x,y+h*.955,z-.226,w,.041,.018,'756f6a')
    if h>1.4:
        for s in (-1,1):
            box(x+s*(w/2+.168),y-.141,z-.21,.162,h+.353,.182,ashlar)
            box(x+s*(w/2+.256),y-.123,z-.242,.061,h+.373,.193,light)
            box(x+s*w*.386,y,z-.239,w*.154,h,.021,'a49a89' if k%4==2 else '6c675d')
    for j in (-1,0,1):box(x+j*w*.48,y-.03,z-.255,.058,h+.066,.083,ivory)
    for f in ((0,1) if h<1.4 else (0,.66,1) if style=='door' else (0,.24,.5,.75,1)):
        box(x,y-.016+h*f,z-.27,w+.024,.055 if f in (0,1,.5,.66) else .027,.075,ivory)
    box(x,y-.178,z-.209,w+.728,.154,.48,light)
    box(x,y+h+.122,z-.23,w+.66,.156,.423,rock)
    if h>1.4:
        box(x,y+h+.257,z-.301,w+.819,.114,.536,light)
        box(x,y+h+.396,z-.275,w+.921,.087,.616,light)
    if style=='door':
        # Scrolled consoles and miniature lintel pediment.
        for s in (-1,1):
            xx=x+s*.59
            box(xx,y+h+.096,z-.38,.341,.318,.36,recess)
            rod((xx-.167,y+h+.138,z-.54),(xx+.167,y+h+.138,z-.54),.143,rock)
            box(xx,y+h+.411,z-.4,.45,.118,.611,light)
        peak(x,y+h+.488,z-.565,w+1.16,.625,False)

def rake(x,y,z,w,h,d,col):
    # Extruded triangle with narrow end returns.
    ps=[(x+u,y+v,z+f*d) for f in (0,1) for u,v in ((-w/2,0),(w/2,0),(0,h))]
    submit(ps,[(0,2,1),(3,4,5),(0,1,4,3),(0,3,5,2),(1,2,5,4)],col)

def peak(x,y,z,w,h,large=True):
    r=.24 if large else .076
    rake(x,y,z,w,h,1.27 if large else .34,recess)
    rake(x,y+r*.43,z-r*.23,w*.877,h*.874,r,ashlar)
    box(x,y-r*.23,z,w+r*1.86,r*.93,r*2.27,light)
    for s in (-1,1):
        for a,b,c in ((.26,.67,light),(-.5,.374,recess)):
            rod((x,y+h+a*r,z-r*.35),(x+s*w/2,y+a*r,z-r*.35),r*b,c,6)
        if large:
            for j in range(1,int(w/.92)):
                f=j*.46/(w/2)
                box(x+s*j*.46,y+h*(1-f)-.381,z-.204,.166,.207,.282,rock)
    if large:
        # Relief is an original foliate carving with a convex shield.
        tall=h*.275
        wreath(x,y+h*.384,z-.23,tall*.88,tall,.102,light)
        egg(x,y+h*.381,z-.25,.71*tall,.82*tall,.26,rock)
        for s in (-1,1):
            for j in range(5):
                x1=x+s*tall*(1.04+j*.422)
                y1=y+.332+.118*j
                rod((x+s*.476*tall,y+.198,z-.301),(x1,y1,z-.26),.101,light,6,.033)
                egg(x1,y1+.03,z-.273,.14,.13,.108,rock,7,4)
            for j in range(2):
                rod((x+s*.25,y+.224,z-.299),(x+s*tall*(1.8+j*.67),y+h*(.591-.12*j),z-.235),.093,light,6,.043)
        if w>16:
            for s in (-1,1):
                wreath(x+s*1.58,y+.899,z-.214,.51,.432,.106,light,12)

def pilaster(x,z,flute=True):
    box(x,7.042,z-.16,1.127,12.297,.391,rock)
    if flute:
        for j in range(-3,4):
            box(x+j*.148,7.596,z-.345,.063,10.42,.139,light)
    for y,h,w,d,col in [(6.91,.32,1.496,.706,recess),(7.23,.233,1.386,.672,light),
                        (7.463,.099,1.252,.55,rock),(7.561,.101,1.356,.66,light),
                        (18.017,.17,1.168,.561,light),(18.187,.11,1.22,.59,recess),
                        (19.053,.126,1.529,.739,light),(19.179,.161,1.718,.821,rock)]:
        box(x,y,z-.22,w,h,d,col)
    taper(x,18.217,z-.215,1.143,.84,.511,1.396,.656,shadowstone)
    for j in (-1,0,1):
        rod((x+j*.27,18.23,z-.422),(x+j*.484,18.88,z-.579),.087,light,6,.143)
        rod((x+j*.457,18.88,z-.4),(x+j*.457,18.88,z-.769),.132,rock,8)

def balusters(x,y,z,w,h,count=7):
    box(x,y,z,w,.087,.37,recess)
    box(x,y+h*.926,z,w,.108,.435,light)
    for j in range(count):
        xx=x-w/2+(j+.5)*w/count
        loft([(xx,y+v*h,z,r,r) for v,r in ((.08,.114),(.367,.13),(.728,.066),(.954,.111))],light,5,caps=False)

def cornice(x,z,w,behind=1.4):
    for y,h,proj,c in [(6.04,.123,.24,light),(6.163,.159,.447,rock),(6.322,.13,.513,light),
      (6.452,.116,.519,recess),(6.568,.293,.849,rock),(6.861,.123,.931,light),
      (17.899,.11,.153,light),(19.312,.153,.461,light),(19.465,.22,.406,recess),
      (19.685,.154,.505,rock),(19.839,.186,.59,light),(20.025,.621,.432,rock),
      (20.646,.106,.549,light),(20.752,.163,.636,rock),(20.915,.282,.648,recess),
      (21.196,.201,.817,light),(21.397,.143,.933,rock),(21.54,.084,.959,light)]:
        box(x,y,z+(behind-proj)*.5,w+proj*.79,h,behind+proj,c)
    n=round(w/.431)
    for j in range(n):
        box(x+(j+.5)*w/n-w/2,20.934,z-.721,.192,.255,.277,rock)

def passage(x,z):
    # Narrow recess against the solid palace courtyard collision.
    tunnel(x,3.075,z+.805,1.609,1.84,6.115,1.94,.378,17)
    box(x,-.614,z+1.884,3.81,6.844,.46,'242326')
    for s in (-1,1):
        xx=x+s*1.608
        box(xx+s*.186,-.399,z+.809,.371,3.521,1.987,ashlar)
        box(xx+s*.194,2.934,z+.735,.466,.177,2.307,light)
        box(xx+s*.178,.073,z+.748,.468,.426,2.24,rock)
        box(x+s*.789,.112,z+1.49,1.495,3.16,.127,'38302a')
        for y in (.31,1.66):
            box(x+s*.793,y,z+1.377,1.294,1.274,.143,'241f1b')
    for j in range(7):
        t=(j+1)*pi/8
        rod((x,3,z+1.37),(x+cos(t)*1.633,3+sin(t)*1.89,z+1.37),.031,iron,5)
    taper(x,4.856,z-.372,.318,.669,.364,.572,.451,light)

def ground_floor(x,z,w,index,portal):
    if portal:
        passage(x,z)
        for s in (-1,1):
            left=w/2-1.605
            box(x+s*(1.609+left/2),-.663,z+1.015,left,6.748,2.017,shadowstone)
    else:
        box(x,-.663,z+1.034,w,6.759,2.111,shadowstone)
        sash(x,1.179,z-.136,1.539,2.455,index*5)
        sash(x,4.646,z-.136,1.068,.513,2)
        box(x,0,z-.077,w,.742,.376,rock)
    for j in range(12):
        y=.724+j*.447
        if portal:
            # Expose the arch's voussoirs as the wall turns inwards.
            d=1.662 if y<3 else 2.04*sqrt(max(0,1-((y-3)/2.45)**2))
        else:d=1.007 if .983<y<3.944 else .713 if 4.421<y<5.291 else 0
        if d and d<w*.5:
            for s in (-1,1):box(x+s*(w*.25+d*.5),y,z-.053,w*.5-d,.411,.222,ashlar)
        elif not d:box(x,y,z-.052,w,.412,.222,ashlar)

def range_front(count,pitch,z,major=False,returns=False):
    """A sequence of measured bays. Projecting end pavilions are three bays wide."""
    width=count*pitch
    box(0,5.94,z+1.072,width,15.642,2.144,ashlar)
    cornice(0,z-(1.749 if major else 0),width,3.11 if major else 1.21)
    for j in range(count):
        x=(j-(count-1)/2)*pitch
        centre=major and count==5
        portal=(not returns and ((count==7 and j==3) or (centre and j==2)))
        idx=(j*3+count*13+round(common.origin[0]*3))%41
        ground_floor(x,z-(1.48 if major else 0),pitch,idx,portal)
        if not centre or j in (1,2,3):
            sash(x,7.399,z,1.528,3.718,idx,'door')
            sash(x,13.452,z,1.345,2.977,idx*7+5)
            sash(x,18.304,z,1.345,.617,4)
            if major and j==count//2:
                peak(x,16.945,z-.537,2.463,.526,False)
        else:
            box(x,6.926,z-.497,pitch,12.42,2.454,ashlar)
            wreath(x,16.561,z-1.756,.622,.731,.132,rock,14)
            egg(x,16.55,z-1.69,.471,.56,.184,light)
            for s in (-1,1):
                for k in range(5):
                    rod((x+s*.512,15.915,z-1.764),(x+s*(.94-.067*k),16.14+.323*k,z-1.856),.064,light,5,.14)
        regular=not major
        if regular:
            balusters(x,6.929,z-.65,pitch,.872,8)
            balusters(x,21.612,z-.205,pitch,1.094,8)
            box(x+pitch/2,21.627,z-.187,.817,1.105,.671,ashlar)
            box(x+pitch/2,6.914,z-.596,.943,.946,.567,rock)
    for j in range(count+1):
        x=(j-count/2)*pitch
        if major:
            nx=x-.659 if j==count else x+.659 if j==0 else x
            if j in (0,count):
                pilaster(nx,z-1.507,False)
            else:shaft(nx,6.967,z-1.713,.726,12.354)
        elif j not in (0,count):pilaster(x,z)
        elif returns:
            for k in range(23):
                box(x+(.39 if j==0 else -.39),6.968+k*.539,z-.138,.781,.505,.344,rock)
    if major:
        for j in range(count):
            if count==5 and j in (0,4):continue
            x=(j-(count-1)/2)*pitch
            balusters(x,6.931,z-2.404,pitch,.934,9)
        for j in range(count+1):
            x=(j-count/2)*pitch
            if j==0 or j==count:x+=.671 if j==0 else -.671
            box(x,6.93,z-2.367,.98,1.026,.564,rock)
        height=3.717 if count==5 else 2.557
        peak(0,21.594,z-2.52,width+.299,height)
        attic=height+.574
        box(0,21.58,z+3.758,width-.32,attic,9.311,rock)
        for i in (-1,1):
            box(i*(width/2-1.94),21.599,z-1.017,3.366,attic-.03,.39,ashlar)
            box(i*(width/2-1.94),22.136,z-1.233,2.916,attic-1.037,.097,rock)
        box(0,21.5+attic,z+3.459,width+.039,.19,9.633,light)
        box(0,21.69+attic,z+3.459,width-.166,.11,9.522,smoke)

def flag():
    with frame(0,25.41,1.521):
        pin(0,0,0,.106,10.644,ashlar,12,.063)
        egg(0,10.711,0,.107,.142,.107,gold)
        def p(u,v):
            return (4.121*u,8.208+v*2.047-.21*u+.116*sin(11*u+v)*u,.37*sin(8*u-v*.61)*u-.51*u)
        # Cut at exact intersections of the crosses with each column of cloth.
        n=32
        for i in range(n):
            u,v=i/n,(i+1)/n
            cuts=[lambda t:0,lambda t:1,lambda t:.337,lambda t:.397,lambda t:.603,lambda t:.663]
            for q in (-.122,-.049,.027,.122):
                cuts.extend([lambda t,b=q:max(0,min(1,t+b)),lambda t,b=q:max(0,min(1,1-t+b))])
            cuts.sort(key=lambda f:f((u+v)/2))
            for a,b in zip(cuts,cuts[1:]):
                x=(u+v)/2
                y=(a(x)+b(x))/2
                if b(x)-a(x)<.0001:continue
                col='20345c'
                if abs(x-y)<.122 or abs(x+y-1)<.122:col=ivory
                if -.049<y-x<.027 or -.049<y+x-1<.027:col='b52035'
                if abs(x-.5)<.084 or abs(y-.5)<.163:col=ivory
                if abs(x-.5)<.05 or abs(y-.5)<.103:col='b52035'
                points=[p(u,min(a(u),b(u))),p(v,min(a(v),b(v))),p(v,max(a(v),b(v))),p(u,max(a(u),b(u)))]
                if points[0]==points[3]:points.pop(3)
                if points[1]==points[2]:points.pop(2)
                if len(points)>2:
                    face=tuple(range(len(points)))
                    submit(points,[face],col)
                    submit(points,[face[::-1]],col)

def facade():
    palace_axes()
    with frame(-.453,0,0):
        # Wall stops behind the deepest door reveal. The return of each
        # projecting pavilion follows the surveyed 23 m corner of the wing.
        box(0,-1.397,9.199,107.641,22.916,11.532,rock)
        box(0,6.038,2.612,107.579,15.491,2.842,ashlar)
        taper(0,21.533,7.405,106.45,2.167,12.46,99.727,6.574,slate)
        box(0,-1.531,2.244,19.841,8.624,5.103,rock)
        range_front(5,3.967,-.726,True)
        for s in (-1,1):
            with frame(s*25.081,0,0):
                range_front(7,4.334,.904)
                box(0,-1.122,3.431,30.399,7.339,1.327,rock)
            with frame(s*47.044,0,0):
                box(0,-1.749,11.916,13.58,23.293,22.151,rock)
                range_front(3,4.52,.02,True)
            with frame(s*53.802,0,10.764,s*pi/2):
                range_front(5,4.898,0,False,True)
        for j in range(-5,6):
            if abs(j)<2:continue
            x=j*7.289
            box(x,22.016,8.531,2.598,2.213,1.645,ashlar)
            box(x,24.083,8.531,2.822,.35,1.85,light)
            for k in range(-1,2):pin(x+.77*k,24.425,8.511,.168,.64,smoke,8,.201)
        flag()


def wing(x,z,w,d,h,faces):
    """Service, courtyard and garden ranges. faces run front, right, rear, left."""
    with frame(x,0,z):
        box(0,-2.67,0,w,h+2.34,d,'c7b9a3')
        box(0,h-.33,0,w+.72,.39,d+.746,light)
        box(0,h+.06,0,w+.558,.214,d+.57,recess)
        taper(0,h+.269,0,w+.114,min(h*.144,2.843),d+.185,w-min(6.6,w*.61),d-min(6.69,d*.69),slate)
        for f in faces:
            span,depth=(w,d) if f%2==0 else (d,w)
            with frame(.5*depth*sin(f*pi/2),0,-.5*depth*cos(f*pi/2),f*pi/2):
                n=max(1,round(span/3.949))
                pitch=span/n
                floors=1 if h<=7 else 3 if h<20 else 4
                # One sill datum on each face. The lawn opposite the garden
                # bow rises almost two metres above the forecourt level.
                highest=max(grade(i*pitch/2-span/2,-.4) for i in range(n*2+1))
                lift=max(0,highest-.296)
                for j in range(floors):
                    y=j*h/floors if j else lift
                    if j:
                        box(0,y-.371,-.067,span+.159,.321,.426,rock)
                        box(0,y-.051,-.174,span+.196,.127,.429,light)
                    for i in range(n):
                        xx=(i+.5)*pitch-span/2
                        ww=min(1.772,pitch*.496)
                        hh=min(3.459,h/floors*.611)-(0 if j else lift)
                        if j==0 and i%7==3:
                            base=grade(xx,-.32)+.174
                            lintel=max(3.623,base+2.632)
                            box(xx,base-.52,-.18,2.871,.518,.773,shadowstone)
                            box(xx,base-.067,-.095,2.629,lintel-base+.073,.243,'403531')
                            for s in (-1,1):
                                for h1,dh in ((.147,.722),(1.085,1.296)):
                                    box(xx+s*.564,base+h1,-.247,.917,dh,.12,'383332')
                                pin(xx+s*.157,base+.955,-.311,.031,.319,gold,6)
                                box(xx+s*1.238,base,-.163,.186,lintel-base,.371,rock)
                            if lintel>base+2.81:
                                box(xx,base+2.586,-.232,2.287,lintel-base-2.639,.123,slate)
                                for q in (-1,0,1):
                                    box(xx+.554*q,base+2.592,-.32,.058,lintel-base-2.648,.066,ivory)
                            box(xx,lintel,-.132,3.051,.324,.654,light)
                            continue
                        if j==0 and grade(xx,-.317)<-1.05:
                            # Air bricks beneath the raised ground floor.
                            box(xx,-.322,-.112,1.188,.57,.305,shadowstone)
                            for q in range(4):
                                box(xx,-.257+.124*q,-.271,.948,.067,.054,sable)
                        box(xx,y+.836,-.08,ww+.353,hh+.339,.258,shadowstone)
                        box(xx,y+1,-.214,ww,hh,.091,warm if (i+7*j+f*5)%29==1 else (slate if (i+j)%3 else '504d50'))
                        box(xx,y+1,-.293,.072,hh,.077,ivory)
                        box(xx,y+hh*.53+1,-.293,ww,.092,.104,ivory)
                        box(xx,y+.817,-.198,ww+.534,.19,.621,light)
                        box(xx,y+hh+1.107,-.147,ww+.548,.243,.462,ashlar)
                for i in range(n+1):
                    xx=(i-n*.5)*pitch
                    if i%3:continue
                    box(xx,-2.569,-.103,.681,h+2.155,.471,rock)
                    box(xx,h-1.1,-.181,.94,.637,.536,light)
                    if h>12:
                        box(xx,h+.111,2.635,1.662,3.258,1.277,ashlar)
                        box(xx,h+3.233,2.635,1.951,.375,1.626,light)
                        for s in (-1,1):pin(xx+s*.34,h+3.604,2.638,.171,.785,smoke,6,.141)

def court():
    palace_axes()
    wing(-1.355,102.396,54.77,36.87,21.802,[0,2])
    wing(-.852,88.39,16.75,25.343,19.42,[0,1,3])
    with frame(-1.06,0,119.61,pi):
        pin(0,-1.061,0,7.38,21.41,ashlar,20)
        for h in (1.681,6,12,19.6):pin(0,h,0,7.626,.453,light,20)
        pin(0,20.13,0,7.49,2.638,slate,20,.642)
        for i in range(-3,4):
            a=pi*i/7
            with frame(7.32*sin(a),0,-7.32*cos(a),a):
                box(0,5.792,-.261,1.397,.457,1.334,ashlar)
                shaft(0,6.223,-.274,.511,13.474,True,False)
            if i!=3:
                w=a+pi/14
                with frame(7.315*sin(w),0,-7.315*cos(w),w):
                    for h,hh in ((2.441,2.618),(7.137,3.643),(13.473,3.643)):
                        sash(0,h,0,1.527,hh,4+i)
    wing(-47.28,58.386,12.97,70.808,16.624,[1,3])
    wing(45.278,58.386,11.73,70.808,16.624,[1,3])
    wing(-41.72,105.083,26.21,26.604,17.142,[2,3])
    wing(39.21,104.731,26.25,27.376,17.142,[1,2])
    wing(66.15,78.84,32.944,14.686,17.431,[0,1,2])
    wing(-73.374,23.619,39.77,4.388,5.987,[0,2,3])
    wing(73.14,27.717,40.334,12.783,5.948,[0,1,2])
    wing(56.536,52.293,10.464,37.674,6.136,[1])
    for s in (-1,1):
        wing(s*38.914-.57,28.359,3.984,26.537,5.82,[3 if s==1 else 1])
        wing(s*38.914-.57,77.912,3.984,28.087,5.82,[3 if s==1 else 1])

def sentry(u,v,s):
    with frame(u,grade(u,v)+.199,v,s*.163):
        door='11212a'
        bevel='33424b'
        box(0,0,0,1.002,.144,.873,door)
        box(0,.124,.377,.962,2.061,.071,sable)
        for i in (-1,1):
            box(i*.432,.118,0,.079,2.08,.784,door)
            box(i*.428,.084,-.406,.119,2.172,.126,bevel)
            box(i*.439,2.122,-.41,.149,.141,.17,rock)
        box(0,2.187,0,1.103,.162,.952,door)
        rake(0,2.347,-.505,1.172,.488,1.017,door)
        for i in (-1,1):
            rod((0,2.846,-.549),(.581*i,2.37,-.549),.037,bevel,6)
        wreath(0,2.478,-.539,.104,.094,.018,gold,9)
        # Dress uniform, bearskin cap, two rows of buttons and gloves.
        with frame(.061,.146,-.541,-.38*s):
            for i in (-1,1):
                x=i*.093
                pin(x,.074,0,.087,.779,'232536',8,.098)
                box(x-.079*i,.118,-.018,.021,.713,.035,'8b2724')
                egg(x,.067,-.047,.092,.069,.149,sable,8)
            loft([(0,.783,0,.228,.157),(0,.988,0,.163,.108),(0,1.354,0,.24,.137),(0,1.451,0,.174,.075)],'b52123',12)
            pin(0,1.396,0,.112,.093,sable)
            pin(0,.948,0,.167,.084,ivory,10)
            box(0,.949,-.163,.084,.073,.036,gold)
            for j in range(5):egg(0,1.079+j*.058,-.119,.014,.014,.02,gold,6,4)
            for i in (-1,1):
                rod((i*.191,1.376,0),(i*.233,.93,-.029),.083,'bc1c24',8,.061)
                pin(i*.232,.891,-.029,.067,.079,black)
                egg(i*.231,.865,-.03,.055,.074,.041,ivory)
            egg(0,1.528,-.033,.097,.128,.115,'a86f4e')
            loft([(0,1.568,-.032,.143,.151),(0,1.877,-.041,.154,.168),(0,1.967,-.038,.119,.136),(0,2.006,-.036,.067,.092)],'171516',13)
            for i in (-1,1):rod((i*.116,1.605,-.081),(0,1.433,-.126),.011,gold,5)

def urn(x,y,z,s):
    mould(x,y,z,[(a*s,b*s) for a,b in [(0,.322),(.116,.371),(.185,.334),(.297,.141),(.398,.161),
        (.456,.318),(.722,.444),(.901,.365),(.973,.408),(1.027,.316),(1.174,.113),(1.247,.147),(1.389,.021)]],ashlar,14)
    for i in range(8):
        egg(x+.373*s*cos(i*pi/4),y+.756*s,z+.373*s*sin(i*pi/4),.054*s,.107*s,.054*s,recess,6,4)

def pier(x,z,kind):
    main=kind=='group'
    width=1.94 if main else 1.114
    h=6.19 if main else 4.392
    with frame(x,grade(x,z)+.074,z):
        box(0,-.461,0,width,h+.397,width,ashlar)
        for y,t,d,c in ((-.074,.533,.432,recess),(.441,.179,.359,light),(.619,.173,.184,rock),
                       (h-1.102,.123,.129,light),(h-.613,.087,.168,recess),(h-.526,.228,.249,rock),
                       (h-.298,.196,.438,light),(h-.102,.117,.386,recess)):
            box(0,y,0,width+d,t,width+d,c)
        v=-width*.504
        for i in (-1,1):
            box(i*width*.428,.798,v,.121,h-1.868,.096,light)
            for j in range(4):
                rod((i*.027,h-2.584,v-.148),(i*width*(.23-.045*j),h-1.681-.167*j,v-.129),.061,rock,6,.015)
        box(0,h-.968,v-.017,width*.792,.338,.097,shadowstone)
        for j in range(-2,3):
            x0=width*.142*j
            egg(x0,h-.783,v-.088,.071,.118,.061,ashlar,6,4)
        wreath(0,h-1.893,v-.063,width*.213,.516,.062,light,18)
        box(0,h-2.724,v-.112,.094,1.359,.084,light)
        egg(0,h-1.844,v-.137,.132,.32,.082,rock)
        for side in (-1,1):
            for j in range(6):
                y=h-1.422-j*.196
                u=(.145+.137*sin(j*.659))*width*side
                tube((.01,y-.326,v-.115),(u,y,v-.144),.072,ashlar,5,.008)
            tube((0,h-2.739,v-.147),(.156*width*side,h-2.393,v-.204),.048,light,4,.087)
        egg(0,h-2.889,v-.132,.062,.194,.066,light,6,4)
        if kind=='urn':
            urn(0,h+.016,0,1.177)
            return
        taper(0,h,0,width,.429,width,width*.563,width*.563,rock)
        mould(0,h+.408,0,[(0,.358),(.164,.324),(.2,.274),(.256,.282),(.43,.163),(.51,.19),(.629,.102),
              (1.051,.074),(1.115,.116),(1.176,.103),(1.23,.061)],iron)
        if main:
            for j in range(4):
                a=j*pi/2
                p,q=.846*cos(a),.846*sin(a)
                rod((0,h+.802,0),(p,h+1.271,q),.057,iron,6)
                rod((0,h+1.227,0),(p,h+1.271,q),.043,iron,6)
                lamp(p,h+1.27,q,.904)
            pin(0,h+1.569,0,.092,.463,iron)
        lamp(0,h+(1.988 if main else 1.609),0,1.095)

def gate_ornament(x,y,scale):
    """Foliate, open-work rosette, avoiding real arms or royal insignia."""
    with frame(x,y,-.162):
        def p(u,v,w=0):return u*scale,v*scale,w*scale
        def stem(a,b,col=gilt,w=.032,d=None):
            tube(p(*a),p(*b),w*scale,col,5,scale*d if d else None)
        for s in (-1,1):
            for j in range(10):
                a,b=j*2.461/10,(j+1)*2.461/10
                def vine(t):
                    return (.556*s*sin(t),-.662*cos(t),-.067)
                stem(vine(a),vine(b))
                # Paired laurel leaves project on alternate sides of the stem.
                for i in (-1,1):
                    target=((.556+i*.147)*s*sin(a+.266),-(.662+i*.158)*cos(a+.266),-.109)
                    stem(vine(a),target,gilt if i==1 else gold,.046,.008)
            stem((0,-.657,-.058),(.303*s,-.844,-.029),gold,.044,.076)
            stem((.023*s,.159,-.031),(.207*s,.498,-.038),gold,.049,.009)
            stem((.207*s,.498,-.038),(.113*s,.593,-.053),gold,.023,.048)
        for j in range(10):
            a=tau*j/10
            u,v=cos(a),sin(a)
            stem((.074*u,.079*v,-.051),(.29*u,.314*v,-.091),gilt,.084,.008)
        egg(*p(0,0,-.096),.112*scale,.132*scale,.079*scale,gold,8,5)
        egg(*p(0,-.667,-.092),.082*scale,.087*scale,.067*scale,gold,8,4)
        for j in (-1,0,1):
            stem((.114*j,.561,-.039),(.181*j,.827-.071*abs(j),-.057),gilt,.056,.005)
        stem((-.221,.643,-.079),(.221,.643,-.079),gold,.042)

def gate_panel(start,end,kind='fence'):
    if start[0]>end[0]:start,end=end,start
    x0,z0=start
    x1,z1=end
    w=hypot(x1-x0,z1-z0)
    gate=kind!='fence'
    centre=kind=='centre'
    with frame((x0+x1)*.5,0,(z0+z1)*.5,atan2(z1-z0,x1-x0)):
        n=round((w-(2 if centre else 1))/.211)
        pitch=(w-(1.707 if centre else .946))/n
        def height(x):
            return 3.105+(1.816 if centre else .637)*(.5+.5*cos(x*tau/w)) if gate else 3.104
        # Stone sill is graded in short sections. The frieze follows the arc.
        def point(x,h,z=0):
            return (x,grade(x,0)+h,z)
        if not gate:
            for j in range(6):
                x=(j-2.5)*w/6
                y=grade(x,0)
                box(x,y-.25,0,w/6+.012,.512,.553,recess)
                box(x,y+.262,0,w/6+.013,.106,.682,ashlar)
        for j in range(n+1):
            x=(j-n/2)*pitch
            top=height(x)
            free=grade(x,0)
            thick= j%12==0 or j==n or gate and abs(x)<.137
            box(x,free+.224,0,.084 if thick else .047,top+.177,.09 if thick else .046,iron)
            if gate or thick:box(x,free+top-.409,0,.071,.397,.073,sable)
            # Fleurons with split leaves, spaced just clear of one another.
            tube(point(x,top+.412),point(x,top+.563),.041,gold,4,.021)
            tube(point(x,top+.554),point(x,top+.713),.056,gilt,4,.003)
            if thick and (not gate or abs(x)>.246):
                egg(x,free+top+.72,0,.089,.108,.079,gold,7,4)
            for s in (-1,1):
                tube(point(x,top+.471),point(x+s*.073,top+.576),.016,gilt,4,.028)
            if not j:continue
            prev=x-pitch
            t=height(prev)
            for s in (0,.363):
                if gate or j%8==0 or j==n:
                    x0=prev if gate else x-pitch*((j-1)%8+1)
                    tube(point(x0,t+s),point(x,top+s),.043,iron,5)
                    tube(point(x0,t+s,-.045),point(x,top+s,-.045),.015,gilt,4)
                tube(point(prev,t+s),point(x,top+.363-s),.018,iron,4)
            rod(point(x-.5*pitch,(top+t)*.5+.184,-.012),point(x-.5*pitch,(top+t)*.5+.184,-.057),.043,gilt,4)
            if j%3==0:
                pin(x-.5*pitch,free+.345,0,.024,.511,iron,5,.007)
        for h in (.331,.729):
            rod(point(-w/2,h),point(w/2,h),.054,iron,6)
        if gate:
            if w>4:
                for s in (-1,1):
                    xx=w*.204*s
                    gate_ornament(xx,grade(xx,0)+height(xx)-.911,1.03 if centre else .721)
            else:
                gate_ornament(0,grade(0,0)+height(0)-.805,.777)
            # Lower gallery of short spikes and rivets on the opening leaves.
            for j in range(1,n+1):
                x=(j-.5-n/2)*pitch
                tube(point(x,.378),point(x,.883),.018,iron,4,.011)
                tube(point(x,.857),point(x,.998),.042,iron,4,.004)
                box(x,grade(x,0)+.731,-.071,.029,.03,.023,gilt)
            for s in (-1,1):
                x=s*.047
                box(x,grade(x,0)+.259,0,.081,height(x)+.143,.105,iron)
                rod(point(x,1.264,-.064),point(x,1.264,-.125),.067,gold,8)

def forecourt():
    palace_axes()
    # Russet gravel, stone apron and coach road sloping to the fence.
    def strip(u,v,a,b,n,m,col):
        pts=[]
        for i in range(n+1):
            for j in range(m+1):
                x,z=u+(v-u)*i/n,a+(b-a)*j/m
                pts.append((x,grade(x,z)+.189,z))
        submit(pts,[(k,k+1,k+m+2,k+m+1) for i in range(n) for j in range(m) for k in [i*(m+1)+j]],col)
    strip(-71,71,-38.79,-8.064,66,16,'804b41')
    strip(-71,71,-8.064,-1.22,66,4,'88786a')
    strip(-53,53,-1.22,1.054,48,2,'88786a')
    for s in (-1,1):
        for x in (5.817,27.97,43.48):
            sentry(s*x,-5.309,s)
    # Surveyed line 153405712. Central, two carriage and two side gates.
    posts=[(0,-39.036),(5.277,-39),(9.177,-38.976),(26.8,-38.864),(40.485,-38.718),
           (47.439,-38.61),(59.714,-38.388),(71.879,-38.373)]
    for s in (-1,1):
        shifted=[(s*x-.792,z) for x,z in posts]
        for j,(x,z) in enumerate(shifted[1:]):
            pier(x,z,'group' if j==0 else 'urn' if j in (2,5) else 'single')
        for j in range(1,len(shifted)-1):
            gate_panel(shifted[j],shifted[j+1],'side' if j in (1,4) else 'fence')
        # Each return swings around the gate lodges and meets the low wings.
        line=[shifted[-1],(71.879*s-.792,-32.754)]
        line.extend((s*(71.88+15.01*sin(pi*j/12))-.792,-14.821-17.932*cos(pi*j/12)) for j in range(1,7))
        line.extend([(s*86.89-.792,-10.563),(s*91.71-.792,-10.563)])
        for a,b in zip(line,line[1:]):
            rod((a[0],grade(*a)+.221,a[1]),(b[0],grade(*b)+.221,b[1]),.395,rock,6)
            for h in (.61,2.878,3.112):
                rod((a[0],grade(*a)+h,a[1]),(b[0],grade(*b)+h,b[1]),.051,iron,6)
            for j in range(16):
                x=a[0]+(b[0]-a[0])*j/16
                z=a[1]+(b[1]-a[1])*j/16
                pin(x,grade(x,z)+.473,z,.034,2.724,iron,5)
                pin(x,grade(x,z)+3.177,z,.051,.213,gold,4,.005)
    gate_panel((-6.069,-39),(4.485,-39),'centre')


def sector(a,b,r,t,y,h,col,n,tops=None):
    """An annular masonry course. Angles clockwise from the Mall."""
    ps=[]
    for i in range(n+1):
        v=a+(b-a)*i/n
        top=y+h if tops is None else tops[i]
        for u,k in ((r,y),(r,top),(t,top),(t,y)):
            ps.append((u*sin(v),k,-u*cos(v)))
    fs=[(3,2,1,0),(4*n,4*n+1,4*n+2,4*n+3)]
    for i in range(n):
        for j in range(4):
            k=i*4+j
            l=i*4+(j+1)%4
            fs.append((k+4,l+4,l,k))
    submit(ps,fs,col)

def lion():
    # Four standing bronze lions on the pool buttresses.
    for s in (-1,1):
        for f in (-1,1):
            a=(s*.295,1.014,.562*f)
            b=(s*.301,.516,.897 if f>0 else -.586)
            c=(s*.313,.13,.805 if f>0 else -.757)
            rod(a,b,.227,patinated,9,.128)
            rod(b,c,.136,patinated,8,.092)
            egg(*c,.146,.121,.231,patinated,8)
        egg(s*.251,.998,.694,.262,.388,.364,patinated)
    egg(0,1.019,0,.439,.448,1.054,patinated,12,7)
    egg(0,1.242,-.649,.551,.63,.467,patinated,11,7)
    for j in range(13):
        a=j*tau/13
        egg(.399*cos(a),1.356+.431*sin(a),-.874,.139,.234,.159,'2a3936',8)
    egg(0,1.403,-1.011,.334,.347,.314,patinated)
    egg(0,1.274,-1.245,.226,.165,.211,patinated)
    egg(0,1.333,-1.444,.095,.058,.047,iron)
    for s in (-1,1):
        egg(.171*s,1.467,-1.283,.053,.033,.043,iron,7)
        egg(.246*s,1.707,-1.073,.09,.091,.077,patinated)
    rod((0,1.133,.826),(.071,.661,1.384),.059,patinated)
    rod((.071,.661,1.384),(-.324,.232,1.432),.051,patinated)
    egg(-.363,.181,1.427,.078,.138,.064,patinated)

def pool():
    """One side pool opening 133 degrees. Two mirrored pools form the island."""
    angle=1.173
    for i,o,y,h,c in [(24.899,26.293,4.751,1.328,recess),(24.928,26.272,6.079,.201,rock),
                      (24.887,26.079,6.28,.474,ashlar),(24.698,26.236,6.754,.136,light),
                      (24.647,26.111,6.89,.117,ashlar),(17.992,25.228,6.321,.356,'347070'),
                      (15.789,18.049,4.796,2.139,rock),(15.852,18.137,6.935,.221,ashlar),
                      (15.852,17.966,7.156,.186,recess),(15.984,17.837,7.342,1.851,ashlar),
                      (15.784,18.063,9.193,.097,recess),(15.773,18.097,9.29,.202,light),
                      (15.927,17.877,9.492,.113,rock)]:
        sector(-angle,angle,i,o,y,h,c,52)
    for s in (-1,1):
        a=angle*s
        with frame(0,0,0,a):
            box(0,4.29,-20.845,1.081,3.716,9.993,rock)
            box(0,7.931,-20.845,1.228,.243,10.138,light)
            box(0,7.752,-17.396,1.411,1.618,2.762,ashlar)
            box(0,9.37,-17.396,1.647,.198,2.904,light)
            box(0,5.271,-23.406,3.392,2.874,4.176,ashlar)
            box(0,7.857,-23.406,3.571,.304,4.306,rock)
            box(0,8.162,-23.406,3.686,.169,4.354,light)
            box(0,8.331,-23.406,3.291,.199,4.038,patinated)
            figure(s*.624,8.505,-23.059,2.877,patinated,'hero',-.249*s)
            with frame(-.491*s,8.487,-23.717,-.184*s):lion()
        for j in range(4):
            # Four panels of marine relief either side of the cascade.
            a=s*(.353+j*.213)
            with frame(17.724*sin(a),0,-17.724*cos(a),a):
                box(0,7.438,-.016,3.564,1.616,.292,'d1c7b5')
                for k in (-1,1):
                    box(k*1.691,7.443,-.158,.079,1.598,.066,light)
                for i in range(7):
                    u=i*.4-1.2
                    v=8.032+.206*sin(i+j)
                    rod((u,v,-.221),(u+.396,8.032+.206*sin(i+1+j),-.221),.081,light,5,.119)
                egg(.112,8.435,-.168,.432,.202,.149,light)
                rod((-.127,8.41,-.218),(-.819,8.688,-.189),.111,light,6,.037)
                rod((.253,8.398,-.228),(.82,8.628,-.239),.138,light,6,.031)
                egg(-.232,8.766,-.243,.131,.172,.11,light)
    # Bronze relief of a fountain head between the two cascades.
    box(0,5.646,-16.722,8.65,3.86,3.111,rock)
    for j in range(4):
        box(0,6.542+j*.169,-18.981+j*.211,8.724-j*.332,.182,2.024,light)
    box(0,7.124,-18.304,6.477,1.941,.392,patinated)
    for s in (-1,1):
        box(3.659*s,7.146,-18.271,.733,2.038,.572,ashlar)
        box(3.659*s,8.966,-18.32,.854,.333,.71,light)
        for j in range(6):
            a=j*pi/9-.85
            egg(s*(1.973+.774*cos(a)),8.032+.743*sin(a),-18.536,.325,.247,.179,copper,8,5)
        figure(1.308*s,9.767,-16.615,2.798,patinated,'seated',.837*s)
    egg(0,8.121,-18.524,.538,.631,.246,copper)
    egg(0,7.951,-18.811,.131,.127,.164,iron)
    for k in range(-2,3):
        v=0
        for j in range(6):
            u=(j+1)/6
            def water(t):return (k*.089+t*k*.024,7.923-1.27*t*t,-18.873-1.116*t)
            rod(water(v),water(u),.037,'80b9b5',5,.044)
            v=u
        egg(k*.139,6.651,-20.03,.177,.124,.299,'93c2bc',8,4)
    for i in range(-11,12):
        w=i*.353
        f=.707*(1-(w/4.09)**2)
        box(w,9.026,-17.247,.357,f+.211,2.862,ashlar)
        box(w,9.237+f,-17.247,.37,.186,3.081,light)

def monument():
    # Broad landing, splayed wing buttresses and curved figure ledges.
    pin(0,6.817,0,8.26,1.871,rock,48)
    for y,h,w,c in [(8.579,.302,13.681,light),(8.881,.416,13.406,ashlar),(9.297,.233,13.076,recess),
                    (9.53,2.429,12.041,ashlar),(11.959,.135,12.21,rock),(12.094,.24,12.734,light),
                    (12.334,.247,12.328,ashlar),(12.581,.184,12.157,light)]:
        box(0,y,0,w,h,w,c)
    for j in range(4):
        with frame(0,0,0,j*pi/2):
            for y,h,r,c in ((8.539,.337,4.458,light),(8.876,.401,4.315,ashlar),(9.277,.256,4.194,recess),
                            (9.533,2.426,3.921,ashlar),(11.959,.138,4.04,light),(12.097,.238,4.243,rock),
                            (12.335,.296,4.147,light),(12.631,.197,3.968,ashlar)):
                pin(0,y,-3.881,r,h,c,24)
            # Scroll buttresses at each external corner.
            with frame(5.092,9.364,-5.092,pi/4):
                loft([(0,0,0,1.146,1.061),(0,.426,0,1.074,1.32),(0,1.772,.21,.839,.727),
                      (0,2.323,.328,.696,.671),(0,2.712,.272,.623,.843)],light,12)
                for k in (-1,1):
                    rod((k*.771,.224,-.872),(k*.45,1.854,-.331),.127,ashlar,8,.076)
            # Shallow classical wreath and fluted niche on the Queen's face.
            if j==0:
                # Lettering and the low relief around the principal seat.
                from landmarks.garden import inscription
                with frame(0,10.447,-7.812,pi):
                    box(0,-.464,-.023,3.213,1.021,.203,ashlar)
                    inscription(0,.203,.109,2.423,.223,'VICTORIA',recess)
                    inscription(0,-.199,.109,1.836,.192,'1837 - 1901',recess)
            for i in (-1,1):
                box(i*2.519,13.149,-2.787,.359,8.862,.387,ashlar)
                box(i*2.519,20.716,-2.818,.427,.633,.492,light)
            if j%2:
                wreath(0,19.538,-2.845,.781,.966,.137,light)
                egg(0,19.469,-2.823,.591,.846,.129,ashlar)
                for s in (-1,1):
                    for m in range(5):
                        rod((.219*s,18.372,-2.873),(s*(1.221-m*.15),18.577+.199*m,-2.922),.117,light,5,.044)
                figure(0,12.783,-4.982,4.119,light,'angel')
                for s in (-1,1):figure(s*1.938,12.778,-4.811,2.763,ashlar,'seated',s*.723)
            else:
                pin(0,12.758,-4.216,2.659,1.001,rock,24)
                pin(0,13.759,-4.216,2.769,.194,light,24)
                box(0,13.918,-3.72,3.499,3.163,1.622,ashlar)
                box(0,13.112,-2.861,3.99,5.462,.592,rock)
                for i in (-1,1):box(i*1.812,13.316,-3.262,.323,5.368,.301,light)
                for k in range(19):
                    a,b=k*pi/19,(k+1)*pi/19
                    rod((0,18.529,-3.165),(1.786*cos(a),18.537+1.803*sin(a),-3.197),.037,light,6,.132)
                    rod((1.8*cos(a),18.52+1.8*sin(a),-3.23),(1.8*cos(b),18.52+1.8*sin(b),-3.23),.199,light)
                figure(0,13.893,-4.844,3.89,light,'queen' if j==0 else 'seated')
                for s in (-1,1):
                    if j:figure(s*1.213,13.919,-5.299,1.987,ashlar,'robe',s*.521)
            for k in range(-8,9):
                box(k*.348,21.751,-3.168,.171,.248,.217,ashlar)
    box(0,12.722,0,6.176,1.244,6.176,rock)
    box(0,13.966,0,5.642,7.624,5.642,ashlar)
    for y,h,w,c in ((13.874,.184,6.237,light),(14.058,.117,6.058,rock),(20.381,.172,5.882,light),
                    (20.553,.109,5.999,rock),(21.322,.287,6.073,light),(21.609,.163,6.356,recess),
                    (21.772,.218,6.301,rock),(21.99,.174,6.517,light),(22.164,.204,6.917,ashlar),
                    (22.368,.202,6.617,light),(22.57,.324,5.209,rock)):
        box(0,y,0,w,h,w,c)
    taper(0,22.894,0,4.727,.594,4.949,3.901,4.012,light)
    box(0,23.488,0,4.161,.311,4.319,rock)
    box(0,23.799,0,3.797,.263,4.108,light)
    taper(0,24.049,0,2.247,1.742,2.545,1.327,1.336,ashlar)
    for i in (-1,1):
        figure(1.331*i,24.022,0,2.489,gold,'seated',i*1.423)
        with frame(0,0,0,pi if i==1 else 0):
            wreath(0,24.751,-.986,.51,.538,.111,light)
            egg(0,24.761,-.961,.424,.427,.166,rock)
    egg(0,25.794,0,.718,.713,.719,gold,16,10)
    figure(0,26.217,0,3.927,gold,'victory',.284)

def memorial():
    at(-1342.92,0,-89.15,A)
    for a in (pi/2,-pi/2):
        with frame(0,0,0,a):pool()
    # Blend each lower tread into the sloping pavement at its own angle.
    import json
    toes=json.loads(Path('src/world/memorial.json').read_text(encoding='utf-8-sig'))
    for j in (0,1):
        with frame(0,0,0,j*pi):
            for i in range(16):
                r=26.11-i*.534
                tops=[h+(8.082-h)*i/16 for h in toes[j]]
                sector(-.409,.409,r-.791,r,4.519,0,rock if i%2 else ashlar,22,tops)
            sector(-.412,.412,14.62,17.68,5.368,2.714,ashlar,26)
    pin(0,5.067,0,16.123,3.086,rock,72)
    pin(0,8.141,0,15.813,.102,ashlar,72)
    for j in range(4):pin(0,8.238+.105*j,0,9.57-.379*j,.116,light,48)
    monument()

def build():
    court()
    facade()
    forecourt()
    memorial()
    export('palace')

