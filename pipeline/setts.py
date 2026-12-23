"""Flamed granite crossing blocks, a 3.84 m seamless patch with worn arrises."""
from pathlib import Path
import numpy as np
from PIL import Image


def make():
    rng = np.random.default_rng(99643)
    n = 1024
    y, x = np.indices((n, n))

    def noise(span):
        cells = n // span
        a = rng.standard_normal((cells, cells))
        i, j = x // span, y // span
        dx, dy = x / span - i, y / span - j
        m = (i + 1) % cells
        k = (j + 1) % cells
        return (a[j, i]*(1-dx) + a[j, m]*dx)*(1-dy) + (a[k, i]*(1-dx) + a[k, m]*dx)*dy

    fine = noise(1)
    grain = noise(2)
    chip = np.maximum(noise(4) + .3*grain - .64, 0)
    yy = (y + .31*grain + .53*noise(32) + .14*fine) % n
    row = (yy*20/n).astype(int)
    courses = rng.uniform(-.12, .12, 20)
    xx = (x + .37*grain + .46*noise(16) + .22*fine + (courses[row] + (row % 2)*.5)*n/10) % n
    col = (xx*10/n).astype(int)
    u, v = abs(xx%(n/10)-n/20)-n/20+5, abs(yy%(n/20)-n/40)-n/40+5
    joint = np.hypot(np.maximum(0, u), np.maximum(0, v)) + np.minimum(np.maximum(u, v), 0)-4.12
    bevel = np.clip((-joint-chip*1.03)/3, 0, 1)
    stones = rng.uniform(96, 183, (20, 10))[row, col] + noise(32)*7 + grain*9 + fine*13
    fleck = np.where(fine < -1.84, -43, np.where(fine > 1.8, 38, 0))
    face = stones + fleck + noise(8)*4
    intensity = (58 + fine*14)*(1-bevel) + face*bevel
    warm = rng.uniform(-8, 6, (20, 10))[row, col]
    color = np.stack([intensity+warm, intensity, intensity-warm*.61], axis=2)
    rough = 201 - bevel*(64 + .21*(stones-138)) + grain*14 + fine*10
    height = bevel*(1.54+noise(16)*.09) + grain*.077 + fine*.083
    dx, dy = [(np.roll(height, 1, i)-np.roll(height, -1, i))*.5 for i in [1, 0]]
    normal = np.stack([dx, -dy, np.ones_like(dx)], axis=2)
    normal = 127.5 + normal * (127.5/np.linalg.norm(normal, axis=2))[:,:,None]
    target = Path(__file__).resolve().parents[1] / 'public/materials/setts'
    target.mkdir(exist_ok=True)
    for name, pixels in [('color', color), ('normal', normal), ('rough', rough)]:
        Image.fromarray(pixels.clip(0, 255).astype('uint8')).save(target/(name+'.jpg'), quality=90)
    print('Mean linear luminance', np.mean((intensity.clip(0, 255)/255)**2.2))


if __name__ == '__main__':
    make()
