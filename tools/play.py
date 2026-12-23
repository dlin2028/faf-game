#!/usr/bin/env python3
"""Play Switchyard through two local, linked scfa-re command sources."""

import argparse
import contextlib
import itertools
import json
import math
import os
from pathlib import Path
import re
import secrets
import socket
import struct
import subprocess
import tempfile
import threading
import time
import webbrowser
from dataclasses import asdict, dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parents[1]
SIDES = ("west", "east")
LANES = (32, 64, 96)
ASSETS = {"index.html": "text/html", "yard.js": "application/javascript", "yard.css": "text/css"}
SCORE = re.compile(rb"\bYARD (?:score|end) (\d+) (\d+) (\d+)\b")


@dataclass(frozen=True)
class Runner:
    id: int
    side: int
    x: float
    z: float


@dataclass(frozen=True)
class Field:
    tick: int = 0
    score: tuple = (0, 0)
    units: tuple = ()


def complete_lines(path):
    """Poll an append-only file, retaining any incomplete record for the next read."""
    offset = 0
    while True:
        try:
            with path.open("rb") as stream:
                stream.seek(offset)
                data = stream.read()
        except FileNotFoundError:
            data = b""
        end = data.rfind(b"\n") + 1
        offset += end
        yield data[:end].splitlines()


def observations(run):
    """Combine own-unit rows from the same tick, without exposing either command log."""
    streams = [complete_lines(run / side / "view.jsonl") for side in SIDES]
    log = complete_lines(run / "west" / "sim.log")
    pending = [{}, {}]
    scores = {0: (0, 0)}
    field = Field()
    while True:
        for seat, stream in enumerate(streams):
            for line in next(stream):
                row = json.loads(line)
                if "army" in row and row["army"] != seat:
                    raise ValueError(f"Wrong observation focus for {SIDES[seat]}")
                if "own" in row:
                    pending[seat][row["tick"]] = tuple(
                        Runner(unit, seat, x, z)
                        for unit, bp, x, _, z, hp, *_ in row["own"]
                        if bp == "sy_runner" and hp > 0
                    )
        for line in next(log):
            match = SCORE.search(line)
            if match:
                tick, west, east = map(int, match.groups())
                scores[tick] = (west, east)
        common = pending[0].keys() & pending[1].keys()
        if common:
            tick = max(common)
            units = pending[0][tick] + pending[1][tick]
            for side in pending:
                for done in [t for t in side if t <= tick]:
                    del side[done]
            field = Field(tick, field.score, units)
        score = scores[max(t for t in scores if t <= field.tick)]
        yield Field(field.tick, score, field.units)


def choose_moves(field, seat):
    """Compare all runner assignments by stations won, stations lost and travel."""
    squad = sorted((u for u in field.units if u.side == seat), key=lambda u: u.id)
    rivals = [u for u in field.units if u.side != seat and abs(u.x - 64) <= 24]
    threats = [sum(abs(u.z - lane) < 16 for u in rivals) for lane in LANES]
    # A lead favors defense. East takes more risks to break even positions.
    lead = field.score[seat] - field.score[1 - seat]
    defense = 10 if lead > 0 else (6 if lead < 0 or seat == 1 else 9)
    x = 68 if seat else 60

    def value(plan):
        margins = [plan.count(lane) - count for lane, count in zip(LANES, threats)]
        reward = 10 * sum(m > 0 for m in margins) - defense * sum(m < 0 for m in margins)
        distance = sum(math.hypot(u.x - x, u.z - lane) for u, lane in zip(squad, plan))
        return reward - distance / 16

    best = max(itertools.product(LANES, repeat=len(squad)), key=value)
    # Leave enough room for adjacent runners to settle inside the same circle.
    return {u.id: (x, lane + (i - 1) * 3) for i, (u, lane) in enumerate(zip(squad, best))}


def send_move(channel, unit, x, z):
    channel.send(struct.pack("=Iff", unit, x, z))


def pilot(channel, seat):
    previous = {}
    next_tick = 0
    while True:
        field = yield
        if field.tick < next_tick or not field.units:
            continue
        # The link queues moves several beats ahead. Stop before the earliest
        # scoring tick that could end the match.
        high = max(field.score)
        if field.tick >= 1490 or high >= 60 or (high >= 57 and field.tick % 10 > 1):
            continue
        moves = choose_moves(field, seat)
        for unit, destination in moves.items():
            if destination != previous.get(unit):
                send_move(channel, unit, *destination)
        previous = moves
        next_tick = field.tick + 25


def read_move(data, field, seat):
    order = json.loads(data)
    if not isinstance(order, dict) or set(order) != {"id", "x", "z"}:
        raise ValueError("Expected id, x and z")
    unit, x, z = order["id"], order["x"], order["z"]
    if type(unit) is not int or not any(u.side == seat and u.id == unit for u in field.units):
        raise ValueError("Select one of your runners")
    if any(type(c) not in (int, float) or not 1 <= c <= 127 for c in (x, z)):
        raise ValueError("Coordinates must be numbers from 1 to 127")
    return unit, x, z


class Handler(BaseHTTPRequestHandler):
    timeout = 3

    def log_message(self, *args):
        pass  # Keep the private URL out of request logs.

    def respond(self, status, content, mime="application/json"):
        body = json.dumps(content, allow_nan=False).encode() if mime == "application/json" else content
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(body)

    def allowed(self):
        server = self.server
        if self.headers.get_all("Host") != [server.host]:
            return False
        origins = self.headers.get_all("Origin")
        if origins != ["http://" + server.host] and (origins or self.command == "POST"):
            return False
        return self.path.startswith(server.prefix)

    def do_GET(self):
        if not self.allowed():
            return self.respond(403, {"error": "Invalid seat or origin"})
        route = self.path[len(self.server.prefix):] or "index.html"
        if route == "state":
            field, verifying, winner, error = self.server.snapshot
            self.respond(200, dict(asdict(field), seat=self.server.seat, verifying=verifying,
                                   winner=winner, error=error))
            if winner is not None or error:
                self.server.delivered.set()
        elif route in ASSETS:
            self.respond(200, (ROOT / "web" / route).read_bytes(), ASSETS[route])
        else:
            self.respond(404, {"error": "Unknown route"})

    def do_POST(self):
        if not self.allowed() or self.path != self.server.prefix + "move":
            return self.respond(403, {"error": "Invalid seat or origin"})
        field, verifying, winner, error = self.server.snapshot
        if verifying or winner is not None or error:
            return self.respond(409, {"error": "Match closed"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if self.headers.get_content_type() != "application/json" or not 1 <= length <= 512:
                raise ValueError("Expected a small JSON order")
            move = read_move(self.rfile.read(length), field, self.server.seat)
        except ValueError as exc:
            return self.respond(400, {"error": str(exc)})
        try:
            send_move(self.server.channel, *move)
        except OSError:
            return self.respond(503, {"error": "Input unavailable"})
        self.respond(200, {"ok": True})


class Portal(ThreadingHTTPServer):
    def __init__(self, seat, channel):
        super().__init__(("127.0.0.1", 0), Handler)
        self.seat = seat
        self.channel = channel
        self.host = "127.0.0.1:" + str(self.server_port)
        self.prefix = "/" + secrets.token_urlsafe(24) + "/"
        self.url = "http://" + self.host + self.prefix
        self.snapshot = (Field(), False, None, None)
        self.delivered = threading.Event()


def stop(process):
    if process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


def launch(stack, directory, engine, init, seat, signal, bind, pace, stock=False):
    # Native schedules use elapsed seconds and burst size, not sim ticks.
    schedule = "0.05 3\n0.25 3\n0.75 3\n1.50 3\n" if stock else ""
    (directory / "schedule.txt").write_text(schedule)
    command = [
        str(engine), "/init", str(init), "/notelemetry",
        "/prefs", str(directory / "yard.prefs"), "--disk-trace", "files.tsv",
        "/log", str(directory / "sim.log"), "--live-match", str(ROOT / "spec" / "launch.lua"),
        "--live-uid", str(101 + seat), "--live-signal-dir", str(signal),
        "--live-bind", bind, "--live-connect-seconds", "20",
        "--pace", str(pace), "--checksum-period", "1", "--focus", str(seat),
        "--orders", "schedule.txt", "--order-log", "orders.csv", "--link-log", "links.csv",
        "--record", "match.scfareplay", "--digests", "digests.txt",
        "--bot-obs", "view.jsonl", "--bot-obs-every", "1",
    ]
    env = os.environ.copy()
    env.pop("SWITCHYARD_FD", None)
    local = None
    inherited = ()
    with contextlib.ExitStack() as handles:
        output = handles.enter_context((directory / "stdout.txt").open("wb"))
        if not stock:
            local, native = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
            stack.enter_context(local)
            handles.enter_context(native)
            local.setblocking(False)
            env["SWITCHYARD_FD"] = str(native.fileno())
            inherited = (native.fileno(),)
        process = subprocess.Popen(command, cwd=directory, env=env, pass_fds=inherited,
                                   stdout=output, stderr=subprocess.STDOUT)
        stack.callback(stop, process)
    return process, local


def controller(stack, seat, local, human, portals):
    if human:
        server = stack.enter_context(Portal(seat, local))
        threading.Thread(target=server.serve_forever, args=(0.05,), daemon=True).start()
        stack.callback(server.shutdown)
        portals.append(server)
        return None
    brain = pilot(local, seat)
    next(brain)
    return brain


def open_portals(portals, no_open):
    for server in portals:
        print(SIDES[server.seat].title(), server.url, flush=True)
        if not no_open:
            threading.Thread(target=webbrowser.open_new_tab, args=(server.url,), daemon=True).start()


def play(stack, run, args, portals):
    (run / "signal").mkdir()
    jobs = []
    bots = []
    players = {"bots": 0, "solo": 1, "duel": 2}[args.mode]
    for seat, side in enumerate(SIDES):
        directory = run / side
        directory.mkdir()
        process, local = launch(stack, directory, args.engine, args.inits[seat], seat,
                                run / "signal", "127.0.0.1", args.pace, args.stock)
        jobs.append(process)
        if local is not None:
            brain = controller(stack, seat, local, seat < players, portals)
            if brain is not None:
                bots.append(brain)

    open_portals(portals, args.no_open)
    frames = observations(run)
    deadline = time.monotonic() + 90 + 1.5 * args.pace
    last = None
    while True:
        exits = [job.poll() for job in jobs]
        if None not in exits:
            break
        if time.monotonic() > deadline:
            raise TimeoutError("Native match did not finish")
        if not args.stock:
            field = next(frames)
            if field != last:
                for server in portals:
                    server.snapshot = (field, False, None, None)
                if exits == [None, None]:
                    for bot in bots:
                        try:
                            bot.send(field)
                        except OSError:
                            if all(job.poll() is None for job in jobs):
                                raise
                last = field
        time.sleep(0.005 if args.pace < 25 else 0.02)

    if portals:
        final = next(frames)
        for server in portals:
            server.snapshot = (final, True, None, None)
    metadata = dict(mode=args.mode, stock=args.stock, engine=str(args.engine),
                    inits=list(map(str, args.inits)), pace=args.pace, exits=exits)
    (run / "run.json").write_text(json.dumps(metadata, indent=2) + "\n")
    if __package__:
        from .proof import verify
    else:
        from proof import verify
    return verify(run, args.engine, args.inits, active=not players)


def arguments(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=["duel", "solo", "bots"], help="human seats: both, West or neither")
    parser.add_argument("--engine", type=Path, default=ROOT / ".local" / "yard-headless")
    for side in SIDES:
        parser.add_argument("--" + side, type=Path, default=ROOT / "bin" / "SupComDataPath.lua",
                            help="path to the seat's engine init file")
    parser.add_argument("--pace", type=int, help="milliseconds per tick (100 for humans, 5 for bots)")
    parser.add_argument("--no-open", action="store_true", help="print URLs without opening a browser")
    parser.add_argument("--stock", action="store_true", help="test native scheduled orders without a live input socket")
    args = parser.parse_args(argv)
    args.mode = args.mode or ("bots" if args.stock else "solo")
    if args.stock and args.mode != "bots":
        parser.error("--stock needs --mode bots")
    if args.pace is None:
        args.pace = 5 if args.mode == "bots" else 100
    if not 0 <= args.pace <= 1000:
        parser.error("--pace must be 0 to 1000 ms")
    args.engine = args.engine.resolve()
    args.inits = [args.west.resolve(), args.east.resolve()]
    return args


def new_run():
    runs = ROOT / ".local" / "runs"
    runs.mkdir(parents=True, exist_ok=True)
    run = Path(tempfile.mkdtemp(prefix="yard-", dir=runs))
    print("Run", run, flush=True)
    return run


def finish(portals, result):
    for server in portals:
        field = server.snapshot[0]
        if result["ok"]:
            field = Field(result["tick"], tuple(result["score"]), field.units)
        server.snapshot = (field, False, result.get("winner"), result.get("error"))
    print(json.dumps(result), flush=True)
    # Keep the final verdict accessible to a background tab or an irregular poller.
    until = time.monotonic() + 10
    for server in portals:
        server.delivered.wait(max(0, until - time.monotonic()))
    return 0 if result["ok"] else 1


def main(argv=None):
    args = arguments(argv)
    run = new_run()
    portals = []
    with contextlib.ExitStack() as stack:
        try:
            result = play(stack, run, args, portals)
        except (OSError, ValueError, RuntimeError, ImportError) as exc:
            result = {"ok": False, "error": str(exc)}
        return finish(portals, result)


if __name__ == "__main__":
    raise SystemExit(main())
