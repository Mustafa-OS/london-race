from pathlib import Path
import osmium as o, shapely as sh, json, time
from coords import FULL,PLAY,transform
import numpy as np

CACHE=Path('checks/out/features.ndjson')
SOURCE=Path('data/raw/greater-london.osm.pbf')
VERSION=3
TAGS=set("""name ref height min_height building layer access level
 building:levels building:min_level building:use building:part building:material building:colour
 building:color building:architecture building:age building:facade facade:material start_date
 historic heritage architecture roof:height roof:levels roof:shape roof:direction roof:orientation
 roof:material roof:colour roof:color roof:angle building:roof:shape building:roof:colour
 highway surface width est_width lanes oneway tunnel bridge junction turn:lanes maxspeed
 lanes:forward lanes:backward lanes:bus bus:lanes busway busway:left busway:right
 cycleway cycleway:left cycleway:right cycleway:both bicycle sidewalk sidewalk:left sidewalk:right
 footway crossing crossing:markings crossing:signals crossing:island traffic_signals traffic_signals:direction
 barrier bollard kerb parking:lane:left parking:lane:right railway station amenity man_made network
 natural water leisure waterway shop office craft entrance public_transport shelter tourism
 street_cabinet landuse highway:class service indoor addr:street addr:housenumber""".split())
FURNITURE={'bench','post_box','telephone','waste_basket','bicycle_parking','bicycle_rental','ferry_terminal',
 'shelter','drinking_water','recycling','parking_meter','taxi','fountain'}
HOSPITALITY={'cafe','pub','bar','restaurant','fast_food','bank','theatre','cinema','pharmacy','nightclub'}
def wanted(tag):
    return (tag('railway') in ('station','subway_entrance','stop','tram_stop') or tag('amenity') in FURNITURE|HOSPITALITY
      or tag('natural')=='tree' or tag('highway') in ('street_lamp','crossing','bus_stop','traffic_signals','stop','give_way')
      or tag('public_transport') in ('stop_position','platform') or tag('man_made') in ('planter','street_cabinet')
      or tag('barrier') or tag('shop') or tag('entrance') or tag('crossing') or tag('tourism')=='hotel')
def extract():
    factory=o.geom.WKBFactory()
    t=time.monotonic()
    counts={}
    processor=(o.FileProcessor(str(SOURCE)).with_locations().with_areas()
      .with_filter(o.filter.KeyFilter('building','building:part','highway','natural','water','waterway','leisure','landuse','amenity','railway','public_transport','man_made','bridge','route','shop','barrier','crossing','entrance','tourism')))
    routes=[]
    def inside(loc,box,margin=0):
        return loc.valid() and box[0]-margin<=loc.lon<=box[2]+margin and box[1]-margin<=loc.lat<=box[3]+margin
    def project(coords):
        e,n=transform(coords[:,0],coords[:,1])
        return np.column_stack((e-530500,179650-np.asarray(n)))
    with CACHE.open('w',encoding='utf8') as out:
        for f in processor:
            tag=f.tags.get
            if f.is_relation():
                if tag('route')=='subway':
                    routes.append(dict(name=tag('name'),ref=tag('ref'),line=tag('line'),colour=tag('colour'),
                        ways=[m.ref for m in f.members if m.type=='w' and m.role in ('','forward','backward')],
                        stops=[m.ref for m in f.members if m.type=='n' and m.role.startswith('stop')]))
                continue
            if f.is_node():
                if not inside(f.location,PLAY,.003):continue
                if not wanted(tag):continue
                kind='point'
                geom=sh.Point(f.location.lon,f.location.lat)
            elif f.is_way():
                if len(f.nodes)<2 or not inside(f.nodes[0].location,PLAY,.01):continue
                if not (tag('highway') or tag('barrier') or tag('man_made')=='pier' or tag('railway') in ('subway','rail')):continue
                kind='line'
                try:geom=sh.from_wkb(factory.create_linestring(f))
                except RuntimeError:continue
            else:
                if tag('building:part') or tag('building'):
                    kind='part' if tag('building:part') else 'outline'
                elif tag('water') or tag('natural')=='water' or tag('waterway')=='riverbank':kind='water'
                elif tag('leisure') in ('garden','park','recreation_ground') or tag('landuse') in ('grass','forest','recreation_ground','village_green'):kind='park'
                elif tag('man_made')=='bridge':kind='bridge'
                elif tag('shop') or tag('amenity') in HOSPITALITY:kind='store'
                else:continue
                ring=next(iter(f.outer_rings()),None)
                if ring is None or (kind in ('part','outline') and not inside(ring[0].location,FULL,.0008)):continue
                try:geom=sh.from_wkb(factory.create_multipolygon(f))
                except RuntimeError:continue
                if kind in ('park','water','bridge','store') and not sh.intersects(geom,sh.box(-.20,51.47,-.05,51.55)):continue
            g=sh.transform(geom,project)
            if g.is_empty:continue
            tags={k:v for k,v in dict(f.tags).items() if k in TAGS}
            out.write(json.dumps([kind,f.id,tags,g.wkb_hex],separators=(',',':'))+'\n')
            counts[kind]=counts.get(kind,0)+1
    Path('checks/out/rail-routes.json').write_text(json.dumps(routes),encoding='utf8')
    print(counts,time.monotonic()-t,flush=True)
    Path('checks/out/extract.json').write_text(json.dumps([VERSION,FULL,PLAY,SOURCE.stat().st_size,SOURCE.stat().st_mtime]))
def features():
    stamp=Path('checks/out/extract.json')
    if not CACHE.exists() or not stamp.exists() or json.loads(stamp.read_text())!=[VERSION,list(FULL),list(PLAY),SOURCE.stat().st_size,SOURCE.stat().st_mtime]:
        extract()
    with CACHE.open(encoding='utf8') as f:
        for row in f:
            kind,id,t,wkb=json.loads(row)
            yield kind,id,t,sh.from_wkb(wkb)
if __name__=='__main__':extract()
