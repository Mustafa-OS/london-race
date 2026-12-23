"""Offline street and foliage bakes using the installed meshoptimizer package.
From the repository root, run .venv/Scripts/python.exe pipeline/art_props.py.
Use --check to test the committed GLBs without the local CC0 sources.
"""
import argparse
from io import BytesIO
import json
from pathlib import Path
import struct
import subprocess

import numpy as np
from PIL import Image, ImageDraw

RAW = Path('assets/ten/models')
OUTPUT = Path('public/materials/props')


class Source:
    """Read only the bounded position, normal, UV and index arrays."""
    def __init__(self, name):
        self.root = RAW / name
        self.name = name
        self.data = json.loads((self.root / (name + '.gltf')).read_bytes())
        self.buffer = (self.root / (name + '.bin')).read_bytes()

    def read(self, i):
        a = self.data['accessors'][i]
        v = self.data['bufferViews'][a['bufferView']]
        if 'byteStride' in v or v['buffer'] != 0:
            raise ValueError('Unexpected vertex layout')
        dtype = {5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]
        dim = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]
        start = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(self.buffer, dtype, dim * a['count'], start).reshape(-1, dim)

    def primitive(self, node, slot=0):
        n = self.data['nodes'][node]
        return self.data['meshes'][n['mesh']]['primitives'][slot]

    def positions(self, slot):
        return self.read(self.primitive(0, slot)['attributes']['POSITION'])

    def geometry(self, node, slot=0):
        n = self.data['nodes'][node]
        p = self.primitive(node, slot)
        pos, normal, uv = (self.read(p['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0'))
        indices = self.read(p['indices']).reshape(-1)
        if 'rotation' in n:
            x, y, z, w = n['rotation']
            skew = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
            rotation = np.eye(3) + 2 * (w * skew + skew @ skew)
            pos, normal = pos @ rotation.T, normal @ rotation.T
        pos = pos * n.get('scale', 1) + n.get('translation', 0)
        return pos, normal, uv, indices

# Keep all network and script handling out of this bake. Only numeric vertex
# arrays are sent to the installed simplifier, never source filenames or JSON.
SIMPLIFY = """
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as m } from 'meshoptimizer';
await m.ready;
const buf = readFileSync(0);
const data = buf.buffer.slice(buf.byteOffset, buf.byteOffset+buf.length);
const [n, target] = new Uint32Array(data, 0, 2);
const p = new Float32Array(data,8,n*3);
const a = new Float32Array(data,8+12*n,n*5);
const i = new Uint32Array(data,8+32*n);
const [result] = m.simplifyWithAttributes(i, p, 3, a, 5, [.015,.015,.015,.04,.04],
    null, target*3, 1, ['Permissive','Prune','RegularizeLight']);
writeFileSync(1,new Uint8Array(result.buffer,result.byteOffset,result.byteLength));
"""


def simplify(geom, limit):
    p, n, uv, idx = geom
    if len(idx) > 3 * limit:
        data = (struct.pack('<II', len(p), limit) + p.astype('<f4').tobytes() +
                np.hstack([n, uv]).astype('<f4').tobytes() + idx.astype('<u4').tobytes())
        run = subprocess.run(['node', '--input-type=module', '-e', SIMPLIFY],
                             input=data, stdout=subprocess.PIPE, check=True)
        idx = np.frombuffer(run.stdout, '<u4')
        if len(idx) > 3 * limit or not len(idx):
            raise ValueError(f'Could only reach {len(idx)//3} of {limit} tris')
    keep, mapping = np.unique(idx, return_inverse=True)
    return p[keep], n[keep], uv[keep], mapping


def merge(parts):
    p, n, uv, idx = zip(*parts)
    shifts = np.cumsum([0] + [len(pos) for pos in p])
    return np.vstack(p), np.vstack(n), np.vstack(uv), np.concatenate(
        [t.astype(int) + shift for t, shift in zip(idx, shifts)])


class Prop:
    """Write GLBs with embedded images, no loader extensions."""
    def __init__(self, name):
        self.name = name
        self.binary = bytearray()
        self.mesh = {'primitives': []}
        self.doc = dict(asset={'version': '2.0'}, scenes=[dict(nodes=[0])], scene=0,
                        nodes=[dict(mesh=0, name=name)], meshes=[self.mesh], accessors=[],
                        bufferViews=[], textures=[], images=[], materials=[])
        self.triangles = 0

    def view(self, data):
        idx = len(self.doc['bufferViews'])
        self.doc['bufferViews'].append(dict(buffer=0, byteOffset=len(self.binary), byteLength=len(data)))
        self.binary.extend(data)
        self.binary.extend(bytes(-len(data) % 4))
        return idx

    def array(self, array, fmt, component, **extra):
        packed = np.asarray(array, {5123: '<u2', 5126: '<f4', 5121: 'u1'}[component])
        if not np.all(np.isfinite(packed)):
            raise ValueError('Non-finite attribute')
        idx = len(self.doc['accessors'])
        self.doc['accessors'].append(dict(bufferView=self.view(packed.tobytes()), type=fmt,
                                          componentType=component, count=len(array), **extra))
        return idx

    def texture(self, img):
        out = BytesIO()
        ext = 'png' if img.mode == 'RGBA' else 'jpeg'
        img.save(out, format=ext, optimize=True, quality=84)
        i = len(self.doc['images'])
        self.doc['images'].append(dict(bufferView=self.view(out.getvalue()), mimeType='image/' + ext))
        self.doc['textures'].append(dict(source=i))
        return dict(index=i)

    def material(self, asset, stem, size=512):
        def tex(channel):
            path = asset.root / 'textures' / f'{stem}_{channel}_1k.jpg'
            with Image.open(path, formats=['JPEG']) as im:
                return self.texture(im.convert('RGB').resize((size, size), Image.Resampling.LANCZOS))
        return dict(name=stem, pbrMetallicRoughness=dict(baseColorTexture=tex('diff'),
                                                        metallicRoughnessTexture=tex('arm')),
                    normalTexture=tex('nor_gl'), doubleSided=True)

    def add(self, geom, material, colors=None):
        p, n, uv, idx = geom
        if len(p) > 65535 or idx.min() < 0 or idx.max() >= len(p) or len(idx) % 3:
            raise ValueError('Invalid index buffer')
        self.triangles += len(idx) // 3
        p = np.asarray(p, dtype='<f4')
        attr = dict(POSITION=self.array(p, 'VEC3', 5126, min=p.min(0).tolist(), max=p.max(0).tolist()),
                    NORMAL=self.array(n, 'VEC3', 5126), TEXCOORD_0=self.array(uv, 'VEC2', 5126))
        if colors is not None:
            attr['COLOR_0'] = self.array(colors, 'VEC4', 5121, normalized=True)
        self.mesh['primitives'].append(dict(material=len(self.doc['materials']),
                                             indices=self.array(idx, 'SCALAR', 5123), attributes=attr))
        self.doc['materials'].append(material)

    def write(self, limit=2000):
        if self.triangles >= limit:
            raise ValueError(f'{self.name} exceeded target with {self.triangles} tris')
        self.doc['buffers'] = [dict(byteLength=len(self.binary))]
        meta = json.dumps(self.doc, separators=(',', ':'), allow_nan=False).encode()
        meta += b' ' * (-len(meta) % 4)
        size = 28 + len(meta) + len(self.binary)
        OUTPUT.mkdir(parents=True, exist_ok=True)
        path = OUTPUT / (self.name + '.glb')
        with path.open('wb') as f:
            f.write(struct.pack('<4sIII4s', b'glTF', 2, size, len(meta), b'JSON'))
            f.write(meta)
            f.write(struct.pack('<I4s', len(self.binary), b'BIN\0'))
            f.write(self.binary)
        print(f'{self.name}: {self.triangles} triangles, {size:,} bytes')


def furniture():
    for name, source, budget in [('bench', 'painted_wooden_bench', 800),
                                 ('barrier', 'concrete_road_barrier_02', 950),
                                 ('lamp', 'street_lamp_01', 1610),
                                 ('wall-lamp', 'street_lamp_02', 1560)]:
        obj = Prop(name)
        raw = Source(source)
        geom = simplify(raw.geometry(0), budget)
        if name == 'barrier':
            geom[0][:, 1] -= geom[0][:, 1].min()
        obj.add(geom, obj.material(raw, source))
        if 'lamp' in name:
            # Frosted lamp glass, with its warm luminous surface at dusk.
            glass = dict(name='Lantern', emissiveFactor=[1., .56, .21],
                         pbrMetallicRoughness=dict(baseColorFactor=[.9, .73, .47, 1.],
                                                   metallicFactor=0, roughnessFactor=.3))
            obj.add(simplify(raw.geometry(0, 1), 220), glass)
        obj.write()

    obj = Prop('bin')
    raw = Source('metal_trash_can')
    pieces = [simplify(raw.geometry(i), 1180 if i == 2 else 135) for i in (0, 2, 3)]
    # Refit the detached lid.
    raw.data['nodes'][1].update(rotation=[0, 0, 0, 1], translation=[.5, .89, 0])
    pieces.append(simplify(raw.geometry(1), 390))
    geom = merge(pieces)
    geom[0][:, 0] -= .5
    obj.add(geom, obj.material(raw, raw.name))
    obj.write()

    obj = Prop('seating')
    raw = Source('modular_street_seating')
    for mat, limits in [('timber', {9: 408, 10: 176}), ('armrests', {0: 48, 7: 96, 8: 96}),
                        ('supports', {1: 210, 2: 210, 3: 175, 5: 115, 6: 115})]:
        # The supplier lays unassembled modules out on a grid. Fit both
        # ends under the 1.84 m seat and align supports with the back rails.
        offsets = {0: (0, .1), 1: (-.205, 0), 2: (.205, 0), 3: (0, .1),
                   5: (.068, 0), 6: (-.068, 0), 7: (.205, -.125), 8: (-.205, -.125)}
        parts = []
        for i, limit in limits.items():
            part = simplify(raw.geometry(7 if i == 8 else i), limit)
            dx, dy = offsets.get(i, (0, 0))
            if i == 8:
                dx += 2.32
            part[0][:, :2] += [dx, dy]
            parts.append(part)
        geom = merge(parts)
        geom[0][:, 0] += 1.16
        obj.add(geom, obj.material(raw, raw.name + '_' + mat, 512 if mat == 'timber' else 256))
    obj.write()


def leaf_atlas():
    """Four different sprays assembled from the scanned broadleaf sheet."""
    path = RAW / 'island_tree_01/textures/island_tree_01_leaves_diff_1k.jpg'
    rng = np.random.default_rng(37)
    atlas = Image.new('RGBA', (512, 512), (80, 112, 42, 0))
    with Image.open(path, formats=['JPEG']) as im:
        pix = np.asarray(im)
    leaves = []
    for i in range(5):
        rgb = pix[:468, i * 205:(i + 1) * 205]
        mask = rgb[:, :, 1] > 23
        color = np.clip(rgb * [1.27, 1.45, 1.65], 0, 255).astype('uint8')
        leaf = Image.fromarray(np.dstack([color, mask.astype('uint8') * 255]))
        leaves.append(leaf.crop(leaf.getbbox()))
    for q in range(4):
        tile = Image.new('RGBA', (512, 512), (80, 112, 42, 0))
        draw = ImageDraw.Draw(tile)
        for branch, (x, y) in enumerate([(112, 162), (389, 250), (290, 76), (218, 177)]):
            end = np.array([x, y]) + rng.integers(-32, 32, 2)
            root = np.array([256., 484.])
            draw.line([tuple(root), tuple(end)], fill=(88, 76, 51), width=4)
            tilt = np.arctan2(end[0] - root[0], root[1] - end[1])
            for i in range(13):
                angle = tilt + (-1) ** i * rng.uniform(.65, 1.42)
                length = int(rng.uniform(91, 165))
                leaf = leaves[rng.integers(len(leaves))]
                leaf = leaf.resize((int(length * rng.uniform(.5, .76)), length),
                                   Image.Resampling.LANCZOS)
                leaf = leaf.rotate(-np.degrees(angle), Image.Resampling.BICUBIC, expand=True)
                center = root + (.16 + .071 * i) * (end - root)
                center += np.array([np.sin(angle), -np.cos(angle)]) * length * .42
                tile.alpha_composite(leaf, tuple(np.rint(center - np.array(leaf.size) * .5).astype(int)))
        # Inset the contour from the edges so neighbouring sprays cannot
        # leak into each other at the first few mip levels.
        atlas.alpha_composite(tile.resize((248, 248), Image.Resampling.LANCZOS),
                              (4 + q % 2 * 256, 4 + q // 2 * 256))
    return atlas


def normalized(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def clusters(points, count):
    """Separate lobes of the source canopy, without imposing a sphere."""
    result = points[np.linspace(0, len(points) - 1, count, dtype=int)]
    for _ in range(5):
        nearest = np.argmin(((points[:, None] - result) ** 2).sum(axis=2), axis=1)
        groups = [points[nearest == i] for i in range(count)]
        result = np.array([g.mean(axis=0) if len(g) else result[i] for i, g in enumerate(groups)])
    return zip(result, groups)


def limb(start, end, radius, rng):
    """Bent taper with a four-sided section and a single UV seam."""
    axis = normalized(end - start)
    u = normalized(np.cross(axis, [0, 1, .13]))
    v = np.cross(axis, u)
    theta = np.linspace(0, np.pi * 2, 5)[:, None]
    ring = np.cos(theta) * u + np.sin(theta) * v
    midpoint = (end + start) / 2 + rng.uniform(-.12, .12, 3) * np.linalg.norm(end - start)
    centers = [start - axis * radius, midpoint, end]
    pos = np.vstack([c + ring * radius * r for c, r in zip(centers, [1., .68, .24])])
    normals = np.tile(ring, (3, 1))
    uv = np.array([[x / 4 * .48 + .51, y] for y in (.01, .5, .99) for x in range(5)])
    indices = [k + i for k in (0, 1, 2, 3, 5, 6, 7, 8) for i in (0, 1, 5, 1, 6, 5)]
    return pos, normals, uv, np.array(indices)


def crown(points, count, height, rng, anchors, size=1.):
    # Distribute sprays throughout the actual leaf volume. Each spray has
    # its own angle, size, tone and normal, including views from above.
    centers = points[rng.choice(len(points), count, replace=False)]
    widths = size * height * rng.uniform(.067, .121, (count, 1))

    # A few sparse outliers from the source can appear suspended once the
    # millions of tiny twigs are removed. Flood from the retained branch
    # tips, keeping only overlapping clusters in the simplified crown.
    offsets = centers[:, None] - np.array(anchors)
    attached = (np.sum(offsets ** 2, axis=-1) < (.33 * widths) ** 2).any(axis=1)
    distances = sum((a[:, None] - a[None, :]) ** 2 for a in centers.T)
    adjacent = distances < (.24 * (widths + widths.T)) ** 2
    while True:
        more = adjacent[attached].any(axis=0) & ~attached
        if not more.any():
            break
        attached |= more
    centers, widths = centers[attached], widths[attached]
    count = len(centers)
    outward = normalized(centers - points.mean(axis=0))
    front = normalized(rng.normal(size=centers.shape) + .5 * outward)
    across = normalized(np.cross(front, rng.normal(size=centers.shape)))
    up = np.cross(front, across)
    u, v = across * widths / 2, up * widths / 2
    pos = np.stack([centers - u - v, centers + u - v, centers + u + v, centers - u + v], axis=1)
    dirs = normalized(front + .5 * outward + [0, .4, 0])
    normals = normalized(dirs[:, None] + (pos - centers[:, None]) / widths[:, None] * .7)
    uv = (np.array([[0, 1], [1, 1], [1, 0], [0, 0]]) + rng.integers(0, 2, (count, 1, 2))) * .5
    idx = np.arange(count)[:, None] * 4 + [0, 1, 2, 0, 2, 3]
    exposure = np.clip(.42 + centers[:, 1:2] / height * .63, .5, 1)
    color = rng.uniform(.74, 1.12, (count, 1)) * exposure * [203, 234, 257]
    rgb = np.column_stack([color.clip(0, 255), np.full(count, 255)])
    geom = pos.reshape(-1, 3), normals.reshape(-1, 3), uv.reshape(-1, 2), idx.flatten()
    return geom, np.repeat(rgb, 4, axis=0)


def layered_atlas(atlas, rng):
    """At mid distance a branch carries several small sprays per face."""
    result = Image.new('RGBA', (256, 256), (80, 112, 42, 0))
    for x in (0, 128):
        for y in (0, 128):
            tile = Image.new('RGBA', (128, 128), (80, 112, 42, 0))
            for px, py in [(32, 82), (96, 80), (42, 35), (80, 30), (34, 52), (89, 55), (64, 84), (64, 62)]:
                i, j = 256 * rng.integers(0, 2, 2)
                sprite = atlas.crop((i, j, i + 256, j + 256))
                angle = rng.uniform(-52, 52)
                sprite = sprite.resize((64, 64), Image.Resampling.LANCZOS)
                sprite = sprite.rotate(angle, Image.Resampling.BICUBIC)
                tile.alpha_composite(sprite, (px - 32, py - 32))
            result.alpha_composite(tile, (x, y))
    return result


def single_draw(obj, stems, sprays, colors, bark, leaves):
    image = Image.new('RGBA', (512, 256))
    image.paste(bark.resize((256, 256), Image.Resampling.LANCZOS), (0, 0))
    image.paste(leaves.resize((256, 256), Image.Resampling.LANCZOS), (256, 0))
    stems[2][:, 0] *= .5
    sprays[2][:, 0] = .5 + .5 * sprays[2][:, 0]
    tint = np.vstack([np.full((len(stems[0]), 4), 255), colors])
    material = dict(name='Crown', alphaMode='MASK', alphaCutoff=.31, doubleSided=True,
                    pbrMetallicRoughness=dict(baseColorTexture=obj.texture(image),
                                              metallicFactor=0, roughnessFactor=.86))
    obj.add(merge([stems, sprays]), material, tint)


def spray_atlas(large):
    """Fine side shoots rooted at the bottom centre of each quadrant."""
    path = RAW / 'island_tree_01/textures/island_tree_01_leaves_diff_1k.jpg'
    rng = np.random.default_rng(731)
    atlas = Image.new('RGBA', (512, 512), (65, 91, 42, 0))
    with Image.open(path, formats=['JPEG']) as im:
        pix = np.asarray(im)
    leaves = []
    # Measure the individual leaves, avoiding slices through neighbouring
    # leaves. Retain the veins and the holes in the scanned edges.
    for x, end in [(0, 162), (162, 358), (358, 510), (510, 684), (684, 851)]:
        rgb = pix[:430, x:end]
        mask = rgb[:, :, 1] > 23
        color = np.clip(rgb * [1.09, 1.24, 1.78] + [1, 3, 6], 0, 255).astype('uint8')
        leaf = Image.fromarray(np.dstack([color, mask.astype('uint8') * 255]))
        leaves.append(leaf.crop(leaf.getbbox()))

    for q in range(4):
        tile = Image.new('RGBA', (512, 512), (65, 91, 42, 0))
        draw = ImageDraw.Draw(tile)
        count = 9 if large else 6
        previous = (256, 511)
        for j in range(count):
            t = (j + .5) / count
            sign = 1 if j % 2 else -1
            # Each side shoot connects to the main twig.
            fork = np.array([256 + 32 * np.sin(t * 4 + q), 501 - 286 * t])
            end = np.array([256 + sign * (1 - t ** 2) * rng.uniform(144, 200),
                            322 - 272 * t + rng.uniform(-39, 23)])
            draw.line([previous, tuple(fork), tuple(end)],
                      fill=(80, 68, 44), width=4 if j < 2 else 3)
            previous = tuple(fork)
            tilt = np.arctan2(end[0] - fork[0], fork[1] - end[1])
            buds = 18 if large else 15
            for i in range(buds):
                angle = tilt + (-1) ** i * rng.uniform(.46, 1.5)
                length = int(rng.uniform(31, 52) if large else rng.uniform(39, 68))
                leaf = leaves[rng.integers(len(leaves))]
                leaf = leaf.resize((int(length * rng.uniform(.43, .78)), length),
                                   Image.Resampling.LANCZOS)
                leaf = leaf.rotate(-np.degrees(angle), Image.Resampling.BICUBIC, expand=True)
                center = fork + (i + .5) / buds * (end - fork)
                center += np.array([np.sin(angle), -np.cos(angle)]) * length * .405
                tile.alpha_composite(leaf, tuple(np.rint(center - np.array(leaf.size) * .5).astype(int)))
        atlas.alpha_composite(tile.resize((248, 252), Image.Resampling.LANCZOS),
                              (4 + q % 2 * 256, 4 + q // 2 * 256))
    return atlas


def bough(path, radii, sides, joints, rng):
    """Sweep a limb with a common centre at every child attachment."""
    axis = normalized(np.gradient(path, axis=0))
    if path[0, 1] == 0:
        axis[0] = [0, 1, 0]
    angles = np.linspace(0, 2 * np.pi, sides + 1)[:, None]
    flutes = rng.uniform(.88, 1.12, (sides + 1, 1))
    flutes[-1] = flutes[0]
    radial = normalized(np.cross(axis[0], [0, 0, 1]))
    pos, norm, uv, indices = [], [], [], []
    for i, (center, r) in enumerate(zip(path, radii)):
        lateral = normalized(np.cross(axis[i], radial))
        radial = np.cross(lateral, axis[i])
        ring = np.cos(angles) * radial + np.sin(angles) * lateral
        start = len(pos)
        if r:
            flare = 1 + (flutes - 1) * (2 if path[0, 1] == 0 and i < 2 else 1)
            pos.extend(center + r * ring * flare)
            norm.extend(ring)
            uv.extend((j / sides * .95 + .025, .027 + i / len(path)) for j in range(sides + 1))
            if i:
                for j in range(sides):
                    a, b = last + j, start + j
                    indices.extend([a, a + 1, b, a + 1, b + 1, b])
        if i in joints or not r:
            # An internal disk also keeps the fork closed at grazing angles.
            cap = len(pos)
            pos.append(center)
            norm.append(-axis[i] if i == 0 else axis[i])
            uv.append((.5, .5))
            for j in range(sides):
                k = (start if r else last) + j
                indices.extend([cap, k + 1, k] if i == 0 else [cap, k, k + 1])
        last = start
    return np.array(pos), np.array(norm), np.array(uv), np.array(indices)


def branch_path(base, end, count, rng):
    """Small lateral kinks and a rising outer tip, preserving both joints."""
    t = np.linspace(0, 1, count)[:, None]
    offset = rng.normal([0., -.09, 0.], [.044, .031, .044], (count, 3))
    path = base + t * (end - base) + np.sin(t * np.pi) * offset * np.linalg.norm(end - base)
    path[0], path[-1] = base, end
    return path


def tree_structure(samples, height, seed, low):
    """Fit a continuous branching skeleton to clusters of scanned leaves.

    The two resolutions share the trunk, primary forks and all 20 outer
    boughs. Only the close mesh has the last generation of thin twigs.
    """
    rng = np.random.default_rng(seed)
    groups = sorted(clusters(samples, 5), key=lambda item: item[0][1])
    trunk = np.array([[0, 0, 0], [.003, .021, -.002], [.007, .065, -.006],
                      [.001, .152, -.003], [-.009, .24, .006], [-.011, .277, .012],
                      [-.012, .316, .007], [-.007, .362, .009], [.009, .42, .012]]) * height
    trunk[:, [0, 2]] *= rng.uniform(-1.45, 1.45, (1, 2))
    trunk[:, [0, 2]] += (trunk[:, 1:2] ** 1.32 / height ** .32) * rng.uniform(-.14, .14, (1, 2))
    trunk[-1] += (groups[-1][0] - trunk[-1]) * .147
    girth = height * np.array([.046, .039, .033, .029, .027, .025, .022, .018, .014])
    # Independent sources of randomness keep the low-detail scaffold aligned
    # even when the number of sides or the density of small twigs changes.
    shape = np.random.default_rng(seed + 100)
    wood = [bough(trunk, girth, 5 if low else 11, range(4, 9), shape)]
    sprays = []
    for index, (center, group) in enumerate(groups):
        base = trunk[index + 4]
        joint = base * .36 + center * .64
        main = branch_path(base, joint, 5, rng)
        widths = height * np.array([.015, .014, .0115, .009, .0064])
        subgroups = list(clusters(group, 4))
        subgroups.sort(key=lambda item: np.linalg.norm(item[0] - base))
        if low:
            wood.append(bough(main[::2], widths[::2], 3, [0, 1, 2], shape))
        else:
            wood.append(bough(main, widths, 6, [0, 2, 4], shape))
        for j, (tip, cluster) in enumerate(subgroups):
            start = main[2 if j == 0 else 4]
            path = branch_path(start, tip, 4, rng)
            if low:
                wood.append(bough(path[::3], [height * .006, 0], 3, [0], shape))
                sprays.append((np.tile(tip, (11, 1)), cluster))
                continue
            radii = height * np.array([.0068, .0056, .0043, .0033])
            wood.append(bough(path, radii, 4, [0, 2, 3], shape))
            twigs = sorted(clusters(cluster, 5), key=lambda item: np.linalg.norm(item[0] - start))
            for k, (bud, scatter) in enumerate(twigs):
                route = branch_path(path[2 if k < 2 else 3], bud, 3, shape)
                twig = bough(route, [height * .0029, height * .0017, 0], 3, [0], shape)
                wood.append(twig)
                # Stagger shoots between the tip and the three vertices
                # on the final bend. Avoid a flat radial fan at every tip.
                bend = twig[0][-5:-2]
                sprouts = np.vstack([np.tile(bud, (10, 1)), np.repeat(bend, [3, 2, 2], axis=0)])
                sprays.append((sprouts, scatter))
    return merge(wood), sprays


def shoots(sprays, height, seed, low):
    """Seat each alpha-cut spray on the bend or tip of a tapered twig."""
    rng = np.random.default_rng(seed)
    roots = np.vstack([p for p, _ in sprays])
    target = np.vstack([group[rng.choice(len(group), len(p))] for p, group in sprays])
    growth = (target - roots) + rng.normal(0, height * .017, roots.shape)
    span = np.linalg.norm(growth, axis=1, keepdims=True)
    scale = 2.24 if low else 1.
    length = np.clip(span * 1.42, height * scale * .065, height * scale * .153)
    axis = normalized(growth)
    across = normalized(np.cross(axis, rng.normal(size=roots.shape)))
    normal = np.cross(across, axis)
    u, v = across * length * rng.uniform(.4, .59, length.shape), axis * length
    curl = normal * length * rng.uniform(-.15, .15, length.shape)
    pos = np.stack([roots - u, roots + u, roots + v + u + curl, roots + v - u - curl], axis=1)

    center = roots + .54 * v
    outward = normalized(center - roots.mean(axis=0))
    dirs = normalized(.46 * normal + .87 * outward + [0, .66, 0])
    normals = normalized(dirs[:, None] + (pos - center[:, None]) / length[:, None] * .69)
    count = len(roots)
    uv = (np.array([[0, 1], [1, 1], [1, 0], [0, 0]]) + rng.integers(0, 2, (count, 1, 2))) * .5
    idx = np.arange(count)[:, None] * 4 + [0, 1, 2, 0, 2, 3]
    # The interior is sheltered from the sky. Along each twig the fresh
    # growth at its ends is lighter than the leaves tucked into the crown.
    open_sky = np.clip(center[:, 1:2] / height + .09, .45, 1.08)
    color = rng.uniform(.72, 1.08, (count, 1)) * open_sky * [193, 234, 244]
    gradient = np.array([.67, .67, 1.13, 1.13])[None, :, None]
    colors = (color[:, None] * gradient).reshape(-1, 3)
    tint = np.column_stack([colors.clip(0, 255), np.full(count * 4, 255)])
    geom = pos.reshape(-1, 3), normals.reshape(-1, 3), uv.reshape(-1, 2), idx.flatten()
    return geom, tint


def tree(name, source, size, seed, radius, bounds):
    raw = Source(source)
    large = source == 'jacaranda_tree'
    leaves = raw.positions(2 if large else 1)
    sample = np.random.default_rng(seed).choice(len(leaves), 16000, replace=False)
    samples = leaves[sample].astype(float)
    # Keep the existing bounds and clearance of each species. This also
    # preserves the asymmetric crown offset used by the collision system.
    lower, upper = np.array(bounds)
    span = upper - lower
    samples = lower + (.083 + .834 * (samples - samples.min(axis=0)) / np.ptp(samples, axis=0)) * span
    atlas = spray_atlas(large)
    for low in [False, True]:
        obj = Prop(name + ('-low' if low else ''))
        stems, sprays = tree_structure(samples, size, seed, low)
        geom, tint = shoots(sprays, size, seed + 10, low)
        ratio = span / np.ptp(geom[0], axis=0)
        offset = lower - geom[0].min(axis=0) * ratio
        for points in (stems[0], geom[0]):
            weight = np.clip(points[:, 1:2] / geom[0][:, 1].min(), 0, 1)
            points += weight * (points * (ratio - 1) + offset)
        # An uneven flare must remain inside the foot collision post.
        trunk = stems[0]
        radial = np.linalg.norm(trunk[:, [0, 2]], axis=1)
        outside = (trunk[:, 1] < lower[1]) & (radial > radius)
        factor = radius / radial[outside]
        trunk[outside, 0] *= factor
        trunk[outside, 2] *= factor
        if low:
            with Image.open('public/materials/bark/color.jpg', formats=['JPEG']) as bark:
                layered = layered_atlas(atlas, np.random.default_rng(seed + 20))
                single_draw(obj, stems, geom, tint, bark, layered)
            obj.write(800)
        else:
            # The renderer projects the existing scanned bark layers in
            # world space, so the mesh needs no duplicate embedded textures.
            wood = dict(name='Bark', pbrMetallicRoughness=dict(baseColorFactor=[.087, .067, .044, 1.],
                        metallicFactor=0, roughnessFactor=.87))
            obj.add(stems, wood)
            foliage = dict(name='Leaves', alphaMode='MASK', alphaCutoff=.32, doubleSided=True,
                           pbrMetallicRoughness=dict(baseColorTexture=obj.texture(atlas),
                                                     metallicFactor=0, roughnessFactor=.84))
            obj.add(geom, foliage, tint)
            obj.write(6000)


def trees():
    tree('tree1', 'island_tree_01', 9.4, 24, .539, [[-4.317, 2.646, -4.045], [4.335, 9.872, 3.407]])
    tree('tree2', 'island_tree_02', 8., 25, .459, [[-3.303, 2.434, -2.122], [3.533, 8.16, 5.121]])
    tree('tree3', 'jacaranda_tree', 14.5, 26, .979, [[-8.661, 2.3, -5.295], [8.107, 15.091, 7.385]])


def vegetation():
    trees()
    atlas = leaf_atlas()
    # The fourth source grows sideways along the ground. Use its canopy
    # for a low park shrub with several stems rising from the same root.
    obj = Prop('shrub')
    raw = Source('island_tree_03')
    rng = np.random.default_rng(27)
    samples = raw.positions(1)[::160].astype(float)
    samples -= samples.min(axis=0)
    samples *= np.array([1.5, .89, 1.3]) / np.ptp(samples, axis=0)
    samples += [-.75, .2, -.65]
    tips = [c for c, _ in clusters(samples, 13)]
    stems = merge([limb(np.zeros(3), t, .02, rng) for t in tips])
    stems[0][:, 1] = np.maximum(stems[0][:, 1], 0)
    sprays, tint = crown(samples, 292, 1.12, rng, tips, 3.2)
    with Image.open(raw.root / 'textures/island_tree_03_branches_diff_1k.jpg', formats=['JPEG']) as bark:
        single_draw(obj, stems, sprays, tint, bark, atlas)
    obj.write(800)



def check():
    """Validate actual packed assets, including the mid-distance swap bounds."""
    trees = ['tree1', 'tree2', 'tree3']
    props = ['bench', 'seating', 'bin', 'lamp', 'wall-lamp', 'barrier', 'shrub']
    bounds = {}
    for name in props + trees + [t + '-low' for t in trees]:
        blob = (OUTPUT / (name + '.glb')).read_bytes()
        magic, version, size, length, tag = struct.unpack_from('<4sIII4s', blob)
        if (magic, version, size, tag) != (b'glTF', 2, len(blob), b'JSON'):
            raise ValueError(f'Invalid GLB header in {name}')
        doc = json.loads(blob[20:20 + length])
        binary = memoryview(blob)[28 + length:]

        def view(i):
            v = doc['bufferViews'][i]
            start = v['byteOffset']
            return binary[start:start + v['byteLength']]

        def attribute(i, dtype):
            a = doc['accessors'][i]
            return np.frombuffer(view(a['bufferView']), dtype).reshape(a['count'], -1)

        mesh, = doc['meshes']
        parts = mesh['primitives']
        count = 0
        vertices = []
        for part in parts:
            attrs = part['attributes']
            points = attribute(attrs['POSITION'], '<f4')
            normals = attribute(attrs['NORMAL'], '<f4')
            indices = attribute(part['indices'], '<u2')
            if not np.isfinite(points).all() or indices.max() >= len(points) or indices.size % 3:
                raise ValueError(f'Invalid mesh in {name}')
            if normals.shape != points.shape or not np.allclose(np.linalg.norm(normals, axis=1), 1, atol=.001):
                raise ValueError(f'Invalid normals in {name}')
            vertices.append(points)
            count += indices.size // 3
        for image in doc['images']:
            with Image.open(BytesIO(view(image['bufferView'])), formats=['JPEG', 'PNG']) as img:
                img.verify()
        pos = np.vstack(vertices)
        bounds[name] = np.array([pos.min(axis=0), pos.max(axis=0)])
        if name != 'wall-lamp' and abs(bounds[name][0, 1]) > .001:
            raise ValueError(f'{name} does not sit on the ground')
        low = name.endswith('-low')
        limit = 800 if low else (6000 if name in trees else 2000)
        if count >= limit:
            raise ValueError(f'{name} has {count} triangles, expected under {limit}')
        if low and (len(parts) != 1 or not np.allclose(bounds[name], bounds[name[:-4]], atol=.001)):
            raise ValueError(f'{name} must fit the near tree bounds in one draw')
    print(f'Validated {len(bounds)} embedded GLBs')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    if not parser.parse_args().check:
        furniture()
        vegetation()
    check()
