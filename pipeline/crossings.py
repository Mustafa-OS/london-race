"""Linked sections for Thames crossings. Distances in metres from the north end.

Roads in OSM are separate directed ways. Where a bridge carries two of them
and its sidewalks, all three need the *same* longitudinal support profile.
The same survey stations drive the Blender substructure and player contact.
"""
import json
import math
from pathlib import Path
import shapely as sh


class Crossing:
    def __init__(self, row):
        self.__dict__.update(row)
        self.axis = sh.LineString([(self.x,self.z),(self.u,self.v)])
        self.dx = (self.u-self.x)/self.axis.length
        self.dz = (self.v-self.z)/self.axis.length
        self.envelope = self.axis.buffer(self.w+1., cap_style='flat')
        self.edge = self.axis.buffer(self.w, cap_style='flat')
        self.mask = self.axis.buffer(self.w+2.65, cap_style='flat')
        self.street = self.axis.buffer(self.carriage, cap_style='flat')
        if self.id == 'jubilee':
            self.middle = self.axis.buffer(21.95, cap_style='flat')
            self.edge = self.edge.difference(self.middle)

    def height(self, x, z):
        along = (x-self.x)*self.dx+(z-self.z)*self.dz
        if not -.002 < along < self.axis.length+.002:
            return None
        r = abs((z-self.z)*self.dx-(x-self.x)*self.dz)
        if r > self.w+.82 or not self.carriage and r < 21.9:
            return None
        s = max(0.,along/20)
        i = int(s)
        return self.heights[i]+(self.heights[i+1]-self.heights[i])*(s-i)


spans=[Crossing(row) for row in json.loads((Path(__file__).parents[1]/'src/world/crossings.json').read_text(encoding='utf-8-sig'))]


def at(x,z):
    if z > -500 or z < -1206 or x > 2380 or x < -130:
        return None
    for bridge in spans:
        h = bridge.height(x,z)
        if h is not None:
            return h
