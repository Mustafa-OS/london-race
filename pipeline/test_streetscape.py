import math
import shapely as sh
from streetscape import Layout,bounds,drape,DIM
from mesh import Mesh


def test_only_explicit_mph_and_oneway_signs_face_arrivals():
    west=sh.LineString([(25,10),(25,90)])
    east=sh.LineString([(189,10),(189,90)])
    spine=sh.LineString([(25,50),(189,50)])
    t={'highway':'residential','oneway':'yes','maxspeed':'20 mph'}
    roads=[(g,6,0,'Side',0,{'maxspeed':'20'}) for g in (west,east)]+[(spine,6,0,'Lane',1,t)]
    layout=Layout(roads,[],[],[],sh.box(0,0,210,100),sh.Polygon(),sh.Polygon())
    assert layout.count['oneway']==layout.count['noentry']==layout.count['twenty']==1
    for k,x,_,z,a,_ in layout.items[0,0]:
        if k in ('oneway','twenty'):
            assert math.sin(a)<-.99 and z<47
        if k=='noentry':
            assert math.sin(a)>.99 and z>53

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


def test_skip_unsupported_poles_and_keep_real_slopes_over_one_metre_from_grid():
    m=Mesh(0,0)
    m.quad((0,1.35,0),(0,1.35,20),(20,1.55,20),(20,1.55,0),0x524940)
    ground=type('G',(),{'grid':lambda self,x,z:0})()
    places={'lamps':[],'trees':[]}
    rows=[['tree',4,0,11,0,0],['lamp',24,0,9,0,0]]
    drape(rows,m,ground,places)
    assert places=={'lamps':[],'trees':[[4,11,1.39]]}

def test_connected_railings_leave_only_real_gaps():
    line=sh.LineString([(5,10),(30,10),(36,16)])
    roads=[(sh.LineString([(0,5),(50,5)]),6,0,'Lane',0,{'highway':'residential'})]
    world=Layout(roads,[],[],[(line,{'barrier':'railing'},1)],sh.box(0,0,50,40),sh.Polygon(),sh.Polygon())
    m=Mesh(0,0)
    m.quad((0,.26,0),(0,.26,40),(50,1.76,40),(50,1.76,0),0x524940)
    ground=type('G',(),{'grid':lambda self,x,z:x*.03})()
    props=drape([p for p in world.items[0,0] if p[0]=='railing'],m,ground,{})
    assert len(props)==14
    assert abs(sum(p[5] for p in props)-line.length)<.01
    for a,b in zip(props,props[1:]):
        assert abs((a[2]+.5*a[6])-(b[2]-.5*b[6]))<.002

def test_furniture_near_facades_survives_without_displacing_existing_sites():
    road=sh.LineString([(0,25),(130,25)])
    roads=[(road,6,0,'',0,{'highway':'residential'})]
    wall=sh.box(5,41,125,55)
    lots=[(wall,1,0,0,15,{})]
    points=[(sh.Point(35,40.88),{'natural':'tree'},2),
            (sh.Point(35,40.88),{'natural':'tree'},3),
            (sh.Point(64,40.88),{'amenity':'bench'},4),
            (sh.Point(80,40.88),{'highway':'street_lamp'},5),
            (sh.Point(112,40.88),{'amenity':'waste_basket'},6)]
    water=sh.box(108,33,124,41)
    world=Layout(roads,lots,points,[],sh.box(0,0,125,60),water,sh.Polygon())
    assert world.count=={'tree':1,'lamp':1,'bench':1}
    for k,x,_,z,a,_ in world.items[0,0]:
        p=points[{'tree':0,'bench':2,'lamp':3}[k]][0]
        shape=bounds(x,z,a,*DIM[k])
        assert 0<p.distance(sh.Point(x,z))<2.29
        assert shape.distance(wall)>=(1.24 if k=='tree' else .34)
        assert not shape.intersects(water)
        assert shape.distance(road)>3
