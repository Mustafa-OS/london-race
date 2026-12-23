"""Prepare the local CC0 material library for the browser."""
import bpy
from pathlib import Path
for name in ['asphalt_02','pavement_02','brown_brick_02']:
    for kind in ['nor_gl','rough','diff']:
        image=bpy.data.images.load(str((Path('assets')/name/f'{name}_{kind}_2k.jpg').resolve()))
        image.scale(1024,1024)
        image.filepath_raw=str((Path('public/art')/f'{name}-{kind}.jpg').resolve())
        image.file_format='JPEG'
        image.save()
