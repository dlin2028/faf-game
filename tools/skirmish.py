#!/usr/bin/env python3
"""Compare live movement under fire and play each session back on both packages."""

import argparse
import json
import re
from contextlib import nullcontext
from pathlib import Path
from types import SimpleNamespace

import build
from compare_rts_traces import ERROR, read_log, validate
from evidence import CODE, OPTIONS, check, commands, compare, different_tick, sha
from verify import Matrix, process

OBS = re.compile(
    r"lua: BATTLE tick=(\d+) hp=(\d+) removed=(\w+) gun=(\S+) workers=(\S+)"
)
ALARM = re.compile(
    r'lockstep: DESYNC tick=(\d+) .*?ours="([0-9a-f]+)" theirs="([0-9a-f]+)"'
)


def terrain_results(path, text, records):
    """The normal sandbox has no victory. Compare survival and final positions."""
    check(
        'scenario: "/maps/scmp_016/scmp_016_scenario.lua"' in text
        and "create_initial_units: true" in text
        and "script: None" in text
        and "map props created spawned=4357 skipped=0" in text,
        f"wrong terrain or launch in {path}",
    )
    check(
        {r.split()[1] for r in records} == {"0", "1"}
        and all(
            len(r.split()) >= 10 and r.split()[9] == str(4385 + int(r.split()[1]))
            for r in records
        ),
        f"unexpected unit orders {path}",
    )
    frame = path.with_suffix(".dump").read_text()
    count = len(
        re.findall(r"^\d+ Prop None /env/desert/props/trees/", frame, re.MULTILINE)
    )
    check(
        count > 0 and " Prop None /env/desert/props/trees/groups/" in frame,
        f"missing forest {path}",
    )
    totals = re.findall(r"economy army=(\d+) mass=([^\n]+)", text)
    economy = dict(totals)
    check(
        len(totals) == 2 and set(economy) == {"1", "2"},
        f"invalid army totals in {path}",
    )
    hp, coords = [], []
    for i, start in enumerate(((103.5, 25.5), (152.5, 230.5))):
        line = re.findall(
            rf"^{4385 + i} Unit Some\({1 + i}\) uel0001 (.*)$", frame, re.MULTILINE
        )
        if line:
            actor = re.match(
                r"FxVec3 \{ x: ([^,]+), y: ([^,]+), z: ([^ ]+) \} FxQuat [^}]+\} ([^ ]+) 12000 1 cmd",
                line[0],
            )
            check(
                len(line) == 1
                and actor
                and (float(actor[1]), float(actor[3])) != start,
                f"army {1 + i} did not move {path}",
            )
            life = float(actor[4])
            check(0 < life <= 12000, f"invalid health {path}")
            hp.append(life)
            coords.append(actor.groups()[:3])
        else:
            check(
                f"{4385 + i} Unit " not in frame,
                f"unexpected commander identity {path}",
            )
            hp.append(0)
            coords.append(None)
        # Only the commander provides storage here. Check its removal
        # independently of the state dump, which could be truncated.
        expected = (
            "650/650 +0.1/tick -0 energy=4000/4000 +2/tick -0"
            if hp[-1]
            else "0/0 +0/tick -0 energy=0/0 +0/tick -0"
        )
        check(
            economy[str(i + 1)] == expected, f"commander and stores disagree in {path}"
        )
    return [[6000, hp, coords, count, economy]]


def scripted_results(path, text, ticks):
    rows = OBS.findall(text)
    check(
        [int(r[0]) for r in rows] == list(range(100, ticks + 1, 10)),
        f"missing observations {path}",
    )
    check(
        rows[0][1:4] == ("600", "false", "114,108") and rows[-1][1:3] == ("0", "true"),
        f"incorrect battle outcome in {path}",
    )
    check(
        rows[0][3] != rows[-1][3] and rows[0][4] != rows[-1][4],
        f"no movement in {path}",
    )
    check(
        [int(r[1]) for r in rows] == sorted((int(r[1]) for r in rows), reverse=True),
        f"unexpected healing in {path}",
    )
    return rows


def observe(matrix, path, who, mode, records):
    run = read_log(path, matrix.ticks)
    text = path.read_text()
    codes = CODE.findall(text)
    check(len(codes) == 1 and codes[0][1] == matrix.codes[who], f"wrong game in {path}")
    check(
        len(run.ticks) == matrix.ticks and run.finished == [matrix.ticks],
        f"short run in {path}",
    )
    ends = [str(matrix.ticks)] if mode == "replay" or not matrix.external else []
    check(
        re.findall(r"game over tick=(\d+)", text) == ends,
        f"missing game end in {path}",
    )
    rows = (
        terrain_results(path, text, records)
        if matrix.external
        else scripted_results(path, text, matrix.ticks)
    )
    info = {
        "game": who,
        "code": matrix.codes[who],
        "ticks": len(run.ticks),
        "trace_sha256": sha("".join(run.ticks).encode()),
        "observations": rows,
        "orders_sha256": sha(json.dumps(records).encode()),
    }
    alarms = ALARM.findall(text)
    if mode == "network":
        check(
            len(run.totals) == 1 and "lost=[]" in run.totals[0] and not run.replays,
            f"invalid session {path}",
        )
        stats = {k: int(v) for k, v in re.findall(r"(\w+):\s*(\d+)\b", run.totals[0])}
        check(
            stats["turns_sent"] == matrix.ticks
            and (
                stats["commands_sent"] == 20
                if not matrix.external
                else stats["commands_sent"] >= 18
            )
            and stats["checksums_matched"] > 0
            and stats["desyncs"] == len(alarms)
            and stats["checksums_matched"] + len(alarms) >= matrix.ticks - 100,
            f"wrong counters {path}",
        )
        info["network"] = stats
    if not alarms or mode == "replay":
        validate(path, run, SimpleNamespace(ticks=matrix.ticks, mode=mode))
    else:
        # Keep collecting evidence on a genuine mismatch. Each alarm must be
        # backed by the two full traces, and the suite still exits nonzero.
        for line in text.splitlines():
            if ERROR.search(line):
                check(
                    "lockstep: DESYNC" in line,
                    f"additional runtime error in {path}: {line}",
                )
    if mode == "replay":
        check(run.replays == [len(records)], f"replay missing orders {path}")
    matrix.report["runs"][path.stem] = info
    return run.ticks, rows, alarms


def difference(matrix, a, b):
    return different_tick(a, b, matrix.ticks)


def playback(matrix, order, records, recording):
    play = {}
    for i, who in enumerate("AB"):
        path = matrix.out / f"{order}-play-{who}.log"
        with process(
            matrix.engines[i],
            matrix.root[who],
            path,
            [f"--replay={recording}"],
            vault=matrix.vault if who == "A" else matrix.external,
            options=["--headless", "--game-type", "base", "--ticks", str(matrix.ticks)],
        ) as proc:
            check(proc.wait(timeout=60) == 0, f"playback failed {path}")
        play[who] = observe(matrix, path, who, "replay", records)
    return play


def recheck(matrix, source):
    # Confirm the network results independently, with a stock executable.
    original = json.loads((source / "report.json").read_text())
    check(original["package"] == matrix.report["package"], "different package")
    check(
        matrix.fixture == original["fixture"]
        and matrix.report["script"] == original["script"],
        "script changed",
    )
    matrix.codes = {w: original["runs"]["idle-" + w]["code"] for w in "AB"}
    matrix.report["recordings"] = {}
    for order in ("AA", "BB"):
        recording = source / f"{order}-host.rtsreplay"
        records, _ = commands(recording, matrix.ticks)
        play = playback(matrix, order, records, recording)
        for who in "AB":
            key = f"{order}-play-{who}"
            actual = matrix.report["runs"][key]
            check(
                json.loads(json.dumps(actual)) == original["runs"][key],
                f"{key} differs from live test build",
            )
        diff = difference(matrix, play["A"][0], play["B"][0])
        matrix.report["recordings"][order] = {
            "first_difference": diff,
            "sha256": sha(recording.read_bytes()),
        }
        print(
            order, "reproduced both traces on the stock build, first difference", diff
        )
    (matrix.out / "report.json").write_text(
        json.dumps(matrix.report, indent=2, sort_keys=True) + "\n"
    )


def session(matrix, order):
    logs, files = matrix.run_peers(order)
    records, seen = commands(files[0], matrix.ticks)
    check(
        commands(files[1], matrix.ticks) == (records, seen) and min(seen) >= 18,
        "network order streams differ",
    )
    live = [
        observe(matrix, path, who, "network", records) for path, who in zip(logs, order)
    ]
    first = difference(matrix, live[0][0], live[1][0])
    for i, (own, _, alarms) in enumerate(live):
        other = live[1 - i][0]
        check(bool(alarms) == bool(first), f"trace and network disagree in {order}")
        if alarms:
            check(
                min(int(a[0]) for a in alarms) + 1 == first,
                f"wrong first alarm in {order}",
            )
        for t, x, y in alarms:
            # The lockstep protocol numbers the first tick zero.
            check(
                x == own[int(t)] and y == other[int(t)] and x != y,
                f"unconfirmed alarm in {order}",
            )
    play = playback(matrix, order, records, files[0])
    for who, actual in zip(order, live):
        check(actual[:2] == play[who][:2], f"{order} {who} cannot replay its own game")
    replay_diff = difference(matrix, play["A"][0], play["B"][0])
    if order[0] != order[1]:
        check(first == replay_diff, f"live discrepancy not reproduced in {order}")
    changed = next(
        (
            {"tick": int(a[0]), "A": a, "B": b}
            for a, b in zip(play["A"][1], play["B"][1])
            if a != b
        ),
        None,
    )
    result = {
        "first_live_difference": first,
        "first_playback_difference": replay_diff,
        "first_gameplay_difference": changed,
        "applied": seen,
        "both_peers_report_desync": all(r[2] for r in live),
    }
    matrix.report["sessions"][order] = result
    print(
        order,
        "live",
        first or "match",
        "playback",
        replay_diff or "match",
        "gameplay",
        changed["tick"] if changed else "match",
        flush=True,
    )
    return bool(first or replay_diff or changed)


def prepare_script(matrix):
    script = build.ROOT / "tests/skirmish.lua"
    options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
    options[-1] = str(matrix.ticks)
    source = sha(script.read_bytes())
    matrix.fixture = sha(
        json.dumps([options, matrix.maps, source], sort_keys=True).encode()
    )
    matrix.options = [*options, "--script", str(script)]
    matrix.report.update(fixture=matrix.fixture, script=source, sessions={})


def run(matrix):
    for order in ("AB", "BA"):
        matrix.run_peers(order, "refused-" + order)
    failures = sum(session(matrix, order) for order in ("AA", "BB"))
    (matrix.out / "report.json").write_text(
        json.dumps(matrix.report, indent=2, sort_keys=True) + "\n"
    )
    return int(failures > 0)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("engine", "reference", "out"):
        parser.add_argument("--" + arg, type=Path, required=True)
    parser.add_argument("--other-engine", type=Path)
    parser.add_argument(
        "--recheck", type=Path, help="reproduce the traces from a trusted previous run"
    )
    parser.add_argument(
        "--woodland",
        action="store_true",
        help="run a 6,000-tick SCMP_016 session with normal starting armies and no scenario override",
    )
    args = parser.parse_args()
    matrix = Matrix(args)
    matrix.ticks = 6000 if args.woodland else 600
    if not args.recheck:
        compare(*(matrix.offline("idle-" + w, w, i=i) for i, w in enumerate("AB")))
        check(matrix.codes["A"] != matrix.codes["B"], "expected two distinct packages")
    matrix.standard = args.woodland
    with matrix.terrain("SCMP_016") if args.woodland else nullcontext():
        if args.woodland:
            matrix.report.update(script=None, sessions={})
        else:
            prepare_script(matrix)
        if args.recheck:
            recheck(matrix, args.recheck.resolve())
        else:
            raise SystemExit(run(matrix))
