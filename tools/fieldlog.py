import csv
import hashlib
import json
import ntpath
import re


def team(army):
    return 3 - army % 2


class Frames:
    def __init__(self, seed):
        self.seed = seed
        self.roster = []
        self.tick = self.count = 0
        self.winner = None
        self.pending = None
        self.callbacks = [0, 0]
        self.last_order = 0
        self.short_frame = False

    def record(self, line):
        tag, _, data = line.partition(b" ")
        values = list(map(int, data.split(b" ")))
        if self.winner is not None:
            raise ValueError("data after HP END")
        if len(self.roster) < 16:
            if tag != b"R" or len(values) != 5 or values[0] != len(self.roster) + 1:
                raise ValueError("missing or out-of-order roster")
            self.roster.append(values)
        elif tag == b"END":
            tick, winner = values
            if self.pending or not self.tick or tick != self.tick or winner not in (0, 2, 3):
                raise ValueError("invalid HP END")
            self.winner = winner
        elif self.short_frame and not self.pending:
            raise ValueError(f"off-schedule frame at tick {self.tick}")
        elif tag == b"O" and not self.pending:
            tick, source, op, option, count, target, x, z = values
            if (source not in (1, 2) or not 3 <= op <= 8 or not 0 <= count <= 128
                    or tick < max(self.tick, self.last_order)):
                raise ValueError("invalid callback")
            self.last_order = tick
            self.callbacks[source - 1] += 1
        elif tag == b"F" and not self.pending:
            tick, seed = values
            expected = 5 if not self.tick else 10 * (1 + self.tick // 10)
            if (seed != self.seed or tick <= self.tick or tick > expected
                    or (not self.tick and tick != 5) or self.last_order > tick):
                raise ValueError(f"expected seed {self.seed} frame {expected}, got {values}")
            self.short_frame = tick != expected
            self.pending = dict(tick=tick, armies=[], units=[], shots=[], impacts=[])
        elif not self.pending:
            raise ValueError(f"unexpected HP {tag!r} after tick {self.tick}")
        else:
            frame = self.pending
            armies = frame["armies"]
            if len(armies) < 16:
                if (tag != b"A" or len(values) != 14 or values[0] != len(armies) + 1
                        or values[1] != team(values[0]) or values[2] not in (0, 1)
                        or values[3] not in (0, 1)):
                    raise ValueError(f"invalid army at tick {frame['tick']}")
                armies.append(values)
            elif tag == b"Z":
                counts = [len(frame[key]) for key in ("units", "shots", "impacts")]
                if values != [frame["tick"], *counts]:
                    raise ValueError(f"invalid frame counts {values}")
                self.tick = frame["tick"]
                self.pending = None
                self.count += 1
                return frame
            elif tag == b"U" and not (frame["shots"] or frame["impacts"]):
                if not 0 < len(values) <= 96 or len(values) % 12:
                    raise ValueError("invalid unit batch")
                for i in range(0, len(values), 12):
                    unit = values[i:i+12]
                    if (unit[0] < 0 or not 1 <= unit[1] <= 16 or not 1 <= unit[2] <= 16
                            or unit[7] not in (0, 1)):
                        raise ValueError(f"invalid unit at tick {frame['tick']}")
                    frame["units"].append(unit)
            elif tag == b"I" or (tag == b"S" and not frame["impacts"]):
                if not 0 < len(values) <= 77 or len(values) % 11:
                    raise ValueError("invalid combat batch")
                for i in range(0, len(values), 11):
                    event = values[i:i+11]
                    if not self.tick < event[0] <= frame["tick"] or event[10] not in (2, 3):
                        raise ValueError(f"invalid event at tick {frame['tick']}")
                    frame["shots" if tag == b"S" else "impacts"].append(event)
            else:
                raise ValueError(f"unexpected HP {tag!r} at tick {frame['tick']}")


def visible(frame, side):
    frame["armies"] = [a if a[1] == side else a[:3] + [-1] * 11 for a in frame["armies"]]
    units = [u for u in frame["units"] if team(u[1]) == side or u[7]]
    known = {u[0] for u in units}
    for unit in units:
        if team(unit[1]) != side:
            unit[8:] = [-1] * 4
        elif unit[8] not in known:
            unit[8] = -1
    frame["units"] = units
    for key in ("shots", "impacts"):
        frame[key] = [e for e in frame[key] if e[1] in known and e[2] in known]


class Feed:
    def __init__(self, seat, mode, seed, pace):
        self.frames = Frames(seed)
        self.state = dict(phase="loading", seat=seat, mode=mode, tick=0, seed=seed, pace=pace,
                          winner=None, roster=[], armies=[], units=[], shots=[], impacts=[], message="")

    def update(self, lines):
        prior = self.state
        for line in lines:
            if not line.startswith(b"info: HP "):
                continue
            frame = self.frames.record(line[9:].rstrip(b"\r\n"))
            if frame:
                if self.state["mode"] != "bots":
                    visible(frame, team(self.state["seat"]))
                for key in ("shots", "impacts"):
                    recent = [e for e in self.state[key] if e[0] >= frame["tick"] - 20]
                    frame[key] = recent + frame[key]
                self.state = dict(self.state, phase="live", roster=self.frames.roster, **frame)
            elif self.frames.winner is not None:
                self.state = dict(self.state, phase="verifying")
        return self.state if prior is not self.state else None


class Battle:
    def __init__(self):
        self.previous = {}
        self.armies = []
        self.teams = {side: dict(shots=0, impacts=0, damage=0, air_moves=0, produced=0,
                                 spent_mass=0, spent_energy=0, built=0, lost=0, kills=0)
                      for side in (2, 3)}

    def observe(self, frame):
        armies = frame["armies"]
        living = [a[0] for a in armies if a[2]]
        units = {u[0]: u for u in frame["units"]}
        if len(units) != len(frame["units"]):
            raise ValueError(f"duplicate entity at tick {frame['tick']}")
        if sorted(u[1] for u in units.values() if u[2] == 1) != living:
            raise ValueError(f"commander count differs at tick {frame['tick']}")
        if not self.armies:
            if len(living) != 16:
                raise ValueError("missing opening commanders")
        else:
            for old, new in zip(self.armies, armies):
                if old[2] < new[2] or any(b < a for a, b in zip(old[9:], new[9:])):
                    raise ValueError(f"invalid cumulative totals for army {new[0]}")
                side = self.teams[new[1]]
                for index, key in enumerate(("spent_mass", "spent_energy", "built", "lost", "kills"), 9):
                    side[key] += new[index] - old[index]
        for entity, u in units.items():
            if not armies[u[1]-1][2]:
                raise ValueError("active unit in eliminated army")
            previous = self.previous.get(entity)
            side = self.teams[team(u[1])]
            if not previous and self.armies and 2 <= u[2] <= 11:
                side["produced"] += 1
            if previous and 8 <= u[2] <= 11 and previous[3:5] != u[3:5]:
                side["air_moves"] += 1
        for shot in frame["shots"]:
            self.teams[shot[10]]["shots"] += 1
        for impact in frame["impacts"]:
            side = self.teams[impact[10]]
            side["impacts"] += 1
            side["damage"] += impact[8]
        self.previous = units
        self.armies = armies

    def finish(self, winner):
        survivors = {a[1] for a in self.armies if a[2]}
        if survivors != ({winner} if winner else set()):
            raise ValueError("result disagrees with surviving commanders")
        result = {}
        for side, evidence in self.teams.items():
            missing = [key for key, value in evidence.items() if value <= 0]
            if missing:
                raise ValueError(f"team {side} lacks evidence of {missing}")
            armies = [a for a in self.armies if a[1] == side]
            result[str(side)] = dict(evidence, commanders=sum(a[2] for a in armies),
                                     armies=[[a[0], *a[9:]] for a in armies])
        return result


FAULT = re.compile(
    rb"^(?:error|fatal):|^warning:(?!.*(?:PROPS NUM|Installed\.Prefs)).*\berror\b|"
    rb"fault in file|fault running lua|stack traceback:|lua[_ ](?:runtime)?error|"
    rb"\.lua:\d+:|DESYNC-LINE|checksum for beat .* mismatched:|beat \d+ checksum does not match:|"
    rb"\b[1-9]\d* decode errors|lost connectivity", re.I)


def checked(line):
    if FAULT.search(line):
        raise ValueError(f"native error {line[:180]!r}")


def scenario(folder, seed):
    frames = Frames(seed)
    battle = Battle()
    checksum = hashlib.sha256()
    with (folder / "sim.log").open("rb") as stream:
        for line in stream:
            if not line.startswith(b"info: HP "):
                checked(line)
                continue
            checksum.update(line)
            frame = frames.record(line[9:].rstrip(b"\r\n"))
            if frame:
                battle.observe(frame)
    if frames.winner is None:
        raise ValueError(f"incomplete telemetry after tick {frames.tick}")
    return dict(tick=frames.tick, winner=frames.winner, frames=frames.count,
                teams=battle.finish(frames.winner), callbacks=frames.callbacks,
                scenario_hash=checksum.hexdigest())


def native(folder, seat, tick):
    out = (folder / "stdout.txt").read_bytes()
    lines = []
    for raw in out.splitlines():
        line = re.sub(rb"^\[[^]]+\] ", b"", raw)
        checked(line)
        lines.append(line.decode("utf-8", errors="replace"))

    def one(prefix):
        hits = [row for row in lines if row.startswith(prefix)]
        if len(hits) != 1:
            raise ValueError(f"{folder} expected one {prefix} record")
        return hits[0]

    catalog = one("content:")
    if not re.fullmatch(r"content: [1-9]\d* blueprints, [1-9]\d* meshes, hash [0-9a-f]+", catalog):
        raise ValueError("invalid native catalog")
    if not one("loaded in ").endswith(f": 16 armies, focus {seat-1}"):
        raise ValueError("wrong native army count or focus")
    if one("GAME-ENDED") != f"GAME-ENDED beat {tick}":
        raise ValueError("scenario and native end beats differ")
    verdict = one("VERDICT")
    if verdict not in ("VERDICT ended=True mismatches=0 crash=False",
                       "VERDICT ended=True recorded-checksum check skipped (checksum period 1, recorded at 50) crash=False"):
        raise ValueError(f"failed native verdict {verdict}")
    count = tick + 2
    expected = f"beats={count} last-beat={tick+1} game-over=True desync-reports=0 digests={count}"
    if one("beats=").split(" load=")[0] != expected:
        raise ValueError(f"native mismatch or missing beats, expected {expected}")
    checksum = hashlib.sha256()
    with (folder / "digests.txt").open("rb") as stream:
        for beat in range(count):
            row = stream.readline()
            match = re.fullmatch(rb"(\d+) ([0-9a-f]{32})\n", row)
            if not match or int(match[1]) != beat or int(match[2], 16) == 0:
                raise ValueError(f"missing or invalid digest at beat {beat}")
            checksum.update(row)
        if stream.read(1):
            raise ValueError("extra native digests")
    return dict(catalog=catalog, digests=count, digest_hash=checksum.hexdigest())


def normal(path):
    return ntpath.normpath(str(path)).replace("\\", "/").casefold()


def dependencies(folder, install, independent, extra_map):
    root = install or independent
    required = {normal(extra_map / "highplain_script.lua")}
    if install:
        required.update(normal(root / suffix) for suffix in (
            "bin/SupComDataPath.lua", "gamedata/mohodata.scd/lua/SimInit.lua",
            "gamedata/schook.scd/schook/lua/SimInit.lua"))
    else:
        required.update((normal(root / "bin/start.lua"), normal(root / "lua/SimInit.lua")))
    allowed = (normal(root) + "/", normal(extra_map) + "/")
    session = {normal(folder / "highplain.prefs"), normal(folder.parent / "match.lua"),
               normal(folder.parent / "match.scfareplay")}
    mapped, opened = set(), set()
    with (folder / "files.tsv").open() as stream:
        for line in stream:
            action, _, path = line.rstrip().partition(" ")
            if not install and ".scd" in path.casefold():
                raise ValueError("installed archive in independent trace")
            if action not in ("map", "open", "read"):
                continue
            path = normal(path)
            if not path.startswith(allowed) and path not in session:
                raise ValueError(f"unexpected data source {path}")
            if action == "map":
                mapped.add(path)
            else:
                opened.add(path)
    if required - mapped or normal(extra_map / "highplain.scmap") not in opened:
        raise ValueError(f"incomplete High Plain profile or map evidence {sorted(required - mapped)}")
    return "installed" if install else "independent"


def live(folder, seat, result):
    if not (folder / "match.scfareplay").stat().st_size:
        raise ValueError("empty native recording")
    sent = received = 0
    with (folder / "links.csv").open(newline="") as stream:
        for row in csv.DictReader(stream):
            if int(row["peer"]) != 103 - seat:
                raise ValueError("wrong link peer")
            if row["state"] == "connected":
                sent, received = int(row["sent"]), int(row["received"])
            elif sent:
                raise ValueError("lost native connection")
    if min(sent, received) <= 0:
        raise ValueError("no two-way link")
    count = 0
    with (folder / "orders.csv").open(newline="") as stream:
        orders = csv.DictReader(stream)
        if not {"seq", "issue_beat", "shown_beat"}.issubset(orders.fieldnames or []):
            raise ValueError("missing order log")
        for row in orders:
            if (int(row["seq"]) != count
                    or not 0 < int(row["issue_beat"]) <= int(row["shown_beat"]) <= result["tick"] + 1):
                raise ValueError(f"invalid native order {count}")
            count += 1
    submitted = folder / "sent.json"
    if submitted.exists() and json.loads(submitted.read_text())["sent"] != count:
        raise ValueError("some submitted orders were not shown")
    if result["callbacks"][seat-1] > count:
        raise ValueError("excess scenario callbacks")
    out = (folder / "stdout.txt").read_text(errors="replace")
    identity = rf"LIVE: player {100+seat} \(.*\), army {seat-1}, source {seat-1}, 1 peer\(s\),"
    summary = (f"LIVE: {count} orders given, {count} shown, 0 due with no unit; "
               f"last beat shown {result['tick']+1}")
    if not re.search(identity, out) or summary not in out.splitlines():
        raise ValueError("unexpected command source or unshown native orders")
    return dict(sent=sent, received=received, orders=count)


SHARED = ("seed", "mode", "catalog", "digests", "frames", "digest_hash", "scenario_hash",
          "teams", "callbacks", "tick", "winner")


def verify_peer(folder, playback, seat, seed, mode, install, independent, extra_map):
    if seat not in (1, 2) or folder.resolve() == playback.resolve():
        raise ValueError("invalid seat or missing separate replay")
    live_result = None
    for directory in (folder, playback):
        profile = dependencies(directory, install, independent, extra_map)
        result = scenario(directory, seed)
        result.update(native(directory, seat, result["tick"]))
        if live_result is None:
            live_result = result
        elif live_result != result:
            raise ValueError(f"replay differs in {[k for k in result if result[k] != live_result[k]]}")
    traffic = live(folder, seat, live_result)
    return dict(ok=True, error=None, seat=seat, seed=seed, mode=mode, profile=profile,
                **live_result, **traffic)


def compare(west, east):
    for seat, peer in enumerate((west, east), 1):
        if (peer.get("ok") is not True or peer.get("seat") != seat
                or peer.get("profile") not in ("installed", "independent")):
            raise ValueError(f"unverified peer {seat}")
    shared = {}
    for key in SHARED:
        if key not in west or key not in east or west[key] != east[key]:
            raise ValueError(f"live peers differ in {key}")
        shared[key] = west[key]
    return dict(ok=True, error=None, peers=dict(west=west, east=east), **shared)
