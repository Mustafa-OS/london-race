"""Pack original Cycles bakes into four rows. Loaded after Play."""
from pathlib import Path
from PIL import Image
out=Path('public/materials/displays.jpg')
w,h=1536,576
atlas=Image.new('RGB',(4*w,4*h))
for i in range(16):
    with Image.open(Path('checks/out/rooms')/f'{i:02}.png') as img:
        assert img.size==(w,h)
        atlas.paste(img,((i%4)*w,(i//4)*h))
atlas.save(out,quality=94,optimize=True,subsampling=0)
print(out,out.stat().st_size)
