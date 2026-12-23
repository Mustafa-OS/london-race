import shapely as sh
from architecture import kit,roof_profile,colour,crown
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
