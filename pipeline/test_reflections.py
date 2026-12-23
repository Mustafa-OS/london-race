import math
import numpy as np

from reflections import pack, spread


def test_distance_is_local_and_does_not_wrap():
    owner = np.full((42, 44), -1, 'int32')
    owner[4, 2] = 0
    owner[9, 24] = 1
    edges, metres = spread(owner)
    assert metres[7, 6] == 10
    assert edges[8, 18] == 1
    assert edges[9, 43] == -1
    assert metres[4, 43] == 31


def test_trace_records_nearby_wall_plane_height_and_kit():
    a = np.full((24, 24), -1, 'int32')
    a[9, 8] = 0
    records = np.array([[735.75, -182.75, 754.75, -182.75, 7, 7, 34.92, 7, 5]])
    orientation, offset, top, tag = (int(v) for v in pack(a, records)[12, 12])
    theta = orientation * math.pi / 256
    assert top == 35 and tag // 32 == 5 and tag % 32 == 10
    x, z = 740., -178.
    d = (x*math.cos(theta) + z*math.sin(theta) - offset*.25 + 32) % 64 - 32
    assert abs(d - 4.75) < .001
