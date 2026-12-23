"""Exercise actual construction, resource costs and production in a two-seat game."""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import socket
import time

from lockstep import ROOT, play, require
from play import Seat
from review import review


class Builders:
    def __init__(self, stack, vertical):
        self.vertical = vertical
        self.writers, self.inputs = zip(*(
            [stack.enter_context(s) for s in socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)]
            for _ in range(2)))

    def start(self, run):
        seats = [Seat(run/name, self.writers[i], i) for i, name in enumerate(('offer', 'answer'))]
        deadline = time.monotonic()+20
        while True:
            views = [seat.read() for seat in seats]
            if all(view and view['beat'] >= 65 for view in views):
                break
            require(time.monotonic() < deadline, 'startup stalled')
            time.sleep(.005)
        sites = ((24, 60), (102, 68)) if self.vertical else ((28, 64), (100, 64))
        for seat, view, (x, z) in zip(seats, views, sites):
            seat.order(dict(unit=view['own'][0][0], x=x, z=z), 'build')


def check_construction(frames, bp):
    require(len(frames[0]['own']) == 1, 'unexpected prebuilt units')
    orders = [cmd for frame in frames for cmd in frame['cmds']]
    require(len(orders) == 1 and orders[0]['type'] == 'BuildMobile' and orders[0]['bp'] == bp,
            'generator order was not decoded')
    sites = [(f['tick'], u) for f in frames for u in f['own'] if u[1] == bp]
    require(sites and sites[0][1][5] == 1 and sites[-1][1][5:8] == [600, 600, 1],
            'generator did not complete')
    require(any(0 < u[7] < 1 for _, u in sites), 'no work observed')
    require(all(u[0] == sites[0][1][0] for _, u in sites), 'unexpected duplicate generator')
    # The builder gets its unused last allocation back as income. Start at
    # command issue so the army's initial resource grant is outside the sum.
    construction = frames[orders[0]['b']:]
    cost = [round(sum(f['eco']['spent'][idx] - max(0, f['eco']['income'][idx] - normal)
                      for f in construction), 1) for idx, normal in enumerate((.1, 4))]
    require(cost == [75, 750], f'wrong effective cost {cost}')
    require(frames[-1]['eco']['income'] == [.1, 4], 'generator not producing')
    require(any('rect' in f for f in frames), 'terrain not levelled')
    print(f"{bp} completed at tick {next(t for t,u in sites if u[5] == 600)}, net cost {cost}")


def power(pair, reference, seed=127, factions=(1,2), vertical=False):
    inits = [(reference if role == 'r' else ROOT) / 'bin/SupComDataPath.lua' for role in pair]
    with ExitStack() as stack:
        run = play(ROOT/'.runs/basin-peer', inits, 'basin', seed=seed, last=420, pace=12,
                   controls=Builders(stack, vertical), negotiate=pair in ('ri', 'ir'), factions=factions)
    review(run, reference)
    for i, name in enumerate(('offer', 'answer')):
        with (run/name/'view.jsonl').open() as stream:
            next(stream)
            frames = [json.loads(next(stream)) for _ in range(421)]
        check_construction(frames, ('ueb1101', 'uab1101')[factions[i]-1])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pair', choices=['ii','rr','ri','ir'], default='ii')
    parser.add_argument('--reference', type=Path, default=ROOT.parent/'game')
    parser.add_argument('--seed', type=int, default=127)
    parser.add_argument('--factions', type=int, choices=(1,2), nargs=2, default=(1,2))
    parser.add_argument('--vertical', action='store_true', help='build to the north and south')
    args = parser.parse_args()
    power(args.pair, args.reference, args.seed, args.factions, args.vertical)
