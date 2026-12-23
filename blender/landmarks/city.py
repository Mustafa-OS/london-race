"""Build the four river district models from this repository root in Blender.
blender --background --factory-startup --python-exit-code 1 --python blender/landmarks/city.py
node blender/pack.mjs pauls tate millennium shard
"""
from pathlib import Path
import sys
here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here.parent)]
from common import at, export
import pauls, tate, millennium, shard

for module in (pauls, tate, millennium, shard):
    at(0, 0, 0)
    module.build()
    export(module.__name__)
