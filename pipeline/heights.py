import numpy as np
import re

def metres(text):
    match=re.fullmatch(r'\s*(\d+(?:\.\d+)?)\s*(?:m|metres?)?\s*',str(text))
    return float(match[1]) if match else 0

def building_height(tags,dsm_minus_dtm):
    h=metres(tags.get('height')) or metres(tags.get('building:levels'))*3.2
    if h:return h
    cells=np.asarray(dsm_minus_dtm,dtype=float)
    cells=cells[np.isfinite(cells)]
    if cells.size:
        y=float(np.percentile(cells,90))
        if y>1:return y
    return 9
