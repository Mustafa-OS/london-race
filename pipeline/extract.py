from pathlib import Path
import osmium as o, shapely as sh, json, time
from coords import FULL,PLAY,transform
import numpy as np

CACHE=Path('checks/out/features.ndjson')
SOURCE=Path('data/raw/greater-london.osm.pbf')
def extract():
    factory=o.geom.WKBFactory()
    t=time.monotonic()
    counts={}
    processor=(o.FileProcessor(str(SOURCE)).with_locations().with_areas()
      .with_filter(o.filter.KeyFilter('building','building:part','highway','natural','water','waterway','leisure','landuse','amenity','railway','public_transport','man_made','bridge')))
    def inside(loc,box,margin=0):
        return loc.valid() and box[0]-margin<=loc.lon<=box[2]+margin and box[1]-margin<=loc.lat<=box[3]+margin
    def project(coords):
        e,n=transform(coords[:,0],coords[:,1])
        return np.column_stack((e-530500,179650-np.asarray(n)))
    with CACHE.open('w',encoding='utf8') as out:
        for f in processor:
            if f.is_relation():continue
            tag=f.tags.get
            if f.is_node():
                if not inside(f.location,PLAY,.003):continue
                if not (tag('railway') in ('station','subway_entrance') or tag('amenity') in ('bicycle_rental','ferry_terminal') or tag('natural')=='tree' or tag('highway')=='street_lamp'):continue
                kind='point'
                geom=sh.Point(f.location.lon,f.location.lat)
            elif f.is_way():
                if len(f.nodes)<2 or not inside(f.nodes[0].location,PLAY,.01):continue
                if not (tag('highway') or tag('man_made')=='pier' or tag('railway') in ('subway','rail')):continue
                kind='line'
                try:geom=sh.from_wkb(factory.create_linestring(f))
                except RuntimeError:continue
            else:
                if tag('building:part') or tag('building'):
                    kind='part' if tag('building:part') else 'outline'
                elif tag('water') or tag('natural')=='water' or tag('waterway')=='riverbank':kind='water'
                elif tag('leisure') in ('garden','park','recreation_ground') or tag('landuse') in ('grass','forest','recreation_ground','village_green'):kind='park'
                elif tag('man_made')=='bridge':kind='bridge'
                else:continue
                ring=next(iter(f.outer_rings()),None)
                if ring is None or (kind in ('part','outline') and not inside(ring[0].location,FULL,.0008)):continue
                try:geom=sh.from_wkb(factory.create_multipolygon(f))
                except RuntimeError:continue
                if kind in ('park','water','bridge') and not sh.intersects(geom,sh.box(-.20,51.47,-.05,51.55)):continue
            g=sh.transform(geom,project)
            if g.is_empty:continue
            tags={k:v for k,v in dict(f.tags).items() if k in ('name','ref','height','building:levels','building','building:part','building:material','min_height','highway','surface','width','lanes','oneway','tunnel','bridge','layer','railway','station','amenity','man_made','network','natural','water','leisure','waterway','access','roof:shape')}
            out.write(json.dumps([kind,f.id,tags,g.wkb_hex],separators=(',',':'))+'\n')
            counts[kind]=counts.get(kind,0)+1
    print(counts,time.monotonic()-t,flush=True)
    Path('checks/out/extract.json').write_text(json.dumps([FULL,PLAY,SOURCE.stat().st_size,SOURCE.stat().st_mtime]))
def features():
    stamp=Path('checks/out/extract.json')
    if not CACHE.exists() or not stamp.exists() or json.loads(stamp.read_text())!=[list(FULL),list(PLAY),SOURCE.stat().st_size,SOURCE.stat().st_mtime]:
        extract()
    with CACHE.open(encoding='utf8') as f:
        for row in f:
            kind,id,t,wkb=json.loads(row)
            yield kind,id,t,sh.from_wkb(wkb)
if __name__=='__main__':extract()
