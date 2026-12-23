"""Bake London streets as a continuous pavement, including the paint.

Everything starts in plan. We node all boundaries, including material changes
and the terrain grid, before giving them height. Adjacent patches thus share
the same edge even on a hill. No decal planes or depth bias are needed.
"""
from collections import defaultdict
import math

import numpy as np
import shapely as sh

from heights import metres
from mesh import polys
import crossings


ASPHALT, PATCH = 0x1c1c21, 0x0c1c1c21
PAVING, FLAGS = 0x524940, 0x716454
KERB, RISER = 0x0f807465, 0x0f464140
BUS, CYCLE = 0x1d571914, 0x1e0d3953
WHITE, YELLOW, RED = 0x1fbab5a8, 0x1fc59427, 0x1f901d18
IRON, GRATE = 0x0a1a191a, 0x18060406
TACTILE, TABLE = 0x0f8e5338, 0x0d39383a
EMPTY = sh.Polygon()


def _merge(parts):
    if not parts:
        return EMPTY
    return sh.union_all(parts)


def _clean(g):
    """Remove sub-millimetre slivers from buffer joins before overlay."""
    if g.is_empty:
        return EMPTY
    if g.geom_type not in ('Polygon', 'MultiPolygon'):
        g = _merge(list(polys(g)))
    return sh.set_precision(sh.set_precision(g, .001), 0.)


def _corners(g):
    """Round street corners locally, keeping narrow central reservations.

    A global close/open buffer would swallow refuges on dual carriageways.
    Use a quadratic tangent arc at each re-entrant corner instead.
    """
    def fillet(ring):
        c = list(ring.coords)[:-1]
        out = []
        for (x, z), (a, b), (u, v) in zip(c[-1:]+c[:-1], c, c[1:]+c[:1]):
            x, z, u, v = x-a, z-b, u-a, v-b
            p, q = math.hypot(x, z), math.hypot(u, v)
            if min(p, q) < .42 or x*v-z*u < .34*p*q:
                out.append((a, b))
                continue
            length = min(2.85, .48*p, .48*q)
            for s in range(5 if length > 1 else 3):
                t = s / (4 if length > 1 else 2)
                f, h = length*(1-t)**2/p, length*t*t/q
                out.append((a+x*f+u*h, b+z*f+v*h))
        return out
    rounded = []
    for p in polys(g):
        q = sh.Polygon(fillet(p.exterior), [fillet(r) for r in p.interiors])
        rounded.append(q if q.is_valid else q.buffer(0))
    return _clean(_merge(rounded))


class Frame:
    """Coordinates in metres along a road and to the driver's right."""
    def __init__(self, pos, dx, dz):
        self.x, self.z = pos
        d = math.hypot(dx, dz)
        self.dx, self.dz = (dx/d, dz/d) if d else (1., 0.)

    def at(self, s, r):
        return self.x+s*self.dx-r*self.dz, self.z+s*self.dz+r*self.dx

    def move(self, s, r, sign=1):
        return Frame(self.at(s, r), self.dx*sign, self.dz*sign)

    def poly(self, shape):
        return sh.Polygon([self.at(s, r) for s, r in shape])

    def box(self, s, r, length, width):
        a, b = length*.5, width*.5
        return self.poly([(s-a,r-b), (s+a,r-b), (s+a,r+b), (s-a,r+b)])


def _frame(g, s):
    x, z = g.interpolate(max(0, s-.65)).coords[0]
    u, v = g.interpolate(s+.65).coords[0]
    return Frame(g.interpolate(s).coords[0], u-x, v-z)


def _stroke(g, width):
    return g.buffer(width/2, quad_segs=2, cap_style='flat', join_style='mitre')


def _strip(g, left, right):
    # Positive Shapely offsets are right of travel in our east/south axes.
    return _stroke(sh.offset_curve(g, (left+right)*.5, quad_segs=2), right-left)


def _dashes(line, width, period=6., length=2.1, setback=0.):
    # Avoid stuttering on ways with many nodes. Distances run the whole way.
    for g in sh.get_parts(line):
        if g.geom_type != 'LineString' or g.length < .5:
            continue
        n = max(1, round(g.length/period))
        step = g.length/n
        midpoints = (np.arange(n)+.5)*step
        if setback:
            midpoints=midpoints[(midpoints>setback)&(midpoints<g.length-setback)]
            if not len(midpoints):continue
        d = min(length/2, step*.38)
        a = sh.get_coordinates(sh.line_interpolate_point(g, midpoints-d))
        b = sh.get_coordinates(sh.line_interpolate_point(g, midpoints+d))
        for (x, z), (u, v) in zip(a.tolist(), b.tolist()):
            yield Frame(((x+u)/2, (z+v)/2), u-x, v-z).box(0, 0, 2*d, width)


def _arrow(frame, turn):
    side = -1 if 'left' in turn else 1 if 'right' in turn else 0
    if not side:
        return frame.poly([(-1.9,-.12), (.62,-.12), (.52,-.46), (1.92,0),
                           (.52,.46), (.62,.12), (-1.9,.12)])
    return frame.poly([(s, side*r) for s, r in
                       [(-1.8,-.11), (.38,-.11), (.72,.06), (.84,.35), (.84,.43),
                        (1.28,.41), (.73,1.), (.19,.41), (.61,.43), (.6,.31),
                        (.43,.12), (-1.8,.12)]])


# Stretched carriageway lettering, with counters cut out of B, A, O and P.
_LETTERS = {
    'B': ('01350', '78'),
    'U': ('0531',),
    'S': ('107835',),
    'L': ('053',),
    'A': ('593', '78'),
    'N': ('5031',),
    'E': ('10543', '78'),
    'T': ('01', '94'),
    'O': ('01350',),
    'P': ('50187',)
}


def _word(frame, word, width=1.86, height=1.67):
    # Two rows of three to four letters. Narrow enough for standard bus lanes.
    pitch = width/len(word)
    def glyph(i, letter):
        r = (i+.5-len(word)/2)*pitch
        a, b = pitch*.32, height*.46
        points = [(b,-a), (b,a), (-b*.68,a), (-b,a), (-b,0), (-b,-a),
                  (b*.67,-a), (0,-a), (0,a), (b,0)]
        for stroke in _LETTERS[letter]:
            yield sh.LineString([frame.at(points[int(j)][0], r+points[int(j)][1])
                                 for j in stroke])
    return _stroke(sh.MultiLineString([g for i, c in enumerate(word) for g in glyph(i,c)]), .096)


def _cycle(frame):
    # Bicycle stencil, viewed along the lane. Both wheels are open rings.
    shape = [(0,-.43), (.32,-.18), (.32,.19), (0,-.06), (0,-.43)]
    strokes = [shape, [(.32,.19), (0,.43)], [(0,-.06), (.42,-.2)],
               [(.42,-.28), (.42,-.11)], [(.31,.19), (.47,.1), (.47,.26)]]
    for r in (-.43,.43):
        strokes.append([(.29*math.sin(t), r+.195*math.cos(t)) for t in np.linspace(0,2*math.pi,11)])
    return _stroke(sh.MultiLineString([[frame.at(s,r*.62) for s,r in line] for line in strokes]), .061)


def _drain(paint, frame):
    paint[IRON].append(frame.box(0, 0, .58, .39))
    for j in (-1.5,-.5,.5,1.5):
        paint[GRATE].append(frame.box(.12*j, 0, .071, .288))


def _repair(paint, frame, seed):
    length = 1.34 + (seed % 13)*.13
    paint[PATCH].append(frame.poly([(-length,-.51), (length,-.49), (length,.57),
                                   (.21,.57), (.18,.72), (-length+.16,.72)]))
    if seed % 2:
        paint[IRON].append(frame.box(0, 0, .74, .56))
        paint[GRATE].append(frame.box(0, 0, .68, .028))


def _side(tags, base, side, one):
    value = tags.get(base, '')
    if one and side > 0 and not value.startswith('opposite'):
        value = ''
    if side < 0 and value.startswith('opposite'):
        value = ''
    key = base + (':left' if side < 0 else ':right')
    return tags.get(key, tags.get(base+':both', value))


def _lanes(paint, line, width, tags, one, protected):
    half = width/2
    count = int(metres(tags.get('lanes')) or (metres(tags.get('lanes:forward'))+
                                             metres(tags.get('lanes:backward'))))
    # A wide unmarked mews or short cul-de-sac is still a single
    # shared way. Keep the measured lane count when one is available.
    local=tags.get('highway') in ('residential','unclassified','living_street')
    count = min(8, count or (1 if one or width < 5.75 or local and (width<7.3 or line.length<48) else 2))
    edges = [-half, half]
    buses = set()
    for side in (-1, 1):
        cycle = _side(tags, 'cycleway', side, one)
        bus = _side(tags, 'busway', side, one)
        bus_lanes = tags.get('bus:lanes', '').split('|')
        if (bus in ('lane', 'opposite_lane') or cycle == 'share_busway'
                or bus_lanes[0 if side < 0 else -1] == 'designated'
                or side < 0 and metres(tags.get('lanes:bus'))):
            buses.add(0 if side < 0 else count-1)
        elif cycle in ('lane', 'opposite_lane', 'track') and width >= 4.1:
            w = min(1.55, width*.31)
            r = side*(half-w)
            paint[CYCLE].append(_strip(line, *sorted((side*half, r))))
            paint[WHITE].append(_strip(line, r-.057, r+.057))
            for s in np.arange(min(12., line.length*.5), line.length-.75, 38.):
                symbol = _cycle(_frame(line, s).move(0, r+(w-.43)*.5*side, -side))
                if not protected.intersects(symbol):
                    paint[WHITE].append(symbol)
            edges[0 if side < 0 else 1] = r
    pitch = (edges[1]-edges[0])/count
    for i in range(1, count):
        r = edges[0]+i*pitch
        if i-1 in buses or i in buses:
            paint[WHITE].append(_strip(line, r-.1, r+.1))
        elif not (local and not one and count==2 and width<6.65 and line.length<74
                  and not tags.get('turn:lanes') and tags.get('lane_markings')!='yes'):
            # Two-way access does not establish a painted centre line in
            # a short mews. Keep the mapped lane count in the routing graph.
            paint[WHITE].extend(_dashes(sh.offset_curve(line, r, quad_segs=2), .117, setback=7.5 if local else 0.))
    turns = tags.get('turn:lanes', '').split('|')
    arrow = None
    if line.length > 14 and (one and line.length>39 or tags.get('turn:lanes')):
        s = line.length-min(19., line.length*.48)
        for along in (s,s-8,s+8,s-16):
            if 4 < along < line.length-4:
                frame = _frame(line, along)
                if not protected.intersects(frame.box(0,0,6.,width)):
                    arrow = frame
                    break
    for i in range(count):
        r = edges[0]+(i+.5)*pitch
        if i in buses:
            paint[BUS].append(_strip(line, r-pitch/2, r+pitch/2))
            for s in np.arange(min(17., line.length*.5), line.length-3., 62.):
                f = _frame(line, s).move(0, r, 1 if one or r < 0 else -1)
                if protected.intersects(f.box(0,0,5.5,pitch)):
                    continue
                paint[WHITE].append(_word(f.move(-1.37,0), 'BUS'))
                paint[WHITE].append(_word(f.move(1.37,0), 'LANE'))
        elif arrow and pitch > 2. and (one or len(turns) == count and turns[i]):
            f = arrow.move(0, r, 1 if one or r < 0 else -1)
            paint[WHITE].append(_arrow(f, turns[i] if len(turns) == count else ''))
    for s in np.arange(min(18., line.length*.55), line.length-3., 54.):
        f = _frame(line, s)
        seed = int(f.x*10+f.z*9)
        side = 1 if seed % 2 else -1
        _repair(paint, f.move(0, side*width*.17), seed)
    for s in np.arange(12., line.length-1., 33.):
        f = _frame(line, s)
        _drain(paint, f.move(0, (half-.25)*(1 if s%66 < 33 else -1)))


def _stop(paint, frame, width, one, direction, give_way=False):
    span = width-.32 if one else width*.5-.16
    r = 0 if one else (width*.25 if direction == 'backward' else -width*.25)
    if give_way:
        for s in (-.185, .185):
            line = sh.LineString([frame.at(s,r-span/2), frame.at(s,r+span/2)])
            paint[WHITE].extend(_dashes(line, .18, .61, .32))
        f = frame.move(0, r, -1 if direction == 'backward' else 1)
        if span > 1.65:
            p = [f.at(s,x) for s,x in [(-1.45,-.66), (-1.45,.66), (-3.35,0), (-1.45,-.66)]]
            paint[WHITE].append(_stroke(sh.LineString(p), .124))
    else:
        paint[WHITE].append(frame.box(0, r, .273, span))


def _bus_stop(paint, frame):
    paint[YELLOW].append(frame.box(0, -1.31, 19.6, .224))
    paint[YELLOW].extend(_dashes(sh.LineString([frame.at(-9.8,1.31), frame.at(9.8,1.31)]),
                                 .102, 1.04, .54))
    for sign in (-1, 1):
        paint[YELLOW].append(frame.box(9.8*sign, 0, .105, 2.72))
    paint[YELLOW].append(_word(frame.move(-1.4,0), 'BUS', 1.79, 1.89))
    paint[YELLOW].append(_word(frame.move(1.4,0), 'STOP', 1.86, 1.89))


def _crossing(paint, f, width, tags, ramps, islands, gaps):
    kind = tags.get('crossing')
    marking = tags.get('crossing:markings', '')
    if kind == 'no':
        return
    ramps.append(f.box(0, 0, 3.32, width+1.58))
    if tags.get('crossing:island') == 'yes' and width >= 6.6:
        # Two raised noses leave a flush gap along the pedestrian route.
        for side in (-1, 1):
            line = sh.LineString([f.at(2.2*side,0), f.at(3.72*side,0)])
            islands.append(line.buffer(min(.78,(width-5.45)*.48), quad_segs=4))
    if kind == 'unmarked' or marking == 'no':
        return
    if 'surface' in marking:
        paint[TABLE].append(f.box(0,0,4.,width+.35))
        for side in (-1, 1):
            for r in (-.235,.235):
                paint[WHITE].append(f.move(0,r*width,side).poly(
                    [(-2.28,-.41), (-2.28,.41), (-3.28,-.41)]))
    if kind == 'zebra' or 'zebra' in marking:
        n = max(2, round(width))
        for i in range(n):
            paint[WHITE].append(f.box(0, width*((i+.5)/n-.5), 3.27, width/(2*n)))
        gaps.append(f.box(0, 0, 25.4, width+.3))
        for side in (-1,1):
            for advance in (-1,1):
                zig = [f.at((2.25+1.9*i)*advance, side*(width/2-.35-.42*(i%2)))
                       for i in range(6)]
                paint[WHITE].append(_stroke(sh.LineString(zig), .109))
    elif kind == 'traffic_signals' or 'dots' in marking or marking in ('yes','dashes','lines'):
        n = max(3, round(width/.79))
        for side in (-1,1):
            for i in range(n):
                paint[WHITE].append(f.box(1.6*side, width*((i+.5)/n-.5), .157, .16))
        gaps.append(f.box(0,0,3.7,width+.22))


def _controls(rows, points):
    paint = defaultdict(list)
    ramps, islands, gaps, clear = [], [], [], []
    if not rows:
        return paint, EMPTY, EMPTY, EMPTY, EMPTY
    roads = sh.STRtree([r[0] for r in rows])
    seen = set()
    for p, tags, _ in points:
        what = tags.get('highway')
        if what not in ('crossing','traffic_signals','stop','give_way','bus_stop'):
            continue
        g, width, _, _, one, t = rows[roads.nearest(p)]
        stop = what == 'bus_stop'
        if p.distance(g) > (width/2+5 if stop else .83):
            continue
        f = _frame(g, g.project(p))
        key = what, round(f.x), round(f.z)
        if key in seen:
            continue
        seen.add(key)
        if stop:
            side = 1 if f.dz*(p.x-f.x)-f.dx*(p.y-f.z) >= 0 else -1
            bay = f.move(0, -side*(width/2-1.59), side)
            _bus_stop(paint, bay)
            gaps.append(bay.box(0,0,20.,3.5))
            clear.append(bay.box(0,0,20.,2.74))
        elif what == 'crossing':
            _crossing(paint, f, width, tags, ramps, islands, gaps)
            if tags.get('crossing') not in ('no','unmarked'):
                clear.append(f.box(0,0,4.1,width+.24))
        else:
            direction = tags.get('traffic_signals:direction', 'forward')
            if one and direction == 'backward' and 'lane' in t.get('cycleway:right',''):
                f, width = f.move(0, width/2-.76), 1.52
            _stop(paint, f, width, one, direction, what == 'give_way')
    return paint, _merge(ramps), _merge(islands), _merge(gaps), _merge(clear)


def _junctions(rows):
    # OSM includes interior nodes where a minor way joins a through road.
    nodes = defaultdict(list)
    for g, width, *_ in rows:
        coords = list(g.coords)
        for i, p in enumerate(coords):
            nodes[p].extend([width] * (1 if i in (0,len(coords)-1) else 2))
    return _merge([sh.Point(p).buffer(max(widths)/2+.86, quad_segs=4)
                   for p,widths in nodes.items() if len(widths) >= 3])


def _stone_streets(rows):
    """Continue the setts across a junction to form a crossing table.

    For instance Babmaes Street meets Jermyn Street at Eagle Place: the
    setts run from the side road up to the opposite pedestrian entrance.
    """
    stone, arrows = [], []
    for g, width, _, _, _, tags in rows:
        if tags.get('surface') not in ('paving_stones','sett','cobblestone','unhewn_cobblestone'):
            continue
        stone.append(g.buffer(width/2, quad_segs=3))
        for p in sh.get_parts(g.boundary):
            for main, span, _, _, one, t in rows:
                if main is g or main.distance(p) > .1 or t.get('surface') != 'asphalt':
                    continue
                if t.get('highway') not in ('residential','unclassified','tertiary','living_street'):
                    continue
                s = main.project(p)
                if min(s,main.length-s) < width/2+2.:
                    continue
                f = _frame(main, s)
                stone.append(f.box(0,0,width+.3,span+.62))
                for sign in ((1,) if one else (1,-1)):
                    start = f.move(-sign*(width/2+.28),0,sign)
                    for r in ((-.23,.23) if one else (-.23,)):
                        arrows.append(start.move(0,r*span).poly([(-.92,-.41),(-.92,.41),(0,.41)]))
    return _merge(stone), arrows


def _paint(rows, points, road, box):
    signs, ramps, islands, gaps, clear = _controls(rows, points)
    stone, arrows = _stone_streets(rows)
    signs[WHITE].extend(arrows)
    junction = _junctions(rows)
    open_lane = junction.union(clear).union(stone)
    protected = open_lane.union(_merge(signs[WHITE]))
    sh.prepare(protected)
    lane = defaultdict(list)
    red, restricted = [], []
    for line, width, _, _, one, tags in rows:
        kind = tags.get('highway', '')
        if kind in ('service','track','living_street'):
            continue
        if not line.intersects(box.buffer(width/2+3)):
            continue
        _lanes(lane, line, width, tags, one, protected)
        # Red routes are specific to London's trunk and arterial network.
        red_route = kind.startswith('trunk') or tags.get('ref') in (
            'A3','A4','A201','A202','A203','A302','A3211','A501')
        zone = line.buffer(width/2+1.45, quad_segs=3)
        restricted.append(zone)
        if red_route:
            red.append(zone)
    items = [(TABLE, _clean(stone))]
    for colour in (PATCH, BUS, CYCLE, WHITE):
        if lane[colour]:
            g = _merge(lane[colour]).difference(open_lane)
            items.append((colour, _clean(g)))
    # Offset the joined outline, rather than individual OSM segments. Both
    # stripes follow the corner continuously and stop at bus bays and zebras.
    if restricted:
        def offset(d):
            return road.buffer(-d, join_style='mitre', mitre_limit=1.45)
        stripes = _merge([offset(d).difference(offset(d+.079)) for d in (.126,.294)])
        stripes = stripes.intersection(_merge(restricted)).difference(gaps)
        items.append((YELLOW, _clean(stripes)))
        if red:
            items.append((RED, _clean(stripes.intersection(_merge(red)))))
    for colour, parts in signs.items():
        items.append((colour, _clean(_merge(parts))))
    for colour in (IRON, GRATE):
        if lane[colour]:
            items.append((colour, _clean(_merge(lane[colour]).difference(open_lane))))
    return items, _clean(ramps), _clean(islands)


def _bespoke(box, bridge):
    # Keep the full widths of the dressed bridge models and their ramps clear.
    # Ramp end coordinates and half widths match src/world/ramps.ts.
    spans = [
        sh.Polygon([(-35+s, -11.8+.019*s+r) for s,r in
                    [(-148,-12.36), (220,-12.36), (220,12.36), (-148,12.36)]]),
        Frame((3173.07,-615.04), -.36356,.93156).box(-28.5,0,405,17.3)
    ]
    if bridge:
        # The mapped paths loop up to 19 m from the centreline around the
        # piers. A simple deck-width mask leaves loops hanging in mid-air.
        spans.append(Frame((3173.07,-615.04), -.36356,.93156).box(-2.5,0,321,42))
        spans.append(sh.box(1544,-1190,1560,-861))
    return _merge([span for span in spans if box.intersects(span)])


def _grid(box, step):
    x, z, u, v = box.bounds
    return sh.MultiLineString([[(a,z),(a,v)] for a in np.arange(x+step,u,step)]
                             +[[(x,b),(u,b)] for b in np.arange(z+step,v,step)])


def _classify(g, x, z):
    sh.prepare(g)
    return sh.contains_xy(g,x,z)


def _mesh_plan(box, land, road, walks, cycles, kerb, apron, ramps, islands, paint, near):
    """Polygonise once. Every edge belongs to both abutting faces."""
    outlines = [land, road, walks, cycles, apron, islands]
    if near:
        outlines.extend([kerb, ramps, *(shape for _, shape in paint)])
        if not ramps.is_empty:
            outlines.append(ramps.buffer(.82, quad_segs=2))
    lines = [sh.clip_by_rect(g.boundary, *box.bounds) for g in outlines if not g.is_empty]
    lines.append(box.boundary)
    lines.append(_grid(box, 10. if near else 12.5))
    network = sh.union_all(lines, grid_size=.0001)
    pieces = sh.get_parts(sh.polygonize(sh.get_parts(network)))
    x,z = sh.get_coordinates(sh.point_on_surface(pieces)).T
    keep = _classify(land, x,z)
    pieces, x, z = pieces[keep], x[keep], z[keep]
    street = _classify(road,x,z) & ~_classify(islands,x,z)
    finishes = np.full(len(x), PAVING, dtype=np.uint32)
    finishes[_classify(walks,x,z)] = FLAGS
    finishes[_classify(cycles,x,z)] = CYCLE
    if near:
        finishes[_classify(ramps,x,z)] = TACTILE
        finishes[_classify(kerb,x,z)] = KERB
    finishes[street] = ASPHALT
    if near:
        for colour, shape in paint:
            finishes[street & _classify(shape,x,z)] = colour
    tris, ix = sh.get_parts(sh.constrained_delaunay_triangles(pieces), return_index=True)
    coords = sh.get_coordinates(tris).reshape((-1,4,2))[:, :3]
    return coords, street[ix], finishes[ix]


def _profile(g, ground):
    samples = sh.get_coordinates(g.segmentize(7))
    distance = np.r_[0., np.hypot(*np.diff(samples,axis=0).T).cumsum()]
    values = np.array([ground.deck(*p) for p in samples], dtype=float)
    corrected = values.copy()
    # A bus, a lantern or water between the girders can corrupt an isolated
    # sample. Compare it with chords between points on either side. Preserve
    # the actual slope, gentle crowns and both landings exactly.
    for i in range(1, len(values)-1):
        predictions = []
        for a in range(max(i-3,0), i):
            for b in range(i+1, min(i+4,len(values))):
                if distance[b] > distance[a]:
                    t = (distance[i]-distance[a])/(distance[b]-distance[a])
                    predictions.append(values[a]+t*(values[b]-values[a]))
        if predictions:
            reference = np.median(predictions)
            if abs(values[i]-reference) > .59:
                corrected[i] = reference
    return distance, corrected, samples


def walking_profiles(roads,ground):
    """Fit footway spans as a network, once, before any tile clipping.

    On a short footbridge a single rooftop or railing return can affect the
    entire way, especially its end shared with another way. Relax only steep
    pairs, using common vertex indices across ways. Long, gently graded runs
    retain their observed heights. Carriageway samples stay independent.
    """
    ids={}
    heights=[]
    links=[]
    paths={}
    for g in sorted((r[0] for r in roads if r[2]==3 and r[0].length>0),key=lambda p:p.wkb):
        distances,y,samples=_profile(g,ground)
        chain=[]
        for p,h in zip(samples,y):
            key=tuple(np.round(p,3))
            if key not in ids:
                ids[key]=len(heights)
                heights.append([])
            j=ids[key]
            heights[j].append(h)
            chain.append(j)
        paths[g.wkb]=(distances,chain,samples)
        links.extend((a,b,d*.16) for a,b,d in zip(chain,chain[1:],np.diff(distances)) if a!=b)
    level=[float(np.median(row)) for row in heights]
    # Some samples fall through the grating to the road below or hit a
    # vehicle roof. Keep a bus envelope above major roads, including the
    # slab and the clear space at the edge of the live carriageway.
    lanes=[(g,w) for g,w,k,_,_,tags in roads if k==0 and
           tags.get('highway','').removesuffix('_link') in ('primary','secondary','trunk')]
    under=sh.STRtree([g for g,_ in lanes])
    lower=[-math.inf]*len(level)
    for key,(_,chain,samples) in paths.items():
        g=sh.from_wkb(key)
        for i in under.query(g,predicate='crosses'):
            lane,width=lanes[i]
            for j,(x,z) in zip(chain,samples):
                if lane.distance(sh.Point(x,z))<width*.5+3.6:
                    lower[j]=ground.grid(x,z)+5.6
                    level[j]=max(lower[j],level[j])
    # A short span over several parallel carriageways is a single girder.
    # Do not copy the road camber or the gap between the two decks into its
    # soffit. Preserve a gentle grade while clearing every sampled lane and
    # propagating the resulting abutment levels into the approach paths.
    girders=[]
    for key,(d,chain,samples) in paths.items():
        if not 9<d[-1]<53 or len(chain)<3:continue
        if not any(math.isfinite(lower[j]) for j in chain):continue
        if math.dist(samples[0],samples[-1])<d[-1]*.98:continue
        girders.append((d,chain))
        a,b=chain[0],chain[-1]
        rise=np.clip(level[b]-level[a],-.055*d[-1],.055*d[-1])
        start=max(level[a],level[b]-rise,max(lower[j]-rise*t/d[-1] for t,j in zip(d,chain)))
        for t,j in zip(d,chain):
            level[j]=start+rise*t/d[-1]
            lower[j]=level[j]
    for _ in range(48):
        peak=0.
        for a,b,limit in links:
            delta=level[b]-level[a]
            excess=abs(delta)-limit
            if excess<=.0001:continue
            correction=math.copysign(excess*.5,delta)
            level[a]=max(lower[a],level[a]+correction)
            level[b]=max(lower[b],level[b]-correction)
            peak=max(peak,excess)
        if peak<.001:break
    for d,chain in girders:
        for t,j in zip(d[1:-1],chain[1:-1]):
            level[j]=level[chain[0]]+(level[chain[-1]]-level[chain[0]])*(t/d[-1])
    return {k:(d,np.array([level[j] for j in chain]),samples) for k,(d,chain,samples) in paths.items()}


def bridge_height(roads, ground):
    """Shared collision and rendering profile. Sample complete OSM ways.

    Segmentising after cutting a way to each tile would put the samples at
    different distances on adjoining tiles. Sort before resolving ties too.
    """
    spans = sorted([(k,g) for g,_,k,*_ in roads if k in (1,3) and g.length > 0],
                   key=lambda row: (row[0],row[1].wkb))
    if not spans:
        return ground.deck
    lines = [g for _,g in spans]
    fitted=getattr(ground,'walks',None)
    if fitted is None:fitted=walking_profiles(roads,ground)
    # Copy before the local alignment with the carriageway below. A shared
    # profile must never acquire changes from the previously baked tile.
    profiles=[]
    for kind,g in spans:
        if kind==3 and g.wkb in fitted:
            d,y,samples=fitted[g.wkb]
            profiles.append((d,y.copy(),samples))
        else:profiles.append(_profile(g,ground))
    tree = sh.STRtree(lines)
    carriageways = [g for k,g in spans if k == 1]
    if carriageways:
        motor = sh.STRtree(carriageways)
        # The outer edge of a footway may fall off the entire DSM deck.
        # Tie interior samples to a parallel carriageway on the same bridge.
        for (kind,g), (dist,values,samples) in zip(spans, profiles):
            if kind != 3:
                continue
            for i in range(1, len(samples)-1):
                p = sh.Point(samples[i])
                hits = motor.query_nearest(p, max_distance=12)
                if not len(hits):
                    continue
                j = min(hits)
                road = lines[j]
                s = road.project(p)
                f, h = _frame(g, dist[i]), _frame(road,s)
                if abs(f.dx*h.dx+f.dz*h.dz) > .84:
                    values[i] = np.interp(s, *profiles[j][:2])

    def deck(x,z):
        # At Westminster Hall the visitor ramp emerges under a roof.
        # Continue the north landing grade down to St Stephen's Porch.
        if -324<x<-307 and 82<z<141:
            return 5.-1.48*min(1.,max(0.,(z-84.74)/53.39))
        # The DSM over Blue Bridge picks up both the rails and tree crowns.
        # Fit a shallow camber between the measured park path elevations.
        if -984<x<-958 and -177<z<-126:
            u=(x+970.91)*.3446+(z+151.35)*.9387
            return 3.54+.0117*u-.002*u*u
        level=crossings.at(x,z)
        if level is not None:return level
        p = sh.Point(x,z)
        j = min(tree.query_nearest(p))
        return float(np.interp(lines[j].project(p), *profiles[j][:2]))
    return deck


def _emit(mesh, box, terrain, height, level, near):
    land, road, walks, cycles, kerb, apron, ramps, islands, paint = terrain
    tris, driving, finishes = _mesh_plan(box, *terrain, near)
    if not len(tris):
        return
    # Deduplicate in plan first. The top of a kerb and its base must have
    # identical horizontal positions, even where a grid cuts a curved edge.
    lookup = {}
    indices = [[lookup.setdefault(tuple(p),len(lookup)) for p in tri] for tri in tris.tolist()]
    points = list(lookup)
    x,z = np.asarray(points).T
    if level == 1:
        vehicle_y = np.array([height(a,b) for a,b in points])
        foot_y = vehicle_y.copy()
        if not walks.is_empty:
            foot_y[_classify(walks.buffer(.003),x,z)] += .145
    else:
        base = np.array([height(a,b)+5*level for a,b in points])
        vehicle_y = base+.12
        foot_y = base+.075
        if not walks.is_empty:
            on_apron = _classify(apron.buffer(.001),x,z)
            foot_y[on_apron] = base[on_apron]+.26
            if near and not ramps.is_empty:
                lowered = on_apron & _classify(ramps.buffer(.001),x,z)
                foot_y[lowered] = base[lowered]+.132
    positions = [list(zip(x.tolist(), y.tolist(), z.tolist())) for y in (foot_y, vehicle_y)]
    vertices, boundary = {}, {}

    def vertex(p, is_road, colour):
        key = p, is_road, colour
        v = vertices.get(key)
        if v is None:
            v = vertices[key] = mesh.vert(*positions[is_road][p], colour)
        return v

    for (a,b,c), street, col in zip(indices, driving.tolist(), finishes.tolist()):
        mesh.i.extend((vertex(a, street, col), vertex(b, street, col), vertex(c, street, col)))
        for u, v in ((a,b), (b,c), (c,a)):
            edge = (u,v) if u < v else (v,u)
            other = boundary.pop(edge, None)
            if other is None:
                boundary[edge] = street
            elif other != street and (level!=1 or foot_y[u]!=vehicle_y[u] or foot_y[v]!=vehicle_y[v]):
                # This edge has road on one side and the raised footway on
                # the other. Reuse vertices along the length of the riser.
                i = vertex(u, True, RISER)
                j = vertex(v, True, RISER)
                k = vertex(v, False, RISER)
                m = vertex(u, False, RISER)
                mesh.i.extend((i,j,k,i,k,m))
    # The outer edge meets the parent terrain, whose triangles are coarser.
    # Never close a tile boundary with a vertical face.
    xmin,zmin,xmax,zmax = box.bounds
    skirts = {}
    edge_colour = RISER
    if level == 1:
        # The underside faces the road. Keep the whole fascia in concrete
        # so that the pavement dither never cuts holes in an overhead slab.
        edge_colour = 0x07463f38
        for i, (a,y,b) in enumerate(positions[True]):
            skirts[i]=mesh.vert(a,y-.54,b,0x07272321)
        for a,b,c in indices:
            mesh.i.extend((skirts[a],skirts[c],skirts[b]))
    for (u,v), street in boundary.items():
        if x[u] == x[v] and x[u] in (xmin,xmax) or z[u] == z[v] and z[u] in (zmin,zmax):
            continue
        for p in (u,v):
            if p not in skirts:
                a, y, b = positions[street][p]
                skirts[p] = mesh.vert(a,y-.9,b,RISER)
        i, j = vertex(u, street, edge_colour), vertex(v, street, edge_colour)
        mesh.i.extend((i,j,skirts[v],i,skirts[v],skirts[u]))


def station_wells():
    """One shared plan drives the actual void, handrails and collision."""
    from pathlib import Path
    import json
    from math import sin,cos
    rows=json.loads((Path(__file__).parents[1]/'src/world/portals.json').read_text(encoding='utf-8-sig'))
    return sh.union_all([sh.Polygon([(x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a))
        for u,v in ((-1.32,0),(1.32,0),(1.32,-4.84),(-1.32,-4.84))])
        for _,x,z,a,t in rows if t=='steps'])


WELLS=station_wells()
sh.prepare(WELLS)


def _layer(near, mid, box, rows, points, height, ground, river, level):
    envelope = box.buffer(21, join_style='mitre')
    streets, paths, cycles = [], [], []
    controls = []
    for row in rows:
        g, width, k, _, _, tags = row
        if g.is_empty or not g.intersects(envelope):
            continue
        # Simplifying a clipped line moves the curve differently on either
        # side of a tile seam. Use complete ways to establish the offsets.
        surface = g.simplify(.05).buffer(width/2, quad_segs=3 if k in (0,1,-1) else 2)
        if k in (0,1,-1):
            streets.append(surface)
            controls.append(row)
        elif tags.get('highway') == 'cycleway':
            cycles.append(surface)
        else:
            paths.append(surface)
    road = _corners(_merge(streets))
    paths = _clean(_merge(paths))
    cycles = _clean(_merge(cycles))
    walks = kerb = apron = ramps = islands = EMPTY
    paint = []
    if streets:
        paint, ramps, islands = _paint(controls, points, road, box)
        if level == 0:
            # Slabs taper to path height at the back edge. Kerb, main paving,
            # cycle tracks and the narrow refuge islands all share the grid.
            def ribbon(d):
                return _clean(road.buffer(d, join_style='mitre', mitre_limit=1.45))
            walks = ribbon(3.21)
            apron = ribbon(2.26)
            kerb = ribbon(.232)
            if not islands.is_empty:
                kerb = _clean(kerb.difference(islands.buffer(-.2)))
    if level==1:
        # The motor ways alone omit the median, the kerbs and the slab
        # between each outer lane and its separately mapped footway.
        for span in crossings.spans:
            if not span.envelope.intersects(box):
                continue
            road=road.difference(span.mask)
            paths=paths.difference(span.mask)
            cycles=cycles.difference(span.mask)
            paint=[(col,shape.difference(span.mask)) for col,shape in paint]
            walks=walks.union(span.edge)
            if not span.carriage:continue
            road=road.union(span.street)
            kerb=kerb.union(span.street.buffer(.225,cap_style='flat').intersection(span.edge))
            white=[]
            white.extend(_dashes(span.axis,.117,4.,2.73))
            for sign in [-1,1]:
                # Two through lanes per direction on London and Blackfriars,
                # one on Southwark and the principal span of Waterloo.
                dual=span.id in ('london','blackfriars')
                if dual:
                    white.extend(_dashes(sh.offset_curve(span.axis,sign*3.425),.109))
                    if span.id=='london':
                        paint.append((BUS,_strip(span.axis,*sorted((sign*3.425,sign*6.87)))))
                edge=6.87 if dual else span.carriage-2.12
                white.append(_stroke(sh.offset_curve(span.axis,sign*edge),.151))
                paint.append((CYCLE,_strip(span.axis,*sorted([sign*edge,sign*span.carriage]))))
                for d in range(18,int(span.axis.length)-4,42):
                    white.append(_cycle(_frame(span.axis,d).move(0,sign*(edge+span.carriage-.31)/2,-sign)))
                for edge in [.168,.358]:
                    paint.append((RED,_stroke(sh.offset_curve(span.axis,sign*(span.carriage-edge)),.093)))
            paint.append((WHITE,_merge(white)))
    land = _merge([road, walks, cycles, paths]).intersection(box)
    if level == 0 and river.intersects(box):
        land = land.difference(river)
    land = land.difference(_bespoke(box, level == 1))
    if not level and WELLS.intersects(box):
        land = land.difference(WELLS)
    if not land.area:
        return EMPTY
    if land.geom_type not in ('Polygon','MultiPolygon'):
        land = _merge(list(polys(land)))
    terrain = land, road, walks, cycles, kerb, apron, ramps, islands, paint
    if level == 1:
        height = bridge_height(rows, ground)
    _emit(near, box, terrain, height, level, True)
    _emit(mid, box, terrain, height, level, False)
    return land


def pave(near, mid, box, roads, points, height, ground, river, parks):
    """Return the at-grade footprint for cutting the surrounding terrain."""
    ground_plan = EMPTY
    for level, kinds in ((0,(0,2)), (1,(1,3)), (-1,(-1,-2))):
        rows = [r for r in roads if r[2] in kinds]
        if rows:
            footprint = _layer(near, mid, box, rows, points if not level else (),
                               height, ground, river, level)
            if not level:
                ground_plan = footprint
    if WELLS.intersects(box):
        ground_plan = ground_plan.union(WELLS.intersection(box))
    return ground_plan

def overpasses(near, mid, box, roads, ground, deck, river):
    """Separate footbridges over ordinary roads, away from landmark bridges."""
    walks=[(g,w,t.get('gangway')) for g,w,k,_,_,t in roads if k==3 and g.length>3 and g.intersects(box)]
    if not walks:return
    lanes=[g.buffer(w*.5+.28) for g,w,k,*_ in roads if not k]
    traffic=_merge(lanes)
    avoid=_bespoke(box,True).union(_merge([s.mask for s in crossings.spans]))
    foot=[g.buffer(w*.5) for g,w,k,*_ in roads if k in (1,3)]
    footprint=_merge(foot)
    dark,edge,beam,stone=0x091b2021,0x09444035,0x092c3435,0x074c443e
    def solid(m,p,lo,hi,col):
        m.polygon(p,hi,col,lo,col)
    def bar(m,a,b,r,h,col):
        x,y,z=a
        u,t,v=b
        length=math.hypot(u-x,v-z)
        if length<.001:return
        dx,dz=(u-x)*r/length,(v-z)*r/length
        def corners(x,y,z):
            return [(x-dz,y-h,z+dx),(x-dz,y+h,z+dx),(x+dz,y+h,z-dx),(x+dz,y-h,z-dx)]
        left,right=corners(x,y,z),corners(u,t,v)
        for i in range(4):
            m.quad(left[i-1],left[i],right[i],right[i-1],col)
    for g,w,ship in walks:
        if not ship and (not g.intersects(traffic) or g.intersects(avoid) or g.intersects(river)):continue
        if ship:
            # A gate at the deck end stops the public walk at the vessel.
            f=_frame(g,g.length)
            if box.covers(sh.Point(f.x,f.z)):
                y=deck(f.x,f.z)
                solid(near,f.box(0,0,.085,w),y,y+1.14,beam)
                solid(near,f.box(0,0,.135,w),y+1.14,y+1.2,edge)
                near.guards.extend([*f.at(0,-w*.5),*f.at(0,w*.5),y,y,.07])
            if g.length>44:
                for s in range(13,int(g.length)-6,18):
                    f=_frame(g,s)
                    if not box.covers(sh.Point(f.x,f.z)):continue
                    y=deck(f.x,f.z)
                    for m in (near,mid):
                        solid(m,f.box(0,0,1.15,w+.3),y-.82,y-.42,beam)
                        for sign in (-1,1):
                            solid(m,f.box(0,.58*sign,.412,.412),-.65,y-.81,dark)
        # Columns go on the two kerbs, never in a live lane. Try going
        # out towards the rounded landing before searching further in.
        used=[]
        for end in (() if ship else (False,True)):
            for s in [-.38,.06,.55,1,1.6,2.3,3.1]:
                d=max(0,min(g.length,g.length-s if end else s))
                f=_frame(g,d)
                if s<0:f=f.move(-s if end else s,0)
                x,z=f.x,f.z
                p=f.box(0,0,.83,min(w*.74,1.54))
                if not box.covers(sh.Point(x,z)) or traffic.intersects(p):continue
                if any(math.hypot(x-a,z-b)<2.6 for a,b in used):break
                y=ground.grid(x,z)
                cap=deck(x,z)-.42
                if cap-y<1.6:break
                used.append((x,z))
                for m in (near,mid):
                    solid(m,p,y-.32,cap-.37,stone)
                    solid(m,f.box(0,0,1.28,w*.91),cap-.48,cap+.21,beam)
                solid(near,f.box(0,0,1.04,min(w*.87,1.72)),y-.13,y+.56,beam)
                solid(near,f.box(0,0,1.12,min(w*.89,1.78)),y+.56,y+.67,edge)
                if cap-y>2.67 and w>=1.45:
                    # The stair or lift lobby at the end of a high-level
                    # walk often meets a facade above a completely different
                    # bay spacing. Frame the landing above the pier, leaving
                    # the pavement through-route at the foot of the building.
                    t=cap+.42
                    sign=1 if end else -1
                    for m in (near,mid):
                        solid(m,f.box(0,0,1.76,w+.38),t-.37,t+.057,stone)
                        solid(m,f.box(0,0,1.87,w+.45),t+2.62,t+2.83,beam)
                        solid(m,f.box(0,0,1.94,w+.53),t+2.83,t+2.94,edge)
                        solid(m,f.box(.182*sign,0,1.24,w+.17),t,t+2.68,0x09142023)
                        for side in (-1,1):
                            for along in (-.7,.76):
                                solid(m,f.box(along,side*(w/2+.072),.169,.183),t,t+2.74,beam)
                    for side in (-1,1):
                        for i in range(3):
                            solid(near,f.box(-.28+i*.35,side*(w/2+.097),.046,.063),t,t+2.67,edge)
                        solid(near,f.box(-sign*.469,side*.384,.074,.738),t,t+2.23,0x092c3438)
                        solid(near,f.box(-sign*.514,side*.384,.049,.536),t+.889,t+2.086,dark)
                    # Project the landing beyond an adjacent bay. A lit
                    # canopy and the pair of splayed steel knees make the
                    # load path visible from a low angle along the road.
                    for m in (near,mid):
                        solid(m,f.box(-.846*sign,0,2.04,w+.59),t+2.59,t+2.798,beam)
                        solid(m,f.box(-1.834*sign,0,.121,w+.67),t+2.53,t+2.85,edge)
                    solid(near,f.box(-1.633*sign,0,.119,w-.22),t+2.54,t+2.596,0x19ecb770)
                    for side in (-1,1):
                        r=side*(w/2-.077)
                        x1,z1=f.at(0,r*.65)
                        x2,z2=f.at(-sign*2.48,r)
                        bar(near,(x1,t-2.06,z1),(x2,t-.438,z2),.106,.111,beam)
                        for depth in (1.643,1.786):
                            solid(near,f.box(-sign*depth,r,.078,.074),t,t+2.576,beam)
                        solid(near,f.box(-sign*1.17,r,.86,.056),t+.163,t+.973,dark)
                    for h in (.22,2.34,2.57):
                        solid(near,f.box(0,0,1.58,w+.224),t+h,t+h+.046,edge)
                    near.guards.extend([*f.at(0,-w/2),*f.at(0,w/2),t,t,.59])
                near.guards.extend([*f.at(0,-min(.37*w,.77)),*f.at(0,min(.37*w,.77)),y,y,.48])
                break
        n=max(1,math.ceil(g.length/1.69))
        frames=[_frame(g,d) for d in np.linspace(0,g.length,n+1)]
        for sign in (-1,1):
            for j,(a,b) in enumerate(zip(frames,frames[1:])):
                u,v=a.at(0,sign*(w/2+.15))
                x,z=b.at(0,sign*(w/2+.15))
                if not box.covers(sh.Point((a.x+b.x)/2,(a.z+b.z)/2)):continue
                if sh.contains_xy(footprint,(u+x)/2,(v+z)/2):continue
                r=sign*(w/2-.074)
                ax,az=a.at(0,r)
                bx,bz=b.at(0,r)
                ay,by=deck(ax,az),deck(bx,bz)
                near.guards.extend([ax,az,bx,bz,ay,by,.076])
                for h,half,thick,col in [(-.345,.145,.177,beam),(-.523,.18,.037,dark),
                        (-.115,.163,.046,edge),(.113,.073,.069,dark),(.556,.022,.023,beam),
                        (1.132,.059,.051,dark),(1.201,.053,.021,edge)]:
                    bar(near,(ax,ay+h,az),(bx,by+h,bz),half,thick,col)
                    if h==1.132:bar(mid,(ax,ay+h,az),(bx,by+h,bz),.063,.065,dark)
                for f,y in ([(a,ay),(b,by)] if j==n-1 else [(a,ay)]):
                    solid(near,f.box(0,r,.084,.087),y-.13,y+1.165,dark)
                    solid(mid,f.box(0,r,.09,.09),y-.13,y+1.165,dark)
                for i in range(1,8):
                    t=i/8
                    x,z=ax+(bx-ax)*t,az+(bz-az)*t
                    y=ay+(by-ay)*t
                    solid(near,sh.box(x-.015,z-.015,x+.015,z+.015),y+.162,y+1.116,dark)
