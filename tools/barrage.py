#!/usr/bin/env python3
"""Exercise paid orbital upgrades, commissioning and firing over loopback."""

import argparse
import json
import re
from contextlib import ExitStack
from pathlib import Path
from types import SimpleNamespace

import build
from arena import SAMPLE, START, TICKS
from compare_rts_traces import read_log, validate
from evidence import CODE, check, sha
from package_check import manifest
from verify import process, ready

DRIVER = build.ROOT / "tests/nomads_online.lua"
ROLES = ("host", "join")
STAGES = ["requested", "loading", "armed", "fired", "rearmed"]


def held_turns(text):
    # lockstep.rs schedules now + delay. A one-tick reduction holds the
    # outgoing turn and batches the pending checksums with the next send.
    start = re.findall(r"lockstep: started .*? delay=(\d+) start_tick=0\b", text)
    end = re.findall(r"lockstep: totals .*? delay=(\d+) lost=\[\]", text)
    check(len(start) == len(end) == 1, "missing delay endpoints")
    current, count = int(start[0]), 0
    for before, after in re.findall(r"lockstep: input delay from=(\d+) to=(\d+)", text):
        new = int(after)
        check(
            int(before) == current
            and 2 <= new <= 50
            and new != current
            and new >= current - 1,
            "invalid delay transition",
        )
        count += new < current
        current = new
    check(current == int(end[0]), "incomplete delay history")
    return count


def orders(recording):
    raw = recording.read_text().splitlines()
    check(raw[-1] == f"# end {TICKS}", "incomplete barrage recording")
    rows = [r for r in raw if r and not r.startswith("#")]
    check(len(rows) == 8, "expected eight player orders")
    control = [[r.split() for r in rows if r.split()[1] == source] for source in "01"]
    a, b = control
    point = f"g{2746 << 32},{10 << 32},{256 << 32}"
    check(
        len(a) == 1
        and a[0][3:5] == ["1", "2"]
        and a[0][8] == point
        and len(set(a[0][9].split(","))) == 5,
        "missing Kiln move",
    )
    check(
        [r[4] for r in b] == ["1", "8", "8", "8", "8", "28", "13"]
        and all(r[3] == "2" and r[9] == b[0][9] for r in b),
        "wrong Nomads commands",
    )
    check(
        b"ToggleOvercharge" in bytes.fromhex(b[0][14])
        and b"OrbitalBombardment" in bytes.fromhex(b[5][13])
        and b"EnhanceTask" in bytes.fromhex(b[5][13]),
        "wrong callback or enhancement",
    )
    for r, z in zip(b[1:5], (252, 255, 258, 261)):
        check(
            r[8] == f"g{2843 * 2**32 + 2**31},{10 << 32},{z * 2**32 + 2**31}"
            and r[10:12] == ["xnb1101", "1"],
            "generator placement changed",
        )
    check(b[-1][8] == point, "wrong strike location")
    return rows, int(b[-1][0])


def audit(folder):
    results = {}
    observed = []
    records = []
    for role in ROLES:
        rows, launch = orders(folder / f"{role}.rtsreplay")
        records.append(rows)
        for live in (True, False):
            key = role if live else "replay-" + role
            path = folder / (key + ".log")
            text = path.read_text()
            trace = read_log(path, TICKS)
            sent = validate(
                path,
                trace,
                SimpleNamespace(ticks=TICKS, mode="network" if live else "replay"),
            )
            check(not re.search(r"WARN .*headless_ui", text), "UI error")
            ident = CODE.findall(text)
            check(len(ident) == 1 and ident[0][1] != "00000000", "missing build")
            check(
                [s[:2] for s in START.findall(text)] == [("1", "1"), ("2", "2")]
                and re.findall(r"lua: FRONT roster=(\w+)", text) == ["kiln", "nomads"],
                "wrong seats",
            )
            samples = SAMPLE.findall(text)
            check(
                [int(row[0]) for row in samples] == list(range(100, TICKS + 1, 100))
                and all(row[-1] == "nil" for row in samples[:-1])
                and samples[-1][-1] in ("0", "1", "2"),
                "missing final result",
            )
            observed.append((ident, trace.ticks, samples))
            item = {
                "log": sha(path.read_bytes()),
                "trace": sha("".join(trace.ticks).encode()),
            }
            if live:
                stats = {
                    k: int(v) for k, v in re.findall(r"(\w+):\s*(\d+)", trace.totals[0])
                }
                held = held_turns(text)
                check(
                    sent == (1 if role == "host" else 7)
                    and stats["turns_sent"] + held == TICKS
                    and min(stats["turns_received"], stats["checksums_matched"])
                    >= TICKS - 100,
                    "insufficient traffic",
                )
                marks = re.findall(r"lua: BARRAGE (\w+) (\d+)", text)
                check(
                    [m for m, _ in marks]
                    == (["defense"] if role == "host" else STAGES),
                    "incomplete UI observations",
                )
                state = {m: int(t) for m, t in marks}
                if role == "join":
                    check(
                        0
                        < state["requested"]
                        < state["loading"]
                        < state["armed"]
                        < launch
                        <= state["fired"]
                        < state["rearmed"]
                        < TICKS,
                        "invalid salvo sequence",
                    )
                item.update(
                    turns_sent=stats["turns_sent"],
                    held=held,
                    checksums=stats["checksums_matched"],
                    commands=sent,
                    replay=sha(path.with_suffix(".rtsreplay").read_bytes()),
                    ui=state,
                )
            else:
                check(trace.replays == [8], "missing replay orders")
                frame = path.with_suffix(".dump").read_bytes()
                check(
                    frame.count(b" Projectile Some(2) /signals/strike_proj.bp ") == 2,
                    "missing live salvo in playback",
                )
                item["salvo"] = sha(frame)
            results[key] = item
    check(
        records[0] == records[1] and all(o == observed[0] for o in observed),
        "live and replay traces or commands disagree",
    )
    check(
        results["replay-host"]["salvo"] == results["replay-join"]["salvo"],
        "different flight state",
    )
    return {
        "ticks": TICKS,
        "launch": launch,
        "driver": sha(DRIVER.read_bytes()),
        "logs": results,
        "orders": records[0],
        "winner": int(observed[0][2][-1][-1]),
    }


def run(folder, engines, package):
    folder.mkdir(parents=True, exist_ok=False)
    (folder / "home").mkdir()
    options = [
        "--headless-with-ui",
        "--game-type",
        "base",
        "--map",
        "/maps/caldera/caldera_scenario.lua",
        "--armies",
        "2",
        "--teams",
        "2",
        "--no-ai",
        "--seed",
        "17",
        "--fog",
        "none",
        "--ticks",
        str(TICKS),
    ]
    with ExitStack() as stack:
        peers = []
        for i, role in enumerate(ROLES):
            network = (
                ["--net-join", ready(peers[0], folder / "host.log")]
                if i
                else ["--net-host", "2"]
            )
            extra = [
                *network,
                "--net-port",
                "0",
                "--net-name",
                role,
                "--ui-lua=" + DRIVER.read_text(),
                "--record",
                folder / (role + ".rtsreplay"),
            ]
            peers.append(
                stack.enter_context(
                    process(
                        engines[i],
                        package,
                        folder / (role + ".log"),
                        extra,
                        options=options,
                    )
                )
            )
        for peer in peers:
            check(peer.wait(timeout=180) == 0, "network failed")
    for role, engine in zip(ROLES, engines):
        replay = folder / (role + ".rtsreplay")
        _, launch = orders(replay)
        with process(
            engine,
            package,
            folder / ("replay-" + role + ".log"),
            ["--replay", replay],
            options=["--headless", "--game-type", "base", "--ticks", str(TICKS)],
            dump_range=str(launch + 10),
        ) as task:
            check(task.wait(timeout=180) == 0, "playback failed")
    summarize(folder, engines, package)


def summarize(folder, engines, package):
    data = audit(folder)
    data.update(
        package=manifest(package), engines=[sha(path.read_bytes()) for path in engines]
    )
    (folder / "report.json").write_text(json.dumps(data, indent=2) + "\n")
    print(folder, data["launch"], data["logs"]["join"]["ui"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("engine", "other-engine", "package", "out"):
        parser.add_argument("--" + name, required=True, type=Path)
    args = parser.parse_args()
    run(
        args.out.resolve(),
        [args.engine.resolve(), args.other_engine.resolve()],
        args.package.resolve(),
    )
