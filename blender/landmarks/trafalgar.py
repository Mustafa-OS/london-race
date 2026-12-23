"""OSM 301840716, fountains 10515369 & 26095439, Gallery portico parts 2290348966–94."""
from common import *
marble='c8b49b'
pale='efe4cd'
granite='94887f'
patina='2f4444'
cast='352f2e'
grey='716b61'
water='448990'
spray='8fc7c5'

def oval(x,y,z,a,b,c,col,n=10):
    pts=[]
    for k in range(7):
        t=pi*(k/6-.5)
        for i in range(n):
            p=tau*i/n
            pts.append((x+a*cos(p)*cos(t),y+b*sin(t),z+c*sin(p)*cos(t)))
    faces=[]
    for k in range(6):
        for i in range(n):
            j=(i+1)%n
            faces.append((k*n+i,(k+1)*n+i,(k+1)*n+j,k*n+j))
    submit(pts,faces,col)

def lion():
    # Reclining lion facing outward along local +Z, forepaws above the plinth.
    box(0,1.64,0,3.3,1.47,6.48,granite)
    box(0,3.03,0,3.77,.33,6.67,marble)
    oval(0,4.03,-.72,1.33,.96,2.29,cast)
    oval(0,4.82,.57,1.12,1.53,1.4,cast)
    oval(0,5.96,.94,1.1,1.32,1.08,'252729')
    oval(0,6.03,1.51,.79,.8,.71,cast)
    oval(0,5.7,2.07,.52,.47,.42,cast)
    oval(0,5.99,2.37,.31,.16,.18,'1c2022')
    for s in [-1,1]:
        oval(.74*s,6.67,1.08,.23,.29,.21,cast)
        oval(.41*s,6.27,2.044,.14,.078,.06,black)
        oval(.8*s,3.73,1.48,.38,.4,1.43,cast)
        oval(.8*s,3.62,2.76,.47,.39,.52,cast)
        for k in range(5):
            rod((s*.55,6.69,1.7-k*.28),(s*(.97+.05*k),5.04,1.15-k*.28),.25,cast,7,.07)

def monument():
    x,z=-481.26,-769.6
    yaw=-.292
    at(x,9.41,z,yaw)
    for j in range(7):
        w=22.8-j*1.07
        box(0,.266*j-.18,0,w,.427,w,marble if j%2 else granite)
    for j in range(4):
        a=pi/4+pi/2*j+yaw
        at(x-9*sin(a),9.41,z+9*cos(a),a)
        lion()
    at(x,9.41,z,yaw)
    for y,h,d,c in [(1.84,.78,10.3,granite),(2.58,.62,9.43,marble),(3.2,6.13,7.7,'a29687'),(9.33,.33,8.14,granite),(9.66,.57,8.45,marble),(10.23,.48,7.65,granite),(10.71,.5,6.62,marble),(11.21,.79,5.96,granite)]:
        box(0,y,0,d,h,d,c)
    for j in range(4):
        at(x,9.41,z,yaw+j*pi/2)
        box(0,4.21,3.889,6,4.25,.19,patina)
        for k in range(22):
            a=-2.81+k*.263
            pin(a,4.64,4.02,.096,1.4+.76*sin(k*.62),cast,5,.048)
            rod((a,5.11,4.03),(a+.56,7.55,4.03),.032,cast,5)
    for y,h,r,b,col in [(12,.53,2.65,2.47,marble),(12.5,.55,2.29,2.04,granite),(13,31,2.01,1.58,marble),(43.98,.39,1.79,1.82,granite),(44.36,1.48,1.83,2.62,patina),(45.84,.55,2.62,2.89,patina)]:
        pin(0,y,0,r,h,col,32,b)
    for j in range(24):
        a=tau*j/24
        rod((2.01*cos(a),13,2.01*sin(a)),(1.58*cos(a),44,1.58*sin(a)),.07,'afa087',5)
        rod((1.8*cos(a),44.23,1.8*sin(a)),(2.84*cos(a),45.77,2.84*sin(a)),.23,'53534a',7,.09)
    box(0,46.3,0,5.57,.33,5.57,patina)
    pin(0,46.6,0,1.18,.31,granite)
    for s in [-1,1]:
        rod((.43*s,46.92,.25*s),(.32*s,48.9,0),.25,grey,7,.34)
    pin(0,48.11,0,.86,1.99,grey,9,.54)
    oval(0,50.54,0,.38,.51,.37,grey)
    oval(0,51.07,0,.87,.47,.42,grey)
    rod((-.53,49.94,0),(-1.19,48.57,.21),.24,grey)
    rod((-1.19,48.57,.21),(-1.36,46.97,.25),.076,grey)
    rod((.43,49.94,.16),(.32,49.19,.79),.23,grey)

def fountain(x,y,z):
    at(x,y,z,-.287)
    for r,h,d,c,r2 in [(13.95,-.66,1.15,granite,13.95),(14,.39,.28,marble,14.11),(13.66,.64,.07,water,13.66),(3.92,.71,.45,marble,3.5),(2.54,1.1,1.37,granite,1.08),(1.08,2.45,.55,marble,4.02),(4.02,2.98,.25,marble,4.08),(3.98,3.22,.15,water,3.98),(1.19,3.25,1.42,patina,.49),(.49,4.65,.32,granite,1.86),(1.86,4.96,.29,marble,1.96),(.37,5.23,1.41,spray,.06)]:
        pin(0,h,0,r,d,c,56,r2)
    for j in range(20):
        a=j*tau/20
        for k in range(8):
            def jet(t):
                return 4.1*t*cos(a),5.28+4.8*t-9.26*t*t,4.1*t*sin(a)
            rod(jet(k/8),jet((k+1)/8),.029,spray,5)
        for d in (3.4,6.3):pin(cos(a)*d,.7,sin(a)*d,.106,.58,spray,5,.021)
    for i in [-1,1]:
        oval(i*9.7,1.01,0,1.79,.94,1.06,patina)
        pin(i*9.7,1.32,0,.55,1.29,patina,9,.28)
        oval(i*9.7,2.82,0,.32,.39,.31,patina)

def gallery():
    # National Gallery facade sits against the existing full footprint.
    at(-510.61,13.28,-870.36,-.286)
    box(0,-.53,5,23,4.53,8,granite)
    for j in range(12):
        box(0,j*.243,12-j*.41,21,.3,.9,marble)
    for j in range(8):
        x=(j-3.5)*2.65
        pin(x,3,9,1.01,.82,granite,12)
        pin(x,3.82,9,.76,8.7,marble,16,.62)
        pin(x,12.43,9,.74,.68,pale,10,1)
        box(x,13.11,9,2.12,.34,1.85,pale)
    box(0,13.41,6,22,1.89,9,marble)
    for j in range(29):box((j-14)*.734,14.86,10.61,.34,.31,.4,granite)
    taper(0,15.24,6,23,3.56,9,.05,9,marble)
    for s in (-1,1):rod((0,18.86,10.6),(11.66*s,15.36,10.6),.22,pale)
    for s in (-1,1):
        for j in range(10):
            x=s*(13.42+j*3.58)
            box(x,3.37,1.43,3.62,11.62,1.49,marble)
            box(x,5.9,2.21,1.84,5.38,.41,window)
            box(x,5.76,2.23,2.23,.32,.61,pale)
            box(x,11.32,2.23,2.42,.28,.66,pale)
            box(x,3.3,1.39,3.7,.57,3,granite)
            box(x,14.9,1.39,3.7,.58,3,pale)
            pin(x+s*1.72,3.36,2.36,.48,10.62,pale,10,.43)
    pin(0,15,0,6.44,5.53,marble,24)
    for j in range(16):
        a=j*pi/8
        pin(6.42*cos(a),15.02,6.42*sin(a),.25,5.7,pale)
    for j in range(9):
        a,b=j*pi/18,(j+1)*pi/18
        pin(0,20.54+6*sin(a),0,6.91*cos(a),6*(sin(b)-sin(a)),slate,32,6.91*cos(b))
    pin(0,26,0,.86,1.71,grey)
    pin(0,27.71,0,.88,1.2,slate,10,.11)

def build():
    monument()
    fountain(-514.57,9.79,-795.76)
    fountain(-466.01,9.72,-809.92)
    gallery()
    export('trafalgar')
