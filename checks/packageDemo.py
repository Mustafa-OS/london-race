"""Bundle an existing build:friends output without source, browser state or logs."""
import re
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
out = root / "checks" / "out"
if len(sys.argv) != 2 or not re.fullmatch(r"club-\d+", sys.argv[1]):
    raise SystemExit("Expected a club build folder name")
release = out / sys.argv[1]
if release.resolve(strict=True) != release:
    raise ValueError("Expected a build under checks/out")

files = {"server.mjs": release / "server.mjs", "README.md": root / "docs/YC-DEMO.md",
         "CREDITS.md": root / "CREDITS.md"}
for path in sorted((release / "game").rglob("*")):
    if path.resolve(strict=True) != path:
        raise ValueError("Unexpected link in build")
    if path.is_file():
        key = path.relative_to(release).as_posix()
        if not re.fullmatch(r"game/(?:index\.html|credits\.txt|start\.json|(?:art|assets|map|materials|tiles)/.+)", key):
            raise ValueError(key)
        files[key] = path
for key in ["game/index.html", "game/tiles/index.json", "game/map/roads.json", "game/credits.txt"]:
    if key not in files:
        raise ValueError("Missing " + key)

archive = out / "London-Race-YC.zip"
if archive.exists():
    archive = release.with_suffix(".zip")
with ZipFile(archive, "x", ZIP_DEFLATED, compresslevel=1) as bundle:
    for key, path in files.items():
        bundle.write(path, key)
with ZipFile(archive) as bundle:
    if set(bundle.namelist()) != set(files) or bundle.testzip() is not None:
        raise ValueError("Archive failed verification")
print(archive, len(files), "files", archive.stat().st_size, "bytes")
