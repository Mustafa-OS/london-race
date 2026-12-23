"""Compact city field for tracing rays in shop windows and curtain walls.

Work from the same elevation schedules as the tile worker, including party
walls and the local floor level. The texel gives a real line in plan, not
a hit rounded to 2 m. One RGBA8 texel is a plane angle, a repeating plane
offset, eave height above datum, architectural family and march distance.
"""
from pathlib import Path
import gzip
import json
import math
import numpy as np

WIDTH, HEIGHT, STEP = 4096, 1536, 2
WEST, NORTH = -4096, -2176


def elevations(root):
    for path in sorted(root.glob('*/near.glb')):
        with path.open('rb') as f:
            count = int.from_bytes(f.read(20)[12:16], 'little')
            yield from json.loads(f.read(count)).get('extras', {}).get('facades', [])


def scatter(rows):
    # Subdivide metre-long samples on the actual segment. A taller facade
    # takes precedence over a shop, wall or outbuilding in the same cell.
    rows = np.asarray([r[:9] for r in rows if r[6] - r[7] > 1.45 and r[7] < (r[4]+r[5])*.5+4])
    rows = rows[np.argsort(rows[:, 6], kind='stable')]
    x, z, u, v = rows[:, :4].T
    count = np.ceil(np.hypot(u-x, v-z)/.79).astype('int32')
    which = np.repeat(np.arange(len(count), dtype='int32'), count)
    t = (np.arange(len(which)) + .5 - (np.cumsum(count)-count)[which])/count[which]
    a, b = x[which] + t*(u-x)[which], z[which] + t*(v-z)[which]
    ix = np.floor((a-WEST)/STEP).astype('int32')
    iz = np.floor((b-NORTH)/STEP).astype('int32')
    ok = (ix >= 0) & (iz >= 0) & (ix < WIDTH) & (iz < HEIGHT)
    ix, iz = ix[ok], iz[ok]
    owner = np.full((HEIGHT, WIDTH), -1, 'int32')
    owner[iz, ix] = which[ok]
    return owner, rows


def spread(owner):
    # Jump flood, clipped instead of wrapped so the map edges stay separate.
    h, w = owner.shape
    y, x = np.indices(owner.shape, dtype=np.int16)
    sx, sy = x.copy(), y.copy()
    dist = np.where(owner >= 0, 0, 1024).astype('int16')
    for step in (8, 4, 2, 1, 1):
        newx, newy = sx.copy(), sy.copy()
        valid = dist < 1024
        for i in (-step, 0, step):
            for j in (-step, 0, step):
                if not (i or j):
                    continue
                a = np.s_[max(0,i):h+min(0,i), max(0,j):w+min(0,j)]
                b = np.s_[max(0,-i):h+min(0,-i), max(0,-j):w+min(0,-j)]
                d = (x[a]-sx[b])**2+(y[a]-sy[b])**2
                use = (d < dist[a]) & valid[b]
                np.copyto(newx[a], sx[b], where=use)
                np.copyto(newy[a], sy[b], where=use)
                np.copyto(dist[a], d, where=use)
        sx, sy = newx, newy
    return owner[sy, sx], np.minimum(31, np.rint(np.sqrt(dist.astype('float32'))*STEP)).astype('uint8')


def pack(owner, rows):
    chosen, metres = spread(owner)
    x, z, u, v, _, _, top, _, family = rows.T
    angle = np.rint(np.arctan2(x-u, v-z) * (256/math.pi)) % 256
    theta = angle * (math.pi/256)
    offset = np.rint(((x+u)*np.cos(theta)+(z+v)*np.sin(theta))*2) % 256
    entries = np.stack([angle, offset, top.round().clip(1,255), family*32], axis=1).astype('uint8')
    field = entries[chosen]
    field[chosen < 0] = 0
    field[:,:,3] += metres
    return field


def bake(root):
    owner, rows = scatter(elevations(root))
    data = pack(owner, rows)
    path = root/'facades.bin.gz'
    path.write_bytes(gzip.compress(data.tobytes(), compresslevel=5, mtime=0))
    print('Glazing', len(rows), 'street elevations,', path.stat().st_size, 'bytes')


if __name__ == '__main__':
    bake(Path(__file__).resolve().parents[1]/'public/tiles')
