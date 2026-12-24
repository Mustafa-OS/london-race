"""Check both interior door cards against the actual sculpted body section."""
import json
from pathlib import Path
from types import SimpleNamespace


def test_door_trim_stays_inside_every_car(monkeypatch):
    root = Path(__file__).resolve().parents[1]
    monkeypatch.syspath_prepend(str(root / 'blender'))
    from sports import Special, seq
    designs = json.loads((root / 'src/game/chassis.json').read_text(encoding='utf-8-sig'),
                         object_hook=lambda values: SimpleNamespace(**values))
    for design in designs:
        car = Special(design)
        cards = []

        def collect(centre, size, *args):
            if size[2] > 2 and abs(centre[0]) > .5:
                cards.append((centre, size))

        car.g.block = collect
        car.cabin_trim()
        assert len(cards) == 2, design.id
        for (cx, cy, cz), (w, h, length) in cards:
            outside = abs(cx) + w / 2
            sign = 1 if cx > 0 else -1
            gap = min(abs(car.side(sign, z, y)[0]) - outside
                      for z in seq(51, cz - length / 2, cz + length / 2)
                      for y in seq(17, cy - h / 2, cy + h / 2))
            assert gap > .006, (design.id, sign, gap)
