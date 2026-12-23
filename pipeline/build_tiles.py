"""Build the offline map. Cached source features are regenerated on input changes."""
import json,math,sys
from extract import HOSPITALITY
from pathlib import Path
from collections import defaultdict
import shapely as sh
from coords import bounds,FULL,PLAY
from geography import Ground,graph,point,ring,lines,road,targets,fit_widths
from extract import features
from heights import building_height,metres
from mesh import Mesh,polys
from tile import tile, masks
import waterfront
from paving import walking_profiles, Frame
from architecture import carve,corner_lots
from streetscape import Layout
from horizon import skyline as horizon

world=bounds(FULL)
area=bounds(PLAY)
# Continue scenery one block past the launch boundary. The routing graph,
# points of interest and solid limits stay clipped to the play area.
scenery=area.buffer(165,quad_segs=4)
extent=area.buffer(480)
sh.prepare(scenery)
sh.prepare(world)
sh.prepare(area)
sh.prepare(extent)
out=Path('public/tiles')
maps=Path('public/map')
maps.mkdir(exist_ok=True)
ground=Ground()
def dump(path,data):
    path.write_text(json.dumps(data,separators=(',',':')),encoding='utf8')
def main():
    pilot='--pilot' in sys.argv
    test=sh.box(-1500,-1250,-500,-500)
    sample=test.buffer(90)
    sh.prepare(sample)
    groups=defaultdict(list)
    places=dict(landmarks=targets(),stations=[],entrances=[],docks=[],piers=[],trees=[],lamps=[],shops=[])
    buildings=0
    for k,i,t,g in features():
        if pilot and k not in ('point','water','line') and not sample.intersects(g):continue
        if k=='outline' and world.intersects(g):buildings+=1
        if k=='point' and not area.contains(g) and scenery.contains(g) and (t.get('natural')=='tree' or t.get('highway')=='street_lamp'):
            groups[k].append((g,t,i))
        if k=='point' and area.contains(g):
            groups[k].append((g,t,i))
            name=t.get('name','')
            key={'station':'stations','subway_entrance':'entrances'}.get(t.get('railway'))
            if key=='stations' and t.get('station')!='subway':continue
            if not key:key={'bicycle_rental':'docks','ferry_terminal':'piers'}.get(t.get('amenity'))
            if not key:
                if t.get('natural')=='tree':key='trees'
                elif t.get('highway')=='street_lamp':key='lamps'
                else:continue
            places[key].append([*point(g.coords[0]),name])
        if k in ('part','outline') and world.intersects(g) or k!='point' and extent.intersects(g):
            if not g.is_valid:g=sh.make_valid(g)
            groups[k].append((g,t,i))
    print(buildings,{k:len(v) for k,v in groups.items()},flush=True)
    roads=[]
    routed=[]
    for g,t,i in groups['line']:
        if t.get('man_made')=='pier' and area.intersects(g) and t.get('name'):
            places['piers'].append([*point(g.centroid.coords[0]),t['name']])
        if t.get('highway'):
            for piece in lines(g.intersection(area)):
                row=road(t,piece)
                if row:routed.append(row)
            if i in waterfront.pontoons or i in waterfront.originals:continue
            # Closed timber postern, its stairs and supports are fitted to
            # the curtain in fortress.py rather than the public road mesh.
            if i==55342479:continue
            for piece in lines(g.intersection(extent)):
                row=road(t,piece)
                if row:roads.append(row)
    river=sh.union_all([g for g,t,i in groups['water'] if t.get('water')=='river' and g.area>100000]).intersection(area.buffer(2200))
    sh.prepare(river)
    parks=sh.union_all([g for g,t,i in groups['park']]).intersection(extent)
    sh.prepare(parks)
    places['landmarks'].update({"London Eye":[104.08,-293.24],"Tate Modern":[1503,-837],"St Paul's":[1556.8,-1493],"The Shard":[2403.7,-478.1],"Tower of London":[3116,-898.3],"Millennium Bridge":[1553.9,-1026],"Tower Bridge":[3173.07,-615.04],"Westminster Abbey":[-419,158],"Buckingham Palace":[-1474.45,31.61],"Trafalgar Square":[-481.26,-769.6]})
    places['river']=[ring(p) for p in polys(river.simplify(.5))]
    places['parks']=[ring(p) for p in polys(parks.simplify(1)) if p.area>500]
    places['lakes']=[ring(p) for g,t,i in groups['water'] if t.get('water') in ('lake','pond') for p in polys(g.simplify(.8)) if p.area>200]
    places['bounds']=ring(area)
    if pilot:places=json.loads((maps/'places.json').read_text(encoding='utf8'))
    places['shops']=[]
    for field in ('trees','lamps'):
        places[field]=[row for row in places[field] if pilot and not sh.contains_xy(test,row[0],row[1])]
    x0,z0,x1,z1=scenery.bounds
    keys=[(i,j) for i in range(math.floor(x0/250),math.ceil(x1/250)) for j in range(math.floor(z0/250),math.ceil(z1/250))
          if scenery.intersects(sh.box(i*250,j*250,i*250+250,j*250+250))]
    districts=set(keys)
    towers=[]
    for geom,tags,oid in groups['outline']:
        if oid in {49285138,738323974}:
            shape=geom.buffer(1)
            sh.prepare(shape)
            masks.append(shape)
    ground.churches=sh.STRtree([g for g,t,_ in groups['outline']
        if t.get('building') in ('church','cathedral','chapel')])
    pieces=sh.STRtree([g for g,t,i in groups['part']])
    skyline=[]
    named={}
    count=0
    for g,t,i in groups['outline']+groups['part']:
        if t.get('building') in ('roof','bridge','construction') or t.get('building:part')=='no':continue
        if t.get('amenity')=='fountain' or t.get('building') in ('entrance','steps') or t.get('historic')=='memorial' and g.area<50:continue
        c=g.centroid
        x,z=c.x,c.y
        y=ground.sample(x,z)
        height=building_height(t,() if metres(t.get('height')) or metres(t.get('building:levels')) else ground.difference(g))
        count+=1
        if (math.floor(x/250),math.floor(z/250)) not in districts:
            if height>27 and g.area>100 or g.area>75 and height>7 and area.distance(g)<700:
                skyline.append([*point((x,z)),round(y,1),round(height,1),round(math.sqrt(g.area),1)])
        if not extent.intersects(g):continue
        if 'name' in t and (g.area>200 or 'Tower' in t['name']):named.setdefault(t['name'],[]).append([*point((x,z)),round(height,1),i])
        if not t.get('building:part'):
            candidates=pieces.query(g,predicate='intersects')
            if len(candidates):
                parts=[groups['part'][j][0] for j in candidates if g.covers(groups['part'][j][0].representative_point())]
                if parts:
                    g=g.difference(sh.union_all(parts))
                    if g.area<10:continue
        for p in polys(g.simplify(.18)):
            if p.area>3:towers.append((p,i,y,metres(t.get('min_height')),height,t))
    # Known road passages under arches, railway buildings and low bridges.
    # Cut an opening only in the lower floors and keep the mass above it.
    spans={2485030262,8490150,301404566,308762674,989757470,936362904,2873310640,2873310642}
    lane_index=sh.STRtree([g for g,*_ in roads])
    cut=[]
    for p,i,y,low,h,t in carve(towers):
        if low<2.6 and i in spans:
            lanes=[g.buffer(max(3.7,w/2+.4)) for g,w,k,_,_,_ in (roads[i] for i in lane_index.query(p.buffer(12))) if k in (0,1,-1) and p.distance(g)<w/2+1]
            if lanes:
                for piece in polys(p.difference(sh.union_all(lanes))):
                    if piece.area>1:cut.append((piece,i,y,low,h,t))
                if h>6:cut.append((p,i,y,5.8,h,t))
                continue
        cut.append((p,i,y,low,h,t))
    towers=list(corner_lots(cut,roads))
    roads=list(fit_widths(roads,towers))
    docks=waterfront.walks(roads,ground)
    ground.walks=walking_profiles(roads,ground)
    ground.walks.update(docks)
    if not pilot:
        graph_data=graph(fit_widths(routed,towers))
        print('graph',len(graph_data['nodes']),flush=True)
        dump(maps/'roads.json',graph_data)
    names={}
    print('measured',count,'local pieces',len(towers),'skyline',len(skyline),flush=True)
    if not pilot:
        dump(Path('checks/out/named.json'),named)
        dump(maps/'skyline.json',skyline)
        dump(out/'horizon.json',horizon(skyline,groups['outline']+groups['part'],out/'horizon'))
        dump(maps/'blocks.json',[[round(coord*2) for a,b in list(p.simplify(.73).exterior.coords)[:-1] for coord in (a,b)] for p,i,y,m,h,t in towers if p.area>20 and m<2.6 and area.intersects(p)])
        dump(Path('checks/out/footprints.json'),[[i,ring(p),round(y,2),h,t.get('name')] for p,i,y,m,h,t in towers if p.area>20])
    layout=Layout(roads,towers,groups['point'],groups['line'],test if pilot else area,river,parks,None if pilot else scenery)
    # Include both the bike and space to mount or return it. A facade may
    # start in a neighbouring tile, so use one spatial index for the city.
    ground.bays=sh.STRtree([Frame((x,z),math.cos(a),-math.sin(a)).box(
        .15 if k=='cycle' else 0,.93,5.55 if k=='dock' else 2.35,2.4)
        for rows in layout.items.values() for k,x,_,z,a,_ in rows
        if k in ('dock','dock2','extension','cycle')])
    places['signals']=layout.signals
    if not pilot:
        places['docks']=layout.racks
        print('unplaced hire sites',layout.missing,flush=True)
    print('fittings',layout.count,flush=True)
    stores=groups['store']+[(g,t,i) for k in ('point','outline') for g,t,i in groups[k] if t.get('shop') or t.get('amenity') in HOSPITALITY]
    layers=towers,roads,groups['water'],groups['point'],stores
    trees=[sh.STRtree([r[0] for r in items]) for items in layers]
    index=dict(tiles=[],buildings=buildings,measured=count,bridges=[],water=1.2,bounds=ring(area))
    for i,j in sorted(keys,key=lambda p:math.hypot(*p)):
        key=f'{i}_{j}'
        box=sh.box(i*250,j*250,i*250+250,j*250+250)
        if pilot and not test.contains(box.centroid):continue
        nearby=[[items[k] for k in tree.query(box.buffer(30))] for items,tree in zip(layers,trees)]
        try:tile(out/key,i*250,j*250,ground,box,river,parks,*nearby,index,places,names,layout.items.get((i,j),()))
        except Exception as error:
            raise RuntimeError(f'Failed tile {key}') from error
        if pilot:print(key,round(sum(f.stat().st_size for f in (out/key).glob('*.glb'))/1e6,3),flush=True)
        index['tiles'].append(key)
        if len(index['tiles'])%50==0:print(len(index['tiles']),'tiles',flush=True)
    if not pilot:
        from reflections import bake
        bake(out)
        dump(out/'index.json',index)
    places['streetNames']=list(names)
    dump(maps/'places.json',places)
if __name__=='__main__':main()
