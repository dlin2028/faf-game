"""Play complete resource and armor duels and audit both live recordings."""

import argparse
import json
from pathlib import Path
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.lockstep import ROOT, require
from tools.review import review


def verify(folder, seat, ticks):
    with (folder / 'view.jsonl').open() as stream:
        require(json.loads(next(stream))['army'] == seat, 'wrong Delta seat')
        frames = [json.loads(next(stream)) for _ in range(ticks)]
    require(frames[0]['own'][0][2:5] == [[76.5,12,113.5], [180.5,12,113.5]][seat], 'wrong start')
    orders = [order for f in frames for order in f['cmds']]
    require([o['bp'][2:] for o in orders[:4]] == ['b1103','b1103','b1101','b0101'], 'wrong economy')
    require(sum(o.get('bp', '').endswith('l0201') for o in orders) == 6, 'expected six production orders')
    require(sum(o['type'] == 'AggressiveMove' for o in orders) == 6, 'missing sortie')
    require(any(f['eco']['income'] == [.5,4] for f in frames), 'two pumps and generator never came online')
    require(sum(f['eco']['spent'][0] for f in frames) > 650, 'did not spend beyond the starting mass')
    sorties = 0
    previous = set()
    for f in frames:
        # An ID can be issued to another tank after the first dies.
        ready = {u[0] for u in f['own'] if u[1].endswith('0201') and u[7] == 1 and u[5] > 0}
        sorties += len(ready - previous)
        previous = ready
    require(sorties == 6, 'incomplete tank production')
    require(any(0 < u[5] < u[6] and u[7] == 1 and u[1].endswith('0201')
                for f in frames for u in f['own']), 'tanks never took fire')
    require(any(0 < u[5] < u[6] and u[1].endswith('0001')
                for f in frames for u in f['own']), 'commander never hit')
    require(sum(u[1].endswith('1103') and u[7] == 1 for u in frames[-1]['own']) == 2, 'pump loss')
    print(f'PASS army {seat+1} completed two pumps and six tanks, exceeded its initial mass and fought')
    return next((f['beat'] for f in frames if not any(
        u[1].endswith('0001') and u[5] > 0 for u in f['own'])), ticks)


def verify_battle(peers, ticks, ending):
    # HTTP input may land on different ticks between runs. The commander
    # that dies in the delayed blast can be the winner of the match.
    require(ending and ticks == ending['decided']+2, 'missing game-over tick')
    left, right = [verify(peer, i, ticks) for i, peer in enumerate(peers)]
    require(min(left, right) == ending['decided']-1, 'wrong first commander loss tick')
    winner = 0 if left == right else 1 if left > right else 2
    require(ending['winner'] == winner, 'winner contradicts commander deaths')


def play(pair, reference, seed, swap):
    args = [sys.executable, 'tools/play.py', '--pair', pair, '--bot', 'both', '--delta',
            '--reference', reference, '--no-open', '--pace', '7', '--last', '4800', '--seed', str(seed)]
    if swap:
        args += ['--factions', '2', '1']
    run = Path(subprocess.check_output(args, cwd=ROOT, text=True, timeout=90).splitlines()[0])
    print(run, flush=True)
    report = json.loads((run / 'report.json').read_bytes())
    require(report['map'] == 'delta' and report['pair'] == pair, 'wrong match')
    require(report['ended'] and report['winner'] == (2 if swap else 1), 'expected UEF victory')
    require(report['sources'] == 2 and report['seeds'] == [seed, seed], 'wrong network configuration')
    require([report['pilots'][n]['style'] for n in ('1','2')] == ['delta','delta'], 'wrong pilots')
    verify_battle((run / 'offer', run / 'answer'), report['ticks'], report)
    review(run, reference)
    print(f"PASS {pair} Delta Duel, {report['ticks']} ticks, {report['commands']} orders")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path, default=ROOT.parent / 'game')
    parser.add_argument('--pair', choices=['ii','rr','ir','ri'])
    parser.add_argument('--seed', type=int, default=127)
    parser.add_argument('--swap', action='store_true')
    args = parser.parse_args()
    for pair in [args.pair] if args.pair else ['rr','ii','ir','ri']:
        play(pair, args.reference.resolve(), args.seed, args.swap)
