from common import *
def entrance(x,y,z,a):
    at(x,y,z,a)
    for s in [-1,1]:
        for d in [4,8,12]:
            box(d*s,-.38,0,.73,3.47,.73,'cab291')
            for h in [.11,2.68,3.15]:
                box(d*s,h,0,.92,.16,.92,'efe2bf')
            pin(d*s,3.31,0,.23,.43,gold,12,.02)
        for h in [.17,1.64,1.89]:
            box(8*s,h,0,8,.075,.09,black)
        for j in range(49):
            d=4+j/6
            pin(d*s,-.27,0,.033,2.44,black,5)
            pin(d*s,2.16,0,.07,.21,gold,4,.005)
        for d in [15,21]:
            for t in [-1,1]:
                box(d*s+t*.78,-.21,-1.32,.08,.68,.44,black)
                box(d*s+t*.78,.42,-1.51,.08,.61,.06,black)
            for row in range(4):
                box(d*s,.46,-1.52+row*.14,2,.045,.125,'ad8157')
                box(d*s,.64+row*.121,-1.47,2,.1,.045,'ad8157')
