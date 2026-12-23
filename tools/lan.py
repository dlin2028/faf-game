"""Run a single Basin seat on a trusted private IPv4 network."""
import argparse
from contextlib import ExitStack
from hashlib import sha256
from ipaddress import IPv4Address, IPv4Network
import json
from pathlib import Path
import secrets
import socket
import struct
import tempfile
import time

if __package__:
    from . import lockstep as net
    from .play import PlayerWindows
else:
    import lockstep as net
    from play import PlayerWindows

NETWORKS = [IPv4Network(block) for block in ('127.0.0.0/8', '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16')]


def local_ip(address):
    ip = IPv4Address(address)
    net.require(any(ip in block for block in NETWORKS), 'use loopback or a private LAN address')
    return str(ip)


def read_exact(sock, length):
    parts = bytearray()
    while len(parts) < length:
        part = sock.recv(length - len(parts))
        net.require(part, 'peer closed the connection')
        parts.extend(part)
    return bytes(parts)


def encode(data):
    return json.dumps(data, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()


def send(sock, data):
    frame = encode(data)
    net.require(len(frame) <= 8192, 'message too large')
    sock.sendall(struct.pack('!H', len(frame)) + frame)


def receive(sock):
    length, = struct.unpack('!H', read_exact(sock, 2))
    net.require(0 < length <= 8192, 'invalid frame size')
    return json.loads(read_exact(sock, length))


def connect(args):
    if args.host:
        code = secrets.token_urlsafe(18)
        with socket.socket() as listener:
            listener.bind((local_ip(args.host), args.port))
            listener.listen(1)
            listener.settimeout(180)
            address, port = listener.getsockname()
            print(f'Invitation {address}:{port}/{code}', flush=True)
            channel, _ = listener.accept()
    else:
        endpoint, code = args.join.split('/')
        host, port = endpoint.split(':')
        channel = socket.create_connection((local_ip(host), int(port)), timeout=12)
    try:
        channel.settimeout(30)
        local_ip(channel.getpeername()[0])
        if args.host:
            net.require(receive(channel) == code, 'invalid invitation')
            send(channel, 'ok')
        else:
            send(channel, code)
            net.require(receive(channel) == 'ok', 'connection refused')
        return channel
    except BaseException:
        channel.close()
        raise


def validate_signal(signal, source, destination, address):
    net.require(isinstance(signal, dict) and signal.get('srcId') == source
                and signal.get('destId') == destination, 'incorrect signal route')
    candidates = signal.get('candidates')
    net.require(isinstance(candidates, list) and len(candidates) == 1, 'expected one candidate')
    c = candidates[0]
    net.require(c.get('protocol') == 'udp' and c.get('type') == 'HOST_CANDIDATE'
                and c.get('ip') == address and type(c.get('port')) is int and 0 < c['port'] <= 65535,
                'expected a direct UDP candidate from the connected address')


def exchange_signals(channel, folder, i, process):
    # The driver publishes each signal atomically. Only local filenames are used.
    for seat in (0, 1):
        source, destination = 1001+seat, 1002-seat
        path = folder / f'sig-{source}-{destination}-0.json'
        if seat == i:
            deadline = time.monotonic()+15
            while not path.exists():
                net.require(process.poll() is None and time.monotonic() < deadline,
                            'engine failed to publish local ICE signal')
                time.sleep(.01)
            message = json.loads(path.read_bytes())
            validate_signal(message, source, destination, channel.getsockname()[0])
            send(channel, message)
        else:
            message = receive(channel)
            validate_signal(message, source, destination, channel.getpeername()[0])
            temp = path.with_suffix('.part')
            temp.write_bytes(encode(message))
            temp.replace(path)


def receipt(histories, orders):
    # No replay headers, game text or player views leave the machine.
    net.require(histories[0] == histories[1], 'the two checksum streams disagree')
    payloads = [[beat, seat, data.hex()] for beat, seat, data in orders]
    return dict(ticks=len(histories[0]), commands=len(orders),
                checksums=sha256(encode(histories)).hexdigest(),
                inputs=sha256(encode(payloads)).hexdigest())


def play(args):
    i = int(args.join is not None)
    role = args.pair[i]
    scenario = net.battlefield(args.front, args.quarry, args.rally, args.march, args.delta)
    bots = 14 if args.front or args.quarry else 2 if args.allies else 0
    root = net.ROOT if role == 'i' else args.reference.resolve()
    engine = net.ROOT / '.runs/basin-peer'
    net.require(engine.is_file(), 'run python3 tools/build_peer.py first')
    net.catalog.verify(role, root)
    raw = [json.loads(net.catalog.PROFILE.read_text())['r' if key == 'd' else key]['rules'] for key in args.pair]
    run = Path(tempfile.mkdtemp(dir=engine.parent, prefix='seat-'))
    print(run, flush=True)
    folder = run/('offer', 'answer')[i]
    (run/'ice').mkdir()
    config = dict(protocol='basin-lan-2', pair=args.pair, seed=args.seed, last=args.last,
                  pace=args.pace, scripted=args.scripted, map=scenario, allies=args.allies,
                  profile=sha256(net.catalog.PROFILE.read_bytes()).hexdigest())
    with ExitStack() as stack:
        windows = None
        if not args.scripted:
            windows = PlayerWindows(not args.no_open, 0, allies=args.allies, front=args.front, quarry=args.quarry, rally=args.rally, march=args.march, delta=args.delta)
            stack.callback(windows.close)
        channel = stack.enter_context(connect(args))
        send(channel, config)
        net.require(receive(channel) == config, 'different match options or catalog profiles')
        bridge, pipe = [stack.enter_context(s) for s in socket.socketpair()]
        bridge.settimeout(30)
        child = net.start_peer(run, engine, root/'bin/SupComDataPath.lua', i, args.pair,
                               args.seed, args.last, args.pace, windows, pipe,
                               bind=channel.getsockname()[0], bots=bots, scenario=scenario,
                               personality=args.allies or 'adaptive')
        pipe.close()
        try:
            exchange_signals(channel, run/'ice', i, child)
            # Relay each complete native report unmodified to the other engine.
            channel.sendall(read_exact(bridge, 97))
            bridge.sendall(read_exact(channel, 97))
            bridge.close()
            if windows:
                windows.start(run, (i,))
            net.require(child.wait(timeout=60+args.last*args.pace/500) in (0, 2),
                        'engine launch or execution failure')
        finally:
            if child.poll() is None:
                child.kill()
            child.wait()
        net.verify_peer_opening(folder, i, args.pair, raw)
        closing = net.finish(folder, args.last)
        send(channel, closing)
        remote = receive(channel)
        net.require(remote == closing, 'outcomes or final checksums disagree')
        last = closing['last'] if closing else args.last
        reports, sums, orders = net.audit_peer(folder, i, last, args.seed, 2+bots, bool(windows), remote)
        net.require(reports == 0, 'native desync report')
        result = receipt(sums, orders)
        send(channel, result)
        net.require(receive(channel) == result, 'recordings disagree')
        report = dict(config, **result, seat=i, desync_reports=reports, peer_confirmed=True, ending=closing)
        (run/'receipt.json').write_text(json.dumps(report, indent=2)+'\n')
        if windows:
            windows.finish(closing)
        print(f"PASS {result['ticks']} ticks and {result['commands']} orders on both peers")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    side = parser.add_mutually_exclusive_group(required=True)
    side.add_argument('--host', metavar='LOCAL_IP')
    side.add_argument('--join', metavar='INVITATION')
    parser.add_argument('--port', type=int, default=0, help='TCP signalling port on host')
    parser.add_argument('--pair', required=True, choices=net.PAIRS)
    parser.add_argument('--reference', type=Path, default=net.ROOT.parent/'game')
    parser.add_argument('--no-open', action='store_true')
    parser.add_argument('--scripted', action='store_true', help='use the six test moves without a browser')
    maps = parser.add_mutually_exclusive_group()
    maps.add_argument('--delta', action='store_true', help='fight a 1v1 commander battle on the resource-rich Delta')
    maps.add_argument('--quarry', action='store_true', help='8v8 race to control sixteen extractors')
    rules = parser.add_mutually_exclusive_group()
    rules.add_argument('--march', action='store_true', help='use the shared commander walk cycle on Basin or Front')
    rules.add_argument('--rally', action='store_true', help='commanders hold fire for 35 seconds on Basin or 20 on Front')
    maps.add_argument('--front', action='store_true', help='play 8v8 on Front with seven native AI allies per side')
    parser.add_argument('--allies', choices=['adaptive','rush','easy'], help='add a native AI teammate to each side')
    parser.add_argument('--seed', type=int, default=127)
    parser.add_argument('--last', type=int, default=6000)
    parser.add_argument('--pace', type=int, default=100)
    options = parser.parse_args()
    if options.delta and (options.march or options.rally or options.allies or options.scripted or 'd' in options.pair):
        parser.error('Delta Duel requires two interactive seats. Use ii, ir, ri or rr.')
    if (options.rally or options.march) and (options.quarry or 'd' in options.pair):
        parser.error('Rally and March require Basin or Front and stock geometry on reference seats')
    if options.allies == 'easy' and not (options.quarry or options.march):
        parser.error('Easy allies require March or Quarry')
    net.require(1 <= options.seed < 2**24-1 and options.last > 0 and options.pace > 0,
                'invalid seed, length or pace')
    if options.quarry and 'd' in options.pair:
        parser.error('Quarry uses stock geometry on reference seats')
    if options.front or options.quarry:
        options.allies = options.allies or 'rush'
    play(options)
