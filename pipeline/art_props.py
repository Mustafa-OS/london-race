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


def low_tree(name, trunk, limbs, bark, foliage, atlas, height, rng):
    """Recluster the near canopy over the same scaffold. One draw per LOD."""
    obj = Prop(name + '-low')
    base = simplify(trunk, 205)
    anchors = []
    branches = [base]
    for start, end in limbs:
        # Use three faces around the circumference and two rings per limb.
        p, n, uv, _ = limb(start, end, .012 * height, rng)
        keep = [0, 1, 3, 4, 10, 11, 13, 14]
        idx = np.array([k + i for k in range(3) for i in (0, 1, 4, 1, 5, 4)])
        branches.append((p[keep], n[keep], uv[keep], idx))
        anchors.append(end)
    stems = merge(branches)
    centers = foliage[0].reshape(-1, 4, 3).mean(axis=1)
    seeds = np.array([c for c, g in clusters(centers, 252) if len(g)])
    sprays, colors = crown(seeds, len(seeds), height, rng, anchors, 2.72)
    # Match both silhouette extents and pavement clearance at the swap.
    pos = sprays[0]
    ratio = np.ptp(foliage[0], axis=0) / np.ptp(pos, axis=0)
    offset = foliage[0].min(axis=0) - pos.min(axis=0) * ratio
    pos[:] = pos * ratio + offset
    tips = np.arange(len(base[0]), len(stems[0])).reshape(-1, 8)[:, 4:]
    stems[0][tips] = stems[0][tips] * ratio + offset
    single_draw(obj, stems, sprays, colors, bark, layered_atlas(atlas, rng))
    obj.write(800)


def tree(name, source, height, width, seed, atlas):
    obj = Prop(name)
    raw = Source(source)
    rng = np.random.default_rng(seed)
    large = source == 'jacaranda_tree'
    trunk = simplify(raw.geometry(0, 1 if large else 0), 1190)
    leaves = raw.positions(2 if large else 1)
    samples = leaves[rng.choice(len(leaves), 16000, replace=False)].astype(float)
    low, high = leaves[:, 1].min(), leaves[:, 1].max()
    ground = trunk[0][:, 1].min()
    scale = width / np.ptp(leaves[:, 0])
    # Lift low coastal crowns to clear a London pavement while preserving
    # the proportions above the first branches. Keep a flared root collar.
    base = trunk[0][trunk[0][:, 1] < ground + .035]
    axis = (base.min(axis=0) + base.max(axis=0)) * .5
    for p in (samples, trunk[0]):
        p[:, [0, 2]] -= axis[[0, 2]]
        p[:, 1] = np.interp(p[:, 1], [ground, low, high], [0, 2.5 + height * .055, height])
        taper = .67 + .33 * np.clip(p[:, 1:2] / 2.6, 0, 1)
        p[:, [0, 2]] *= scale * taper
    trunk[0][trunk[0][:, 1] < .08, 1] = 0
    trunk[2][:, 0] *= .5
    branches = []
    tips = []
    limbs = []
    for center, group in clusters(samples, 14):
        if len(group) < 16:
            continue
        base = center - [0, height * .085, 0]
        match = np.linalg.norm(trunk[0] - base, axis=1).argmin()
        start = trunk[0][match]
        junction = start * .24 + center * .76
        limbs.append((start, center))
        branches.append(limb(start, junction, height * .009, rng))
        for tip, _ in clusters(group, 5):
            branches.append(limb(junction, tip, height * .0043, rng))
            tips.append(tip)

    def bark(channel):
        merged = Image.new('RGB', (1024, 512))
        for i, part in enumerate(['_trunk' if large else '', '_branches']):
            path = raw.root / 'textures' / f'{source}{part}_{channel}_1k.jpg'
            with Image.open(path, formats=['JPEG']) as im:
                merged.paste(im.resize((512, 512), Image.Resampling.LANCZOS), (512 * i, 0))
        return merged

    color = bark('diff')
    wood = dict(name='Bark', pbrMetallicRoughness=dict(baseColorTexture=obj.texture(color),
                metallicFactor=0, roughnessFactor=.87), normalTexture=obj.texture(bark('nor_gl')))
    obj.add(merge([trunk, *branches]), wood)
    geom, tint = crown(samples, 1690, height, rng, tips)
    foliage = dict(name='Leaves', alphaMode='MASK', alphaCutoff=.4, doubleSided=True,
                   pbrMetallicRoughness=dict(baseColorTexture=obj.texture(atlas),
                                             metallicFactor=0, roughnessFactor=.84))
    obj.add(geom, foliage, tint)
    obj.write(6000)
    low_tree(name, trunk, limbs, color, geom, atlas, height, rng)


def vegetation():
    atlas = leaf_atlas()
    tree('tree1', 'island_tree_01', 9.4, 7.6, 24, atlas)
    tree('tree2', 'island_tree_02', 8.0, 6.4, 25, atlas)
    tree('tree3', 'jacaranda_tree', 14.5, 16., 26, atlas)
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
