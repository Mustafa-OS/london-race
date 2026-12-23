"""Assemble the office and residential rooms, one square per simulated window."""
from pathlib import Path
from PIL import Image

side=640
out=Path('public/materials/rooms.jpg')
atlas=Image.new('RGB',(side*4,side*4))
for i in range(16):
    with Image.open(Path('checks/out/rooms')/f'room{i:02}.png') as img:
        assert img.size==(side,side)
        atlas.paste(img,((i%4)*side,(i//4)*side))
atlas.save(out,quality=95,optimize=True,subsampling=0)
print(out,out.stat().st_size)
