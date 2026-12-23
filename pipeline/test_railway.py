import json
import re
from collections import Counter

import shapely as sh

from railway import PLACES, RAIL, paths, station_names


def read(file):
    return json.loads(file.read_text(encoding='utf8'))


def test_services_and_stop_order():
    data = read(RAIL)
    assert data['stations'] == sorted(read(PLACES)['stations'], key=lambda row: row[2])
    names = [name for _, _, name in data['stations']]
    assert len(names) == len(set(names)) == 30
    assert set(names) == {s for line in data['lines'] for s in line['stops']}
    trunk = ("St. James's Park", 'Westminster', 'Embankment', 'Temple', 'Blackfriars',
             'Mansion House', 'Cannon Street', 'Monument', 'Tower Hill')
    expected = [
        ('Bakerloo', ('Paddington', 'Oxford Circus', 'Piccadilly Circus', 'Charing Cross',
                      'Embankment', 'Waterloo', 'Lambeth North')),
        ('Central', ('Lancaster Gate', 'Marble Arch', 'Bond Street', 'Oxford Circus',
                     'Tottenham Court Road', "St. Paul's", 'Bank')),
        ('Circle', ('Paddington', *trunk, 'Aldgate')),
        ('District', trunk),
        ('District', ('Paddington',)),
        ('Hammersmith & City', ()),
        ('Jubilee', ('Bond Street', 'Green Park', 'Westminster', 'Waterloo', 'Southwark', 'London Bridge')),
        ('Metropolitan', ('Aldgate',)),
        ('Northern', ('Borough', 'London Bridge', 'Bank')),
        ('Northern', ('Waterloo', 'Embankment', 'Charing Cross', 'Leicester Square', 'Tottenham Court Road')),
        ('Piccadilly', ('Knightsbridge', 'Hyde Park Corner', 'Green Park', 'Piccadilly Circus',
                        'Leicester Square', 'Covent Garden')),
        ('Victoria', ('Green Park', 'Oxford Circus')),
        ('Waterloo & City', ('Waterloo', 'Bank')),
    ]
    assert Counter((r['name'], tuple(r['stops'])) for r in data['lines']) == Counter(expected)
    assert len({r['color'] for r in data['lines']}) == 11
    for line in data['lines']:
        assert re.fullmatch(r'#[0-9a-f]{6}', line['color'])


def test_clipped_tracks_reach_markers_in_order():
    data = read(RAIL)
    boundary = sh.Polygon(read(PLACES)['bounds']).buffer(.01)  # centimetre rounding
    markers = {name: sh.Point(x, z) for x, z, name in data['stations']}
    # These platforms are separated from the station marker by a longer
    # walk, or the track leaves the map before it reaches the platform.
    limits = {('Waterloo & City', 'Bank'): 170, ('Central', 'Tottenham Court Road'): 275}
    for line in data['lines']:
        portions = line['paths']
        assert len(portions) == (2 if line['name'] in {'Central', 'Bakerloo', 'Circle'} else 1)
        for path in portions:
            assert len(path) >= 2
            assert all(a != b for a, b in zip(path, path[1:]))
            curve = sh.LineString(path)
            assert curve.is_simple and boundary.covers(curve)
        route = sh.MultiLineString(portions)
        previous = -1
        for stop in line['stops']:
            marker = markers[stop]
            assert route.distance(marker) < limits.get((line['name'], stop), 100)
            position = route.project(marker)
            assert position > previous
            previous = position


def test_shared_track_and_river_crossing():
    network = {}
    for line in read(RAIL)['lines']:
        network.setdefault(line['name'], []).extend(line['paths'])
    geometry = {k: sh.MultiLineString(p) for k, p in network.items()}
    common = geometry['District'].intersection(geometry['Circle'])
    assert 5657 < common.length < 5659
    assert network['Circle'][0] in network['District']
    assert geometry['Hammersmith & City'].intersection(geometry['District']).length > 135
    assert geometry['Metropolitan'].intersection(geometry['Circle']).length > 134
    river = sh.Polygon(read(PLACES)['river'][0])
    assert 260 < geometry['Jubilee'].intersection(river).length < 280
    assert not geometry['Piccadilly'].intersects(river)


def test_reversed_ways_and_gaps_never_create_diagonals_across_town():
    ways = {
        1: sh.LineString([(4, 1), (-1, 1)]),
        2: sh.LineString([(6, 1), (4, 1)]),
        3: sh.LineString([(6, 1), (6, -1), (8, -1), (8, 3)]),
        5: sh.LineString([(2, 7), (3, 8)]),
    }
    area = sh.box(0, 0, 10, 10)
    expected = [[[0, 1], [4, 1], [6, 1], [6, 0]], [[8, 0], [8, 3]], [[2, 7], [3, 8]]]
    assert paths([1, 2, 3, 4, 5], ways, area) == expected
    assert paths([1, 2, 3, 4, 5], ways, area, True) == [p[::-1] for p in expected[::-1]]
    stops = {1: ('Paddington', sh.Point(400, 0)), 2: ('Paddington', sh.Point(10, 0))}
    markers = {'Paddington': sh.Point(0, 0)}
    assert station_names([1], stops, markers) == []
    assert station_names([1, 2], stops, markers) == ['Paddington']
