from extract import TAGS, wanted
from geography import road,graph
from shapely.geometry import LineString


def test_points_and_fields():
    for key, value in [('amenity','cafe'),('highway','traffic_signals'),('highway','crossing'),
                       ('highway','bus_stop'),('shop','bakery'),('barrier','bollard'),('amenity','bench')]:
        assert wanted({key:value}.get)
    assert set('building:colour roof:colour roof:height roof:levels crossing cycleway:left shop lanes:bus'.split()) <= TAGS


def test_tagged_widths_and_navigation_data():
    line=LineString([(0,0),(4,0)])
    street=road({'name':'Jermyn Street','lanes':'1','oneway':'yes','highway':'tertiary','maxspeed':'20 mph'},line)
    assert street[1]==4.9
    dual=road({'lanes':'2','oneway':'yes','highway':'primary'},line)
    assert dual[1]==6.35
    assert road({'width':'7 m','lanes':'2','highway':'primary'},line)[1]==7
    data=graph([street])
    edge=data['edges'][0]
    assert data['names'][edge[5]]=='Jermyn Street'
    assert edge[7:]==[1,20]
