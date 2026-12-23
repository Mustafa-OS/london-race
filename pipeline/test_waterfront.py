"""Geometry checks for elevated walks and narrow church spires."""
import numpy as np
import shapely as sh
from mesh import Mesh
from paving import walking_profiles
from waterfront import walks
from steeples import lantern


class Survey:
    def grid(self,x,z):return 6.2
    def deck(self,x,z):return 8.9+.01*x


def test_lidar_gaps_cannot_drop_walkway_into_the_top_deck_of_a_bus():
    g=sh.LineString([(0,-15),(0,0),(0,15)])
    main=sh.LineString([(-16,0),(16,0)])
    source=[(main,7.,0,'',0,{'highway':'primary'}),(g,2.,3,'',0,{'highway':'footway'})]
    d,y,points=walking_profiles(source,Survey())[g.wkb]
    assert np.min(y[np.abs(points[:,1])<=7.1])>=11.79
    assert np.max(np.abs(np.diff(y)/np.diff(d)))<.161


def test_ship_landings_and_gangways_share_one_elevation():
    roads=[]
    fitted=walks(roads,Survey())
    assert len(roads)==len(fitted)==4
    for g,width,k,name,one,tags in roads:
        d,y,xy=fitted[g.wkb]
        assert width>1.6 and k==3
        assert np.allclose(xy[-1],g.coords[-1])
        assert abs(y[-1]-dict(tattershall=4.3,wellington=5.25,belfast=7.3)[tags['gangway']])<.001
        assert max(abs(np.diff(y)/np.diff(d)))<.16


def test_lantern_keeps_its_measured_crown_through_detail_levels():
    for shape in ['pyramidal','dome']:
        meshes=[Mesh(0,0) for _ in range(3)]
        assert lantern(meshes,sh.Point(2396,-1023).buffer(2.75,quad_segs=2),6.7,30,46,{'roof:shape':shape})
        for mesh in meshes:
            assert abs(max(y for x,y,z in mesh.v)-52.7)<.001
            assert len(set(mesh.c))>=4
        assert len(meshes[0].v)>len(meshes[1].v)>len(meshes[2].v)
