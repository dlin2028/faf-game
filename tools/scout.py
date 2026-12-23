"""Exercise deployment, contact acquisition and retreat in two live players' views."""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import socket
import time

from lockstep import ROOT, play, require
from play import Seat
from review import review


class Patrol:
    route = [(32, (52.5, 75.5)), (290, (35.5, 92.5))]

    def __init__(self, stack):
        self.writers, self.inputs = zip(*(
            [stack.enter_context(s) for s in socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)]
            for _ in range(2)))

    def start(self, run):
        seats = [Seat(run / name, self.writers[i], i) for i, name in enumerate(('offer', 'answer'))]
        deadline = time.monotonic()+25
        for beat, targets in self.route:
            while True:
                samples = [seat.read() for seat in seats]
                if all(view and view['beat'] >= beat for view in samples):
                    break
                require(time.monotonic() < deadline, 'stalled during patrol')
                time.sleep(.005)
            for seat, view, x in zip(seats, samples, targets):
                seat.order(dict(unit=view['own'][0][0], x=x, z=64.5))


def scout(pair, reference, turn=False):
    inits = [(reference if role == 'r' else ROOT) / 'bin/SupComDataPath.lua' for role in pair]
    with ExitStack() as stack:
        patrol = Patrol(stack)
        if turn:
            patrol.route = [(18, (52.5, 75.5)), patrol.route[1]]
        run = play(ROOT/'.runs/basin-peer', inits, 'basin', last=480, pace=15,
                   controls=patrol, negotiate=pair in ('ri', 'ir'))
    review(run, reference)
    for i, name in enumerate(('offer', 'answer')):
        with (run/name/'view.jsonl').open() as stream:
            next(stream)
            frames = [json.loads(next(stream)) for _ in range(481)]
        orders = [r['beat'] for r in frames if r['cmds']]
        require(len(orders) == 2, 'wrong move count')
        start = frames[0]['own'][0][2:5]
        if turn:
            require(orders[0] < 30 and frames[30]['own'][0][2:5] != start, 'missed turn during arrival')
        else:
            require(30 <= orders[0] < 51, 'missed arrival window')
            require(all(r['own'][0][2:5] == start for r in frames[:51]), 'moved during arrival')
        seen = [r['beat'] for r in frames if r['contacts']]
        require(seen and min(seen) > 150 and 290 < max(seen) < 480, 'contact did not appear and clear')
        require(all(r['own'][0][5] == r['own'][0][6] for r in frames), 'unexpected damage')
        print(f'Pilot {i+1} queued a move at {orders[0]}, saw the opponent from {min(seen)} to {max(seen)}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pair', choices=['rr', 'ii', 'ri', 'ir'], default='ii')
    parser.add_argument('--reference', type=Path, default=ROOT.parent/'game')
    parser.add_argument('--turn', action='store_true', help='move before the arrival beacon appears')
    args = parser.parse_args()
    scout(args.pair, args.reference, args.turn)
