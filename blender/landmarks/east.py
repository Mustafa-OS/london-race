"""Run with Blender in background mode from the project root.
Pack the resulting GLBs with node blender/pack.mjs towerbridge fortress.
"""
import sys
from pathlib import Path
sys.path[:0]=[str(Path.cwd()/p) for p in ['blender','blender/landmarks']]
import towerbridge,fortress
towerbridge.build()
fortress.build()
