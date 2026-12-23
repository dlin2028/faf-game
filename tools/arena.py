#!/usr/bin/env python3
"""Check both stock-engine peers and independent playbacks of the 8v8 AI match."""

import argparse
import json
import re
from contextlib import ExitStack
from pathlib import Path
from types import SimpleNamespace

import build
from compare_rts_traces import read_log, validate
from evidence import CODE, check, sha
from package_check import manifest
from verify import process, ready

TICKS = 7200
DRIVER = build.ROOT / "tests/caldera_orders.lua"
START = re.compile(r"FRONT army=(\d+) team=(\d+) x=(\d+) z=(\d+) ai=(\w+)")
SAMPLE = re.compile(
    r"FRONT tick=(\d+) leaders=(\d+),(\d+) hp=(\d+),(\d+) units=(\d+) winner=(\w+)"
)


DEPLOYED = re.compile(r"FRONT roster=(\w+) army=(\d+) deployed=([a-z0-9_,]+)")
BUILT = re.compile(r"FRONT built army=(\d+) raiders=(\d+) defenses=(\d+)")
SQUADS = {
    "kiln": ["uel0001", "uel0105", "ueb0101"]
    + ["ueb1101"] * 2
    + ["ueb1103"] * 4
    + ["kiln_lancer"] * 5,
    "nomads": ["xnl0001", "xnl0105", "xnb0101", "xno0001"]
    + ["xnb1101"] * 2
    + ["xnb1103"] * 4
    + ["xnl0201"] * 5,
}


def evaluate(text, mixed=False):
    starts = START.findall(text)
    check(
        len(starts) == 16 and len({r[2:4] for r in starts}) == 16,
        "missing or duplicate starts",
    )
    for i, (army, team, x, z, ai) in enumerate(starts, 1):
        check(
            int(army) == i and int(team) == 1 + (i - 1) % 2 and ai == "true",
            "invalid AI teams",
        )
        check(0 < int(x) < 4096 and 0 < int(z) < 4096, "off-map start")
    check("width=4096 height=4096" in text, "wrong map dimensions")
    deployed = DEPLOYED.findall(text)
    built = BUILT.findall(text)
    check(
        len(deployed) == len(built) == 16, "missing deployment or production evidence"
    )
    armies = []
    for i, ((roster, army, ids), (owner, raiders, defenses)) in enumerate(
        zip(deployed, built), 1
    ):
        expected = "nomads" if mixed and i % 4 in (2, 3) else "kiln"
        check(
            roster == expected and int(army) == int(owner) == i, "wrong roster or owner"
        )
        check(
            sorted(ids.split(",")) == sorted(SQUADS[expected]), "wrong starting units"
        )
        check(int(raiders) > 0 and int(defenses) == 2, "missing production or defenses")
        armies.append(
            {
                "army": i,
                "team": 1 + (i - 1) % 2,
                "roster": roster,
                "raiders": int(raiders),
                "defenses": int(defenses),
            }
        )
    samples = SAMPLE.findall(text)
    check(
        len(samples) == 72
        and [int(s[0]) for s in samples] == list(range(100, TICKS + 1, 100)),
        "missing battle observations",
    )
    check(all(r[-1] == "nil" for r in samples[:-1]), "unexpected early result")
    left, right = 8, 8
    for _, a, b, h, k, n, _ in samples:
        check(
            0 <= int(a) <= left and 0 <= int(b) <= right, "impossible commander count"
        )
        check(int(h) > 0 and int(k) > 0 and int(n) >= int(a) + int(b), "invalid armies")
        left, right = int(a), int(b)
    _, a, b, h, k, n, result = samples[-1]
    one, two = (int(a), int(h)), (int(b), int(k))
    expected = 1 if one > two else 2 if one < two else 0
    check(
        result == str(expected)
        and re.findall(r"game over tick=(\d+)", text) == [str(TICKS)],
        "incorrect game end",
    )
    peak = max(int(row[5]) for row in samples)
    check(
        peak > int(samples[0][5])
        and any(int(l[5]) > int(r[5]) for l, r in zip(samples, samples[1:])),
        "missing production or losses",
    )
    return samples, {
        "armies": armies,
        "teams": [8, 8],
        "winner": expected,
        "health": [int(h), int(k)],
        "commanders": [left, right],
        "units": int(n),
        "sampled_peak": peak,
    }


def audit(directory, mixed=False):
    observations = []
    result = {"ticks": TICKS, "builds": {}, "logs": {}}
    records = []
    for key in ("host", "join", "replay-host", "replay-join"):
        path = directory / (key + ".log")
        t = path.read_text()
        trace = read_log(path, TICKS)
        live = not key.startswith("replay")
        sent = validate(
            path,
            trace,
            SimpleNamespace(mode="network" if live else "replay", ticks=TICKS),
        )
        check(
            not re.search(r"WARN .*(headless_ui|lua:)", t),
            f"UI or simulation warning in {path}",
        )
        code = CODE.findall(t)
        check(len(code) == 1 and code[0][1] != "00000000", "missing identity")
        result["builds"][key] = code[0]
        samples, summary = evaluate(t, mixed)
        observations.append((trace.ticks, samples, summary))
        item = {
            "trace": sha("".join(trace.ticks).encode()),
            "observations": sha(json.dumps(samples).encode()),
        }
        if live:
            check(
                sent == 1 and t.count("net harness: launched") == 1,
                "missing peer order or launch",
            )
            receipt = re.findall(r"lua: CALDERA ORDER\s+(\d+)\s+(\d+)\s+(\w+)", t)
            check(len(receipt) == 1, "missing or repeated UI order")
            replay = path.with_suffix(".rtsreplay")
            raw = replay.read_text().splitlines()
            check(raw[-1] == f"# end {TICKS}", "incomplete recording")
            rows = [line for line in raw if line and not line.startswith("#")]
            check(
                len(rows) == 2 and {int(r.split()[1]) for r in rows} == {0, 1},
                "wrong order sources",
            )
            for row in rows:
                fields = row.split()
                who = int(fields[1])
                kind = "xnl0201" if mixed and who == 1 else "kiln_lancer"
                check(
                    fields[3:6] == [str(who + 1), "7", "1"]
                    and fields[10:12] == [kind, "2"],
                    "wrong production command",
                )
                if who == int(key == "join"):
                    check(
                        receipt[0] == (str(who + 1), fields[9], kind),
                        "order differs from UI request",
                    )
            stats = {
                k: int(v) for k, v in re.findall(r"(\w+):\s*(\d+)", trace.totals[0])
            }
            check(
                stats["turns_sent"] == TICKS
                and min(stats["checksums_matched"], stats["turns_received"])
                >= TICKS - 100,
                "insufficient lockstep traffic",
            )
            records.append(rows)
            item.update(
                sent=sent,
                checksums=int(
                    re.search(r"checksums_matched: (\d+)", trace.totals[0])[1]
                ),
                recording=sha(replay.read_bytes()),
            )
        else:
            check(trace.replays == [2], "missing replay orders")
        result["logs"][key] = item
    check(records[0] == records[1], "network orders differ")
    check(len(set(result["builds"].values())) == 1, "identity mismatch")
    for other in observations[1:]:
        check(other == observations[0], "live traces or replays disagree")
    result.update(summary)
    result["orders"] = records[0]
    result["rosters"] = sorted(set(re.findall(r"FRONT roster=([a-z_]+)", t)))
    return result


def run(out, engines, root, seed, mixed):
    out.mkdir(parents=True, exist_ok=False)
    (out / "home").mkdir()
    args = [
        "--headless-with-ui",
        "--game-type",
        "base",
        "--map",
        "/maps/caldera/caldera_scenario.lua",
        "--armies",
        "16",
        "--teams",
        "2",
        "--seed",
        str(seed),
        "--fog",
        "none",
        "--ticks",
        str(TICKS),
    ]
    with ExitStack() as stack:
        peers = []
        for i, name in enumerate(("host", "join")):
            role = (
                ["--net-join", ready(peers[0], out / "host.log")]
                if i
                else ["--net-host", "2"]
            )
            extra = [
                *role,
                "--net-port",
                "0",
                "--net-name",
                name,
                "--ui-lua=" + DRIVER.read_text(),
                "--record",
                out / (name + ".rtsreplay"),
            ]
            peers.append(
                stack.enter_context(
                    process(
                        engines[i], root, out / (name + ".log"), extra, options=args
                    )
                )
            )
        for p in peers:
            check(p.wait(timeout=180) == 0, "network session failed")
    for name, engine in zip(("host", "join"), engines):
        with process(
            engine,
            root,
            out / ("replay-" + name + ".log"),
            ["--replay", out / "host.rtsreplay"],
            options=["--headless", "--game-type", "base", "--ticks", str(TICKS)],
        ) as p:
            check(p.wait(timeout=180) == 0, "playback failed")
    result = audit(out, mixed)
    result.update(
        scope="same data on both peers, AI exhibition with two scripted production orders",
        package=manifest(root),
        seed=seed,
        engine_files=[sha(e.read_bytes()) for e in engines],
        driver=sha(DRIVER.read_bytes()),
    )
    (out / "report.json").write_text(json.dumps(result, indent=2) + "\n")
    print(out, result["winner"], result["health"], result["rosters"])


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--engine", type=Path, required=True)
    ap.add_argument("--other-engine", type=Path)
    ap.add_argument("--package", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument(
        "--mixed",
        action="store_true",
        help="Require four Nomads and four Kiln bases on each team",
    )
    ap.add_argument("--seed", type=int, default=17)
    a = ap.parse_args()
    run(
        a.out.resolve(),
        [a.engine.resolve(), (a.other_engine or a.engine).resolve()],
        a.package.resolve(),
        a.seed,
        a.mixed,
    )
