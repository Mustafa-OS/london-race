"""Bake the locally licensed art in assets/ten. Offline, using the project Python.
Run .venv/Scripts/python.exe pipeline/art_sources.py from the repository root.
See CREDITS.md for source URLs and the local source layout.
"""

import base64
import json
import struct
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image

RAW = Path('assets/ten')
OUT = Path('public/materials')
# Square repeats in metres. For bricks use an approximately 75 mm course.
MATERIALS = {
    'brick': ('factory_brick', 1.20),
    'redbrick': ('red_brick', 1.50),
    'yellowbrick': ('yellow_brick', 1.95),
    'stone': ('stone_tile_wall', 3.0),
    'sandstone': ('white_sandstone_blocks_02', 2.0),
    'limestone': ('Tiles143', 2.4),
    'stucco': ('white_stucco', 2.0),
    'concrete': ('concrete_slab_wall', 2.3),
    'slate': ('roof_slates_03', 3.0),
    'lead': ('Metal032', 2.4),
    'metal': ('Metal009', 1.0),
    'asphalt': ('clean_asphalt', 2.1),
    'patch': ('asphalt_04', 4.04),
    'paving': ('concrete_pavement', 3.6),
    'flags': ('concrete_pavement_02', 2.7),
    'kerb': ('Granite005B', 0.915),
    'grass': ('Grass004', 2.0),
    'bark': ('bark_platanus', 1.5),
    'leaf': ('Leaf001', 0.16),
    'fern': ('Leaf003', 0.16),
}


def pixels(source, mode):
    with Image.open(source, formats=['JPEG']) as img:
        if img.size != (1024, 1024):
            raise ValueError(f'Unexpected map size {img.size}')
        return np.array(img.convert(mode), dtype=np.float32)


def textures(asset):
    folder = RAW / 'textures' / asset
    if folder.is_dir():
        return dict(color=pixels(folder / 'Diffuse.jpg', 'RGB'),
                    normal=pixels(folder / 'nor_gl.jpg', 'RGB'),
                    rough=pixels(folder / 'Rough.jpg', 'L'))
    prefix = asset + '_1K-JPG'
    maps = {'color': 'Color', 'normal': 'NormalGL', 'rough': 'Roughness'}
    if asset.startswith('Leaf'):
        maps['alpha'] = 'Opacity'
    with ZipFile(folder.with_name(prefix + '.zip')) as archive:
        return {key: pixels(BytesIO(archive.read(f'{prefix}_{member}.jpg')),
                            'RGB' if key in ('color', 'normal') else 'L')
                for key, member in maps.items()}


def grade(name, maps):
    """Adapt source surfaces to London street finishes and roof construction."""
    color, normal, rough = maps['color'], maps['normal'], maps['rough']
    if name == 'stone':  # cream ashlar, cooler than the sandstone kit
        color *= [1.14, 1.13, 1.09]
    elif name == 'limestone':
        color[:] = color.mean(axis=2, keepdims=True) * [1.09, 1.055, 0.99]
    elif name == 'grass':
        rough[:] = 145 + rough * .42
    elif name == 'patch':
        color *= [.68, .70, .72]
    elif name == 'slate':  # source roughness is uniform white
        rough[:] = 198 - .45 * (color.mean(axis=2) - 110)
    elif name in ('paving', 'flags'):
        color *= [.99, 1.045, 1.12]
    elif name in ('lead', 'kerb'):
        # Profile across four rolled seams on a 2.4 m roof sheet, or one
        # recessed mortar joint per 915 mm kerbstone. Tile at pixel centres.
        x = np.arange(1024) + .5
        if name == 'lead':
            offset = x % 256 - 128
            ridge = np.exp(-(offset / 6) ** 2)
            height = 11 * ridge
            color *= [.81, .79, .77]
            color *= 1 - .15 * np.exp(-((abs(offset) - 10) / 4) ** 2)[None, :, None]
            rough[:] = 104 + .63 * rough - 15 * ridge
        else:
            joint = np.exp(-(np.minimum(x, 1024 - x) / 5) ** 2)
            height = -6 * joint
            color *= [1, 1.03, 1.01]
            color *= (1 - .45 * joint)[None, :, None]
            rough += 35 + 15 * joint
        normal[:, :, 0] -= 127.5 * np.gradient(height)
    n = normal - 127.5
    normal[:] = 127.5 * (1 + n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1))


def materials():
    for name, (asset, _) in MATERIALS.items():
        maps = textures(asset)
        grade(name, maps)
        folder = OUT / name
        folder.mkdir(parents=True, exist_ok=True)
        total = 0
        for channel, values in maps.items():
            path = folder / f'{channel}.jpg'
            if not np.isfinite(values).all():
                raise ValueError(f'Invalid texel in {path}')
            img = Image.fromarray(np.rint(values).clip(0, 255).astype('uint8'))
            img.save(path, quality=87 if channel == 'normal' else 83, optimize=True,
                     subsampling=0 if channel == 'normal' else 2)
            with Image.open(path) as check:
                check.load()
                if check.getextrema() == (255, 255) or check.size != (1024, 1024):
                    raise ValueError(f'Invalid map {path}')
            total += path.stat().st_size
        print(f'{name:<12} {total:>9,} bytes')


# Export only the four body pieces. The originals contain unrelated accessories
# and animations. Never copy a source buffer, texture reference or other node.
PEOPLE = {
    'hoodie': 'M_Casual_Hoodie', 'casual': 'M_Casual_2', 'suit': 'M_Suit',
    'worker': 'M_Worker', 'punk': 'M_Punk', 'formal': 'F_Formal',
    'casual-f': 'F_Casual', 'suit-f': 'F_Suit', 'worker-f': 'F_Worker',
    'punk-f': 'F_Punk',
}
TYPES = {5121: 'u1', 5123: '<u2', 5126: '<f4'}
WIDTH = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def unit(v):
    return v / np.linalg.norm(v)


def align(source, target):
    """Rotation between limb segment directions."""
    a, b = unit(source), unit(target)
    x, y, z = np.cross(a, b)
    cross = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + cross + cross @ cross / (1 + a @ b)


def quaternion(r):
    # Use the largest component as a pivot, including at half turns.
    x, y, z = r.diagonal()
    xy, xz, yz = r[0, 1] + r[1, 0], r[0, 2] + r[2, 0], r[1, 2] + r[2, 1]
    xw, yw, zw = r[2, 1] - r[1, 2], r[0, 2] - r[2, 0], r[1, 0] - r[0, 1]
    m = np.array([[1 + x - y - z, xy, xz, xw], [xy, 1 - x + y - z, yz, yw],
                  [xz, yz, 1 - x - y + z, zw], [xw, yw, zw, 1 + x + y + z]])
    return unit(m[m.diagonal().argmax()])


def joint(a, c, upper, lower, bend):
    """Solve an elbow or knee, clamping to the chain's reach."""
    axis = unit(c - a)
    d = np.clip(np.linalg.norm(c - a), abs(upper - lower) + .0001, upper + lower - .0001)
    along = (d * d + upper * upper - lower * lower) / (2 * d)
    side = np.sqrt(max(0, upper * upper - along * along))
    b = a + axis * along + side * unit(bend - axis * (axis @ bend))
    return b, a + d * axis


def pose(bind, parent, clip, t):
    """Local transforms in metres, facing +Z. Jump height comes from the game.

    Seat top (0, .45, -.38). The bicycle saddle is at (0, .82, -.17),
    grips at (+/-.255, 1.105, .465) and crank centre at (0, .31, 0).
    One Pedal loop is a revolution. Left pedal starts up and goes forward
    with y = .31 + .17 cos(angle), z = .17 sin(angle), x = .12.
    """
    p = {k: v[:3, 3] for k, v in bind.items()}
    delta, positions = {}, {}
    sit = t * t * (3 - 2 * t) if clip == 'SitDown' else 0
    cycle = clip == 'Pedal'
    angle = 2 * np.pi * t
    flight = np.sin(np.pi * t) ** 2 if clip == 'Jump' else 0
    land = np.sin(angle) ** 4 if clip == 'Jump' and t > .5 else 0
    lean = .53 if cycle else .12 * sit + .45 * np.sin(np.pi * sit) + .22 * (flight + land)
    pelvis = p['UpperLeg.L']
    shift = np.array([0, (.56 - pelvis[1]) * sit - .12 * land, -.425 * sit])
    if cycle:
        shift = np.array([0, .94 - pelvis[1] + .008 * np.cos(2 * angle), -.215])
    positions['Body'] = p['Body'] + shift
    delta['Body'] = np.eye(3)
    c, s = np.cos(lean), np.sin(lean)
    chest = np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    for name in ('Hips', 'Abdomen', 'Torso', 'Chest', 'Shoulder.L', 'Shoulder.R'):
        delta[name] = chest
    delta['Neck'] = delta['Head'] = np.eye(3)

    for suffix, side in (('.L', 1), ('.R', -1)):
        thigh, shin, foot = (x + suffix for x in ('UpperLeg', 'LowerLeg', 'Foot'))
        ankle = p[foot].copy()
        if cycle:
            ankle[0] = .12 * side
            ankle[1:] = [.35 + side * .17 * np.cos(angle), -.115 + side * .17 * np.sin(angle)]
        else:
            ankle[1:] += np.array([.26 + side * .06, side * .205 - .06]) * flight
        hip = p[thigh] + shift
        knee, ankle = joint(hip, ankle, np.linalg.norm(p[thigh] - p[shin]),
                            np.linalg.norm(p[shin] - p[foot]), np.array([0, 0, 1]))
        delta[thigh] = align(p[shin] - p[thigh], knee - hip)
        delta[shin] = align(p[foot] - p[shin], ankle - knee)
        positions[foot] = ankle
        delta[foot] = np.eye(3)

        upper, lower, wrist = (x + suffix for x in ('UpperArm', 'LowerArm', 'Wrist'))
        shoulder = p['Hips'] + shift + chest @ (p[upper] - p['Hips'])
        target = shoulder + [.055 * side, -.406 + .08 * sit + .215 * flight,
                             .02 + .18 * sit - side * .32 * flight]
        if cycle:
            target = np.array([side * .255, 1.15, .35])
        elbow, target = joint(shoulder, target, np.linalg.norm(p[lower] - p[upper]),
                              np.linalg.norm(p[wrist] - p[lower]), np.array([side * .35, -.8, -1]))
        delta[upper] = align(p[lower] - p[upper], elbow - shoulder)
        delta[lower] = align(p[wrist] - p[lower], target - elbow)
        forward = np.array([0, -.14, 1])
        delta[wrist] = align(np.array([side, 0, 0]), forward) if cycle else delta[lower]
        if cycle:
            for finger in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb'):
                curls = (.22, -.14, -.60) if finger == 'Thumb' else (0., 1.32, 2.53, 3.61)
                for i, a in enumerate(curls, start=1):
                    c, s = np.cos(a), np.sin(a)
                    curl = np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
                    delta[f'{finger}{i}{suffix}'] = curl @ delta[wrist]

    # Inverse bind matrices give the original world-space segment directions.
    # Convert each desired world rotation into its animated parent's frame.
    for name, offset in delta.items():
        above = parent[name]
        parent_rotation = delta.get(above, np.eye(3)) @ bind[above][:3, :3]
        local = parent_rotation.T @ offset @ bind[name][:3, :3]
        yield (name, 'rotation'), quaternion(local)
    for name, value in positions.items():
        yield (name, 'translation'), value - p['Root']


class Actor:
    """Rebuild an embedded, uncompressed Quaternius character as one draw."""

    def __init__(self, path):
        self.doc = src = json.loads(path.read_bytes())
        self.skin_color = {
            'M_Casual_Hoodie': (197, 133, 95), 'M_Casual_2': (239, 189, 148),
            'M_Suit': (129, 77, 57), 'M_Worker': (225, 166, 116), 'M_Punk': (234, 185, 153),
            'F_Casual': (231, 170, 125), 'F_Formal': (214, 154, 115),
            'F_Worker': (162, 104, 78), 'F_Suit': (190, 129, 95), 'F_Punk': (116, 69, 47),
        }[path.stem]
        self.data = base64.b64decode(src['buffers'][0]['uri'].split('base64,')[1])
        self.cache = {}
        self.output = bytearray()
        skin, = src['skins']
        self.nodes = src['nodes'][:len(skin['joints'])]
        self.names = {n['name']: i for i, n in enumerate(self.nodes)}
        if set(skin['joints']) != set(range(len(self.nodes))):
            raise ValueError('Unexpected joint layout')
        self.glb = dict(asset={'version': '2.0'}, scene=0, scenes=[dict(nodes=[self.names['Root'],
                        len(self.nodes)])], nodes=self.nodes + [dict(name='Person', mesh=0, skin=0)],
                        accessors=[], bufferViews=[], animations=[])
        inverse = self.read(skin['inverseBindMatrices'])
        self.glb['skins'] = [dict(joints=skin['joints'], inverseBindMatrices=self.add(inverse))]
        bind = np.linalg.inv(inverse.reshape(-1, 4, 4).transpose(0, 2, 1).astype(float))
        self.bind = {self.nodes[i]['name']: b for i, b in zip(skin['joints'], bind)}
        self.parent = {self.nodes[i]['name']: n['name'] for n in self.nodes
                       for i in n.get('children', [])}

    def read(self, index):
        acc = self.doc['accessors'][index]
        view = self.doc['bufferViews'][acc['bufferView']]
        if 'byteStride' in view or 'sparse' in acc or view['buffer'] != 0:
            raise ValueError('Expected tightly packed local data')
        shape = acc['count'], WIDTH[acc['type']]
        start = acc.get('byteOffset', 0) + view.get('byteOffset', 0)
        return np.frombuffer(self.data, TYPES[acc['componentType']], np.prod(shape), start).reshape(shape)

    def add(self, values, component=5126, *, normalized=False, bounds=False):
        array = np.asarray(values, dtype=TYPES[component])
        shape = next(k for k, v in WIDTH.items() if v == array.size // len(array))
        key = (component, normalized, shape, bounds, array.tobytes())
        if key not in self.cache:
            if not np.isfinite(array).all():
                raise ValueError('Non-finite actor data')
            i = len(self.glb['accessors'])
            acc = dict(bufferView=i, componentType=component, type=shape, count=len(array))
            if normalized:
                acc['normalized'] = True
            if bounds:
                columns = array.reshape(len(array), -1)
                acc.update(min=columns.min(axis=0).tolist(), max=columns.max(axis=0).tolist())
            self.glb['accessors'].append(acc)
            self.glb['bufferViews'].append(dict(buffer=0, byteLength=array.nbytes,
                                                byteOffset=len(self.output)))
            self.output.extend(array.tobytes())
            self.output.extend(bytes(-len(self.output) % 4))
            self.cache[key] = i
        return self.cache[key]

    def mesh(self):
        # Colours are linear. Baking opaque solids into COLOR_0 avoids several
        # separate skinned draws per person, particularly useful on platforms.
        attrs = {k: [] for k in ('POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0', 'COLOR_0')}
        indices, pieces, offset = [], set(), 0
        for n in self.doc['nodes']:
            part = n['name'].split('_')[-1]
            if 'mesh' not in n or part not in ('Body', 'Head', 'Legs', 'Feet'):
                continue
            pieces.add(part)
            for p in self.doc['meshes'][n['mesh']]['primitives']:
                pos = self.read(p['attributes']['POSITION'])
                material = self.doc['materials'][p['material']]
                rgb = material['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1, 1])[:3]
                if material['name'].startswith('Skin'):
                    shade = .82 if material['name'] == 'Skin_Darker' else 1.
                    rgb = (np.array(self.skin_color) / 255) ** 2.2 * shade
                for k, values in attrs.items():
                    values.append(np.tile([*rgb, 1], (len(pos), 1)) if k == 'COLOR_0'
                                  else self.read(p['attributes'][k]))
                indices.append(self.read(p['indices']).flatten().astype(int) + offset)
                offset += len(pos)
        if len(pieces) != 4 or offset >= 65535:
            raise ValueError('Unexpected geometry')
        data = {k: np.concatenate(v) for k, v in attrs.items()}
        # Smooth shallow angles, retaining creases and material boundaries.
        # Weld only vertices sharing the same skin influences and shading.
        keys = np.hstack([v for k, v in data.items() if k != 'NORMAL'])
        groups, ids = np.unique(keys, axis=0, return_inverse=True)
        normals = data['NORMAL']
        avg = np.zeros((len(groups), 3))
        np.add.at(avg, ids, normals)
        avg /= np.maximum(np.linalg.norm(avg, axis=1, keepdims=True), 1e-8)
        smooth = (avg[ids] * normals).sum(axis=1) > .82
        normals[smooth] = avg[ids[smooth]]
        _, keep, remap = np.unique(np.column_stack([ids, normals]), axis=0,
                                   return_index=True, return_inverse=True)
        data = {k: v[keep] for k, v in data.items()}
        weights = data['WEIGHTS_0']
        if np.any(abs(weights.sum(axis=1) - 1) > .001):
            raise ValueError('Inconsistent joint weights')
        # Quantise joint weights with the rounding residual given to the
        # largest influence so each vertex still sums to exactly 1.
        quant = np.rint(weights * 255).astype(int)
        quant[np.arange(len(quant)), weights.argmax(axis=1)] += 255 - quant.sum(axis=1)
        attribs = dict(POSITION=self.add(data['POSITION'], bounds=True),
                       NORMAL=self.add(data['NORMAL']), JOINTS_0=self.add(data['JOINTS_0'], 5121),
                       WEIGHTS_0=self.add(quant, 5121, normalized=True),
                       COLOR_0=self.add(np.rint(data['COLOR_0'] * 255), 5121, normalized=True))
        primitive = dict(attributes=attribs, indices=self.add(remap[np.concatenate(indices)], 5123),
                         material=0)
        self.glb['meshes'] = [dict(primitives=[primitive])]
        self.glb['materials'] = [dict(doubleSided=True, pbrMetallicRoughness=dict(
            metallicFactor=0, roughnessFactor=.77))]

    def motion(self, name, tracks):
        channels, samplers = [], []
        for (bone, path), (times, values) in tracks.items():
            if path == 'rotation':
                values = values / np.linalg.norm(values, axis=1, keepdims=True)
                flips = (values[1:] * values[:-1]).sum(axis=1) < 0
                values[1:] *= np.cumprod(np.where(flips, -1, 1))[:, None]
            if np.allclose(values, values[0], atol=1e-5):
                times, values = times[:1], values[:1]
                fallback = self.nodes[bone].get(path, [0, 0, 0, 1] if path == 'rotation' else [0, 0, 0])
                if np.allclose(values[0], fallback, atol=1e-5):
                    continue
            channels.append(dict(target=dict(node=bone, path=path), sampler=len(samplers)))
            samplers.append(dict(input=self.add(times, bounds=True), output=self.add(values)))
        self.glb['animations'].append(dict(name=name, channels=channels, samplers=samplers))

    def animate(self):
        allowed = {'Idle_Neutral': 'Idle', 'Walk': 'Walk', 'Run': 'Run',
                   'Wave': 'Wave', 'Interact': 'Interact'}
        for clip in self.doc['animations']:
            if clip['name'] not in allowed:
                continue
            name = allowed[clip['name']]
            tracks = {}
            for channel in clip['channels']:
                s = clip['samplers'][channel['sampler']]
                target = channel['target']
                times, values = self.read(s['input']), self.read(s['output']).copy()
                if name in ('Run', 'Walk'):
                    # Close the small discontinuity at the run loop boundary.
                    values[-1] = values[0]
                if name == 'Idle':
                    self.nodes[target['node']][target['path']] = values[0].tolist()
                tracks[target['node'], target['path']] = times, values
            self.motion(name, tracks)

        for clip in ('Jump', 'SitDown', 'Pedal'):
            times = np.linspace(0., 1., 31)
            values = [dict(pose(self.bind, self.parent, clip, t)) for t in times]
            tracks = {(self.names[key[0]], key[1]): (times, np.stack([frame[key] for frame in values]))
                      for key in values[0]}
            self.motion(clip, tracks)
            if clip == 'SitDown':
                self.motion('StandUp', {key: (times, v[::-1]) for key, (_, v) in tracks.items()})

    def write(self, path):
        self.glb['buffers'] = [dict(byteLength=len(self.output))]
        meta = json.dumps(self.glb, separators=(',', ':'), allow_nan=False).encode()
        meta += b' ' * (-len(meta) % 4)
        size = 28 + len(meta) + len(self.output)
        with path.open('wb') as f:
            f.write(struct.pack('<4sIII4s', b'glTF', 2, size, len(meta), b'JSON'))
            f.write(meta)
            f.write(struct.pack('<I4s', len(self.output), b'BIN\0'))
            f.write(self.output)


def people():
    dest = OUT / 'people'
    dest.mkdir(parents=True, exist_ok=True)
    for name, asset in PEOPLE.items():
        actor = Actor(RAW / 'modular' / (asset + '.gltf'))
        actor.mesh()
        actor.animate()
        path = dest / (name + '.glb')
        actor.write(path)
        print(f'{path.name:<16} {path.stat().st_size:>9,} bytes')


if __name__ == '__main__':
    materials()
    people()
