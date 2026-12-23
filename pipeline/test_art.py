"""Published assets must be self-contained. The ignored source cache is optional."""
import json
import struct
from pathlib import Path
from PIL import Image
from art_sources import MATERIALS

base = Path('public/materials')


def test_pbr_channels():
    assert len(MATERIALS) >= 20
    for name in MATERIALS:
        for channel in ['normal', 'color', 'rough']:
            with Image.open(base / name / (channel+'.jpg')) as texture:
                assert texture.size == (1024, 1024)
                assert texture.convert('L').getextrema()[0] < texture.convert('L').getextrema()[1], (name, channel)
                if channel == 'normal':
                    assert texture.mode == 'RGB'
                    assert texture.resize((1, 1)).getpixel((0, 0))[2] > 190


def test_full_rigs():
    files = list((base / 'people').glob('*.glb'))
    assert len(files) >= 10
    for file in files:
        data = file.read_bytes()
        magic, version, size, length, chunk = struct.unpack_from('<4sIII4s', data)
        assert (magic, version, size, chunk) == (b'glTF', 2, len(data), b'JSON')
        gltf = json.loads(data[20:20+length])
        assert all('uri' not in asset for asset in gltf['buffers'] + gltf.get('images', []))
        assert len(gltf['meshes']) == 1 and len(gltf['skins'][0]['joints']) > 40
        clips = {a['name'] for a in gltf['animations']}
        assert {'Run', 'Idle', 'Walk', 'Jump', 'Pedal', 'SitDown', 'StandUp'} <= clips
        assert all(len(a['channels']) > 10 for a in gltf['animations'])
