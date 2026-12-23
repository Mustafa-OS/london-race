"""Fixed gangways at moored public vessels. Y values are deck elevations."""
import json
from pathlib import Path
import numpy as np
import shapely as sh

fleet=json.loads((Path(__file__).parents[1]/'src/world/moored.json').read_text(encoding='utf-8-sig'))
ships={row['id']:row for row in fleet}


def landing(name,s,r):
    m=ships[name]
    return m['x']+m['dx']*s-m['dz']*r,m['z']+m['dz']*s+m['dx']*r


# The centreline of a floating pontoon on the survey is not an additional
# raised road. The walk and collision for these stops come from jetty.ts.
pontoons={386196471,453523262,459623875,459623876,723000000,725993962,725993963,1459544407}
gangways=[
    ('tattershall',[(-128.38,-432.94)],-12.25,8.22),
    ('tattershall',[(-130.95,-413.31)],7.55,8.09),
    ('belfast',[(2760.77,-653.98),(2764.13,-666.51),(2824.02,-669.46)],-78.04,-4.59),
    ('wellington',[(595.31,-1135.52),(597.19,-1122.4)],-4.,5.05)]
originals={221294689,221294690,1268114340,1268114342}


def walks(roads,ground):
    fits={}
    for name,route,s,r in gangways:
        p=landing(name,s,r)
        g=sh.LineString([*route,p])
        y=ground.grid(*route[0])+.09
        samples=sh.get_coordinates(g.segmentize(4))
        d=np.r_[0.,np.hypot(*np.diff(samples,axis=0).T).cumsum()]
        fits[g.wkb]=(d,y+(ships[name]['y']-y)*(d/d[-1]),samples)
        roads.append((g,1.78,3,'',0,{'highway':'footway','gangway':name}))
    return fits
