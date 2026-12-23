"""Export the Tube overlay from the local extract, using game metres.

Run from the project root after pipeline/extract.py and the street map build.
This reads the existing caches without starting a city rebuild.
"""
import json
from pathlib import Path

import shapely as sh

FEATURES = Path('checks/out/features.ndjson')
ROUTES = Path('checks/out/rail-routes.json')
PLACES = Path('public/map/places.json')
RAIL = Path('public/map/rail.json')

# Choose one through service per distinct in-map alignment, not every
# destination, short working and direction. The order of the OSM relation
# list is not stable. Names below identify the source service explicitly.
# The last column reverses a survey to give a west-to-east map order.
SERVICES = [
    ('Bakerloo', 'Elephant & Castle → Harrow & Wealdstone', True),
    ('Central', 'Epping → West Ruislip', True),
    ('Circle', 'Edgware Road → Hammersmith', False),
    ('District', 'Ealing Broadway → Upminster', False),
    ('District', 'Edgware Road → Wimbledon', False),
    ('Hammersmith & City', 'Hammersmith → Barking', False),
    ('Jubilee', 'Stanmore → Stratford', False),
    ('Metropolitan', 'Aldgate → Amersham', False),
    ('Northern', 'Morden → Bank → Edgware', False),
    ('Northern', 'Morden → Charing Cross → Edgware', False),
    ('Piccadilly', 'Heathrow Terminal 5 → Cockfosters', False),
    ('Victoria', 'Brixton → Walthamstow Central', False),
    ('Waterloo & City', 'Waterloo → Bank', False),
]


def read_tracks(relations):
    way_ids = {ref for r in relations for ref in r['ways']}
    stop_ids = {ref for r in relations for ref in r['stops']}
    ways, stops = {}, {}
    with FEATURES.open(encoding='utf8') as stream:
        for row in stream:
            kind, ref, tags, wkb = json.loads(row)
            if kind == 'line' and ref in way_ids:
                ways[ref] = sh.from_wkb(wkb)
            if kind == 'point' and ref in stop_ids and tags.get('name'):
                stops[ref] = (tags['name'], sh.from_wkb(wkb))
    return ways, stops


def chains(members, ways):
    """Join only touching OSM endpoints. Keep route order across gaps."""
    points = []
    for ref in members:
        section = list(ways[ref].coords) if ref in ways else []
        if points:
            if section:
                ends = section[0], section[-1]
                # The second way reveals the direction of the first.
                if points[-1] not in ends and points[0] in ends:
                    points.reverse()
                if points[-1] == section[-1]:
                    section.reverse()
                if points[-1] == section[0]:
                    points.extend(section[1:])
                    continue
            yield sh.LineString(points)
        points = section
    if points:
        yield sh.LineString(points)


def paths(members, ways, area, reverse=False):
    """Clip to the tilted play polygon. Never join across an off-map run."""
    result = []
    for track in chains(members, ways):
        parts = []
        for part in sh.get_parts(track.intersection(area)):
            if part.length == 0:
                continue
            start = track.project(sh.Point(part.coords[0]))
            end = track.project(sh.Point(part.coords[-1]))
            points = [[round(x, 2), round(z, 2)] for x, z in part.coords]
            if end < start:
                points.reverse()
            parts.append((min(start, end), points))
        result.extend(points for _, points in sorted(parts))
    if reverse:
        return [list(reversed(p)) for p in reversed(result)]
    return result


def station_names(members, stops, markers):
    names = []
    for ref in members:
        if ref not in stops:
            continue
        name, point = stops[ref]
        # Boundary stations can have platforms just outside the polygon.
        # Paddington's other, identically named station is 400 m away,
        # beyond the playable area on the Hammersmith & City tracks.
        if name in markers and markers[name].distance(point) < 250 and name not in names:
            names.append(name)
    return names


def generate():
    city = json.loads(PLACES.read_text(encoding='utf8'))
    area = sh.Polygon(city['bounds'])
    markers = {name: sh.Point(x, z) for x, z, name in city['stations']}
    routes = json.loads(ROUTES.read_text(encoding='utf8'))
    by_name = {r['name']: r for r in routes}
    ways, stops = read_tracks(routes)
    lines = []
    for name, service, reverse in SERVICES:
        route = by_name[f'{name} line: {service}']
        track = paths(route['ways'], ways, area, reverse)
        if not track:
            raise ValueError(f'No track in map for {route["name"]}')
        members = route['stops'][::-1] if reverse else route['stops']
        if name == 'Central':
            # The westbound track crosses the whole map, but its relation
            # omits Bond Street. Its eastbound counterpart has all the stops.
            members = by_name['Central line: West Ruislip → Epping']['stops']
        names = station_names(members, stops, markers)
        lines.append(dict(name=name, color=route['colour'].lower(), stops=names, paths=track))
    served = {stop for line in lines for stop in line['stops']}
    if served != set(markers):
        raise ValueError(f'Unmatched stations: {served.symmetric_difference(markers)}')
    return dict(stations=sorted(city['stations'], key=lambda row: row[2]), lines=lines)


if __name__ == '__main__':
    data = generate()
    RAIL.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
    print(f"{len(data['stations'])} stations, {len(data['lines'])} alignments")
