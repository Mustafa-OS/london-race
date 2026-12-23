from coords import to_local
from heights import building_height
from pathlib import Path
import math, json

def test_coords():
    a=to_local(-.1246,51.5007)
    b=to_local(-.1196,51.5033)
    assert b[0]>a[0] and b[1]<a[1]
    assert abs(math.dist(a,b)-451)<10

def test_height():
    assert building_height({'height':'96.3 m'},[1])==96.3
    assert building_height({'building:levels':'5'},[])==16
    assert building_height({'height':'tall'},[20,20,float('nan')])==20
    assert building_height({},[])==9

def test_world():
    p=Path('public')
    data=json.loads((p/'tiles/index.json').read_text())
    assert data['buildings']>=125000
    assert len(data['tiles'])>200
    assert data['bridges'] and min(data['bridges'])>data['water']
    for key in data['tiles']:
        folder=p/'tiles'/key
        for detail in ('near','mid','far'):
            assert (folder/(detail+'.glb')).read_bytes()[:4]==b'glTF'
        assert (folder/'collision.bin').stat().st_size>0
    roads=json.loads((p/'map/roads.json').read_text())
    places=json.loads((p/'map/places.json').read_text())
    adj=[set() for _ in roads['nodes']]
    for i,j,*_ in roads['edges']:
        adj[i].add(j)
        adj[j].add(i)
    reached=set()
    todo=[0]
    while todo:
        i=todo.pop()
        if i not in reached:
            reached.add(i)
            todo.extend(adj[i]-reached)
    assert len(reached)==len(adj)
    assert len(places['landmarks'])>=14
    for x,z in places['landmarks'].values():
        assert min(math.hypot(x-a,z-b) for a,b in roads['nodes'])<350
