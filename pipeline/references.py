from pathlib import Path
import json,re
catalog=[]
for photo in Path('references').glob('*/*.jpg'):
    file=photo.parent/'SOURCES.md'
    if not file.exists():file=Path('references/SOURCES.md')
    line=next(l for l in file.read_text(encoding='utf8').splitlines() if photo.name in l)
    author=line.split('|')[2].strip() if line.startswith('|') else line.split(' by ')[-1].split(' ·')[0]
    source=re.search(r'https://commons.wikimedia.org/[^>]+',line)
    licence=re.search(r'\[(CC[^\]]*|Public domain[^\]]*)\]',line)
    catalog.append(dict(file=photo.as_posix(),subject=photo.parent.name,source=source[0] if source else file.as_posix(),author=author,licence=licence[1] if licence else file.as_posix(),approved=file.parent.name=='references'))
Path('references/index.json').write_text(json.dumps(catalog,indent=2),encoding='utf8')
