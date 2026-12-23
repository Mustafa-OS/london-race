"""Surveyed lanterns and spires on small church tower footprints."""
from math import pi,sin,cos
import shapely as sh


def lantern(meshes,p,base,low,h,t):
    shape=t.get('roof:shape')
    if shape not in ('dome','onion','pyramidal','cone') or h<28 or h-low<6 or p.area>91:return False
    cx,cz=p.centroid.coords[0]
    radius=(p.area/pi)**.5
    if radius<.41 or p.length>radius*8.6:return False
    stone,ashlar,lead,slate,shade,gilt=0x0396846e,0x037b7163,0x09292724,0x081f2225,0x090e0d0b,0x0ab07f27
    dome=shape in ('dome','onion')
    crown=base+h
    rise=min(h-low,max(6,radius*(3.56 if dome else 7.4)))
    deck=crown-rise
    def xyz(i,y,r,n=8):
        a=2*pi*i/n
        return cx+cos(a)*r,y,cz+sin(a)*r
    for lod,m in enumerate(meshes):
        def turn(rows,n=8):
            for (t0,r0,_),(t1,r1,col) in zip(rows,rows[1:]):
                for i in range(n):
                    m.quad(xyz(i,deck+t0*rise,r0*radius,n),xyz(i,deck+t1*rise,r1*radius,n),
                           xyz(i+1,deck+t1*rise,r1*radius,n),xyz(i+1,deck+t0*rise,r0*radius,n),col)
        # Close the shaft underneath. The crown retains the measured top
        # elevation even for a spire nested inside a taller roof polygon.
        if deck>base+low:m.polygon(p,deck,stone,base+low-.1,ashlar)
        if dome:
            turn([(0,.97,None),(.06,1.05,ashlar),(.08,1.06,stone),(.09,.88,stone),
                  (.183,.83,lead),(.218,.77,lead),(.239,.85,stone),(.28,.85,ashlar),
                  (.29,.66,ashlar),(.598,.66,shade),(.604,.84,ashlar),(.636,.86,stone),
                  (.66,.91,ashlar),(.678,.92,stone),(.696,.81,lead),(.718,.83,slate),
                  (.812,.74,lead),(.9,.56,lead),(.95,.39,lead),(.98,.36,lead),(1,.28,ashlar),(1,0,stone)])
        else:
            turn([(0,1,None),(.1,1.03,lead),(.15,.82,slate),(.17,.89,lead),(.185,.92,ashlar),
                  (.2,.59,ashlar),(.436,.59,shade),(.455,.8,stone),(.48,.77,lead),
                  (.502,.64,slate),(.64,.482,lead),(.76,.28,lead),(.89,.12,lead),
                  (.9,.164,gilt),(.92,.12,gilt),(.944,.049,gilt),(1,0,gilt)])
        if lod==2:continue
        bottom,top=(.276,.63) if dome else (.186,.452)
        for i in range(8):
            x,_,z=xyz(i,0,radius*(.727 if dome else .641))
            for lo,hi,r,col in [(bottom,top,.093,stone),(bottom,bottom+.037,.131,ashlar),(top-.06,top-.018,.129,stone)]:
                g=sh.Point(x,z).buffer(radius*r,quad_segs=2)
                m.polygon(g,deck+rise*hi,col,deck+rise*lo,col)
            if not lod:
                for k in range(9):
                    y=deck+rise*(bottom+.045+(top-bottom-.118)*k/9)
                    a,b=xyz(i,y,.68*radius if dome else .631*radius),xyz(i+1,y,.68*radius if dome else .631*radius)
                    m.quad(a,(a[0],y+.082,a[2]),(b[0],y+.082,b[2]),b,lead)
    return True
