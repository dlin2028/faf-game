#!/usr/bin/env python3
"""Run High Plain with two native peers and independently verify both recordings."""

import argparse
from collections import deque
import contextlib
import csv
import json
import math
import os
from pathlib import Path
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time

if __package__:
    from . import fieldlog, play
else:
    import fieldlog
    import play


ASSETS = {"index.html": "text/html", "field.css": "text/css", "field.js": "text/javascript",
          "highplain.png": "image/png", "highplain.json": "application/json"}
FAILURES = (OSError, ValueError, TypeError, KeyError, IndexError, RuntimeError, csv.Error,
            subprocess.TimeoutExpired)


def arguments(argv=None, *, lan=False):
    description = "Run one High Plain army on a trusted private IPv4 network." if lan else __doc__
    parser = argparse.ArgumentParser(description=description)
    if lan:
        roles = parser.add_mutually_exclusive_group(required=True)
        roles.add_argument("--host", metavar="PRIVATE_IP", help="play West on the private network")
        roles.add_argument("--join", metavar="INVITE", help="play East using the West invitation")
        parser.add_argument("--install", type=Path, help="use a licensed installation on this machine")
    else:
        for side in play.SIDES:
            parser.add_argument(f"--{side}-install", type=Path, metavar="ROOT",
                                help=f"use {side.title()}'s licensed installation without an overlay")
    parser.add_argument("--mode", choices=["bots", "solo", "duel"], default="duel" if lan else "bots",
                        help="watch the generals, play West against the computer, or play both seats")
    parser.add_argument("--seed", type=int, default=436, help="match seed, 1 to 999999")
    parser.add_argument("--engine", type=Path, default=play.ROOT / ".local/yard-headless",
                        help="headless build with High Plain map and input support")
    parser.add_argument("--independent", type=Path, default=play.ROOT / ".local/independent",
                        help="standalone profile root containing bin/start.lua")
    parser.add_argument("--extra-map", type=Path, default=play.ROOT / ".local/maps/highplain",
                        help="generated highplain directory")
    parser.add_argument("--pace", type=int, help="ms per beat. Default 100 for humans, 0 for bots")
    parser.add_argument("--timeout", type=float, default=7200, help="seconds per live match or playback")
    parser.add_argument("--no-open", action="store_true", help="print seat URLs without opening a browser")
    parser.add_argument("--orders", type=Path, help="local test orders as a JSON array with seat and tick")
    args = parser.parse_args(argv)
    if not 1 <= args.seed <= 999999:
        parser.error("--seed must be in 1..999999")
    if args.pace is None:
        args.pace = 0 if args.mode == "bots" else 100
    if not 0 <= args.pace <= 1000:
        parser.error("--pace must be in 0..1000")
    if not math.isfinite(args.timeout) or args.timeout <= 0:
        parser.error("--timeout must be positive and finite")
    for key in ("install", "west_install", "east_install"):
        if getattr(args, key, None) is not None:
            setattr(args, key, Path(os.path.abspath(getattr(args, key))))
    args.engine = args.engine.resolve()
    args.independent = args.independent.resolve()
    args.extra_map = args.extra_map.resolve()
    if args.extra_map.name != "highplain":
        parser.error("--extra-map must name the highplain directory")
    return args


def match_config(seed, mode):
    slots = []
    for army in range(1, 17):
        side = (army - 1) % 2
        if army <= 2:
            pilot = f'PlayerName = "{play.SIDES[side].title()}", OwnerID = "{100+army}", Human = true'
        else:
            pilot = f'PlayerName = "General {army}", Human = false, Civilian = true'
        slots.append(f"""        [{army}] = {{
            {pilot}, StartSpot = {army},
            Team = {2+side}, Faction = 1, PlayerColor = {1+side}, ArmyColor = {1+side},
        }},""")
    return f"""MatchSeed = {seed}
MatchConfig = {{
    GameOptions = {{
        ScenarioFile = "/maps/highplain/highplain_scenario.lua",
        HighPlainSeed = {seed}, HighPlainPilots = "{mode}",
        TeamSpawn = "fixed", GameSpeed = "normal", CheatsEnabled = "false",
        CivilianAlliance = "none", Victory = "sandbox", UnitCap = "500",
    }},
    PlayerOptions = {{
{os.linesep.join(slots)}
    }},
    Observers = {{}},
    GameMods = {{}},
}}
"""


def new_run():
    root = play.ROOT / ".local/runs"
    root.mkdir(parents=True, exist_ok=True)
    directory = Path(tempfile.mkdtemp(prefix="highplain-", dir=root))
    print("Run", directory, flush=True)
    return directory


def installation(args, seat):
    if hasattr(args, "install"):
        return args.install
    return args.west_install if seat == 1 else args.east_install


def sandbox(args, directory, install, match, recording):
    if sys.platform != "darwin":
        return []
    rules = ["(version 1)", "(allow default)"]
    if install:
        rules.append(f"(deny file-write* (subpath {json.dumps(str(install))}))")
    else:
        rules.extend(['(deny file-read-data (subpath "/"))',
                      '(allow file-read-data (literal "/") (subpath "/System") (subpath "/usr")'
                      ' (subpath "/Library") (subpath "/dev") (subpath "/private/etc"))'])
        for folder in (args.independent, args.extra_map, directory):
            rules.append(f"(allow file-read-data (subpath {json.dumps(str(folder))}))")
        for path in (args.engine, match or recording):
            rules.append(f"(allow file-read-data (literal {json.dumps(str(path))}))")
        if match:
            signals = match.parent / "signal"
            rules.append(f"(allow file-read-data (subpath {json.dumps(str(signals))}))")
    return ["/usr/bin/sandbox-exec", "-p", "\n".join(rules)]


def command(args, directory, seat, *, match=None, recording=None):
    install = installation(args, seat)
    init = install / "bin/SupComDataPath.lua" if install else args.independent / "bin/start.lua"
    prefix = sandbox(args, directory, install, match, recording)
    task = ["--live-match", match] if match else ["--replay", recording]
    return [*prefix, args.engine, *task, "/init", init, "/notelemetry", "--extra-map", args.extra_map,
            "--focus", str(seat-1), "--checksum-period", "1", "--digests", directory / "digests.txt",
            "--disk-trace", directory / "files.tsv", "/log", directory / "sim.log",
            "/prefs", directory / "highplain.prefs"]


def environment(directory):
    env = {k: v for k, v in os.environ.items() if not k.startswith("SWITCHYARD_")}
    env.update(HOME=str(directory), TMPDIR=str(directory))
    return env


def launch(stack, directory, args, seat, match, *, bind="127.0.0.1"):
    schedule = directory / "schedule.txt"
    schedule.touch(exist_ok=False)
    cmd = command(args, directory, seat, match=match)
    cmd.extend(["--live-uid", str(100+seat), "--live-signal-dir", match.parent / "signal",
                "--live-bind", bind, "--live-connect-seconds", "30", "--pace", str(args.pace),
                "--orders", schedule, "--order-log", directory / "orders.csv",
                "--link-log", directory / "links.csv", "--record", directory / "match.scfareplay"])
    local, child = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
    stack.enter_context(local)
    local.setblocking(False)
    with child, (directory / "stdout.txt").open("wb") as output:
        env = environment(directory)
        env.update(SWITCHYARD_FD=str(child.fileno()), SWITCHYARD_HIGHPLAIN=str(match))
        process = subprocess.Popen(cmd, cwd=directory, env=env, pass_fds=(child.fileno(),),
                                   stdout=output, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL)
    stack.callback(play.stop, process)
    return process, local


def replay(directory, args, seat):
    recording = directory / "match.scfareplay"
    if not recording.stat().st_size:
        raise ValueError("Empty native recording")
    output = Path(tempfile.mkdtemp(prefix="replay-", dir=directory))
    cmd = command(args, output, seat, recording=recording)
    with (output / "stdout.txt").open("wb") as log:
        proc = subprocess.run(cmd, cwd=output, env=environment(output), stdout=log,
                              stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, timeout=args.timeout)
    if proc.returncode:
        raise ValueError(f"Seat {seat} replay exited {proc.returncode} in {output}")
    return output


def verify_peer(directory, args, seat):
    playback = replay(directory, args, seat)
    result = fieldlog.verify_peer(directory, playback, seat, args.seed, args.mode,
                                  installation(args, seat), args.independent, args.extra_map)
    result["replay"] = playback.name
    return result


def packet(order, state):
    if not isinstance(order, dict) or not {"op", "ids"} <= order.keys() <= {
            "op", "ids", "x", "z", "target", "option"}:
        raise ValueError("Provide a command and a selection")
    op, ids = order["op"], order["ids"]
    target, option = order.get("target", -1), order.get("option", 0)
    if type(op) is not int or op not in range(9) or type(option) is not int:
        raise ValueError("Invalid operation or option")
    if type(target) is not int or not -1 <= target < 1 << 24:
        raise ValueError("Invalid target")
    if not isinstance(ids, list) or len(ids) > 128 or bool(ids) == (op == 7):
        raise ValueError("Select up to 128 units, or none for automation")
    if any(type(i) is not int or not 0 <= i < 1 << 24 for i in ids) or len(set(ids)) != len(ids):
        raise ValueError("Use distinct native unit IDs")
    units = {u[0]: u for u in state["units"]}
    if any(i not in units or units[i][1] != state["seat"] for i in ids):
        raise ValueError("Only your own units can receive orders")
    if op in (0, 2, 3, 4, 6) and not {"x", "z"} <= order.keys():
        raise ValueError("Supply X and Z")
    x, z = order.get("x", 0), order.get("z", 0)
    if any(type(c) not in (float, int) or not 0 <= c <= 2048 for c in (x, z)):
        raise ValueError("Coordinates must be between 0 and 2048")
    if target != -1:
        if op not in (3, 8) or target not in units:
            raise ValueError("Choose an observed target")
        friendly = units[target][1] % 2 == state["seat"] % 2
        if friendly != (op == 8):
            raise ValueError("Guard a friendly unit or attack an enemy")
    elif op == 8:
        raise ValueError("Select a unit to guard")
    roles = {units[i][2] for i in ids}
    if op == 4:
        if not roles <= {1, 2} or option not in range(12, 17):
            raise ValueError("Select builders and a structure")
    elif op == 5 and option in (17, 18):
        if roles != {1}:
            raise ValueError("Select your commander to research a new tier")
    elif op == 5:
        factory = 12 if 2 <= option <= 7 else 13 if 8 <= option <= 11 else None
        if roles != {factory}:
            raise ValueError("Select a factory that can train this unit")
    elif op == 7:
        if option not in (0, 1):
            raise ValueError("Automation must be 0 or 1")
    elif option or (op == 6 and not roles <= {12, 13}):
        raise ValueError("Invalid option or rally selection")
    return struct.pack(f"<IIIffI{len(ids)}I", op, len(ids), target if target >= 0 else 0xffffffff,
                       x, z, option, *ids)


class FieldHandler(play.Handler):
    def do_GET(self):
        if not self.allowed():
            return self.respond(403, {"error": "Invalid seat or origin"})
        route = self.path[len(self.server.prefix):] or "index.html"
        owner = self.server.controller
        if route == "state":
            self.server.visited.set()
            snapshot = owner.state
            self.respond(200, snapshot)
            if snapshot["phase"] in ("failed", "verified"):
                self.server.delivered.set()
        elif route in ASSETS:
            root = owner.extra_map if route.startswith("highplain.") else play.ROOT / "web/highplain"
            self.respond(200, (root / route).read_bytes(), ASSETS[route])
        else:
            self.respond(404, {"error": "Unknown route"})

    def do_POST(self):
        if not self.allowed() or self.path != self.server.prefix + "order":
            return self.respond(403, {"error": "Invalid seat or origin"})
        owner = self.server.controller
        if owner.state["mode"] == "bots":
            return self.respond(403, {"error": "Spectators cannot issue orders"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if self.headers.get_content_type() != "application/json" or not 0 < size <= 4096:
                raise ValueError("Expected a JSON order up to 4096 bytes")
            owner.send(json.loads(self.rfile.read(size)))
        except (ValueError, RecursionError) as exc:
            return self.respond(400, {"error": str(exc)})
        except OSError:
            return self.respond(503, {"error": "Input unavailable"})
        self.respond(200, {"ok": True})


def scheduled(path, seat):
    if path is None:
        return []
    orders = json.loads(path.read_text())
    if not isinstance(orders, list):
        raise ValueError("Expected a JSON array of orders")
    queue = []
    for order in orders:
        if not isinstance(order, dict):
            raise ValueError("Expected JSON objects in the order list")
        source, tick = order.pop("seat", None), order.pop("tick", None)
        if type(source) is not int or source not in (1, 2) or type(tick) is not int or tick < 0:
            raise ValueError("Each order requires seat 1 or 2 and a nonnegative integer tick")
        if source == seat:
            queue.append((tick, order))
    return deque(sorted(queue, key=lambda item: item[0]))


class Controller:
    def __init__(self, directory, args, seat, channel):
        self.directory = directory
        self.extra_map = args.extra_map
        self.seat = seat
        self.channel = channel
        self.server = None
        self.lock = threading.Lock()
        self.sent = 0
        self.orders = scheduled(args.orders, seat)
        self.stream = play.complete_lines(directory / "sim.log")
        self.feed = fieldlog.Feed(seat, args.mode, args.seed, args.pace)
        self.state = self.feed.state

    def send(self, order):
        with self.lock:
            if self.state["phase"] != "live":
                raise ValueError("Wait for a live battlefield")
            self.channel.send(packet(order, self.state))
            self.sent += 1

    def poll(self):
        if not self.server and not self.orders:
            return
        state = self.feed.update(next(self.stream))
        if state is None:
            return
        with self.lock:
            self.state = state
        while self.orders and self.orders[0][0] <= state["tick"]:
            self.send(self.orders.popleft()[1])

    def close(self, phase, result=None):
        with self.lock:
            winner = result["winner"] if phase == "verified" else None
            message = {"verifying": "Checking recordings", "verified": "Battle verified",
                       "failed": "Verification failed. See the local terminal."}[phase]
            self.state = dict(self.state, phase=phase, message=message, winner=winner)
            if phase == "verifying":
                (self.directory / "sent.json").write_text(json.dumps({"sent": self.sent}) + "\n")
                if self.orders:
                    raise ValueError(f"Seat {self.seat} did not dispatch all scheduled orders")


def controller(stack, directory, args, seat, channel):
    owner = Controller(directory, args, seat, channel)
    spectator = args.mode == "bots" and hasattr(args, "install")
    if args.mode == "duel" or seat == 1 or spectator:
        server = owner.server = stack.enter_context(play.Portal(seat-1, channel))
        server.RequestHandlerClass = FieldHandler
        server.controller = owner
        server.visited = threading.Event()
        threading.Thread(target=server.serve_forever, args=(0.05,), daemon=True).start()
        stack.callback(server.shutdown)
    return owner


def run_match(stack, run, args, pilots):
    match = run / "match.lua"
    match.write_text(match_config(args.seed, args.mode))
    (run / "signal").mkdir()
    jobs = []
    for seat, side in enumerate(play.SIDES, 1):
        directory = run / side
        directory.mkdir()
        process, channel = launch(stack, directory, args, seat, match)
        jobs.append(process)
        pilots.append(controller(stack, directory, args, seat, channel))
    play.open_portals([p.server for p in pilots if p.server], args.no_open)
    deadline = time.monotonic() + args.timeout
    while True:
        codes = [job.poll() for job in jobs]
        if any(code not in (None, 0) for code in codes):
            raise ValueError(f"Live processes exited {codes}. Check each stdout.txt")
        for pilot in pilots:
            pilot.poll()
        if None not in codes:
            break
        if time.monotonic() >= deadline:
            raise TimeoutError("Native match timed out")
        time.sleep(0.01)
    for pilot in pilots:
        pilot.close("verifying")
    peers = [verify_peer(p.directory, args, p.seat) for p in pilots]
    return fieldlog.compare(*peers)


def main(argv=None):
    args = arguments(argv)
    run = new_run()
    (run / "run.json").write_text(json.dumps(vars(args), default=str, indent=2) + "\n")
    pilots = []
    with contextlib.ExitStack() as stack:
        try:
            result = run_match(stack, run, args, pilots)
        except FAILURES as exc:
            result = dict(ok=False, error=str(exc))
        phase = "verified" if result["ok"] else "failed"
        for pilot in pilots:
            pilot.close(phase, result)
        (run / "result.json").write_text(json.dumps(result, indent=2) + "\n")
        if result["ok"]:
            result["peers"] = {
                side: {k: v for k, v in peer.items() if k not in result}
                for side, peer in result["peers"].items()
            }
        print(json.dumps(result), flush=True)
        until = time.monotonic() + 5
        for pilot in pilots:
            if pilot.server and pilot.server.visited.is_set():
                pilot.server.delivered.wait(max(0, until - time.monotonic()))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
