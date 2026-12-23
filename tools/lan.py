#!/usr/bin/env python3
"""Play one Switchyard seat on a trusted private IPv4 network."""

import argparse
import contextlib
import csv
import hashlib
import hmac
from ipaddress import IPv4Address, IPv4Network
import json
from pathlib import Path
import re
import secrets
import select
import socket
import subprocess
import tempfile
import time

if __package__:
    from . import installed, play, proof
else:
    import installed
    import play
    import proof


def private_ip(value):
    address = IPv4Address(value)
    networks = ("127.0.0.0/8", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")
    if value != str(address) or not any(address in IPv4Network(net) for net in networks):
        raise ValueError("Use an explicit private or loopback IPv4 address")
    return value


def connect(stack, args):
    if args.host is not None:
        ip = private_ip(args.host)
        key = secrets.token_bytes(24)
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
            listener.bind((ip, 0))
            listener.listen(1)
            listener.settimeout(300)
            print(f"Invite {ip}:{listener.getsockname()[1]}:{key.hex()}", flush=True)
            connection, _ = listener.accept()
            stack.enter_context(connection)
    else:
        invite = re.fullmatch(r"([0-9.]{7,15}):([0-9]{1,5}):([0-9a-f]{48})", args.join)
        if not invite or not 1024 <= int(invite[2]) <= 65535:
            raise ValueError("Invalid invite")
        key = bytes.fromhex(invite[3])
        target = private_ip(invite[1]), int(invite[2])
        connection = stack.enter_context(socket.create_connection(target, timeout=15))
    connection.settimeout(25)
    local = private_ip(connection.getsockname()[0])
    peer = private_ip(connection.getpeername()[0])
    stream = stack.enter_context(connection.makefile("rwb"))
    return connection, Link(stream, key, int(args.host is None), local, peer)


class Link:
    """One invitation authenticates one ordered exchange in both directions."""

    def __init__(self, stream, key, seat, local, peer):
        self.stream, self.key, self.seat = stream, key, seat
        self.local, self.peer = local, peer

    def tag(self, source, phase, payload):
        label = f"Switchyard/1 {source} {phase} ".encode()
        return hmac.new(self.key, label + payload, "sha256").hexdigest().encode()

    def send(self, phase, body):
        self.stream.write(self.tag(self.seat, phase, body) + body + b"\n")
        self.stream.flush()

    def receive(self, phase):
        frame = self.stream.readline(2049)
        if not frame:
            raise ConnectionError("Other player disconnected")
        signature, data = frame[:64], frame[64:-1]
        if (len(frame) > 2048 or not frame.endswith(b"\n")
                or not hmac.compare_digest(signature, self.tag(1 - self.seat, phase, data))):
            raise ValueError("Invalid invitation or message")
        return data

    def agree(self, phase, body):
        self.send(phase, body)
        if self.receive(phase) != body:
            raise ValueError(f"Players disagree on {phase}")


def settings(init, pace):
    overlay = init.parent / "overlay"
    data = overlay if overlay.is_dir() else init.parent.parent
    digest = hashlib.sha256(str(pace).encode())
    for path in [play.ROOT / "spec/launch.lua", *(data / name for name in installed.OVERLAY)]:
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest().encode()


def signal(payload, seat, address):
    """Rebuild one host candidate pinned to the TCP endpoint. Reject any other route."""
    try:
        message = json.loads(payload)
        candidate, = message["candidates"]
        port, priority = candidate["port"], candidate["priority"]
        password, ufrag = message["password"], message["ufrag"]
        if (type(port) is not int or not 1024 <= port <= 65535
                or type(priority) is not int or not 0 < priority < 2**32
                or not all(re.fullmatch(r"[a-zA-Z0-9+/]{1,128}", s) for s in (password, ufrag))):
            raise ValueError
        expected = dict(srcId=101 + seat, destId=102 - seat, password=password, ufrag=ufrag,
                        candidates=[dict(foundation="1", protocol="udp", priority=priority,
                                         ip=address, port=port, type="HOST_CANDIDATE",
                                         generation=0, id="0", relAddr=None, relPort=0)])
        if message != expected:
            raise ValueError
    except (TypeError, ValueError, KeyError, RecursionError):
        raise ValueError("Expected one native host candidate for the connected player") from None
    return json.dumps(expected, separators=(",", ":")).encode()


def introduce(link, directory, process):
    # East produces its answer only after receiving West's offer.
    for seat in (0, 1):
        path = directory / f"sig-{101+seat}-{102-seat}-0.json"
        if seat == link.seat:
            until = time.monotonic() + 20
            while not path.exists():
                if process.poll() is not None or time.monotonic() > until:
                    raise RuntimeError("Missing native signal. Check stdout.txt")
                time.sleep(0.01)
            link.send("signal", signal(path.read_bytes(), seat, link.local))
        else:
            pending = directory / "incoming.tmp"
            pending.write_bytes(signal(link.receive("signal"), seat, link.peer))
            pending.replace(path)


def observations(run, seat):
    view = play.complete_lines(run / "view.jsonl")
    log = play.complete_lines(run / "sim.log")
    scores = {0: (0, 0)}
    tick, units = 0, ()
    while True:
        for line in next(view):
            frame = json.loads(line)
            if frame.get("army", seat) != seat:
                raise ValueError("Wrong observation focus")
            if "own" in frame:
                tick = frame["tick"]
                own = [play.Runner(uid, seat, x, z)
                       for uid, bp, x, _, z, hp, *_ in frame["own"] if bp == "sy_runner" and hp > 0]
                visible = [play.Runner(row[0], 1 - seat, row[4], row[6])
                           for row in frame["contacts"]
                           if row[1] == "sy_runner" and row[-1] == 1 - seat and row[-3] > 0]
                units = tuple(own + visible)
        for line in next(log):
            match = play.SCORE.search(line)
            if match:
                t, west, east = map(int, match.groups())
                scores[t] = west, east
        yield play.Field(tick, scores[max(t for t in scores if t <= tick)], units)


def match(stack, run, args, portals, connection, link):
    link.agree("rules and pace", settings(args.init, args.pace))
    signals = Path(stack.enter_context(tempfile.TemporaryDirectory(dir=run)))
    seat = link.seat
    process, local = play.launch(stack, run, args.engine, args.init, seat, signals, link.local, args.pace)
    introduce(link, signals, process)
    bot = play.controller(stack, seat, local, not args.bot, portals)
    play.open_portals(portals, args.no_open)
    frames = observations(run, seat)
    deadline = time.monotonic() + 90 + 1.5 * args.pace
    while process.poll() is None:
        if time.monotonic() > deadline:
            raise TimeoutError("Native match did not finish")
        if select.select([connection], [], [], 0)[0] and not connection.recv(1, socket.MSG_PEEK):
            raise ConnectionError("Other player disconnected")
        field = next(frames)
        for server in portals:
            server.snapshot = (field, False, None, None)
        if bot is not None:
            bot.send(field)
        time.sleep(0.005 if args.pace < 25 else 0.02)

    for server in portals:
        server.snapshot = (next(frames), True, None, None)
    metadata = dict(seat=seat, bot=args.bot, engine=str(args.engine), init=str(args.init),
                    pace=args.pace, exit=process.returncode)
    (run / "run.json").write_text(json.dumps(metadata, indent=2) + "\n")
    if process.returncode:
        raise ValueError(f"Native game exited {process.returncode}. Check stdout.txt")
    live = proof._trace(run)
    tick, west, east = live.scores[-1]
    peer = proof._live(run, seat, tick, active=args.bot)
    replay = proof._replay(run, args.engine, args.init, seat)
    proof._compare(live, proof._trace(replay))
    peer["replay"] = replay.name
    receipt = hashlib.sha256(json.dumps(live).encode()).hexdigest()
    connection.settimeout(100)
    link.agree("digests, scores and winner", receipt.encode())
    link.agree("confirmation", b"verified")
    return dict(ok=True, error=None, tick=tick, score=[west, east], winner=live.winner,
                digests=len(live.digests), receipt=receipt, peer=peer)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    role = parser.add_mutually_exclusive_group(required=True)
    role.add_argument("--host", metavar="PRIVATE_IP", help="play West and print a one-use invite")
    role.add_argument("--join", metavar="INVITE", help="play East using the host's invite")
    parser.add_argument("--bot", action="store_true", help="let a bot play this seat")
    parser.add_argument("--pace", type=int, default=100, help="milliseconds per tick, same for both players")
    parser.add_argument("--init", type=Path, default=play.ROOT / "bin/SupComDataPath.lua")
    parser.add_argument("--engine", type=Path, default=play.ROOT / ".local/yard-headless")
    parser.add_argument("--no-open", action="store_true", help="print the local URL without opening it")
    args = parser.parse_args(argv)
    if not 0 <= args.pace <= 1000:
        parser.error("--pace must be 0 to 1000 ms")
    args.init, args.engine = args.init.resolve(), args.engine.resolve()
    run = play.new_run()
    portals = []
    with contextlib.ExitStack() as stack:
        try:
            with contextlib.ExitStack() as network:
                result = match(stack, run, args, portals, *connect(network, args))
        except (OSError, ValueError, RuntimeError, KeyError, IndexError, TypeError,
                csv.Error, subprocess.TimeoutExpired) as exc:
            result = dict(ok=False, error=str(exc))
        return play.finish(portals, result)


if __name__ == "__main__":
    raise SystemExit(main())
