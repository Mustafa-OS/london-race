"""Use real simplified footprints for the skyline outside the play belt."""
from pathlib import Path
from architecture import kit, KITS, colour
from geography import point
from mesh import Mesh, polys
import math

def skyline(sites,features,path):
    by_position={(x,z):(base,h) for x,z,base,h,_ in sites}
    groups={}
    count=0
    for g,t,_ in features:
        centre=g.centroid
        x,z=point(centre.coords[0])
        if (x,z) not in by_position:continue
        base,h=by_position.pop((x,z))
        identifier=f'{math.floor(x/1800)}_{math.floor(z/1800)}'
        m=groups.setdefault(identifier,Mesh(0,0))
        style=kit(t,x,z,g.area,h,False,t.get('addr:street',''))
        _,wall,_=KITS[style]
        wall=colour(40+style,wall,t)
        roof=colour(8,0x242424,t,True)
        for poly in polys(g.simplify(1.25,preserve_topology=True)):
            if poly.area<8:continue
            m.polygon(poly,base+h,roof,min(base-3,-2),wall)
            count+=1
    path.mkdir(exist_ok=True,parents=True)
    for name,mesh in groups.items():
        mesh.write(path/(name+'.glb'))
    print('horizon',count,'footprints in',len(groups),'groups',flush=True)
    return list(groups)

if __name__=='__main__':
    import json,shapely as sh
    from extract import features
    sites=json.loads(Path('public/map/skyline.json').read_text())
    data=((g if g.is_valid else sh.make_valid(g),t,i) for k,i,t,g in features() if k in ('outline','part') and g.area>70)
    groups=skyline(sites,data,Path('public/tiles/horizon'))
    Path('public/tiles/horizon.json').write_text(json.dumps(groups,separators=(',',':')))
