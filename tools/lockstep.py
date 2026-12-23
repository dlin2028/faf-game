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


# Each shared scenario declares the supported number of in-sim allies.
LAYOUTS = {
    'basin': (0, 2), 'rally': (0, 2), 'march': (0, 2), 'marchfront': (14,),
    'front': (14,), 'rallyfront': (14,), 'delta': (0, 14), 'quarry': (14,), 'firstblood': (14,),
}


def battlefield(front, quarry, rally, march=False, delta=False):
    if delta:
        require(not any((front, quarry, rally, march)), 'Delta Duel uses its own deployment')
        return 'delta'
    if march:
        require(not quarry and not rally, 'March requires Basin or Front without a deployment phase')
        return 'marchfront' if front else 'march'
    if quarry:
        require(not front and not rally, 'Quarry cannot be combined with Front or Rally')
        return 'quarry'
    if front:
        return 'rallyfront' if rally else 'front'
    return 'rally' if rally else 'basin'


def match(scenario, seed, factions=(1, 2), bots=0, personality='adaptive', *, ai_lead=None,
          watch=None, opponent=None):
    """Alternate teams. ai_lead gives the first army a profile in an all-AI game."""
    require(re.fullmatch(r'[a-z0-9_]+', scenario), 'invalid map identifier')
    require(personality in ('easy', 'adaptive', 'rush'), 'unknown personality')
    require(ai_lead in (None, 'easy', 'adaptive', 'rush'), 'unknown army 1 personality')
    mode = 'DeltaDuel=true, ' if scenario == 'delta' and bots == 0 else ''
    if watch is not None:
        require(watch in ('easy', 'adaptive', 'rush') and not ai_lead, 'invalid observer setup')
        require(scenario in ('quarry', 'firstblood', 'marchfront') and bots == 14, 'unsupported exhibition')
        mode = f"BasinWatch='{watch}', "
    if opponent is not None:
        require(opponent in ('easy', 'adaptive', 'rush') and not ai_lead and not watch, 'invalid opponent')
        require((scenario, bots) in (('quarry', 14), ('march', 0), ('march', 2), ('marchfront', 14)),
                'unsupported native opponent layout')
        mode = f"BasinOpponent='{opponent}', "
    slots = []
    for n in range(1, 3 + bots):
        color = (n-1) % 8 + 1
        profile = ai_lead if n == 1 and ai_lead else personality
        controller = (f"Human=true, OwnerID='{1000+n}'" if n <= 2 and not ai_lead
                      else f"Human=false, AIPersonality='{profile}'")
        slots.append(f"""    [{n}]={{PlayerName='Pilot{n}', {controller}, StartSpot={n},
       Team={2+(n-1)%2}, Faction={factions[(n-1)%len(factions)]}, ArmyColor={color},
       PlayerColor={color}, Civilian=false, Ready=true}},""")
    return f"""MatchSeed = {seed}
MatchConfig = {{
  Observers={{}}, GameMods={{}},
  GameOptions={{
    {mode}ScenarioFile='/maps/{scenario}/{scenario}_scenario.lua',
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


def finish(p, limit):
    """Only a map verdict followed by a native game-over packet can shorten the run."""
    status = (p/'stdout').read_text()
    results = re.findall(r'BASIN victory ([012]) at (\d+)', (p/'sim.log').read_text(errors='replace'))
    if 'VERDICT ended=True' not in status:
        require(not results and 'game-over=True' not in status, 'missing terminal packet')
        return None
    require(len(results) == 1 and 'game-over=True' in status, 'missing or ambiguous outcome')
    winner, tick = map(int, results[0])
    last = tick + 1  # one final, non-advancing game-over packet
    require(1 <= tick and last <= limit, 'outcome outside test interval')
    trace = digests(p/'digests', last)
    # The native recorder can close while the last UDP checksums are still in
    # flight. The two LAN launchers also exchange these actual log entries.
    return dict(winner=winner, decided=tick, last=last, terminal_checksums=trace[-16:])


def histories(sums, last, closing=None):
    result = []
    for source in sums:
        require(set(source) == set(range(len(source))), 'non-contiguous wire history')
        stream = [source[t] for t in range(min(last+1, len(source)))]
        if closing:
            tail = closing['terminal_checksums']
            start = last+1-len(tail)
            require(0 < len(tail) <= 16 and len(stream) > start >= 0,
                    'no overlap with final exchange')
            require(stream[start:] == tail[:len(stream)-start], 'terminal checksum mismatch')
            stream.extend(tail[len(stream)-start:])
        require(len(stream) == last+1, 'incomplete source checksum history')
        result.append(stream)
    return result


def check_sim(path):
    sim = path.read_text(errors='replace')
    require(not re.search(r'SCR_LuaDoFileConcat:.*failed|Script module .* is not defined|Failed to run .*? script|Fault running lua|Fault in file /lua/RuleInit|Fault in lua|BeginSession\(\) choked|Error calling|blew up', sim),
            f'{path}: runtime Lua failure')


def check_extra(sums, trace, last):
    # Both source histories must include the entire requested interval.
    # Compare every additional recorded beat for which we have a local
    # observation, even when only one source reached that beat on tape.
    for source in sums:
        require(last in source, 'missing requested terminal wire checksum')
        for tick in range(last+1, min(len(source), len(trace))):
            require(source[tick] == trace[tick], f'divergent extra beat {tick}')


def audit_peer(p, i, last, seed, armies, interactive, closing=None, drain=0):
    trace = digests(p / 'digests', last+drain)
    log = (p / 'stdout').read_text()
    check_sim(p / 'sim.log')
    reports = int(re.search(r'desync-reports=(\d+)', log)[1])
    require('crash=False' in log and 'timeout=True' not in log, f'{p}: abnormal end')
    require([int(r['beat']) for r in table(p / 'shown')] == list(range(last+drain+1)), 'lost tick')
    links = table(p / 'links')
    require(any(r['state'] == 'connected' and int(r['peer']) == 1002-i
                and min(int(r[k]) for k in ('sent', 'received', 'wire_bytes')) > 0
                for r in links), f'{p}: no two-way network traffic')
    issued = table(p / 'orders')
    if not interactive:
        require(len(issued) == 3, f'{p}: expected three orders')
    expected = []
    for n, row in enumerate(issued):
        tick = int(row['issue_beat'])
        require(int(row['seq']) == n and 0 < tick == int(row['shown_beat']) <= last,
                f'{p}: missing order {n}')
        expected.append((tick, i))

    initial, count, sums, orders = recording((p / 'match.scfareplay').read_bytes())
    require((initial, count) == (seed, armies), 'launch mismatch')
    require([(t, s) for t, s, _ in orders if s == i] == expected, 'commands missing or mistimed')
    require(all(0 < t <= last for t, _, _ in orders), 'order outside the observed interval')
    # The simulation can lead the displayed stop by several ticks. The local
    # digest log ends at the displayed stop. Check every common extra beat too.
    if not reports:
        common = sums[0].keys() & sums[1].keys()
        split = min((t for t in common if sums[0][t] != sums[1][t]), default=None)
        require(split is None, f'{p}: divergent source histories at tick {split}')
    streams = histories(sums, last, closing)
    require(streams[i] == trace[:last+1], f'{p}: wrong local wire checksum')
    if drain:
        check_extra(sums, trace, last)
    if closing:
        require(finish(p, last) == closing, 'peer closing record differs')
        (p/'terminal.json').write_text(json.dumps(dict(closing, native_counts=list(map(len, sums))), indent=2)+'\n')
    return reports, streams, orders


def audit(run, last, seeds, armies, interactive=False, drain=0):
    return audit_recordings((run/'offer', run/'answer'), last, seeds, armies, interactive, drain)


def audit_recordings(peers, last, seeds, armies, interactive, drain=0):
    endings = [finish(peer, last) for peer in peers]
    require(endings[0] == endings[1], 'outcomes or final checksums disagree')
    closing = endings[0]
    if closing:
        require(not drain, 'unexpected early finish in timed test')
        last = closing['last']
    results = [audit_peer(peer, i, last, seeds[i], armies, interactive, endings[1-i], drain)
               for i, peer in enumerate(peers)]
    reports, histories, inputs = zip(*results)
    require(inputs[0] == inputs[1], 'recorded command payloads differ')
    require(histories[0] == histories[1], 'recorded checksum streams differ')
    a, b = histories[0]
    splits = [t for t in range(last+1) if a[t] != b[t]]
    if drain:
        left, right = [digests(peer/'digests',last+drain) for peer in peers]
        require(left == right, 'post-interval digest mismatch')
    return dict(ticks=last+drain+1, ended=bool(closing), winner=closing and closing['winner'],
                decided=closing and closing['decided'], commands=len(inputs[0]), sources=2, desync_reports=list(reports),
                differences=len(splits), first_divergence=splits[0] if splits else None,
                first_gameplay_divergence=next((t for t in splits if t > 0), None))


def check_verdict(report, negative):
    if negative:
        require(report['first_divergence'] is not None and report['first_divergence'] > 0
                and all(report['desync_reports']), 'seed change was not detected on both peers')
    else:
        require(not report['differences'] and not any(report['desync_reports']),
                f"desync at tick {report['first_divergence']}")


PAIRS = ['rr', 'ii', 'ri', 'ir', 'dd', 'di', 'id']


def headless_init(path, game, maps=None, finish=False, duel=False):
    game = game.resolve()
    require((game / "gamedata/schook.scd").is_file(), "missing reference hook archive")
    mounts = [(ROOT / "interop/headless", "/headless")]
    hooks = ["/schook", "/headless"]
    if duel:
        mounts.append((ROOT / "rigs", "/"))
    if maps:
        mounts.append((maps.resolve(), "/maps"))
    if finish:
        mounts.append((ROOT / "interop/finish", "/finish"))
        hooks.append("/finish")
    mounts.extend([(game / "gamedata/*.scd", "/"), (game, "/")])
    require(all("]]" not in str(source) for source, _ in mounts), "invalid path")
    entries = "".join(
        f"    {{dir=[[{source}]], mountpoint='{dest}'}},\n" for source, dest in mounts
    )
    path.write_text(
        "path = {\n"
        + entries
        + "}\nhook = {"
        + ", ".join(map(repr, hooks))
        + "}\nprotocols = {}\n"
    )
    return path


def reference_map(path, original, duel=False):
    return headless_init(path, original.resolve().parents[1], ROOT / 'maps', duel=duel)


def sockets():
    """Hand the two processes opposite ends of a dedicated loopback TCP link."""
    with socket.socket() as listener:
        listener.bind(('127.0.0.1', 0))
        listener.listen(1)
        left = socket.create_connection(listener.getsockname(), timeout=5)
        left.settimeout(None)
        right, _ = listener.accept()
        return left, right


def verify_peer_opening(p, n, roles, raw):
    identity = sha256(catalog.PROFILE.read_bytes()).hexdigest()
    frame = 'faf-game/basin-1/' + ''.join(r + identity + digest for r, digest in zip(roles, raw))
    expected = md5(frame.encode() + bytes(1)).hexdigest()
    line = f'BASIN seat={n} native={raw[n]} peer={raw[1-n]} opening={expected}'
    require(line in (p / 'stdout').read_text(), 'missing negotiation evidence')
    with (p / 'digests').open() as f:
        require(f.readline().strip() == f'0 {expected}', 'wrong opening checksum')


def independent_init(roles):
    # The reference Duel profile mounts the same standing and walking
    # models on both sides. All other independent seats use the default.
    return ROOT / "bin" / ("Duel.lua" if "d" in roles else "SupComDataPath.lua")


def start_peer(run, engine, init, i, roles, seed, last, pace, controls, pipe,
               bind='127.0.0.1', scenario='basin', factions=(1, 2), bots=0, personality='adaptive',
               watch=None, opponent=None):
    p = run / ('offer', 'answer')[i]
    p.mkdir()
    if scenario in LAYOUTS and init.resolve() != ROOT / 'bin/SupComDataPath.lua':
        init = reference_map(p / 'reference.lua', init, roles[i] == 'd')
    elif roles[i] == 'i':
        init = independent_init(roles)
    (p / 'launch.lua').write_text(match(scenario, seed, factions, bots, personality,
                                        watch=watch, opponent=opponent))
    if controls or watch:
        (p / 'schedule').touch()
    else:
        (p / 'schedule').write_text('0.15 1\n0.35 2\n' if i == 0 else '0.20 2\n0.40 1\n')
    command = [engine.resolve(), '--live-match', p / 'launch.lua',
               '--live-uid', str(1001+i), '--live-bind', bind,
               '--live-signal-dir', run / 'ice', '--live-connect-seconds', '20',
               '--orders', 'schedule', '--order-log', 'orders', '--link-log', 'links',
               '--beat-log', 'shown', '--record', p / 'match.scfareplay',
               '--checksum-period', '1', '--digests', 'digests',
               '--stop-beat', str(last), '--pace', str(pace), '/notelemetry',
               '/prefs', p / 'prefs', '/log', p / 'sim.log', '/init', init.resolve()]
    env = {k: v for k, v in os.environ.items() if not k.startswith('BASIN_')}
    extra = {}
    if pipe is not None:
        fd = pipe.fileno()
        env.update(BASIN_CONNECTED_FD=str(fd), BASIN_ROLES=roles, BASIN_SEAT=str(i))
        extra['pass_fds'] = (fd,)
    if controls or watch:
        command += ['--focus', str(i), '--bot-obs', 'view.jsonl', '--bot-obs-every', '1']
    if controls and not (opponent and i == 1):
        input_fd = controls.inputs[i].fileno()
        env['BASIN_INPUT_FD'] = str(input_fd)
        if scenario in ('quarry', 'delta'):
            env['BASIN_QUARRY'] = '1'
        extra['pass_fds'] = extra.get('pass_fds', ()) + (input_fd,)
    elif watch or (opponent and i == 1):
        # Enable live observations and the existing final-packet grace for
        # an AI seat. A negative descriptor disables reads in read_order.
        env['BASIN_INPUT_FD'] = '-1'
    with (p / 'stdout').open('wb') as f:
        return subprocess.Popen(command, cwd=p, stdout=f, env=env,
                                stderr=subprocess.STDOUT, **extra)


def play(engine, inits, scenario, seed=127, last=60, pace=20, negative=False, bots=0,
         factions=(1, 2), personality='adaptive', timeout=45, negotiate=False, controls=None, duel=False, drain=0,
         watch=None, observer=None, opponent=None):
    if observer:
        require(watch, 'observer requires a native AI match')
    if watch is not None:
        require(not controls and not duel, 'native AI seats accept no external controls')
    if opponent is not None:
        require(controls and not duel, 'native opponent requires one player')
    require(0 <= drain <= 16 and (not drain or not negative), 'invalid timed test extension')
    require(1 <= seed < 2**24-1 and 0 <= bots <= 14, 'unsupported seed or bot count')
    require(all(f.is_file() for f in (engine, *inits)), 'missing executable or init file')
    runs = ROOT / '.runs'
    runs.mkdir(exist_ok=True)
    run = Path(tempfile.mkdtemp(dir=runs, prefix='pair-'))
    print(run, flush=True)
    seeds = [seed, seed+int(negative)]
    roles = ''.join('i' if p.resolve() == ROOT / 'bin/SupComDataPath.lua' else 'r' for p in inits)
    if duel:
        require((scenario == 'basin' and bots in (0, 2)) or (scenario == 'front' and bots == 14),
                'Duel supports two or four armies on Basin, sixteen on Front')
        roles = roles.replace('r', 'd')
    pipes = ()
    if negotiate:
        require(len(roles) == 2 and bots in LAYOUTS.get(scenario, ()),
                'unsupported map or team size')
        checked = {role: catalog.verify(role, init.resolve().parents[1])
                   for role, init in dict(zip(roles, inits)).items()}
        raw = [checked[r] for r in roles]
        pipes = sockets()
    processes = []
    deadline = time.monotonic() + timeout
    try:
        for i, init in enumerate(inits):
            processes.append(start_peer(run, engine, init, i, roles, seeds[i], last+drain, pace, controls,
                                        pipes[i] if negotiate else None, scenario=scenario,
                                        factions=factions, bots=bots, personality=personality, watch=watch,
                                        opponent=opponent))
            if negotiate:
                pipes[i].close()
        if controls:
            controls.start(run)
        if observer:
            observer.start(run)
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
    report = audit(run, last, seeds, 2+bots, bool(controls or watch), drain)
    report.update(interactive=bool(controls), map=scenario, pair=roles, negotiated=negotiate, seeds=seeds, factions=factions)
    if watch:
        require(report['commands'] == 0, 'external commands in an AI-only game')
        report.update(watch=watch, native_ai=2+bots)
    if opponent:
        require(not table(run/'answer'/'orders'), 'external order on native AI opponent')
        for name in ('offer', 'answer'):
            assigned = re.findall(r'BASIN native AI (\d+) (\w+)', (run/name/'sim.log').read_text(errors='replace'))
            require(assigned == [('2', opponent)], 'native opponent assignment failed')
        report.update(opponent=opponent, native_ai=1+bots)
    if drain:
        report.update(required_wire_ticks=last+1, additional_ticks=drain)
    if bots:
        report.update(bots=bots, personality=personality)
    if negotiate:
        for n, name in enumerate(('offer', 'answer')):
            verify_peer_opening(run/name, n, roles, raw)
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
    parser.add_argument('--pair', choices=PAIRS, required=True,
                        help='offerer then answerer (r=reference, i=independent, d=reference with Duel rigs)')
    parser.add_argument('--negative', action='store_true', help='change only the answerer seed')
    parser.add_argument('--map', default='basin')
    parser.add_argument('--factions', type=int, nargs=2, choices=range(1, 5), default=(1, 2))
    parser.add_argument('--seed', type=int, default=127)
    parser.add_argument('--bots', type=int, default=0)
    parser.add_argument('--last', type=int, default=60)
    parser.add_argument('--pace', type=int, default=20)
    parser.add_argument('--timeout', type=float, default=45)
    args = parser.parse_args()
    inits = [(ROOT if c == 'i' else args.reference) / 'bin/SupComDataPath.lua' for c in args.pair]
    engine = args.engine or (ROOT / '.runs/basin-peer' if args.negotiate else ENGINE)
    play(engine, inits, args.map, args.seed, args.last, args.pace,
         args.negative, args.bots, factions=args.factions, timeout=args.timeout, negotiate=args.negotiate, duel="d" in args.pair)
