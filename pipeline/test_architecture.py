import shapely as sh
from architecture import carve,surveyed_setback,kit,roof_profile,colour,crown
from mesh import Mesh
from geography import Ground


def test_source_context_not_osm_id():
    rows=[({'building:material':'stucco'},0),({'building:architecture':'georgian'},1),
          ({'building':'apartments','building:material':'brick'},2),({'building:material':'stone'},3),
          ({'amenity':'pub'},4),({'building:material':'glass'},5),({'start_date':'1962'},6),
          ({'building':'warehouse'},7)]
    for tags,expected in rows:
        assert kit(tags,0,0,440,17,False,'')==expected
    assert kit({},2300,-320,550,23,True,'')==7
    assert kit({},-2000,-320,110,15,False,'')==0
    assert colour(0,0x556677,{'building:colour':'#991122'})!=colour(0,0x556677,{})
    assert colour(9,0xf0f0f0,{'roof:colour':'black'},True)>>24==9


def test_ridge_respects_shape_and_height():
    class Surface:
        def sample(self,x,z,key):return 17-abs(z-5)*.6
    p=sh.box(0,0,22,10)
    profile=roof_profile({},p,17,1,Surface())
    assert profile[0]=='gabled' and abs(profile[1]-3)<.01
    explicit=roof_profile({'roof:height':'4','roof:shape':'gabled'},p,17,1,Surface())
    m=Mesh(0,0)
    assert crown([m],p,1,17,explicit,8)==13
    assert max(y for x,y,z in m.v)==17
    assert min(y for x,y,z in m.v)==13
    assert roof_profile({'roof:shape':'flat'},p,17,1,Surface()) is None

def test_nested_crossings_have_one_outline_and_keep_overhangs():
    a,b=sh.box(0,0,40,10),sh.box(0,0,27,10)
    rows=list(carve([(a,7,0,0,12,{}),(b,8,0,0,16,{}),(b,9,0,18,22,{})]))
    assert len(rows)==3
    x,y,z=rows
    assert x[0].intersection(y[0]).area==0
    assert x[0].union(y[0]).equals(a)
    assert z[0].equals(b)

def test_surveyed_roof_sits_back_from_lower_street_eaves():
    class Lidar:
        def sample(self,x,z,key):return 22 if min(x,z,30-x,20-z)<2 else 27
    m=Mesh(0,0)
    height=surveyed_setback([m],sh.box(0,0,30,20),0,27,3,{},Lidar(),0x08090909)
    assert height==22
    assert all(0<x<30 and 0<z<20 for x,y,z in m.v if y>22)
    assert max(y for x,y,z in m.v)==27


def test_street_kiosk_is_not_an_upper_floor_or_statue():
    from architecture import small_structure
    p=sh.box(0,0,2,2.5)
    assert small_structure({'shop':'ticket'},p,0,3.2)==1
    assert small_structure({'building':'service'},p,0,3.2)==2
    assert small_structure({'building:material':'stone'},p,0,3.2)==3
    assert small_structure({'shop':'ticket'},p,4,7)==0
