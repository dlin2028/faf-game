"""Exercise two native scfa-re peers. No game data or Python dependencies shipped."""
import argparse
import csv
import io
import os
import socket
from hashlib import md5, sha256
import json
from pathlib import Path
import re
import struct
import subprocess
import tempfile
import time

if __package__:
    from . import catalog
else:
    import catalog

ROOT = Path(__file__).resolve().parents[1]
ENGINE = ROOT.parent / 'scfa-re/build/macos-clang-arm64-release/headless'


def require(condition, what):
    if not condition:
        raise ValueError(what)


def match(scenario, seed, factions=(1, 2), bots=0, personality='adaptive'):
    """The first two slots are command sources. Additional armies alternate teams."""
    require(re.fullmatch(r'[a-z0-9_]+', scenario), 'invalid map identifier')
    require(personality in ('easy', 'adaptive', 'rush'), 'unknown personality')
    slots = []
    for n in range(1, 3 + bots):
        controller = (f"Human=true, OwnerID='{1000+n}'" if n <= 2
                      else f"Human=false, AIPersonality='{personality}'")
        slots.append(f"""    [{n}]={{PlayerName='Pilot{n}', {controller}, StartSpot={n},
       Team={2+(n-1)%2}, Faction={factions[(n-1)%len(factions)]}, ArmyColor={n},
       PlayerColor={n}, Civilian=false, Ready=true}},""")
    return f"""MatchSeed = {seed}
MatchConfig = {{
  Observers={{}}, GameMods={{}},
  GameOptions={{
    ScenarioFile='/maps/{scenario}/{scenario}_scenario.lua',
    Victory='demoralization', TeamSpawn='fixed', TeamLock='locked',
    GameSpeed='normal', UnitCap='500', FogOfWar='explored',
    Share='ShareUntilDeath', NoRushOption='Off',
    PrebuiltUnits='Off', CheatsEnabled='false'
  }},
  PlayerOptions={{
{chr(10).join(slots)}
  }}
}}
"""


def recording(data):
    """Read the replay v1.9 envelope and the two sources' command streams."""
    stream = io.BytesIO(data)

    def take(n):
        require(0 <= n <= len(data), 'invalid record size')
        b = stream.read(n)
        require(len(b) == n, 'truncated recording')
        return b

    def number(n):
        return int.from_bytes(take(n), 'little')

    def string():
        return take(data.index(0, stream.tell()) - stream.tell() + 1)[:-1]

    string()
    string()
    require(string().startswith(b'Replay v1.9'), 'unsupported recording')
    string()
    take(number(4))  # mods
    take(number(4))  # scenario
    require(number(1) == 2, 'expected two command sources')
    for _ in range(2):
        string()
        take(4)
    take(1)
    armies = number(1)
    for _ in range(armies):
        take(number(4))
        if number(1) != 255:
            take(1)
    seed = number(4)
    sums = [{}, {}]
    orders = []
    source = None
    tick = 1
    while stream.tell() < len(data):
        op, length = struct.unpack('<BH', take(3))
        payload = take(length - 3)
        if op == 0:
            tick += struct.unpack('<I', payload)[0]
        elif op == 1:
            source, = struct.unpack('B', payload)
            require(source in (0, 1), 'invalid source')
        elif op == 3:
            require(source is not None, 'unattributed checksum')
            digest, beat = struct.unpack('<16sI', payload)
            require(beat not in sums[source], f'duplicate wire checksum for {source} at {beat}')
            sums[source][beat] = digest.hex()
        elif op == 12:
            require(source is not None and len(payload) >= 12, 'invalid order')
            orders.append((tick, source, payload))
        else:
            raise ValueError(f'unexpected opcode {op} at {tick}')
    return seed, armies, sums, orders


def digests(path, last):
    rows = path.read_text().splitlines()
    require(len(rows) == last + 1, f'{path}: expected {last+1} ticks, got {len(rows)}')
    result = []
    for n, row in enumerate(rows):
        require(re.fullmatch(fr'{n} [0-9a-f]{{32}}', row), f'{path}: invalid tick {n}')
        result.append(row.split()[1])
    return result


def table(path):
    with path.open() as f:
        return list(csv.DictReader(f))


def audit(run, last, seeds, armies, interactive=False):
    peers = [run / 'offer', run / 'answer']
    hashes = [digests(p / 'digests', last) for p in peers]
    splits = [n for n, (a, b) in enumerate(zip(*hashes)) if a != b]
    reports = []
    expected = []
    for i, p in enumerate(peers):
        log = (p / 'stdout').read_text()
        sim = (p / 'sim.log').read_text(errors='replace')
        require(not re.search(r'Fault running lua|Fault in file /lua/RuleInit|Fault in lua|BeginSession\(\) choked|Error calling', sim),
                f'{p}: runtime Lua failure')
        reports.append(int(re.search(r'desync-reports=(\d+)', log)[1]))
        require('crash=False' in log and 'timeout=True' not in log, f'{p}: abnormal end')
        require([int(r['beat']) for r in table(p / 'shown')] == list(range(last+1)), 'lost tick')
        links = table(p / 'links')
        require(any(r['state'] == 'connected' and int(r['peer']) == 1002-i
                    and min(int(r[k]) for k in ('sent', 'received', 'wire_bytes')) > 0
                    for r in links), f'{p}: no two-way network traffic')
        issued = table(p / 'orders')
        if not interactive:
            require(len(issued) == 3, f'{p}: expected three orders')
        for n, row in enumerate(issued):
            tick = int(row['issue_beat'])
            require(int(row['seq']) == n and 0 < tick == int(row['shown_beat']) <= last,
                    f'{p}: missing order {n}')
            expected.append((tick, i))

    previous = None
    for i, p in enumerate(peers):
        seed, count, sums, orders = recording((p / 'match.scfareplay').read_bytes())
        require((seed, count) == (seeds[i], armies), 'launch mismatch')
        require(sorted((t, s) for t, s, _ in orders) == sorted(expected), 'commands missing or mistimed')
        require(previous is None or orders == previous, 'recorded command payloads differ')
        previous = orders
        for source, trace in enumerate(hashes):
            for beat, digest in enumerate(trace):
                require(sums[source].get(beat) == digest,
                        f'{p}: wrong or missing source {source} checksum at {beat}')
    return dict(ticks=last+1, commands=len(expected), sources=2, desync_reports=reports,
                differences=len(splits), first_divergence=splits[0] if splits else None,
                first_gameplay_divergence=next((t for t in splits if t > 0), None))


def check_verdict(report, negative):
    if negative:
        require(report['first_divergence'] is not None and report['first_divergence'] > 0
                and all(report['desync_reports']), 'seed change was not detected on both peers')
    else:
        require(not report['differences'] and not any(report['desync_reports']),
                f"desync at tick {report['first_divergence']}")


def reference_map(path, original):
    # Mount only the custom map alongside the reference archives. No gameplay overrides.
    game = original.resolve().parents[1].as_posix()
    maps = (ROOT / 'maps').as_posix()
    require((original.parents[1] / 'gamedata/lua.scd').is_file(), 'missing stock archive')
    require(']]' not in game+maps, 'invalid mount path')
    path.write_text(f"""path = {{
    {{dir=[[{maps}]], mountpoint='/maps'}},
    {{dir=[[{game}/gamedata/*.scd]], mountpoint='/'}},
    {{dir=[[{game}]], mountpoint='/'}},
}}
hook = {{'/schook'}}
protocols = {{}}
""")
    return path


def sockets():
    """Hand the two processes opposite ends of a dedicated loopback TCP link."""
    with socket.socket() as listener:
        listener.bind(('127.0.0.1', 0))
        listener.listen(1)
        left = socket.create_connection(listener.getsockname(), timeout=5)
        left.settimeout(None)
        right, _ = listener.accept()
        return left, right


def verify_opening(run, roles, raw):
    identity = sha256(catalog.PROFILE.read_bytes()).hexdigest()
    frame = 'faf-game/basin-1/' + ''.join(r + identity + digest for r, digest in zip(roles, raw))
    expected = md5(frame.encode() + bytes(1)).hexdigest()
    for n, name in enumerate(('offer', 'answer')):
        p = run / name
        line = f'BASIN seat={n} native={raw[n]} peer={raw[1-n]} opening={expected}'
        require(line in (p / 'stdout').read_text(), 'missing negotiation evidence')
        with (p / 'digests').open() as f:
            require(f.readline().strip() == f'0 {expected}', 'wrong opening checksum')


def play(engine, inits, scenario, seed=127, last=60, pace=20, negative=False, bots=0,
         factions=(1, 2), personality='adaptive', timeout=45, negotiate=False, controls=None):
    require(1 <= seed < 2**24-1 and 0 <= bots <= 14, 'unsupported seed or bot count')
    require(all(f.is_file() for f in (engine, *inits)), 'missing executable or init file')
    runs = ROOT / '.runs'
    runs.mkdir(exist_ok=True)
    run = Path(tempfile.mkdtemp(dir=runs, prefix='pair-'))
    print(run, flush=True)
    seeds = [seed, seed+int(negative)]
    roles = ''.join('i' if p.resolve() == ROOT / 'bin/SupComDataPath.lua' else 'r' for p in inits)
    pipes = ()
    if negotiate:
        require(scenario == 'basin' and bots == 0 and len(roles) == 2,
                'catalog exchange is scoped to two Basin seats')
        checked = {role: catalog.verify(role, init.resolve().parents[1])
                   for role, init in dict(zip(roles, inits)).items()}
        raw = [checked[r] for r in roles]
        pipes = sockets()
    processes = []
    deadline = time.monotonic() + timeout
    try:
        for i, (name, init) in enumerate(zip(('offer', 'answer'), inits)):
            p = run / name
            p.mkdir()
            if scenario == 'basin' and init.resolve() != ROOT / 'bin/SupComDataPath.lua':
                init = reference_map(p / 'reference.lua', init)
            (p / 'launch.lua').write_text(match(scenario, seeds[i], factions, bots, personality))
            if controls:
                (p / 'schedule').touch()
            else:
                (p / 'schedule').write_text('0.15 1\n0.35 2\n' if i == 0 else '0.20 2\n0.40 1\n')
            command = [engine.resolve(), '--live-match', p / 'launch.lua',
                       '--live-uid', str(1001+i), '--live-bind', '127.0.0.1',
                       '--live-signal-dir', run / 'ice', '--live-connect-seconds', '8',
                       '--orders', 'schedule', '--order-log', 'orders', '--link-log', 'links',
                       '--beat-log', 'shown', '--record', p / 'match.scfareplay',
                       '--checksum-period', '1', '--digests', 'digests',
                       '--stop-beat', str(last), '--pace', str(pace), '/notelemetry',
                       '/prefs', p / 'prefs', '/log', p / 'sim.log', '/init', init.resolve()]
            env = {k: v for k, v in os.environ.items() if not k.startswith('BASIN_')}
            extra = {}
            if negotiate:
                fd = pipes[i].fileno()
                env.update(BASIN_CONNECTED_FD=str(fd), BASIN_ROLES=roles, BASIN_SEAT=str(i))
                extra['pass_fds'] = (fd,)
            if controls:
                command += ['--focus', str(i), '--bot-obs', 'view.jsonl', '--bot-obs-every', '1']
                input_fd = controls.inputs[i].fileno()
                env['BASIN_INPUT_FD'] = str(input_fd)
                extra['pass_fds'] = extra.get('pass_fds', ()) + (input_fd,)
            with (p / 'stdout').open('wb') as f:
                processes.append(subprocess.Popen(command, cwd=p, stdout=f, env=env,
                                                  stderr=subprocess.STDOUT, **extra))
            if negotiate:
                pipes[i].close()
        if controls:
            controls.start(run)
        for child in processes:
            child.wait(timeout=max(0, deadline - time.monotonic()))
            # --stop-beat exits with code 2 (incomplete). The audit requires the exact interval.
            require(child.returncode in (0, 2), f'engine exited {child.returncode}, inspect {run}')
    finally:
        for pipe in pipes:
            pipe.close()
        for child in processes:
            if child.poll() is None:
                child.kill()
            child.wait()
    report = audit(run, last, seeds, 2+bots, bool(controls))
    report.update(interactive=bool(controls), map=scenario, pair=roles, negotiated=negotiate, seeds=seeds, factions=factions)
    if negotiate:
        verify_opening(run, roles, raw)
        report.update(native_rules=raw)
    (run / 'report.json').write_text(json.dumps(report, indent=2) + '\n')
    print(report, flush=True)
    check_verdict(report, negative)
    print('PASS')
    return run


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--engine', type=Path)
    parser.add_argument('--negotiate', action='store_true',
                        help='use the separately built Basin catalog exchange protocol')
    parser.add_argument('--reference', type=Path, default=ROOT.parent / 'game')
    parser.add_argument('--pair', choices=['rr', 'ii', 'ri', 'ir'], required=True,
                        help='offerer then answerer (r=reference, i=independent)')
    parser.add_argument('--negative', action='store_true', help='change only the answerer seed')
    parser.add_argument('--map', default='basin')
    parser.add_argument('--factions', type=int, nargs=2, choices=range(1, 5), default=(1, 2))
    parser.add_argument('--seed', type=int, default=127)
    parser.add_argument('--bots', type=int, default=0)
    parser.add_argument('--last', type=int, default=60)
    parser.add_argument('--pace', type=int, default=20)
    parser.add_argument('--timeout', type=float, default=45)
    args = parser.parse_args()
    inits = [(args.reference if c == 'r' else ROOT) / 'bin/SupComDataPath.lua' for c in args.pair]
    engine = args.engine or (ROOT / '.runs/basin-peer' if args.negotiate else ENGINE)
    play(engine, inits, args.map, args.seed, args.last, args.pace,
         args.negative, args.bots, factions=args.factions, timeout=args.timeout, negotiate=args.negotiate)
