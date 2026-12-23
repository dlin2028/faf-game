"""Launch two single-seat processes without a shared signalling directory."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import time
from urllib.request import Request, urlopen
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def wait_for_tick(base, tick):
    deadline = time.monotonic()+20
    while time.monotonic() < deadline:
        with urlopen(base+'state', timeout=3) as response:
            state = json.load(response)
        if state['view'] and state['view']['own'] and state['view']['tick'] >= tick:
            return state
        time.sleep(.01)
    raise RuntimeError(f'no unit at tick {tick}')


def send(base, action, order):
    origin = 'http://'+urlsplit(base).netloc
    request = Request(base+action, data=json.dumps(order).encode(),
                      headers={'Content-Type':'application/json', 'Origin':origin})
    with urlopen(request, timeout=3) as response:
        if response.status != 200:
            raise ValueError('order rejected')


def armor_orders(players):
    from quarry_network import QuarryArmor
    for tick, action, actors, columns, z in QuarryArmor.orders:
        for i, base in enumerate(players):
            state = wait_for_tick(base, tick)
            actor, = [u for u in state['view']['own'] if u[1] == actors[i]]
            if state['seat'] != i or actor[7] != 1:
                raise ValueError('wrong seat or unfinished unit')
            send(base, action, dict(unit=actor[0], x=columns[i], z=z))


def siege_orders(players):
    from siege import orders, request
    for tick, i, bp, index, action, x, z in orders():
        state = wait_for_tick(players[i], tick)
        if state['seat'] != i:
            raise ValueError('wrong siege seat')
        send(players[i], action, request(state['view'], bp, index, action, x, z))


def drive(base, duel, front, quarry):
    state = wait_for_tick(base, 60 if quarry else 30 if front else 0)
    order = dict(unit=state['view']['own'][0][0], x=33+62*state['seat'], z=68)
    if duel:
        order.update(x=(60.5, 68.5)[state['seat']], z=64.5)
    if quarry:
        order.update(x=172.5 if state['seat'] else 68.5, z=16.5)
    send(base, 'pump' if quarry else 'move', order)


def run(pair, reference, interactive, allies=None, front=False, quarry=False, installs=(ROOT, ROOT), armor=False, siege=False, rally=False, march=False):
    duel = rally or march or front or 'd' in pair
    processes = []

    def launch(index, *connection):
        install = installs[index]
        source = reference.resolve() if pair[index] != 'i' else install/'.runs/no-original-installation'
        last = 3500 if siege else 1850 if duel or quarry else 200
        pace = 9 if siege else 7 if duel else 12 if quarry else 25
        command = [sys.executable, 'tools/lan.py', '--pair', pair, '--no-open',
                   '--reference', source, '--last', str(last), '--pace', str(pace), *connection]
        if quarry:
            command.append('--quarry')
        if armor:
            command.extend(['--seed', '91'])
        if front:
            command.append('--front')
        if march:
            command.append('--march')
        if rally:
            command.append('--rally')
        if allies:
            command.extend(['--allies', allies])
        if not interactive:
            command.append('--scripted')
        proc = subprocess.Popen(command, cwd=install, stdout=subprocess.PIPE, text=True)
        processes.append(proc)
        folder = Path(proc.stdout.readline().strip())
        if folder.parent != install/'.runs' or not folder.name.startswith('seat-'):
            raise ValueError('seat failed to start')
        return folder

    try:
        host = launch(0, '--host', '127.0.0.1')
        invitation = processes[0].stdout.readline().split()[1]
        join = launch(1, '--join', invitation)
        if interactive:
            players = []
            for p in processes:
                line = p.stdout.readline()
                if not line.startswith('Player '):
                    raise RuntimeError(f"engine did not start, inspect {host} and {join}")
                players.append(line.split()[-1])
            if siege:
                siege_orders(players)
            elif armor:
                armor_orders(players)
            else:
                for base in players:
                    drive(base, duel, front, quarry)
        for p in processes:
            out, _ = p.communicate(timeout=45)
            if p.returncode or 'PASS' not in out:
                raise RuntimeError(f'failed, inspect {host} and {join}')
        results = []
        layout = 'quarry' if quarry else 'front' if front else 'basin'
        if march:
            layout = 'marchfront' if front else 'march'
        if rally:
            layout = 'rallyfront' if front else 'rally'
        for i, folder in enumerate((host, join)):
            record = json.loads((folder/'receipt.json').read_bytes())
            if record.get('allies') != allies or record.get('map') != layout:
                raise ValueError('wrong team layout')
            if record.pop('seat') != i or record['commands'] != (12 if siege else 8 if armor else 2 if interactive else 6):
                raise ValueError('wrong seat or orders')
            if (folder/('offer', 'answer')[1-i]).exists():
                raise ValueError('unexpected second seat')
            if duel and (not record['ending'] or record['ending']['winner'] != 1):
                raise ValueError('no UEF victory')
            if quarry:
                if not record['ending'] or record['ending']['winner'] != 2:
                    raise ValueError('no economic victory')
                root = folder/('offer', 'answer')[i]
                with (root/'view.jsonl').open() as f:
                    frames = [json.loads(line) for line in f if '"beat"' in line]
                if not any(u[1].endswith('1103') and u[7] == 1 for u in frames[-1]['own']):
                    raise ValueError('missing pump')
            results.append(record)
        if results[0] != results[1]:
            raise ValueError('mismatched receipts')
        if armor or siege or rally or march:
            # Use the exported tool and private binary even when the caller
            # is the clean-install test in a separate working directory.
            audit = [sys.executable, 'tools/review.py', host, '--guest', join]
            if reference:
                audit.extend(['--reference', reference.resolve()])
            subprocess.run(audit, cwd=installs[0], check=True)
        if siege:
            from siege import verify
            if not record['ending'] or record['ending']['winner'] != 2:
                raise ValueError('no commander kill')
            verify(host/'offer', join/'answer', record['ticks'])
        if armor:
            from quarry_network import scores, verify_sortie
            for i, peer in enumerate((host/'offer', join/'answer')):
                if scores(peer/'sim.log')[-1] != (15, 17, 898):
                    raise ValueError('wrong Quarry score or end tick')
                verify_sortie(host, i, results[0]['ticks'], True)
        print(f'PASS {pair} {host.name} {join.name} {results[0]["ticks"]} ticks, {results[0]["commands"]} orders')
        return host, join
    finally:
        for p in processes:
            if p.poll() is None:
                p.kill()
            p.wait()
            p.stdout.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path, default=ROOT.parent/'game')
    parser.add_argument('--pair', choices=['ii','rr','ri','ir','di','id'])
    parser.add_argument('--allies', choices=['adaptive', 'rush', 'easy'])
    maps = parser.add_mutually_exclusive_group()
    maps.add_argument('--quarry', action='store_true')
    maps.add_argument('--front', action='store_true')
    parser.add_argument('--armor', action='store_true', help='play a tank raid on Quarry and replay both seats')
    rules = parser.add_mutually_exclusive_group()
    rules.add_argument('--march', action='store_true', help='use the shared commander walk cycle')
    rules.add_argument('--rally', action='store_true', help='play a full commander duel with a deployment phase')
    maps.add_argument('--siege', action='store_true', help='defeat the UEF commander on Basin')
    args = parser.parse_args()
    if args.siege and (args.armor or args.allies or 'd' in (args.pair or '')):
        parser.error('the siege uses two standard seats on Basin')
    if (args.march or args.rally) and (args.quarry or args.siege or args.armor or 'd' in (args.pair or '')):
        parser.error('Rally and March use standard seats and no tank raid')
    if args.armor:
        if args.front or args.allies not in (None, 'rush'):
            parser.error('the tank raid uses Quarry with Rush allies')
        args.quarry = True
    if args.allies == 'easy' and not args.quarry:
        parser.error('Easy allies are supported in Quarry')
    if args.front or args.quarry:
        args.allies = args.allies or 'rush'
    suite = ['ii', 'di', 'id'] if args.front else ['ii','rr','ri','ir','di','id']
    if args.quarry or args.siege or args.rally or args.march:
        suite = ['ii', 'rr', 'ir', 'ri']
    for pair in [args.pair] if args.pair else suite:
        run(pair, args.reference, args.march or args.rally or args.siege or args.quarry or args.front or pair in ('ri','ir','di','id'),
            args.allies, args.front, args.quarry, armor=args.armor, siege=args.siege, rally=args.rally, march=args.march)
