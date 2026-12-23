"""Original unbadged club fleet. Independent axles are fitted in the browser."""
from common import *
tint='162536'
rubber='14161b'
red='!ff1515'
steel='a5acad'
def loft(rows,col):
    pts=[]
    for z,w,lo,hi in rows:
        pts.extend([(w*a,lo+(hi-lo)*b,z) for a,b in [(-.88,0),(.88,0),(.98,.14),(1,.64),(.955,.85),(.83,.98),(.55,1),(-.55,1),(-.83,.98),(-.955,.85),(-1,.64),(-.98,.14)]])
    fs=[tuple(reversed(range(12))),tuple(range(len(pts)-12,len(pts)))]
    for j in range(len(rows)-1):
        for i in range(12):
            a=12*j+i
            b=12*j+(i+1)%12
            fs.append((a,b,b+12,a+12))
    submit(pts,fs,col)
def car(name,w,l,h,col,front,back):
    belt=h*.65
    loft([(-l,.76*w,.23,.65*belt),(-l+.16,.96*w,.2,.85*belt),(-l+.49,w,.2,.92*belt),(-.88,w,.21,belt),(.5,.96*w,.21,belt),(l-.57,w,.21,1.05*belt),(l-.07,.94*w,.23,belt),(l,.79*w,.29,.92*belt)],col)
    loft([(-l+.01,.84*w,.135,.32),(-l+.2,.96*w,.125,.27),(l-.2,.96*w,.13,.29),(l+.005,.76*w,.17,.37)],rubber)
    loft([(front-.67,w*.91,.87*belt,belt+.02),(front,w*.84,belt-.09,h-.09),(back,w*.84,belt-.09,h-.08),(l-.07,w*.855,belt-.08,belt+.07)],tint)
    loft([(front-.07,.7*w,h-.14,h-.085),(front+.24,.787*w,h-.1,h),(back-.27,w*.78,h-.09,h),(back+.1,.7*w,h-.13,h-.06)],col)
    for s in (-1,1):
        for a,b in [((.837*w,belt,front-.66),(.69*w,h-.115,front)),((.847*w,belt,l-.085),(.7*w,h-.1,back))]:
            rod((s*a[0],a[1],a[2]),(s*b[0],b[1],b[2]),.064,col)
        box(s*w*.84,belt,.32,.094,h-belt-.065,.114,rubber)
        rod((s*w*.79,belt-.024,front-.48),(s*w*1.079,belt+.076,front-.32),.027,rubber)
        box(s*1.056*w,belt+.047,front-.36,.213,.115,.18,col)
        box(s*1.056*w,belt+.054,front-.263,.179,.098,.012,steel)
        for z in [.16,1.04]:
            box(s*.977*w,belt*.795,z,.047,.045,.19,steel)
        for z in [-l*.635,l*.635]:
            rod((s*w*.78,.325,z),(s*w*1.001,.325,z),.373,rubber,32)
        for i in range(3):
            box(s*(.52+i*.105)*w,belt*.765,l+.012-i*.002,.082,.152,.064,red)
        box(s*w*.63,.388,l+.012,.28,.048,.018,red)
        box(s*w*.66,.56*belt,-l,.315,.114,.033,lit)
        rod((s*.52,.224,l-.02),(s*.52,.224,l+.058),.081,steel,16)
        rod((s*.52,.224,l+.055),(s*.52,.224,l+.069),.059,rubber,16)
    box(0,.42,-l,.79,.17,.062,rubber)
    box(0,belt*.73,l,.99,.075,.043,black)
    box(0,belt*.765,l+.028,1.12,.031,.032,red)
    box(0,.465,l+.011,.486,.113,.036,'e8a629')
    box(0,h-.073,back+.07,1.42*w,.054,.226,col)
    box(0,h-.071,back+.19,.69,.024,.024,red)
    if name=='taxi':
        box(0,h,front+.34,.54,.164,.163,glow)
        for i in range(9):box((i-4)*.063,.31,-l-.045,.038,.59,.045,steel)
    export(name)
if __name__=='__main__':
    car('hatch',.923,2.04,1.48,'255774',-.42,1.44)
    car('sport',.985,2.22,1.23,'c8461e',-.22,.88)
    car('electric',.996,2.29,1.735,'bec9c4',-.49,1.56)
    car('taxi',.966,2.355,1.865,'20212a',-.55,1.89)
