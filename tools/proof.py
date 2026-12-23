"""Validate two Switchyard peers and independently play back each recording."""

import csv
import json
import re
import subprocess
import tempfile
from pathlib import Path
from typing import NamedTuple


class Trace(NamedTuple):
    digests: list[str]
    scores: list[tuple[int, int, int]]
    winner: int


def _scores(log: str):
    scores = []
    winner = None
    tick = west = east = 0
    for line in log.splitlines():
        if not re.search(r"\bYARD (score|end)\b", line):
            continue
        event = re.search(r"\bYARD (score|end) (\d+) (\d+) (\d+)(?: (\d+))?\s*$", line)
        if not event or winner is not None:
            raise ValueError(f"malformed or extra event {line}")
        kind, t, w, e, result = event.groups()
        row = int(t), int(w), int(e)
        final = tick == 1500 or max(west, east) >= 60
        if kind == "end":
            expected = 1 if west > east else 2 if east > west else 0
            if not final or row != (tick, west, east) or result != str(expected):
                raise ValueError(f"invalid end {line}")
            winner = expected
        else:
            dw, de = row[1] - west, row[2] - east
            if (result is not None or final or row[0] != tick + 10
                    or min(dw, de) < 0 or dw + de > 3):
                raise ValueError(f"invalid score progression {line}")
            tick, west, east = row
            scores.append(row)
    if winner is None:
        raise ValueError("missing YARD end")
    return scores, winner


def _trace(folder: Path) -> Trace:
    out = (folder / "stdout.txt").read_text(encoding="utf-8")
    log = (folder / "sim.log").read_text(encoding="utf-8")
    messages = out + "\n" + log
    if re.search(r"(?i)DESYNC-LINE|Checksum for beat .* mismatched:|"
                 r"\bBeat \d+ checksum does not match:", messages):
        raise ValueError("native checksum mismatch")
    error = re.search(
        r"(?im)^(?:error:|fatal:|warning:.*\berror\b).*|"
        r"warning:\s*Fault in file\b.*|stack traceback:|lua[_ ](?:runtime)?error|\.lua:\d+:", messages)
    if error:
        raise ValueError(f"engine or Lua error {error[0]}")
    scores, winner = _scores(log)
    tick = scores[-1][0]
    lines = [re.sub(r"^\[[^\]]+\] ", "", row) for row in out.splitlines()]
    if [s for s in lines if s.startswith("GAME-ENDED")] != [f"GAME-ENDED beat {tick}"]:
        raise ValueError(f"expected one native GAME-ENDED at beat {tick}")
    # Headless assumes a period of 50 for the recorded-checksum summary.
    # At period 1 we check DESYNC-LINE above and every actual digest below.
    verdict = [s for s in lines if s.startswith("VERDICT")]
    if len(verdict) != 1 or verdict[0] not in (
        "VERDICT ended=True mismatches=0 crash=False",
        "VERDICT ended=True recorded-checksum check skipped (checksum period 1, recorded at 50) crash=False",
    ):
        raise ValueError(f"missing or failed native verdict {verdict}")
    # The native game-over packet follows the rules' GameEnded signal.
    last = tick + 1
    summaries = [s for s in lines if s.startswith("beats=")]
    expected = f"beats={last+1} last-beat={last} game-over=True desync-reports=0 digests={last+1}"
    if len(summaries) != 1 or summaries[0].split(" load=")[0] != expected:
        raise ValueError(f"expected {expected}, got {summaries}")
    digests = []
    for beat, row in enumerate((folder / "digests.txt").read_text(encoding="ascii").splitlines()):
        match = re.fullmatch(r"(\d+) ([a-f0-9]{32})", row)
        if not match or int(match[1]) != beat or int(match[2], 16) == 0:
            raise ValueError(f"missing or invalid digest at beat {beat}, got {row!r}")
        digests.append(match[2])
    if len(digests) != last + 1:
        raise ValueError(f"expected {last+1} digests, got {len(digests)}")
    return Trace(digests, scores, winner)


def _moves(path: Path, seat: int, tick: int) -> list[int]:
    """Read one frame per beat through game-over, then the native end record."""
    moves = []
    with path.open(encoding="utf-8") as stream:
        header = json.loads(stream.readline())
        if (header["army"] != seat or header["sources"] != [seat]
                or header["format"] != "scfa-bot-obs" or header["every"] != 1):
            raise ValueError("unexpected observation army, source or format")
        for beat in range(tick + 2):
            frame = json.loads(stream.readline())
            if frame["beat"] != beat or frame["tick"] != min(beat, tick) or "end" in frame:
                raise ValueError(f"unexpected observation at beat {beat}")
            own = {row[0] for row in frame["own"] if row[1] == "sy_runner"}
            if len(own) != 3 or any(unit >> 20 != seat for unit in own):
                raise ValueError(f"unexpected runners at beat {beat}")
            for command in frame["cmds"]:
                if (command["op"] != "issue" or command["type"] != "Move"
                        or command["cmd"] >> 24 != seat or len(command["units"]) != 1
                        or command["units"][0] not in own or not 0 < command["b"] <= tick):
                    raise ValueError(f"invalid move at beat {beat}")
                moves.append(command["b"])
        if json.loads(stream.readline()) != {"end": True, "cmds": []} or stream.readline():
            raise ValueError("unexpected observation tail")
    return moves


def _live(folder: Path, seat: int, tick: int, active: bool) -> dict:
    with (folder / "links.csv").open(newline="", encoding="utf-8") as stream:
        sent = received = 0
        for row in csv.DictReader(stream):
            if int(row["peer"]) != 102 - seat:
                raise ValueError("unexpected link peer")
            if row["state"] == "connected":
                sent, received = int(row["sent"]), int(row["received"])
        if min(sent, received) <= 0:
            raise ValueError("missing two-way native traffic")

    with (folder / "orders.csv").open(newline="", encoding="utf-8") as stream:
        orders = csv.DictReader(stream)
        if not {"issue_beat", "shown_beat"}.issubset(orders.fieldnames or []):
            raise ValueError("missing order log header")
        shown = []
        for seq, row in enumerate(orders):
            issue = int(row["issue_beat"])
            if int(row["seq"]) != seq or not 0 < issue <= int(row["shown_beat"]) <= tick:
                raise ValueError(f"skipped or unshown order {seq}")
            shown.append(issue)

    moves = _moves(folder / "view.jsonl", seat, tick)
    if moves != shown or (active and not moves):
        raise ValueError(f"no confirmed move or orders differ ({len(shown)} orders, {len(moves)} moves)")
    out = (folder / "stdout.txt").read_text(encoding="utf-8")
    identity = rf"LIVE: player {101+seat} \(.*\), army {seat}, source {seat}, 1 peer\(s\),"
    if not re.search(identity, out):
        raise ValueError("unexpected native player or command source")
    count = len(moves)
    summary = (f"LIVE: {count} orders given, {count} shown, 0 due with no unit; "
               f"last beat shown {tick+1}")
    if summary not in out.splitlines() or re.search(r"\b[1-9]\d* decode errors", out):
        raise ValueError("skipped, missing or undecodable orders")
    return dict(sent=sent, received=received, orders=count, moves=count, source=seat)


def _replay(folder: Path, engine: Path, init: Path, seat: int) -> Path:
    recording = folder / "match.scfareplay"
    if not recording.stat().st_size:
        raise ValueError("empty recording")
    output = Path(tempfile.mkdtemp(prefix="replay-", dir=folder))
    args = [engine.resolve(), "--replay", recording, "/init", init.resolve(), "/notelemetry",
            "--focus", str(seat), "--checksum-period", "1", "--digests", output / "digests.txt",
            "/log", output / "sim.log", "/prefs", output / "replay.prefs",
            "--disk-trace", output / "files.tsv"]
    with (output / "stdout.txt").open("wb") as stream:
        proc = subprocess.run(args, cwd=output, stdout=stream, stderr=subprocess.STDOUT,
                              stdin=subprocess.DEVNULL, timeout=90)
    if proc.returncode != 0:
        raise ValueError(f"replay exited {proc.returncode} (see {output})")
    return output


def _compare(left: Trace, right: Trace):
    for beat, (a, b) in enumerate(zip(left.digests, right.digests)):
        if a != b:
            raise ValueError(f"digest mismatch at beat {beat} ({a} vs {b})")
    if len(left.digests) != len(right.digests):
        raise ValueError("different final beats")
    if left.scores != right.scores or left.winner != right.winner:
        raise ValueError("gameplay scores or winner differ")


def verify(run: Path, engine: Path, inits: list[Path], *, active=True) -> dict:
    """Return a winner only after checking both peers and both fresh playbacks."""
    run = run.resolve()
    peers = {}
    errors = []
    traces = {}
    mode = None
    failures = (OSError, ValueError, KeyError, IndexError, TypeError, csv.Error, subprocess.TimeoutExpired)
    try:
        metadata = json.loads((run / "run.json").read_text(encoding="utf-8"))
        exits = metadata["exits"]
        mode = metadata.get("mode")
        if exits != [0, 0]:
            errors.append(f"live process exits {exits}")
    except failures as exc:
        errors.append(f"live exits unavailable ({exc})")

    for seat, name in enumerate(("west", "east")):
        folder = run / name
        peer = peers[name] = {}
        try:
            live = traces[name] = _trace(folder)
            need_moves = active or mode == "bots" or (mode == "solo" and seat == 1)
            peer.update(_live(folder, seat, live.scores[-1][0], need_moves))
        except failures as exc:
            errors.append(f"{name} live ({exc})")
        try:
            output = _replay(folder, engine, inits[seat], seat)
            peer["replay"] = str(output.relative_to(run))
            playback = _trace(output)
            if name in traces:
                _compare(traces[name], playback)
        except failures as exc:
            errors.append(f"{name} replay ({exc})")

    if len(traces) == 2:
        try:
            _compare(traces["west"], traces["east"])
        except ValueError as exc:
            errors.append(f"live peers ({exc})")
    if errors:
        return dict(ok=False, error="; ".join(errors), peers=peers)
    west = traces["west"]
    tick, w, e = west.scores[-1]
    return dict(ok=True, error=None, tick=tick, score=[w, e], winner=west.winner,
                digests=len(west.digests), peers=peers)
