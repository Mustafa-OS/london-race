from pyproj import Transformer
from shapely.geometry import Polygon
FULL=(-.195,51.480,.006,51.557)
PLAY=(-.176,51.498,-.072,51.516)
transform=Transformer.from_crs(4326,27700,always_xy=True).transform

def to_local(lon,lat):
    x,y=transform(lon,lat)
    return x-530500,179650-y

def bounds(b):
    w,s,e,n=b
    return Polygon([to_local(x,y) for x,y in [(w,s),(e,s),(e,n),(w,n)]])
