"""Test a full production chain with player-issued commands on both peers."""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import time

from lockstep import ROOT, play, require
from play import Seat
from power import Builders
from review import review


class Operators(Builders):
    def start(self, run):
        seats = [Seat(run / name, self.writers[i], i) for i, name in enumerate(('offer', 'answer'))]
        sites = ((30, 64), (96, 64))
        deadline = time.monotonic() + 35
        # Issue only from the current per-army observation, with enough time to
        # walk off the factory deck before accepting the next player order.
        steps = [(65, 'foundry', '0001'), (415, 'fitter', '0101'),
                 (600, 'move', '0105'), (690, 'build', '0105')]
        for tick, action, suffix in steps:
            while True:
                views = [seat.read() for seat in seats]
                if any(seat.desync is not None for seat in seats):
                    return
                if all(view and view['tick'] >= tick for view in views):
                    break
                require(time.monotonic() < deadline, 'production stalled')
                time.sleep(.005)
            for seat, view, (x, z) in zip(seats, views, sites):
                actor, = [u for u in view['own'] if u[1].endswith(suffix)]
                require(actor[7] == 1, 'unfinished producer')
                if suffix == '0105':
                    x += 6
                    z += 4 if action == 'build' else 1
                seat.order(dict(unit=actor[0], x=x, z=z), action)


def check_line(frames):
    final = frames[-1]
    commander, factory, engineer, dynamo = final['own']
    codes = {'uel0001': ('ueb0101', 'uel0105', 'ueb1101'),
             'ual0001': ('uab0101', 'ual0105', 'uab1101')}
    require((factory[1], engineer[1], dynamo[1]) == codes[commander[1]], 'wrong production line')
    expected = [('BuildMobile', commander[0], factory[1]), ('BuildFactory', factory[0], engineer[1]),
                ('Move', engineer[0], None), ('BuildMobile', engineer[0], dynamo[1])]
    actual = [(cmd['type'], cmd['units'], cmd.get('bp')) for f in frames for cmd in f['cmds']]
    require(actual == [(kind, [actor], bp) for kind, actor, bp in expected], 'wrong orders')
    for target in (factory, engineer, dynamo):
        require(target[5] == target[6] and target[7] == 1, 'incomplete construction')
        require(any(u[0] == target[0] and 0 < u[7] < 1 for f in frames for u in f['own']),
                'missing construction progress')
    require(abs(engineer[2] - factory[2]) > 4, 'engineer failed to leave the factory')
    require(final['eco']['max'] == [740, 4000], 'wrong storage capacity')
    require(final['eco']['income'] == [.1, 4], 'generator not active')
    print(f"PASS {commander[1]} built {factory[1]}, launched {engineer[1]} and powered {dynamo[1]}")


def industry(pair, reference, seed, factions):
    inits = [(reference if role == 'r' else ROOT) / 'bin/SupComDataPath.lua' for role in pair]
    with ExitStack() as stack:
        run = play(ROOT / '.runs/basin-peer', inits, 'basin', seed=seed, last=1040, drain=8, pace=14,
                   controls=Operators(stack, False), negotiate=pair[0] != pair[1], factions=factions)
    review(run, reference)
    for seat in ('offer', 'answer'):
        with (run / seat / 'view.jsonl').open() as stream:
            next(stream)
            check_line([json.loads(next(stream)) for _ in range(1049)])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pair', choices=['ii', 'rr', 'ri', 'ir'], default='ii')
    parser.add_argument('--reference', type=Path, default=ROOT.parent / 'game')
    parser.add_argument('--seed', type=int, default=127)
    parser.add_argument('--factions', type=int, nargs=2, choices=(1, 2), default=(1, 2))
    args = parser.parse_args()
    industry(args.pair, args.reference, args.seed, args.factions)
