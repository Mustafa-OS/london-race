"""Street meshes are tested before tiles, materials or the browser are involved."""
import math

import numpy as np
import shapely as sh

from mesh import Mesh
from paving import pave, WHITE, YELLOW, RED, BUS, CYCLE, KERB, PATCH
from paving import bridge_height


def street(coords, width=7, kind=0, **tags):
    tags.setdefault('highway', 'tertiary')
    return sh.LineString(coords), width, kind, 'Test St', tags.get('oneway') == 'yes', tags


def bake(roads, points=(), x=0):
    tiles = Mesh(x, 0), Mesh(x, 0)
    ground = type('Ground', (), {'deck': lambda self, x, z: 12.})()
    footprint = pave(*tiles, sh.box(x, 0, x+250, 250), roads, points,
                     lambda x, z: (x+z)*.01, ground, sh.Polygon(), sh.Polygon())
    return tiles, footprint


def faces(mesh, color=None):
    v = np.array(mesh.v) + (mesh.x, 0, mesh.z)
    tri = np.array(mesh.i).reshape(-1, 3)
    if color is not None:
        rgb = ((color >> 16) & 255, (color >> 8) & 255, color & 255)
        tri = tri[np.all((np.array(mesh.c)[tri[:, 0], :3] & 255) == rgb, axis=1)]
    return v[tri]


def plan(mesh, color=None):
    triangles = faces(mesh, color)
    g = sh.polygons(triangles[:, :, [0, 2]])
    return sh.union_all(g[sh.area(g) > 1e-8])


def test_crossroads_no_seams_or_stacked_surfaces():
    # One way is split at a change in width. A footway crosses all three arms.
    roads = [street([(-20, 120), (84, 120)]), street([(84, 120), (260, 120)], 8),
             street([(84, -20), (84, 120), (84, 260)]),
             street([(50, 80), (100, 160)], 2, 2, highway='footway')]
    meshes, footprint = bake(roads)
    for mesh in meshes:
        t = faces(mesh)
        assert np.isfinite(t).all()
        assert np.min(t[:, :, [0, 2]]) >= 0
        assert np.max(t[:, :, [0, 2]]) <= 250
        area = sh.area(sh.polygons(t[:, :, [0, 2]])).sum()
        assert abs(area - footprint.area) < .1
        assert plan(mesh).symmetric_difference(footprint).area < .1
        assert footprint.covers(sh.box(81, 115, 87, 125))
        # No vertical kerb cutting across the mouth of the road.
        interior = t[np.all(np.abs(t[:, :, 0]-84) < 3, axis=1)]
        assert np.allclose(interior[:, :, 1], interior[:, :, [0, 2]].sum(axis=2)*.01+.12)
    near, mid = meshes
    assert len(near.i) > len(mid.i)
    assert len(faces(near, KERB))
    assert len(faces(near, YELLOW))
    assert len(faces(near, PATCH))


def test_lane_paint_obeys_direction_and_crossing_control():
    roads = [street([(-5, 100), (100, 100), (265, 100)], 10, lanes='3',
                    highway='trunk', oneway='yes',
                    **{'busway:left':'lane', 'cycleway:right':'lane'})]
    p = [(sh.Point(100, 100), {'highway':'crossing', 'crossing':'zebra'}, 1),
         (sh.Point(88, 100), {'highway':'traffic_signals'}, 2)]
    (mesh, _), _ = bake(roads, p)
    assert plan(mesh, BUS).centroid.y < 100
    assert plan(mesh, CYCLE).centroid.y > 100
    assert plan(mesh, RED).area > 20
    white = plan(mesh, WHITE)
    assert white.intersection(sh.box(98, 95, 102, 105)).area > 9
    assert white.intersection(sh.box(87.7, 95, 88.3, 105)).area > 1.5


def test_tile_seam_heights_and_widths():
    roads = [street([(110, 68), (270, 100), (400, 118)], 7.4)]
    (a, _), _ = bake(roads)
    (b, _), _ = bake(roads, x=250)
    def edge(m):
        return {(round(z, 3), round(h, 4)) for x, h, z in m.v if x+m.x == 250}
    assert len(edge(a)) > 6
    assert edge(a) == edge(b)


def test_bridge_tunnel_path_only():
    roads = [street([(0, 90), (250, 90)], 9, 1),
             street([(60, 0), (60, 250)], 8, -1),
             street([(0, 40), (250, 40)], 2, 2, highway='path')]
    (near, mid), g = bake(roads)
    assert not g.intersects(sh.Point(60, 90))
    assert g.covers(sh.Point(60, 40))
    for m in near, mid:
        assert any(math.isclose(y, 12.) for _, y, _ in m.v)
        assert any(math.isclose(y, .01*(x+z)+.12-5.) for x, y, z in m.v)
        assert any(math.isclose(y, .01*(x+z)+.075) for x, y, z in m.v)


def test_bridge_profile_preserves_landings_and_corrects_dsm_outliers():
    class Scan:
        def deck(self, x, z):
            if 248 < x < 252:
                return 21.
            if z > 105 and 218 < x < 282:
                return 4.   # returns in the water beyond the parapet
            return 11+.02*(x-250)
    roads = [street([(180,100),(320,100)], 9, 1),
             street([(180,106),(320,106)], 2, 3, highway='footway')]
    scan = Scan()
    left = bridge_height(roads+[street([(180,85),(205,85)], 7, 1)], scan)
    right = bridge_height(list(reversed(roads)), scan)
    for x in range(180,321):
        for z in (100,106):
            assert math.isclose(left(x,z), 11+.02*(x-250))
            assert left(x,z) == right(x,z)
    edges = []
    for x in (0,250):
        near,mid = Mesh(x,0),Mesh(x,0)
        pave(near,mid,sh.box(x,0,x+250,250),roads,[],lambda x,z: 1.,
             scan,sh.Polygon(),sh.Polygon())
        edge = {(z,y) for u,y,z in near.v if u+x == 250 and y > 10.9}
        assert len(edge) >= 5
        assert all(math.isclose(left(250,z), y) for z,y in edge)
        edges.append(edge)
    assert edges[0] == edges[1]


def test_dressed_spans_exclude_osm_deck_and_tower_side_walks():
    ground = type('Ground', (), {'deck': lambda self,x,z: 12.})()
    for x,z,road in [(3000,-750,street([(3149,-589),(3142,-578),(3148,-572)],2,3,highway='footway')),
                     (-250,-250,street([(-160,-12),(-10,-12)],10,1)),
                     (1500,-1250,street([(1554,-1120),(1554,-1030)],3,3,highway='footway'))]:
        near,mid = Mesh(x,z),Mesh(x,z)
        pave(near,mid,sh.box(x,z,x+250,z+250),[road],[],lambda x,z: 3.,
             ground,sh.Polygon(),sh.Polygon())
        assert not near.i and not mid.i


def test_path_bridges_preserve_shared_nodes_and_keep_roof_returns_off_the_deck():
    from paving import walking_profiles
    class Scan:
        def deck(self,x,z):
            return 16.7 if x==12 else 4.2+.01*x
    roads=[street([(0,1),(6,1),(12,1)],2,3),
           street([(12,1),(15,1),(20,1),(26,1)],2,3)]
    a=walking_profiles(roads,Scan())
    b=walking_profiles(roads[::-1],Scan())
    for key,(dist,y,samples) in a.items():
        assert list(y)==list(b[key][1])
        for i in range(1,len(y)):
            assert abs(y[i]-y[i-1]) < .17*(dist[i]-dist[i-1])
    assert a[roads[0][0].wkb][1][-1]==a[roads[1][0].wkb][1][0]
    blue=bridge_height([street([(-978.75,-172.73),(-963.07,-129.97)],2,3)],Scan())
    assert 2.18<blue(-978.75,-172.73)<2.28
    assert 3.5<blue(-970.91,-151.35)<3.58
    assert 2.7<blue(-963.07,-129.97)<2.84
    porch=bridge_height([street([(-321,84.74),(-310,138.13)],2,3)],Scan())
    assert math.isclose(porch(-310,138.13),3.52)
    assert math.isclose(porch(-321,84.74),5.)


def test_short_girder_has_no_dips_between_carriageways():
    from paving import walking_profiles
    class Scan:
        def deck(self,x,z):return 11.25 if x<8 else 10.1
        def grid(self,x,z):return 6.78 if x<9 else 5.71
    roads=[street([(0,0),(7,0),(14,0),(21,0),(28,0)],2,3),
           street([(7,-9),(7,9)],7,highway='primary'),
           street([(21,-9),(21,9)],7,highway='primary')]
    d,y,_=walking_profiles(roads,Scan())[roads[0][0].wkb]
    assert y[1]>=6.78+5.6 and y[3]>=5.71+5.6
    assert np.allclose(y,np.interp(d,[0,28],[y[0],y[-1]]))

def test_short_mews_keeps_yellow_restrictions_but_only_explicit_centre_paint():
    def markings(**extra):
        road=street([(80,95),(139,95)],6.2,lanes='2',highway='unclassified',**extra)
        (mesh,_),_=bake([road])
        assert plan(mesh,YELLOW).area>6
        return plan(mesh,WHITE).area
    assert markings()==0
    assert markings(lane_markings='yes')>1
