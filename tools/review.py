"""Replay both captures, verify all live ticks and compare every army's view."""
import argparse
from contextlib import ExitStack
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess

if __package__:
    from . import lockstep as net, pilot
else:
    import lockstep as net
    import pilot


def review(run, reference, engine=None):
    run = run.resolve()
    report = json.loads((run / 'report.json').read_text())
    replay((run/'offer', run/'answer'), report, reference, engine)


def review_seats(host, guest, reference, engine=None):
    """Recheck the two LAN receipts using the actual captures on disk."""
    if __package__:
        from .lan import receipt
    else:
        from lan import receipt
    seats = (host.resolve(), guest.resolve())
    peers = (seats[0]/'offer', seats[1]/'answer')
    records = []
    for i, folder in enumerate(seats):
        record = json.loads((folder/'receipt.json').read_bytes())
        net.require(record.pop('seat') == i and record['peer_confirmed'], 'unconfirmed LAN seat')
        records.append(record)
    net.require(records[0] == records[1] and not record['desync_reports'], 'LAN receipts disagree')
    net.require(record['profile'] == sha256(net.catalog.PROFILE.read_bytes()).hexdigest(), 'profile changed')
    roles = record['pair']
    bots = 14 if record['map'] in ('front', 'rallyfront', 'marchfront', 'quarry') else 2 if record['allies'] else 0
    raw = [net.catalog.verify(role, net.ROOT if role == 'i' else reference.resolve()) for role in roles]
    for i, peer in enumerate(peers):
        net.verify_peer_opening(peer, i, roles, raw)
        net.require(net.finish(peer, record['last']) == record['ending'], 'incorrect LAN outcome')
        _, _, sums, orders = net.recording((peer/'match.scfareplay').read_bytes())
        histories = net.histories(sums, record['ticks']-1, record['ending'])
        for key, value in receipt(histories, orders).items():
            net.require(value == record[key], f'incorrect LAN receipt field {key}')
    interactive = not record['scripted']
    report = net.audit_recordings(peers, record['last'], [record['seed']]*2, 2+bots, interactive)
    report.update(bots=bots, pair=roles, map=record['map'], native_rules=raw,
                  interactive=interactive, negotiated=True)
    replay(peers, report, reference, engine)


def replay(peers, report, reference, engine):
    net.check_verdict(report, False)
    ticks = report['ticks']
    roles = report['pair']
    protocol = report['negotiated']
    engine = engine or (net.ROOT / '.runs/basin-peer' if protocol else net.ENGINE)
    inits = []
    for i, role in enumerate(roles):
        root = net.ROOT if role == 'i' else reference.resolve()
        init = net.independent_init(roles) if role == 'i' else root / 'bin/SupComDataPath.lua'
        if protocol:
            net.require(net.catalog.verify(role, root) == report['native_rules'][i], 'profile changed')
        if role != 'i' and report.get('map', 'basin') in net.LAYOUTS:
            init = net.reference_map(peers[i].parent / 'review.lua', init, role == 'd')
        elif role == 'r' and report.get('bootstrap') == 'reference-ai.lua':
            init = net.headless_init(peers[i].parent / 'review.lua', root)
        inits.append(init)
    count = 2 + report.get('bots', 0)
    for focus in range(count):
        views = []
        with ExitStack() as stack:
            children = []
            if protocol:
                pipes = [stack.enter_context(p) for p in net.sockets()]
            try:
                for i, peer in enumerate(peers):
                    out = peer / f'army{focus}'
                    out.mkdir(exist_ok=True)
                    env = {k: v for k, v in os.environ.items() if not k.startswith('BASIN_')}
                    extra = {}
                    if protocol:
                        fd = pipes[i].fileno()
                        extra['pass_fds'] = (fd,)
                        env.update(BASIN_CONNECTED_FD=str(fd), BASIN_ROLES=roles, BASIN_SEAT=str(i))
                    command = [engine.resolve(), '--replay', peer/'match.scfareplay',
                               '--checksum-period', '1', '--digests', 'digests',
                               '--focus', str(focus), '--bot-obs', 'view.jsonl', '--bot-obs-every', '1',
                               '/init', inits[i], '/log', out/'sim.log', '/prefs', out/'prefs', '/notelemetry']
                    with (out/'stdout').open('wb') as stream:
                        children.append(subprocess.Popen(command, cwd=out, stdout=stream,
                                                         stderr=subprocess.STDOUT, env=env, **extra))
                    if protocol:
                        pipes[i].close()
                for proc in children:
                    net.require(proc.wait(timeout=60) == 0, 'playback failed')
            finally:
                for proc in children:
                    if proc.poll() is None:
                        proc.kill()
                    proc.wait()
        for peer in peers:
            out = peer / f'army{focus}'
            net.check_sim(out/'sim.log')
            actual = (out/'digests').read_text().splitlines()
            net.require(actual[:ticks] == (peer/'digests').read_text().splitlines(), 'playback drift')
            if report.get('ended'):
                net.require(net.finish(out, ticks-1) == net.finish(peer, ticks-1), 'different replay verdict')
            with (out/'view.jsonl').open() as stream:
                net.require(json.loads(next(stream))['army'] == focus, 'wrong view')
                data = [json.loads(next(stream)) for _ in range(ticks)]
            net.require([r['beat'] for r in data] == list(range(ticks)), 'missing view')
            cpu = report.get('pilots', {}).get(str(focus+1))
            if cpu:
                live = peers[focus]
                decisions = pilot.verify(live, focus, cpu['style'], ticks, observations=out/'view.jsonl',
                                         front=report.get('map') in ('front', 'rallyfront', 'marchfront'))
                net.require(decisions == cpu['decisions'], 'replayed pilot changed its decisions')
            views.append(data)
        for t, (a, b) in enumerate(zip(*views)):
            net.require(a == b, f'different views for army {focus} at {t}')
        frames = views[0]
        expected = len(net.table(peers[focus] / 'orders')) if focus < 2 else 0
        net.require(sum(len(f['cmds']) for f in frames) == expected, 'wrong number of moves')
        start = frames[0]['own'][0]
        if report.get('watch'):
            net.require(not expected and not report['commands'], 'unexpected spectator input')
        elif report.get('opponent') and focus == 1:
            net.require(not expected, 'unexpected native opponent input')
        elif focus < 2 and not report.get('interactive'):
            net.require(expected == 3, 'expected three decoded moves')
            net.require(any(f['own'][0][2:5] != start[2:5] for f in frames), 'unit never moved')
        net.require(any(f['eco']['stored'] == [650, 4000] for f in frames), 'missing initial resources')
        remaining = [u for u in frames[-1]['own'] if u[0] == start[0]]
        end = remaining[0][2:5] if remaining else 'destroyed'
        print(f'Army {focus+1}: {start[1]} start {start[2:5]}, end {end}')
    print(f'PASS: all {count} views match for {ticks} ticks, both recordings reproduce the live checksums')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('run', type=Path)
    parser.add_argument('--reference', type=Path, default=net.ROOT.parent/'game')
    parser.add_argument('--engine', type=Path)
    parser.add_argument('--guest', type=Path, help='second seat directory for a LAN audit')
    args = parser.parse_args()
    if args.guest:
        review_seats(args.run, args.guest, args.reference, args.engine)
    else:
        review(args.run, args.reference, args.engine)
