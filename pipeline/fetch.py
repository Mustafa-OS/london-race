"""Fetch the London region and the plan's full 1 km LiDAR grid for offline builds."""
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from hashlib import file_digest, sha256
import json
from pathlib import Path
import time
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import rasterio

RAW = Path(__file__).resolve().parents[1] / "data" / "raw"
AGENT = "LondonRace/1.0 (https://github.com/Mustafa-OS/london-race)"
OSM = "https://download.geofabrik.de/europe/united-kingdom/england/greater-london-latest.osm.pbf"
EA = "https://environment.data.gov.uk/spatialdata/lidar-composite-digital-"
COVERAGES = {
    "dtm": ("terrain-model-dtm-1m", "13787b9a-26a4-4775-8523-806d13af58fc__Lidar_Composite_Elevation_DTM_1m"),
    "dsm": ("surface-model-last-return-dsm-1m", "9ba4d5ac-d596-445a-9056-dae3ddec0178__Lidar_Composite_Elevation_LZ_DSM_1m"),
}
OGL = "Environment Agency, Open Government Licence v3.0, https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"
ODBL = "OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright"


def sources():
    yield "greater-london.osm.pbf", OSM, ODBL
    for east in range(525000, 540000, 1000):
        for north in range(177000, 187000, 1000):
            for kind, (path, coverage) in COVERAGES.items():
                query = urlencode({
                    "service": "WCS", "version": "2.0.1", "request": "GetCoverage",
                    "coverageId": coverage, "format": "image/tiff",
                    "subset": [f"E({east},{east+1000})", f"N({north},{north+1000})"]
                }, doseq=True, safe="(),/")
                yield f"{kind}/{east}_{north}.tif", f"{EA}{path}/wcs?{query}", OGL


def validate_tile(path, name):
    east, north = map(int, Path(name).stem.split("_"))
    with rasterio.open(path) as tile:
        if (tile.crs.to_epsg() != 27700 or tile.shape != (1000, 1000)
                or tuple(tile.bounds) != (east, north, east + 1000, north + 1000)):
            raise ValueError(f"Unexpected grid for {name}")
        tile.read(1)


def fetch(name, url, licence):
    dest = RAW / name
    dest.parent.mkdir(parents=True, exist_ok=True)
    temp = dest.with_suffix(dest.suffix + ".part")
    for attempt in range(8):
        try:
            digest = sha256()
            with urlopen(Request(url, headers={"User-Agent": AGENT}), timeout=120) as response:
                with temp.open("wb") as out:
                    while block := response.read(262144):
                        digest.update(block)
                        out.write(block)
                length = temp.stat().st_size
                if length != int(response.headers.get("Content-Length", length)):
                    raise ValueError("Incomplete download")
                with temp.open("rb") as src:
                    head = src.read(256)
                if name.endswith(".tif"):
                    if head[:4] not in (b"II*\0", b"MM\0*"):
                        raise ValueError(head[:200])
                    validate_tile(temp, name)
                elif b"OSMHeader" not in head:
                    raise ValueError(head[:200])
                temp.replace(dest)
                return dict(url=url, resolved=response.url, licence=licence,
                            fetched=datetime.now(timezone.utc).isoformat(),
                            modified=response.headers.get("Last-Modified"),
                            bytes=length, sha256=digest.hexdigest())
        except Exception as exc:
            print(name, str(exc)[:220], flush=True)
            if attempt == 7:
                raise
            delay = min(90, 2 ** (attempt + 1))
            if isinstance(exc, HTTPError) and exc.code == 429:
                retry_after = exc.headers.get("Retry-After", "")
                delay = max(delay, int(retry_after) if retry_after.isdigit() else 10)
            time.sleep(delay)


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    manifest = RAW / "sources.json"
    records = json.loads(manifest.read_text()) if manifest.exists() else {}
    failed = []
    with ThreadPoolExecutor(max_workers=2) as pool:
        tasks = {}
        for name, url, licence in sources():
            path = RAW / name
            prev = records.get(name, {})
            if prev.get("url") == url and path.is_file():
                with path.open("rb") as src:
                    if file_digest(src, "sha256").hexdigest() == prev["sha256"]:
                        if name.endswith(".tif"):
                            validate_tile(path, name)
                        continue
            tasks[pool.submit(fetch, name, url, licence)] = name
        for task in as_completed(tasks):
            name = tasks[task]
            try:
                records[name] = task.result()
            except Exception:
                failed.append(name)
                continue
            temp = manifest.with_suffix(".tmp")
            temp.write_text(json.dumps(records, indent=2, sort_keys=True))
            temp.replace(manifest)
            print(len(records), name, records[name]["bytes"], flush=True)
    if failed:
        raise SystemExit(f"Retry failed files by rerunning the script: {failed}")
    print(f"Verified {len(records)} sources")


if __name__ == "__main__":
    main()
