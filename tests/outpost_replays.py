"""Create reference network matches and replay both recordings on independent data."""

import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import compare_replay
from duel import Advance
from lockstep import ENGINE, ROOT, catalog, play, require


# Seed, western faction, earliest submission, center of the two destinations.
# Changing a destination also changes who can see each construction site.
ROUTES = [
    (503, 1, 351, 62.5),
    (777, 2, 423, 63.5),
    (127, 1, 910, 64.5),
    (127, 1, 985, 62.5),
    (777, 2, 985, 65.5),
]


def check(reference):
    stock = catalog.verify('r', reference)
    local = catalog.verify('i', ROOT)
    for seed, west, beat, center in ROUTES:
        with ExitStack() as stack:
            orders = Advance(stack)
            orders.route = [(beat, (center - 4, center + 4))]
            run = play(
                ROOT / '.runs/basin-peer', [reference / 'bin/SupComDataPath.lua'] * 2,
                'marchfront', seed=seed, factions=(west, 3 - west), bots=14,
                last=3400, pace=8, timeout=95, controls=orders, personality='rush',
            )
        report = json.loads((run / 'report.json').read_text())
        require(report['ended'] and report['commands'] == report['sources'] == 2, 'incomplete match')
        result = compare_replay.check(run, ENGINE, stock, local)
        print(f'PASS {seed} at {center} after beat {beat}, {result}', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path, default=ROOT.parent / 'game')
    check(parser.parse_args().reference.resolve())
