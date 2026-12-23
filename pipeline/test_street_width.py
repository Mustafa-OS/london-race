import shapely as sh
from geography import fit_widths
from streetscape import drape,Layout
from mesh import Mesh

def street():
    walls=[(sh.box(0,0,40,11.5),1,0,0,12,{}),(sh.box(0,18.5,40,30),2,0,0,12,{})]
    axis=sh.LineString([(0,15),(40,15)])
    return axis,walls

def test_estimated_width_clears_footways_and_preserves_sources():
    g,walls=street()
    roads=[(g,6.55,0,'Lane',0,{'highway':'unclassified','lanes':'2',**t}) for t in ({},{'width':'6.55'},{'highway':'primary'})]
    a,b,c=fit_widths(roads,walls)
    assert 4.74<=a[1]<5.2 and a[5]['lanes']=='2'
    assert b[1]==c[1]==6.55

def test_compact_dock_uses_narrow_verge_and_avoids_the_lane():
    g,walls=street()
    roads=[(g,3.0,0,'Lane',1,{'highway':'residential'})]
    points=[(sh.Point(15,12.5),{'amenity':'bicycle_rental','name':'Alpha'},1)]
    # A parallel pair fits with 0.4 m clearance, never the full 6-bay rack.
    walls=[(sh.box(0,0,40,11.3),1,0,0,12,{})]
    l=Layout(roads,walls,points,[],sh.box(0,0,40,30),sh.Polygon(),sh.Polygon())
    assert len(l.racks)==1 and l.racks[0][2]=='Alpha'
    assert l.count['dock2']==1 and not l.missing
    assert all(shape.distance(g)>1.5 for k,_,_,shape in l.neighbours(15,12,5) if k=='dock2')

def test_steep_grade_steps_the_wheel_locks():
    m=Mesh(0,0)
    m.quad((0,.26,0),(0,.26,20),(20,1.46,20),(20,1.46,0),0x524940)
    ground=type('G',(),{'grid':lambda self,x,z:x*.06})()
    props=drape([['dock',10,0,10,0,0]],m,ground,{})
    assert len(props)==3 and [p[0] for p in props]==['extension','dock2','extension']
    for k,x,y,z,a,s in props:
        assert k in ('extension','dock2') and abs(y-x*.06-.26)<.001
