#!/usr/bin/env python3
"""Run an installed SCMP_001 commander skirmish on two local native peers."""

import argparse
import contextlib
import csv
from dataclasses import dataclass, field, replace
import json
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import tempfile
import threading
import time

if __package__:
    from . import play
else:
    import play


SCRIPT = "maps/scmp_001/scmp_001_script.lua"
HUMANS = {"bots": 0, "solo": 1, "duel": 2}


@dataclass(frozen=True)
class Fixture:
    armies: int
    targets: tuple
    every: int = field(compare=False)


STANDARD = Fixture(2, ((506, 442), (511, 442)), 1)
COOP = Fixture(3, ((716, 860), (719, 860)), 10)
ALLIES = Fixture(4, STANDARD.targets, 50)


def match_config(fixture):
    rules = ""
    if fixture.armies > 2:
        rules = """
        Share = "FullShare", FogOfWar = "explored", TeamLock = "locked",
        PrebuiltUnits = "Off", NoRushOption = "Off","""
    players = []
    for seat in range(fixture.armies):
        spot = seat + 1
        faction = 1 + seat % 2
        team = (2, 2, 3)[seat] if fixture == COOP else 1 + faction
        if seat < 2:
            name = play.SIDES[seat].title()
            driver = f'PlayerName = "{name}", OwnerID = "{101+seat}", Human = true'
        else:
            driver = (f'PlayerName = "AI {spot}", Human = false, Civilian = false, '
                      'AIPersonality = "adaptive"')
        players.append(f"""
        [{spot}] = {{
            {driver},
            StartSpot = {spot}, Team = {team}, Faction = {faction}, PlayerColor = {spot}, ArmyColor = {spot},
        }},""")
    return """MatchSeed = 436
MatchConfig = {
    GameOptions = {
        ScenarioFile = "/maps/SCMP_001/SCMP_001_scenario.lua",
        TeamSpawn = "fixed", GameSpeed = "normal", CheatsEnabled = "false",
        CivilianAlliance = "none", Victory = "demoralization", UnitCap = "500",%s
    },
    PlayerOptions = {%s
    },
    Observers = {},
    GameMods = {},
}
""" % (rules, "".join(players))


def profile(directory, install, populate=None):
    overlay = directory / "overlay"
    paths = (overlay, install / "gamedata/*.scd", install)
    for folder in (overlay, install):
        if any(c in "*?" or ord(c) < 32 for c in str(folder)):
            raise ValueError(f"Unsupported character in mount path {folder}")
    (overlay / "lua").mkdir(parents=True)
    shutil.copyfile(play.ROOT / "lua/SessionInit.lua", overlay / "lua/SessionInit.lua")
    hook = overlay / "skirmish/lua/globalInit.lua"
    hook.parent.mkdir(parents=True)
    shutil.copyfile(play.ROOT / "adapter/headless.lua", hook)
    if populate:
        script = overlay / SCRIPT
        script.parent.mkdir(parents=True)
        shutil.copyfile(populate, script)
    init = directory / "init.lua"
    mounts = [f'    {{dir = {json.dumps(str(p), ensure_ascii=False)}, mountpoint = "/"}},'
              for p in paths]
    init.write_text("\n".join(["path = {", *mounts, "}", 'hook = {"/schook", "/skirmish"}',
                               "protocols = {}", ""]))
    return init


def launch(stack, directory, args, init, seat, match, *, bind="127.0.0.1"):
    (directory / "schedule.txt").touch()
    command = [
        args.engine, "/init", init, "/notelemetry", "/prefs", directory / "game.prefs",
        "/log", directory / "sim.log", "--disk-trace", "files.tsv", "--live-match", match,
        "--live-uid", str(101 + seat), "--live-signal-dir", match.parent / "signal",
        "--live-bind", bind, "--live-connect-seconds", "20", "--pace", str(args.pace),
        "--stop-beat", str(args.stop_beat), "--checksum-period", "1", "--focus", str(seat),
        "--orders", "schedule.txt", "--order-log", "orders.csv", "--link-log", "links.csv",
        "--record", "match.scfareplay", "--digests", "digests.txt",
        "--bot-obs", "view.jsonl", "--bot-obs-every", str(args.fixture.every),
    ]
    local, native = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
    stack.enter_context(local)
    local.setblocking(False)
    with native, (directory / "stdout.txt").open("wb") as output:
        fd = native.fileno()
        env = dict(os.environ, SWITCHYARD_FD=str(fd), SWITCHYARD_SKIRMISH=str(match))
        process = subprocess.Popen(command, cwd=directory, env=env, pass_fds=(fd,),
                                   stdin=subprocess.DEVNULL, stdout=output, stderr=subprocess.STDOUT)
    stack.callback(play.stop, process)
    return process, local


class PilotHandler(play.Handler):
    def do_GET(self):
        if not self.allowed():
            return self.respond(403, {"error": "Invalid seat or origin"})
        route = self.path[len(self.server.prefix):] or "skirmish.html"
        if route == "state":
            state = self.server.snapshot
            self.respond(200, state)
            if state["phase"] in ("verified", "failed"):
                self.server.delivered.set()
            return
        mime = {"skirmish.html": "text/html", "skirmish.js": "text/javascript",
                "skirmish.css": "text/css"}.get(route)
        if not mime:
            return self.respond(404, {"error": "Unknown route"})
        self.respond(200, (play.ROOT / "web" / route).read_bytes(), mime)

    def do_POST(self):
        if not self.allowed() or self.path != self.server.prefix + "move":
            return self.respond(403, {"error": "Invalid seat or origin"})
        state = self.server.snapshot
        commander = state["commander"]
        if state["phase"] != "live" or commander is None:
            return self.respond(409, {"error": "Commander unavailable"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if self.headers.get_content_type() != "application/json" or not 0 < size <= 256:
                raise ValueError
            order = json.loads(self.rfile.read(size))
            if not isinstance(order, dict) or set(order) != {"x", "z"}:
                raise ValueError
            x, z = order["x"], order["z"]
            if any(type(c) not in (int, float) or not 0 < c < 1024 for c in (x, z)):
                raise ValueError
        except ValueError:
            return self.respond(400, {"error": "Use X and Z greater than 0 and less than 1024"})
        try:
            play.send_move(self.server.channel, commander["id"], x, z)
        except OSError:
            return self.respond(503, {"error": "Input unavailable"})
        self.respond(200, {"ok": True})


def snapshot(seat, fixture, frame=None, unit=None):
    target = fixture.targets[seat]
    state = dict(seat=seat, tick=None, commander=None, contacts=[], target=target, phase="live")
    if frame is None:
        return state
    state["tick"] = frame["tick"]
    for uid, _, x, _, z, hp, maximum, *_ in frame["own"]:
        if uid == unit and hp > 0:
            state["commander"] = dict(id=uid, x=x, z=z, hp=hp, maximum=maximum)
    ally = 1-seat if fixture == COOP else seat+2 if fixture == ALLIES else None
    for contact in frame["contacts"]:
        state["contacts"].append(dict(x=contact[4], z=contact[6],
                                      ally=ally is not None and contact[-1] == ally))
    return state


def frames(path, seat, every):
    header = unit = None
    for batch in play.complete_lines(path):
        latest = None
        for line in batch:
            row = json.loads(line)
            if header is None:
                check_header(row, seat, every)
                header = row
            elif "own" in row:
                if unit is None:
                    commander, = row["own"]
                    unit = commander[0]
                    if row["beat"] != 0 or unit >> 20 != seat:
                        raise ValueError("Missing starting commander")
                latest = unit, row
        yield latest


def portal(stack, seat, channel, fixture):
    server = stack.enter_context(play.Portal(seat, channel))
    server.RequestHandlerClass = PilotHandler
    server.snapshot = snapshot(seat, fixture)
    threading.Thread(target=server.serve_forever, args=(0.05,), daemon=True).start()
    stack.callback(server.shutdown)
    return server


def finish_portals(portals, result):
    phase = "verified" if result["ok"] else "failed"
    for server in portals:
        server.snapshot = dict(server.snapshot, phase=phase, last_beat=result.get("last_beat"))
    until = time.monotonic() + 5
    for server in portals:
        server.delivered.wait(max(0, until - time.monotonic()))


def run_live(stack, run, args, inits, match):
    (run / "signal").mkdir()
    jobs = []
    pilots = {}
    portals = []
    for seat, side in enumerate(play.SIDES):
        directory = run / side
        job, channel = launch(stack, directory, args, inits[seat], seat, match)
        jobs.append(job)
        pilots[seat] = (channel, frames(directory / "view.jsonl", seat, args.fixture.every))
        if seat < HUMANS[args.mode]:
            portals.append(portal(stack, seat, channel, args.fixture))
    play.open_portals(portals, args.no_open)
    budget = max(args.pace, 30 if args.fixture == ALLIES else 5)
    deadline = time.monotonic() + 90 + args.stop_beat * budget / 1000
    while True:
        exits = [job.poll() for job in jobs]
        if None not in exits or any(code not in (0, None) for code in exits):
            for server in portals:
                server.snapshot = dict(server.snapshot, phase="verifying")
            return exits, portals
        if time.monotonic() > deadline:
            raise TimeoutError("Native match timed out")
        for seat, (channel, stream) in list(pilots.items()):
            observation = next(stream)
            if not observation:
                continue
            unit, frame = observation
            if seat < len(portals):
                portals[seat].snapshot = snapshot(seat, args.fixture, frame, unit)
            else:
                play.send_move(channel, unit, *args.fixture.targets[seat])
                del pilots[seat]
        time.sleep(0.005 if pilots else 0.05)


def inspect_stream(directory, focus, fixture, expected_script):
    out = (directory / "stdout.txt").read_text()
    messages = out + "\n" + (directory / "sim.log").read_text()
    fault = re.search(
        r"(?im)^error:.*|^fatal:.*|warning:.*\berror\b|fault in file|fault running lua script:|stack traceback:|"
        r"lua[_ ](?:runtime)?error|\.lua:\d+:|DESYNC-LINE|Checksum for beat .* mismatched:|"
        r"\bBeat \d+ checksum does not match:|\b[1-9]\d* decode errors", messages)
    if fault:
        raise ValueError(f"{directory.name} engine fault {fault[0]}")
    rows = [re.sub(r"^\[[^\]]+\] ", "", row) for row in out.splitlines()]
    catalog, = [row for row in rows if row.startswith("content:")]
    if not re.fullmatch(r"content: [1-9]\d* blueprints, [1-9]\d* meshes, hash [a-f0-9]+", catalog):
        raise ValueError("Missing native catalog identity")
    loaded, = [row for row in rows if row.startswith("loaded in ")]
    if not loaded.endswith(f": {fixture.armies} armies, focus {focus}"):
        raise ValueError(f"Unexpected armies or focus in {loaded}")
    verdict, = [row for row in rows if row.startswith("VERDICT")]
    if not re.fullmatch(r"VERDICT ended=(True|False) (mismatches=0|recorded-checksum check skipped "
                        r"\(checksum period 1, recorded at 50\)) crash=False", verdict):
        raise ValueError(f"Missing or failed native verdict {verdict}")
    digests = []
    with (directory / "digests.txt").open(encoding="ascii") as stream:
        for beat, row in enumerate(stream):
            digest = re.fullmatch(r"(\d+) ([0-9a-f]{32})\n", row)
            if not digest or int(digest[1]) != beat or not int(digest[2], 16):
                raise ValueError(f"Missing or invalid digest at beat {beat}")
            digests.append(digest[2])
    count = len(digests)
    summary, = [row for row in rows if row.startswith("beats=")]
    terminal = f"beats={count} last-beat={count-1} game-over=True desync-reports=0 digests={count}"
    if count < 2 or summary.split(" load=")[0] != terminal:
        raise ValueError(f"Expected {terminal}, got {summary}")
    scripts = set()
    with (directory / "files.tsv").open() as files:
        for row in files:
            path = row.rstrip().lower().replace("\\", "/")
            if path.startswith("map ") and path.endswith("/" + SCRIPT):
                scripts.add(path[4:])
    if len(scripts) != 1 or (expected_script and scripts != {str(expected_script).lower()}):
        raise ValueError(f"Unexpected physical map script {scripts}, expected {expected_script}")
    return catalog, digests, scripts.pop()


def check_header(row, seat, every):
    if (row["army"] != seat or row["sources"] != [seat] or row["every"] != every
            or row["format"] != "scfa-bot-obs"):
        raise ValueError("Unexpected observation perspective")


def check_live(directory, seat, last, automatic, fixture):
    out = (directory / "stdout.txt").read_text()
    identity = f"LIVE: player {101+seat} ({play.SIDES[seat].title()}), army {seat}, source {seat}, 1 peer(s),"
    if not any(row.startswith(identity) for row in out.splitlines()):
        raise ValueError("Unexpected live player")
    sent = received = 0
    with (directory / "links.csv").open() as stream:
        for row in csv.DictReader(stream):
            if int(row["peer"]) != 102 - seat:
                raise ValueError("Unexpected native peer")
            if row["state"] == "connected":
                sent, received = int(row["sent"]), int(row["received"])
    if min(sent, received) <= 0:
        raise ValueError("Missing two-way native traffic")
    shown = []
    with (directory / "orders.csv").open() as stream:
        orders = csv.DictReader(stream)
        if not {"seq", "issue_beat", "shown_beat"}.issubset(orders.fieldnames or []):
            raise ValueError("Missing order log header")
        for seq, order in enumerate(orders):
            issued = int(order["issue_beat"])
            if int(order["seq"]) != seq or not 0 < issued <= int(order["shown_beat"]) <= last:
                raise ValueError("Unshown or invalid native order")
            shown.append(issued)
    commands = []
    sightings = 0
    with (directory / "view.jsonl").open() as stream:
        check_header(json.loads(stream.readline()), seat, fixture.every)
        for beat in range(0, last + 1, fixture.every):
            row = json.loads(stream.readline())
            if row["beat"] != beat or row["tick"] != min(beat, last - 1) or "end" in row:
                raise ValueError(f"Unexpected observation at beat {beat}")
            if beat == 0:
                initial, = row["own"]
                unit = initial[0]
                if unit >> 20 != seat:
                    raise ValueError("Unexpected commander owner")
            sightings += len(row["contacts"])
            commands.extend((beat, command) for command in row["cmds"])
        tail = json.loads(stream.readline())
        if set(tail) != {"end", "cmds"} or tail["end"] is not True or stream.readline():
            raise ValueError("Unexpected observation tail")
        commands.extend((last, command) for command in tail["cmds"])
    moves = []
    for beat, command in commands:
        if (command["type"] != "Move" or command["op"] != "issue"
                or command["cmd"] >> 24 != seat or command["units"] != [unit]
                or command["clear"] != 1 or not beat - fixture.every < command["b"] <= beat):
            raise ValueError(f"Invalid commander order at beat {beat}")
        x, _, z = command["target"]["ground"]
        if automatic and (x, z) != fixture.targets[seat]:
            raise ValueError("Automatic pilot missed rendezvous")
        moves.append(command["b"])
    count = len(moves)
    summary = (f"LIVE: {count} orders given, {count} shown, 0 due with no unit; "
               f"last beat shown {last}")
    if summary not in out.splitlines() or moves != shown or (automatic and count != 1):
        raise ValueError("Missing or unconfirmed native move")
    return dict(sent=sent, received=received, moves=count, observations=last // fixture.every + 1,
                contacts=sightings)


def replay(directory, engine, init, focus, timeout):
    recording = directory / "match.scfareplay"
    if not recording.stat().st_size:
        raise ValueError("Empty recording")
    output = Path(tempfile.mkdtemp(prefix="replay-", dir=directory))
    command = [engine, "--replay", recording, "/init", init, "/notelemetry",
               "--focus", str(focus), "--checksum-period", "1", "--digests", "digests.txt",
               "/log", output / "sim.log", "/prefs", output / "replay.prefs",
               "--disk-trace", "files.tsv"]
    if focus >= 2:
        command.extend(["--bot-obs", "ai.jsonl", "--bot-obs-every", "100"])
    with (output / "stdout.txt").open("wb") as stream:
        result = subprocess.run(command, cwd=output, stdout=stream, stderr=subprocess.STDOUT,
                                stdin=subprocess.DEVNULL, timeout=timeout)
    if result.returncode:
        raise ValueError(f"{directory.name} replay exited {result.returncode}")
    return output


def ai_peak_units(playback, focus):
    with (playback / "ai.jsonl").open() as stream:
        header = json.loads(stream.readline())
        if header["army"] != focus or header["sources"]:
            raise ValueError("Missing AI perspective")
        first = json.loads(stream.readline())
        if first["beat"] != 0 or len(first["own"]) != 1 or first["own"][0][0] >> 20 != focus:
            raise ValueError("Missing starting AI commander")
        peak = max((len(json.loads(line).get("own", ())) for line in stream), default=0)
        if peak < 2:
            raise ValueError("AI never expanded beyond its commander")
    return peak


def verify(run, args, inits, scripts, exits):
    if exits != [0, 0]:
        raise ValueError(f"Native live exits {exits}. Check stdout.txt for a stop or fault")
    peers = {}
    reference = None
    for seat, side in enumerate(play.SIDES):
        directory = run / side
        focus = seat + 2 if seat + 2 < args.fixture.armies else seat
        timeout = 7200 if args.fixture.armies > 2 else 300
        playback = replay(directory, args.engine, inits[seat], focus, timeout)
        for folder in (directory, playback):
            catalog, digests, script = inspect_stream(
                folder, seat if folder == directory else focus, args.fixture, scripts[seat])
            if reference is None:
                reference = (catalog, digests)
            expected_catalog, expected_digests = reference
            if catalog != expected_catalog or len(digests) != len(expected_digests):
                raise ValueError(f"{folder} catalog or terminal beat differs")
            for beat, (a, b) in enumerate(zip(expected_digests, digests)):
                if a != b:
                    raise ValueError(f"{folder} digest mismatch at beat {beat}")
            if folder == directory:
                automatic = seat >= HUMANS[args.mode]
                peer = peers[side] = check_live(directory, seat, len(digests)-1, automatic, args.fixture)
                peer.update(script=script, replay=playback.name)
            elif script != peers[side]["script"]:
                raise ValueError(f"{side} replay loaded a different map script")
        if focus >= 2:
            peers[side].update(ai_army=focus, ai_peak_units=ai_peak_units(playback, focus))
    return dict(ok=True, armies=args.fixture.armies, last_beat=len(digests) - 1, digests=len(digests),
                catalog=catalog, game_over=True, desync_reports=0, peers=peers)


def arguments(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=HUMANS, default="bots",
                        help="bots (default), solo for West, or duel for two human pilots")
    parser.add_argument("--engine", type=Path, default=play.ROOT / ".local/yard-headless",
                        help="private executable built with tools/build.py")
    for side in play.SIDES:
        parser.add_argument("--" + side + "-install", type=Path, required=True,
                            help=f"{side.title()}'s licensed installation root")
        parser.add_argument("--" + side + "-init", type=Path,
                            help=f"explicit research override for {side.title()}'s generated init")
    teams = parser.add_mutually_exclusive_group()
    parser.set_defaults(fixture=STANDARD)
    teams.add_argument("--allies", dest="fixture", action="store_const", const=ALLIES,
                       help="add an adaptive AI to each side. Long matches can use gigabytes of disk")
    teams.add_argument("--coop", dest="fixture", action="store_const", const=COOP,
                       help="team up against one installed adaptive AI")
    parser.add_argument("--east-populate", type=Path, metavar="PATH",
                        help="stage a research map startup script in the East profile only")
    parser.add_argument("--no-open", action="store_true", help="print local pilot URLs without opening them")
    parser.add_argument("--stop-beat", type=int, help="safety limit in beats. Early stops fail verification")
    parser.add_argument("--pace", type=int, help="milliseconds per beat (3 for bots, 100 for humans)")
    args = parser.parse_args(argv)
    if args.pace is None:
        args.pace = 3 if args.mode == "bots" else 100
    if not 0 <= args.pace <= 1000:
        parser.error("--pace must be between 0 and 1000 ms")
    if args.mode != "bots":
        samples = max(1, 500 // max(1, args.pace))
        args.fixture = replace(args.fixture, every=min(args.fixture.every, samples))
    if args.east_init and args.east_populate:
        parser.error("--east-populate requires the generated East profile")
    if args.stop_beat is None:
        args.stop_beat = 108000 if args.fixture == ALLIES else (7000 if args.mode == "bots" else 36000)
    if not 1 <= args.stop_beat <= 1000000:
        parser.error("--stop-beat must be between 1 and 1000000")
    args.engine = args.engine.resolve()
    return args


def main(argv=None):
    args = arguments(argv)
    runs = play.ROOT / ".local/runs"
    runs.mkdir(parents=True, exist_ok=True)
    run = Path(tempfile.mkdtemp(prefix="skirmish-", dir=runs))
    print("Run", run, flush=True)
    try:
        match = run / "scmp_001.lua"
        match.write_text(match_config(args.fixture))
        inits, scripts = [], []
        for side in play.SIDES:
            directory = run / side
            directory.mkdir()
            install = Path(os.path.abspath(getattr(args, side + "_install")))
            override = getattr(args, side + "_init")
            populate = args.east_populate if side == "east" else None
            root = directory / "overlay" if populate else install
            scripts.append(None if override else root / SCRIPT)
            inits.append(override.resolve() if override else profile(directory, install, populate))
        with contextlib.ExitStack() as stack:
            exits, portals = run_live(stack, run, args, inits, match)
            result = dict(ok=False)
            try:
                metadata = dict(exits=exits, mode=args.mode, pace=args.pace, armies=args.fixture.armies,
                                inits=list(map(str, inits)), scripts=[str(p) if p else None for p in scripts])
                (run / "run.json").write_text(json.dumps(metadata, indent=2) + "\n")
                result = verify(run, args, inits, scripts, exits)
                print(json.dumps(result), flush=True)
            finally:
                finish_portals(portals, result)
    except (OSError, ValueError, KeyError, IndexError, TypeError, csv.Error, subprocess.TimeoutExpired) as exc:
        print(json.dumps(dict(ok=False, error=str(exc))), flush=True)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
