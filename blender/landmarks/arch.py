"""Wellington Arch, Hyde Park Corner. The existing cycle route runs through it."""
from landmarks.royal import *

patina='42554e'
aged='2c3936'

ashlar='cfc6b6'
pine='1b3531'

def procession():
    # Low relief with riders and groups of onlookers, read in raking light.
    for i in range(-5,6):
        s=1 if i<0 else -1
        x=i*.958
        with frame(x,10.294,.111):
            if abs(i)%3==0:
                for t in (-1,1):
                    a=t*.186
                    egg(a,.868,.016,.061,.081,.081,light,7,4)
                    loft([(a,.034,0,.157,.106),(a+.059,.352,-.011,.109,.081),
                          (a,.715,0,.154,.129),(a,.799,0,.088,.092)],light,7)
                    tube((a,.693,.071),(a+s*.052,.479,.103),.057,ashlar)
                    tube((a,.691,.023),(a-s*.177,.861,.093),.042,ashlar)
                continue
            # Rider, sweeping mantle and raised foreleg.
            y=.452+.039*sin(11*i)
            egg(0,y,.021,.307,.144,.119,ashlar,8,5)
            rod((s*.164,y,.031),(s*.294,.739,.02),.12,light,7,.071)
            rod((s*.296,.751,.021),(s*.422,.677,.017),.083,light,7,.049)
            for k in (-1,1):
                tube((s*.159,y,.029),(s*(.299-.086*k),.241,.034),.059,ashlar,5,.029)
                tube((s*(.299-.086*k),.241,.034),(s*(.294-.14*k),.09+.037*k,.036),.038,light,5,.019)
                tube((-s*.226,y,.041),(-s*(.177+.066*k),.192,.039),.073,light,5,.029)
                tube((-s*(.177+.066*k),.192,.039),(-s*(.302+.059*k),.022,.043),.032,light,5,.023)
            egg(.032*s,.926,.016,.071,.074,.09,light,6,4)
            rod((-.071*s,.528,.041),(.027*s,.846,.064),.078,light,7,.102)
            tube((s*.031,.786,.101),(s*.24,.649,.071),.042,ashlar)
            tube((-.074*s,.562,.149),(.104*s,.442,.126),.056,light,6,.044)
            tube((.104*s,.442,.126),(-.027*s,.251,.118),.039,light)
            rod((-.023*s,.836,.046),(-.417*s,.691,.025),.096,light,5,.012)

def apsley():
    """Three gates and an Ionic screen, surveyed along North Carriage Drive."""
    at(-2160.18,16.468,-222.73,-.35)
    for x,w,r,z,d in ((0,11.56,3.379,-.463,3.984),(-19.016,9.368,2.548,-.871,3.152),(18.802,9.386,2.51,-.86,3.217)):
        with frame(x,0,z):
            spring=8.267-r-.671
            for s in (-1,1):
                u=s*(r+w/2)/2
                width=w/2-r
                box(u,-.528,0,width,8.862,d,rock)
                for y,h,a,c in ((-.324,.719,.132,recess),(.394,.747,.073,ashlar), 
                            (1.141,.161,.176,light),(1.302,.117,.09,rock),(spring-.161,.16,.19,light)):
                    box(u,y,0,width+a,h,d+a*2,c)
                for t in (-1,1):
                    for j in range(2):
                        xx=s*(r+.468+j*(width-.997))
                        box(xx,.062,t*(d*.5+.117),1.114,1.142,1.189,rock)
                        box(xx,1.204,t*(d*.5+.119),1.257,.144,1.296,light)
                        shaft(xx,1.348,t*(d*.5+.29),.414,6.919,True,False)
                    # Wrought gates fold against the sides in the carriage openings.
                    xx=s*(r-.176)
                    pin(xx,.163,t*(d/2-.395),.057,3.892,iron)
                    pin(xx,4.055,t*(d/2-.395),.093,.261,gold,6,.009)
                for j in range(14):
                    pin(s*(r-.147),.377,(j/13-.5)*(d-.81),.026,3.399,iron,5)
                for y in (.415,.997,3.315,3.729):box(s*(r-.152),y,0,.088,.058,d-.818,iron)
            tunnel(0,spring,0,r,r,8.358,d,.387,23)
            for y,h,e,c in [(8.27,.155,1.754,light),(8.425,.416,1.622,rock),
                            (8.841,.134,1.795,light),(8.975,.448,1.631,ashlar),
                            (9.423,.173,1.819,rock),(9.596,.223,2.131,light),(9.819,.079,2.075,recess)]:
                box(0,y,0,w+e*.172,h,d+e,c)
            height=1.726 if not x else .611
            box(0,9.897,0,w,height,d+1.762,ashlar)
            box(0,9.874+height,0,w+.263,.182,d+1.975,light)
            if x:continue
            for s in (-1,1):
                with frame(0,0,s*(d/2+.892),pi if s<0 else 0):
                    box(0,10.159,0,w-.392,1.281,.069,recess)
                    box(0,10.246,.039,w-.531,1.123,.045,rock)
                    procession()
    for s in (-1,1):
        c=-9.99 if s==-1 else 9.961
        with frame(c,0,-.756):
            box(0,-.47,0,8.932,1.617,2.229,recess)
            box(0,1.147,0,8.917,.212,2.349,light)
            for i in (-1.5,-.5,.5,1.5):
                shaft(i*2.058,1.358,0,.421,6.924,True,False)
            for t in (-1,1):
                z=t*.956
                for j in range(-29,30):
                    pin(j*.152,.246,z,.027,1.614,pine,5)
                    pin(j*.152,1.86,z,.051,.193,pine,5,.004)
                for y in (1.352,1.739):box(0,y,z,8.875,.071,.079,pine)
            for y,h,d,c in [(8.277,.136,2.132,light),(8.413,.497,2.011,rock),(8.91,.167,2.282,light),
                            (9.077,.34,2.129,ashlar),(9.417,.154,2.337,light),(9.571,.092,2.463,joint)]:
                box(0,y,0,9.107,h,d,c)
        with frame(s*25.034,0,-.813):
            box(0,4.068,0,3.605,.528,2.044,rock)
            box(0,4.596,0,3.882,.214,2.252,light)
            box(s*1.519,-.314,0,.721,4.391,1.866,ashlar)
            for j in range(13):
                x=s*(.211*j-1.461)
                pin(x,.294,0,.032,3.735,pine,6)
                pin(x,4.026,0,.051,.218,pine,5,.009)
            for y in (.336,.782,3.076,3.943):box(0,y,0,3.139,.083,.089,pine)

def horse(x,y,z,s,a,rise,side):
    """Harness horse. The driver is behind, at +Z. s is the height at withers."""
    with frame(x,y,z,a):
        def p(t): return tuple(c*s for c in t)
        def o(x,y,z,w,d,h,col=patina): egg(*p((x,y,z)),w*s,d*s,h*s,col,12,8)
        def t(a,b,r,e,col=patina):rod(p(a),p(b),s*r,col,9,s*e)
        # Barrel and chest slope from haunch to shoulder.
        o(0,.727+rise*.35,0,.235,.27,.543)
        o(0,.781,.359,.227,.217,.244)
        o(0,.751+rise,-.372,.23,.257,.237)
        t((0,.81+rise,-.34),(0,1.237+rise,-.615),.233,.113)
        o(0,1.19+rise,-.631,.128,.161,.165)
        t((0,1.264+rise,-.658),(0,1.012+rise,-.851),.111,.068)
        o(0,1.014+rise,-.844,.083,.081,.095)
        o(0,.961+rise,-.823,.073,.037,.078,aged)
        for j in range(10):
            u=j/9
            t((0,1.303-.423*u+rise,-.581+.27*u),(.1*sin(j),1.329-.35*u+rise,-.472+.43*u),.064,.023,aged)
        for i in (-1,1):
            t((i*.068,1.291+rise,-.625),(i*.095,1.432+rise,-.645),.045,.009)
            o(i*.118,1.215+rise,-.719,.012,.023,.024,aged)
            o(i*.067,1.038+rise,-.882,.019,.017,.034,aged)
            t((i*.125,1.19+rise,-.595),(i*.086,.981+rise,-.848),.018,.022,aged)
            t((i*.126,1.203+rise,-.63),(i*.095,1.228+rise,-.76),.013,.014,aged)
            t((i*.087,1.015+rise,-.801),(i*.284,.931+rise,-.132),.012,.01,aged)
            t((i*.284,.931+rise,-.132),(i*.26,.875,.55),.01,.012,aged)
            t((i*.258,.731,-.29),(i*.22,1.026+rise,-.192),.038,.045,aged)
            o(i*.259,.725,-.29,.021,.049,.054)
            # Stifles, hocks, pasterns and hooves.
            rear=i*side>0
            hip=(i*.131,.778,.378)
            stifle=(i*.156,.507,.272 if rear else .174)
            hock=(i*.157,.304,.618 if rear else .425)
            ankle=(i*.163,.114,.703 if rear else .284)
            t(hip,stifle,.133,.084)
            o(*hip,.115,.162,.206)
            t(stifle,hock,.083,.044)
            o(*hock,.046,.069,.049)
            t(hock,ankle,.044,.029)
            t(ankle,(ankle[0],.015,ankle[2]-.065),.036,.065,aged)
            shoulder=(i*.127,.769+rise,-.389)
            knee=(i*.157,.405+rise,-.53 if rear else -.311)
            wrist=(i*.148,.146+rise,-.553 if rear else -.255)
            if rear:
                knee=(i*.163,.578+rise,-.742)
                wrist=(i*.162,.363+rise,-.58)
            o(*shoulder,.11,.196,.136)
            t(shoulder,knee,.087,.039)
            o(*knee,.043,.066,.051)
            t(knee,wrist,.04,.025)
            t(wrist,(wrist[0],wrist[1]-.106,wrist[2]-.05),.033,.056,aged)
        for i in (-1,0,1):
            t((0,.858,.512),(.047*i,.669,.803+.042*i),.053,.079,aged)
            t((.047*i,.669,.803+.042*i),(.081*i,.358,.858+.079*i),.079,.061,aged)
            t((.081*i,.358,.858+.079*i),(.124*i,.157,1.106+.078*i),.061,.006,aged)

def quadriga():
    with frame(0,19.385,0):
        # Stepped bronze base and two-wheeled open chariot.
        taper(0,0,0,10.8,.51,9.82,10.23,9.2,aged)
        box(0,.49,0,10.5,.17,9.64,patina)
        for j in range(8):
            egg(.32*sin(j*8),.627,-3.8+j*1.13,4+.48*sin(7*j),.24,.76,aged,14,5)
        rod((-2.24,1.98,2.51),(2.24,1.98,2.51),.18,patina)
        for i in (-1,1):
            with frame(i*1.83,2,2.48,pi/2):
                wreath(0,0,0,1.25,1.25,.14,patina,28)
                rod((0,0,-.27),(0,0,.27),.32,aged,12)
                for j in range(14):
                    a=j*pi/7
                    rod((0,0,0),(1.24*cos(a),1.24*sin(a),0),.085,patina,6,.061)
        loft([(0,1.9,2.46,1.53,1.63),(0,2.6,2.4,1.66,1.88),(0,3.57,2.43,1.67,1.91)],patina,18)
        egg(0,3.42,2.71,1.92,.67,1.66,aged)
        for i in (-1,1):
            rod((i*.32,4.5,1.82),(i*3.19,3.62,-1.64),.058,aged)
            rod((i*.32,4.5,1.82),(i*.91,3.41,-2.18),.048,aged)
            for j in range(2):
                horse(i*(.98+j*1.91),.784,-1.62+j*.69,2.87-j*.23,i*(.063+.34*j),.03+.215*j+(i*.025),i if j else -i)
        figure(0,2.96,1.48,2.69,patina,'reins')
        figure(0,3.781,2.731,5.226,patina,'peace',.096)
        # A long scarf draped over the car, trailing off the back.
        for j in range(5):
            rod((-.2,7.757-j*.092,2.991),(-1.3,7.29-j*.16,4.495),.18,patina,7,.23)
            rod((-1.3,7.29-j*.16,4.495),(-2.27,5.536-j*.09,5.318),.235,patina,7,.061)

def side(front=True):
    for s in (-1,1):
        # Plinths break forward under paired Corinthian columns.
        for y,h,w,d,col in [(-.6,.92,6.91,12.72,joint),(.32,.19,6.83,12.62,light),
                             (.51,1.35,6.48,12.31,rock),(1.86,.19,6.69,12.58,light),
                             (2.05,.12,6.74,12.73,rock)]:
            if front:box(s*7.267,y,0,w,h,d,col)
        for x in (5.3,9.243):
            xx=s*x
            for y,h,w,d,col in [(-.49,.89,2.84,2.95,recess),(.4,.22,2.73,2.94,light),
                                 (.62,1.23,2.52,2.79,rock),(1.85,.14,2.72,2.99,light),
                                 (1.99,.18,2.81,3.09,rock)]:
                box(xx,y,-7.058,w,h,d,col)
            shaft(xx,2.17,-7.29,.858,11.02)
            box(xx,2.18,-6.2,1.71,11,.56,recess)
            for y,h,w in [(2.36,.35,2.11),(11.83,.16,1.86),(12.87,.23,2.18)]:
                box(xx,y,-6.21,w,h,.89,light)
        if front:
            # Inner reveals with a recessed, panelled bronze door and rail above.
            with frame(s*3.67,0,0,-s*pi/2):
                box(0,-.241,-.105,2.711,.508,.481,joint)
                box(0,.14,.06,2.68,4.19,.24,joint)
                box(0,.25,-.101,2.26,3.78,.18,aged)
                for i in (-1,1):
                    for y,h in [(1.01,1.02),(2.27,1.48)]:
                        box(i*.54,y,-.204,.811,h,.076,copper)
                        box(i*.54,y+.084,-.25,.644,h-.163,.031,aged)
                    box(i*1.33,.3,-.088,.213,4.09,.381,rock)
                    egg(i*.16,1.61,-.31,.054,.082,.088,gold)
                box(0,4.36,-.192,3.05,.28,.71,light)
                for y in (5.18,6.12):
                    box(0,y,.033,2.31,.71,.281,window)
                    for i in range(-3,4):box(i*.314,y,-.152,.045,.71,.087,iron)
                    box(0,y+.314,-.182,2.57,.069,.144,iron)
                # Open leaves folded against the returns, clear of the cycle route.
                for t in (-1,1):
                    cx=4.11*t
                    for h in (.436,.81,3.699,4.27):
                        box(cx,h,-.151,3.707,.084,.082,iron)
                    for k in range(-9,10):
                        x=cx+.193*k
                        h=4.468+.227*cos(k*.192)
                        box(x,.379,-.134,.058,h-.382,.051,iron)
                        pin(x,h,-.134,.049,.197,aged,5,.005)
                        if k!=-9:
                            tube((x-.193,3.782,-.138),(x,4.25,-.138),.024,iron,4)
                            tube((x-.193,4.25,-.138),(x,3.782,-.138),.024,iron,4)
                    wreath(cx,2.411,-.168,.641,.722,.056,aged,21)
                    wreath(cx,2.411,-.178,.46,.527,.037,aged,18)
                    for k in (-1,1):
                        box(cx+k*1.832,.349,-.148,.118,4.102,.131,aged)
            with frame(s*10.52,0,0,s*pi/2):
                # Flank walls are rusticated below the impost and panelled above.
                for j in (-1,1):
                    box(4.8*j,2.1,-.075,1.7,11,.31,rock)
                    box(4.8*j,11.76,-.2,1.8,.26,.45,light)
                    box(4.8*j,12.84,-.18,2.22,.36,.49,light)
                box(0,2.34,-.096,3.35,4.79,.33,recess)
                box(0,2.5,-.29,2.91,4.49,.113,window)
                for i in (-1,0,1):
                    box(i*1.456,2.445,-.372,.14,4.593,.118,copper)
                    for t in (1,2,3):
                        if i:box(i*.366*t,2.48,-.365,.045,4.499,.071,copper)
                for i in range(10):
                    box(0,2.488+i*.493,-.381,2.973,.112 if not i%3 else .065,.104,copper)
                box(0,2.241,-.208,3.552,.193,.751,light)
                for i in (-1,1):
                    box(i*1.608,2.438,-.213,.177,4.601,.317,ashlar)
                    box(i*2.058,4.006,-.22,.109,.139,.711,iron)
                box(0,7.04,-.23,3.77,.316,.79,light)
                lamp(-2.06,4.06,-.44,.9)
                lamp(2.06,4.06,-.44,.9)
                for i in range(-1,2):
                    x=i*2.54
                    box(x,8.76,-.067,1.89,2.99,.33,recess)
                    box(x,8.92,-.239,1.38,2.52,.068,window)
                    for j in (-1,0,1):box(x+.698*j,8.88,-.311,.067,2.61,.09,light)
                    for j in range(6):box(x,8.925+.497*j,-.319,1.41,.055,.09,light)
                    box(x,8.64,-.214,2.08,.21,.69,light)
                for y in (2,7.58,13.01):
                    box(0,y,-.012,12.58,.154,.629,light)
        for j in range(6):
            box(7.33*s,2.18+j*.865,-6.228,6.68,.835,.115,rock)
            if front:box(3.698*s,2.18+j*.865,0,.16,.834,12.42,rock)
        for h,depth,col in ((7.35,.34,light),(7.54,.46,recess),(7.65,.56,light)):
            if front:box(s*7.235,h,0,7.34,.16,12.37+depth,col)
        # Lanterns flanking the arch and small cast flower bosses.
        box(s*7.25,4.28,-6.573,.16,.18,.92,iron)
        rod((s*7.25,3.73,-6.14),(s*7.25,4.28,-6.97),.06,iron)
        lamp(s*7.25,4.42,-6.95,1.31)
    # Deep classical entablature and attic above the arch.
    for y,h,w,d,col in ((13.17,.234,21.48,8.35,light),(13.4,.28,21.09,8.21,rock),
                      (13.68,.14,21.33,8.35,light),(13.82,.23,21.53,8.43,rock),
                      (14.05,.19,21.81,8.55,light),(14.24,.94,21.45,8.41,recess),
                      (15.18,.18,21.89,8.65,light),(15.36,.15,22.03,8.72,rock),
                      (15.69,.21,22.57,8.96,light),(15.9,.26,22.81,9.05,rock),
                      (16.16,.17,22.39,8.97,light),(16.33,.34,21.91,8.65,recess),
                      (16.67,.17,21.74,8.52,light)):
        box(0,y,-d/2,w,h,d,col)
    for i in range(-23,24):
        box(i*.478,15.43,-8.69,.261,.26,.442,light)
    for i in range(-9,10):
        box(i*1.121,14.33,-8.45,.71,.731,.117,rock)
    for i in range(-32,33):
        x=i*.318
        pin(x,16.8,-7.88,.034,1.32,iron,6)
        if i%8==0:
            box(x,16.8,-7.88,.123,1.39,.123,copper)
            pin(x,18.19,-7.88,.08,.174,copper,8,.01)
    for h in (16.98,17.75,18.063):
        box(0,h,-7.88,20.513,.079,.092,iron)

def build():
    apsley()
    at(-2054.95,14.24,-148.7,pi/2)
    for s in (-1,1):
        box(7.07*s,-.651,0,6.84,13.9,12.42,rock)
    tunnel(0,7.76,0,3.65,3.65,13.2,12.42,.65,37)
    # Coffering is cut into the soffit with raised borders.
    for j in range(27):
        a,b=j*pi/27,(j+1)*pi/27
        p,q=(3.66*cos(a),7.76+3.66*sin(a)),(3.66*cos(b),7.76+3.66*sin(b))
        for k in range(-5,6):
            z=k*1.114
            rod((*p,z),(*q,z),.061,rock,6)
        if j%3==0:rod((*p,-6.2),(*p,6.2),.061,rock,6)
    side()
    with frame(0,0,0,pi):
        # Only the front and back require reflected column pairs.
        side(False)
    box(0,15.48,0,22.07,.26,17.36,recess)
    box(0,16.81,0,11.35,2.282,10.14,rock)
    box(0,19.092,0,11.78,.321,10.569,light)
    for i in (-1,1):
        for j in range(-24,25):pin(i*10.16,16.8,j*.323,.034,1.32,iron,6)
        for h in (16.98,17.75,18.063):box(i*10.16,h,0,.092,.079,15.86,iron)
    quadriga()
    export('arch')


if __name__=='__main__':build()
