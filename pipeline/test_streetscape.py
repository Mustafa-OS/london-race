import math
import shapely as sh
from streetscape import Layout,bounds,drape,DIM
from mesh import Mesh


def test_recorded_props_face_the_road_and_do_not_obstruct_it():
    lane=sh.LineString([(0,30),(100,30)])
    roads=[(lane,6,0,'Road',0,{'highway':'residential'})]
    points=[(sh.Point(30,30),{'highway':'traffic_signals'},1),
            (sh.Point(45,30),{'highway':'bus_stop'},2),
            (sh.Point(70,35),{'amenity':'post_box'},3),
            (sh.Point(88,30),{'natural':'tree'},4)]
    layout=Layout(roads,[],points,[],sh.box(0,0,100,100),sh.Polygon(),sh.Polygon())
    assert layout.count['signal']==2 and layout.count['tree']==1
    assert layout.count['shelter']==1 and layout.count['stop']==1
    assert layout.count['postbox']==1
    for k,x,y,z,a,s in layout.items[0,0]:
        if k not in ('signal','stop','tree','shelter','postbox'):continue
        assert bounds(x,z,a,*DIM[k]).distance(lane)>=3
        if k=='postbox':assert math.cos(a)<-.99


def test_poles_stand_on_the_actual_sloping_pavement():
    m=Mesh(0,0)
    m.quad((0,.26,0),(0,.26,20),(20,.86,20),(20,.86,0),0x524940)
    ground=type('G',(),{'grid':lambda self,x,z:x*.03})()
    places={'lamps':[],'trees':[]}
    rows=[['lamp',12,0,16,0,0],['signal',4,0,5,0,0]]
    props=drape(rows,m,ground,places)
    assert places['lamps']==[[12,16,'',.62]]
    assert props==[['signal',4,.38,5,0,0]]
