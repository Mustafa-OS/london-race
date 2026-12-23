"""Run in Blender from repo root and follow with
node blender/pack.mjs abbey palace trafalgar piccadilly
"""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
sys.path[:0]=[str(here),str(here.parent)]
import abbey,palace,trafalgar,piccadilly
for model in (abbey,palace,trafalgar,piccadilly):
    model.build()
