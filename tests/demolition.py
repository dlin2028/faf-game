"""Destroy a completed base on Delta, then return for a commander duel."""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from lockstep import ROOT, play, require
from play import Seat
from power import Builders
from review import review


class Demolition(Builders):
    orders = [
        (60, 0, 'pump', 68.5, 106.5),
        (150, 0, 'pump', 68.5, 120.5),
        (230, 0, 'build', 76, 116),
        (390, 0, 'foundry', 82, 114),
        (730, 0, 'move', 34.5, 113.5),
        (780, 1, 'move', 76.5, 113.5),
        (2200, 0, 'move', 66.5, 113.5),
    ]

    def start(self, run):
        peers = [Seat(run / name, self.writers[i], i, delta=True)
                 for i, name in enumerate(('offer', 'answer'))]
        deadline = time.monotonic() + 60
        for tick, i, action, x, z in self.orders:
            while True:
                frame = peers[i].read()
                if peers[i].desync is not None:
                    return
                if frame and frame['tick'] >= tick:
                    break
                require(time.monotonic() < deadline, 'stalled on Delta')
                time.sleep(.004)
            peers[i].order(dict(unit=i << 20, x=x, z=z, replace=True), action)


def battle(pair, reference, seed, swap):
    inits = [(ROOT if role == 'i' else reference) / 'bin/SupComDataPath.lua' for role in pair]
    with ExitStack() as stack:
        run = play(ROOT / '.runs/basin-peer', inits, 'delta', last=4600, pace=6, timeout=80,
                   negotiate=pair[0] != pair[1], controls=Demolition(stack, False),
                   factions=(2, 1) if swap else (1, 2), seed=seed)
    report = json.loads((run / 'report.json').read_text())
    require(report['sources'] == 2 and report['commands'] == len(Demolition.orders), 'incomplete command stream')
    require(report['ended'] and report['winner'] == (2 if swap else 1), 'expected a natural UEF win')
    with (run / 'offer/view.jsonl').open() as stream:
        next(stream)
        frames = [json.loads(next(stream)) for _ in range(report['ticks'])]
    base = [u[1][2:] for u in frames[720]['own'] if u[7] == 1 and u[5] == u[6]]
    require(sorted(base) == ['b0101','b1101','b1103','b1103','l0001'], 'unfinished base')
    require(frames[720]['eco']['income'] == [.5,4], 'missing economy')
    require(len(frames[2199]['own']) == 1 and frames[2199]['own'][0][0] == 0, 'base still standing')
    require(frames[2199]['eco']['income'] == [.1,2], 'incomplete loss of production')
    review(run, reference)
    print(f"PASS {pair} Delta, both pumps, generator and factory lost, {report['ticks']} ticks")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path, default=ROOT.parent / 'game')
    parser.add_argument('--pair', choices=['ii','rr','ir','ri'])
    parser.add_argument('--swap', action='store_true')
    parser.add_argument('--seed', type=int, default=127)
    args = parser.parse_args()
    for pair in [args.pair] if args.pair else ['rr','ii','ir','ri']:
        battle(pair, args.reference, args.seed, args.swap)
