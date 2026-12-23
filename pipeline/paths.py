"""Supplement the playable road graph with public paths and OSM access rules.

Run after build_tiles.py. Reuse the same projected way coordinates, clipping
polygon and rounding. Only shared survey vertices form junctions. In particular
an elevated crossing must never turn into a junction with the road below it.
"""
from collections import defaultdict
import json
from pathlib import Path
import osmium as o
import shapely as sh
import numpy as np

from coords import bounds, PLAY
from extract import CACHE, SOURCE
from geography import point, lines, WIDTH

MAP = Path('public/map')
WALK, CYCLE, CONTRA, TRACK, STEPS, CAR, BACK = (1, 2, 4, 8, 16, 32, 64)
PATH = {'footway', 'cycleway', 'path', 'pedestrian', 'bridleway', 'steps'}
DENIED = {'no', 'private', 'customers', 'delivery', 'agricultural', 'forestry',
          'permit', 'military', 'emergency', 'use_sidepath', 'dismount'}
YES = {'yes', 'permissive', 'designated', 'official'}


def permissions(tags):
    t = tags.get
    highway = t('highway', '').removesuffix('_link')
    if t('area') == 'yes' or t('indoor') == 'yes' or t('access') == 'private':
        return 0
    if highway in PATH and (t('level', '0') not in ('0', '0.0') or
                            t('tunnel') == 'yes' or t('location') == 'underground'):
        return 0  # No walkable concourse at that level in the game.
    if t('access') in ('no', 'private') and highway in PATH and not (
            t('foot') in YES or t('bicycle') in YES):
        return 0
    access = t('access', '')
    vehicle = t('vehicle', access)
    motor = t('motorcar', t('motor_vehicle', vehicle))
    cycle = t('bicycle', vehicle)
    walk = t('foot', access)
    lanes = [t(k, '') for k in ('cycleway', 'cycleway:both', 'cycleway:left', 'cycleway:right')]
    direction = t('oneway', 'yes' if t('junction') == 'roundabout' else 'no')
    bike_dir = t('oneway:bicycle', 'no' if any(k.startswith('opposite') for k in lanes) else direction)

    def permitted(d, forward, reverse):
        if d == '-1':
            return reverse
        return forward if d in ('1', 'yes', 'true') else forward | reverse

    policy = 0
    if (walk not in DENIED and (highway != 'cycleway' or walk in YES) and
            (highway != 'trunk' or t('sidewalk') not in ('no', 'none'))):
        policy |= WALK
    if highway == 'steps':
        return policy | STEPS if policy else 0
    if highway not in PATH and motor not in DENIED:
        policy |= permitted(direction, CAR, BACK)
    if cycle not in DENIED and (highway not in ('footway', 'pedestrian') or t('bicycle') in YES):
        policy |= permitted(bike_dir, CYCLE, CONTRA)
        if highway == 'cycleway' or t('bicycle') in ('designated', 'official') or any(
                k in ('lane', 'track', 'opposite_lane', 'opposite_track', 'shared_lane') for k in lanes):
            policy |= TRACK
    return policy


def ways():
    area = bounds(PLAY)
    sh.prepare(area)
    geometry = {}
    with CACHE.open(encoding='utf8') as source:
        for row in source:
            if not row.startswith('["line",') or '"highway"' not in row:
                continue
            _, way, tags, wkb = json.loads(row)
            kind = tags['highway'].removesuffix('_link')
            if kind not in WIDTH and kind != 'steps':
                continue
            g = sh.from_wkb(wkb)
            if area.intersects(g):
                geometry[way] = g.intersection(area)
    # The geometry cache drops some vehicle and oneway:bicycle keys.
    # Read those tags directly from the local PBF for just the ways in use.
    pbf = o.FileProcessor(str(SOURCE), o.osm.WAY).with_filter(o.filter.IdFilter(list(geometry)))
    for w in pbf:
        yield w, geometry[w.id]


def restrictions(links):
    by_node = defaultdict(set)
    for refs in links.values():
        for a, b in refs:
            by_node[a].add(b)
            by_node[b].add(a)
    bans = set()
    pbf = o.FileProcessor(str(SOURCE), o.osm.RELATION).with_filter(o.filter.KeyFilter('restriction'))
    for r in pbf:
        tag = r.tags.get
        rule = tag('restriction', '')
        if tag('type') != 'restriction' or not rule.startswith(('no_', 'only_')):
            continue
        parts = {m.role: m for m in r.members}
        if not {'from', 'via', 'to'} <= parts.keys() or parts['via'].type != 'n':
            continue
        source, dest = (links.get(parts[k].ref) for k in ('from', 'to'))
        if not source or not dest:
            continue
        common = set(i for pair in source for i in pair) & set(i for pair in dest for i in pair)
        if len(common) != 1:
            continue  # Ambiguous or via-way manoeuvres require more context.
        via = common.pop()
        def neighbours(pairs):
            return {b if a == via else a for a, b in pairs if via in (a, b)}
        exempt = tag('except', '').split(';')
        mask = (0 if 'bicycle' in exempt else CYCLE) | (0 if 'motorcar' in exempt else CAR)
        targets = neighbours(dest)
        if rule.startswith('only_'):
            targets = by_node[via] - targets
        for a in neighbours(source):
            for b in targets:
                if a != b and mask:
                    bans.add((a, via, b, mask))
    return sorted(bans)


def street_names(roads, road_lines, edge_lines, unlabelled, edges, names):
    """Use the parallel road name for otherwise anonymous sidewalks and lanes."""
    if not unlabelled:
        return
    source = roads['edges']
    indices = np.array([i for i, e in enumerate(source) if e[3] >= 0 and roads['names'][e[5]]])
    streets = sh.STRtree(road_lines[indices])
    dest = np.array(unlabelled)
    mid = sh.line_interpolate_point(edge_lines[dest], .5, normalized=True)
    pi, ri = streets.query_nearest(mid, max_distance=18, all_matches=False)
    pi, ri = dest[pi], indices[ri]
    def bearing(g):
        d = sh.get_coordinates(g).reshape(-1, 2, 2)
        v = d[:, 1]-d[:, 0]
        return v/np.maximum(1e-6, np.linalg.norm(v, axis=1))[:, None]
    parallel = np.abs((bearing(edge_lines[pi])*bearing(road_lines[ri])).sum(axis=1)) > .81
    for i, j in zip(pi[parallel], ri[parallel]):
        if edges[i][2] != source[j][3]:
            continue
        name = roads['names'][source[j][5]]
        edges[i][4] = names.setdefault(name, len(names))


def connected(roads, nodes, edges, access, unlabelled, names):
    """Bank arches and covered passages in OSM can be solid walls here.
    Use the game's full collision rings, including bespoke buildings, then
    remove isolated fragments for each mode before shipping the graph.
    """
    tiles = Path('public/tiles')
    index = json.loads((tiles/'index.json').read_bytes())
    walls = {}
    for key in index['tiles']:
        data = json.loads((tiles/key/'collision.bin').read_bytes())
        for ring in data['walls']:
            if len(ring) >= 3:
                walls[tuple(map(tuple, ring))] = True
    obstacles = sh.STRtree([sh.Polygon(p) for p in walls])
    def linestrings(points, links):
        return sh.linestrings(np.array(points)[np.asarray(links, dtype=int)[:, :2]])
    street = linestrings(roads['nodes'], roads['edges'])
    paths = linestrings(list(nodes), edges)
    street_names(roads, street, paths, unlabelled, edges, names)
    flags = np.array([access.get(i, WALK|CYCLE|CAR if e[4] else WALK|CYCLE|CONTRA|CAR|BACK)
                      for i, e in enumerate(roads['edges'])])
    baseline = flags.copy()
    def near_wall(network, clearance):
        touched, _ = obstacles.query(network, predicate='dwithin', distance=clearance)
        return np.unique(touched)
    # Match Car.step's street clearance and the smaller walking radius.
    flags[near_wall(street, 1.)] &= ~(CAR|BACK)
    flags[near_wall(street, .4)] &= ~(CYCLE|CONTRA|TRACK)
    flags[near_wall(street, .31)] = 0
    for i in near_wall(paths, .4):
        edges[i][3] &= ~(CYCLE|CONTRA|TRACK)
    for i in near_wall(paths, .31):
        edges[i][3] = 0
    # Real ferry pontoons don't coincide exactly with the dynamically
    # placed game jetties. Lead walkers to the bank instead of open water.
    places = json.loads((MAP/'places.json').read_bytes())
    wet = sh.union_all([sh.make_valid(sh.Polygon(p)) for p in places['river']+places['lakes']])
    sh.prepare(wet)
    for i in np.where(sh.intersects(wet, paths))[0]:
        x, z = paths[i].centroid.coords[0]
        if edges[i][2] == 0 and not (-170 < x < 100 and abs(z+11.8) < 18):
            edges[i][3] = 0
    # Negative node IDs distinguish extra path vertices from the original
    # road graph. A path may touch a street only at an actual shared node.
    ids = {tuple(p): i for i, p in enumerate(roads['nodes'])}
    vertices = [ids.get(p, -i-1) for p, i in nodes.items()]
    for mask in (WALK, CYCLE|CONTRA, CAR|BACK):
        links = defaultdict(list)
        def link(a, b):
            links[a].append(b)
            links[b].append(a)
        for i, (a, b, *_) in enumerate(roads['edges']):
            if flags[i] & mask:
                link(a, b)
        for a, b, _, f, _ in edges:
            if f & mask:
                link(vertices[a], vertices[b])
        main = set()
        while links:
            group, todo = set(), [next(iter(links))]
            while todo:
                i = todo.pop()
                if i in group:
                    continue
                group.add(i)
                todo.extend(links.pop(i))
            if len(group) > len(main):
                main = group
        for i, e in enumerate(roads['edges']):
            if e[0] not in main:
                flags[i] &= ~mask
        for e in edges:
            if vertices[e[0]] not in main:
                e[3] &= ~mask
    for e in edges:
        if not e[3] & (CYCLE|CONTRA):
            e[3] &= ~TRACK
    for i in np.where(flags != baseline)[0]:
        access[int(i)] = int(flags[i])
    print('Unreachable by car:', len(np.where(flags & (CAR|BACK) == 0)[0]), '/', len(flags))
    edges[:] = [e for e in edges if e[3] & (WALK|CYCLE|CONTRA)]
    return [(e[0], e[1], f) for e, f in zip(roads['edges'], flags)] + [
        (vertices[a], vertices[b], f) for a, b, _, f, _ in edges]


def approaches(roads, segments, turns):
    """The boundary cuts some one-way pairs in half. An incoming street
    can still be a valid start without being a reachable destination.
    Compute both directions, taking turn bans into account, once offline.
    """
    missing = defaultdict(int)
    for mode in (CAR, CYCLE):
        outgoing, incoming = defaultdict(set), defaultdict(set)
        for a, b, f in segments:
            if f & mode:
                outgoing[a].add(b)
                incoming[b].add(a)
            if f & (mode*2):
                outgoing[b].add(a)
                incoming[a].add(b)
        # The two-way carriageway on Westminster Bridge is in the urban core.
        _, core = min(((x+48)**2+(z+12)**2, i) for i, (x, z) in enumerate(roads['nodes'])
                      if outgoing.get(i) and incoming.get(i))
        blocked = {(a, v, b) for a, v, b, flags in turns if flags & mode}
        def flood(links, reverse):
            reached = set()
            todo = [(core, b) for b in links[core]]
            while todo:
                a, v = todo.pop()
                if (a, v) in reached:
                    continue
                reached.add((a, v))
                for b in links[v]:
                    if ((b, v, a) if reverse else (a, v, b)) not in blocked:
                        todo.append((v, b))
            return reached
        start, finish = flood(incoming, True), flood(outgoing, False)
        for i, (a, b, flags) in enumerate(segments):
            if not (flags & (mode | mode*2)):
                continue
            if (a, b) not in start and (b, a) not in start:
                missing[i] |= mode
            if (a, b) not in finish and (b, a) not in finish:
                missing[i] |= mode*2
    return sorted(missing.items())


def build():
    roads = json.loads((MAP/'roads.json').read_text(encoding='utf8'))
    ids = {tuple(p): i for i, p in enumerate(roads['nodes'])}
    lookup = {(e[0], e[1]): i for i, e in enumerate(roads['edges'])}
    matched = set()
    access = {}
    links = defaultdict(list)
    nodes, names, edges = {}, {}, []
    unlabelled = []
    for way, g in ways():
        tags = dict(way.tags)
        policy = permissions(tags)
        path = tags['highway'] in PATH
        if tags.get('access') == 'private' or path and not policy:
            continue
        kind = int(tags.get('bridge', 'no') != 'no')
        for line in lines(g):
            coords = list(map(point, line.coords))
            for a, b in zip(coords, coords[1:]):
                if a == b:
                    continue
                if path:
                    name = names.setdefault(tags.get('name', ''), len(names))
                    if not tags.get('name') and (tags.get('footway') == 'sidewalk' or
                                                 tags['highway'] == 'cycleway' or kind == 1):
                        unlabelled.append(len(edges))
                    edges.append([nodes.setdefault(a, len(nodes)), nodes.setdefault(b, len(nodes)),
                                  kind, policy, name])
                else:
                    pair = ids.get(a), ids.get(b)
                    i = lookup.get(pair)
                    if i is None:
                        continue
                    matched.add(i)
                    links[way.id].append(pair)
                    standard = WALK | CYCLE | CAR
                    if not roads['edges'][i][4]:
                        standard |= CONTRA | BACK
                    if policy != standard:
                        access[i] = policy
    if len(matched) < len(lookup)*.998:
        raise ValueError('roads.json does not match the cached extract')
    segments = connected(roads, nodes, edges, access, unlabelled, names)
    turns = restrictions(links)
    result = dict(nodes=list(nodes), edges=edges, names=list(names), access=sorted(access.items()),
                  turns=turns, roadCount=len(roads['edges']), approaches=approaches(roads, segments, turns))
    print({k: len(v) if isinstance(v, list) else v for k, v in result.items()})
    (MAP/'paths.json').write_text(json.dumps(result, separators=(',', ':')), encoding='utf8')


if __name__ == '__main__':
    build()
