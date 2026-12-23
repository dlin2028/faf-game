#!/usr/bin/env python3
"""Observe both AI armies, checking the observer against the unmodified map run."""

import argparse
import json
import math
import re
import tempfile
from pathlib import Path
from types import SimpleNamespace

import build
from check_maps import AI_SEEDS, AI_TICKS
from compare_rts_traces import read_log, validate
from evidence import CODE, check, different_tick, sha
from package_check import check_package
from verify import process

SCRIPT = build.ROOT / "tests/planning.lua"
MAPS = ("SCMP_003", "SCMP_007", "SCMP_012", "SCMP_037")
TIMES = (
    1,
    10,
    11,
    12,
    136,
    137,
    138,
    262,
    263,
    264,
    562,
    563,
    564,
    565,
    566,
    571,
    572,
    573,
    600,
    623,
    624,
    625,
    684,
    685,
    686,
    694,
    695,
    696,
    700,
    708,
    716,
    725,
    750,
    800,
    900,
    1000,
    1200,
)
ROW = re.compile(r"lua: BASE tick=(\d+) army=(\d+) mass=(\S+) energy=(\S+) units=(\S+)")


def milestone(t, mass, energy, units):
    """Check progression in addition to comparing the two implementations."""
    check(all(0 <= x < math.inf for x in (mass, energy)), "invalid balance")
    by_type = {}
    seen = set()
    for record in units.split("|"):
        eid, kind, x, z, progress, health, rally, orders = record.split(":")
        check(eid.isdigit() and eid not in seen, "repeated or invalid unit")
        seen.add(eid)
        check(all(math.isfinite(float(n)) for n in (x, z)), "invalid position")
        fraction, hp = float(progress), float(health)
        check(0 <= fraction <= 1 and 0 < hp < math.inf, "invalid health or completion")
        by_type.setdefault(kind, []).append((fraction, hp, rally, orders))
    if t > 700:
        return
    leaders = by_type.get("uel0001", [])
    check(
        len(leaders) == 1 and leaders[0][:2] == (1, 12000), "missing or damaged leader"
    )
    if t == 10:
        check((mass, energy) == (650, 4000), "incorrect initial funding")
    if t in (11, 137):
        check(leaders[0][-1].startswith("8/ueb1101/"), "missing generator order")
    if t in (136, 262, 563):
        check(not leaders[0][-1], "unexpected order before handoff")
    generators = by_type.get("ueb1101", [])
    if t >= 262:
        check(sum(g[:2] == (1, 600) for g in generators) >= 2, "generators unfinished")
    if t >= 263:
        plants = by_type.get("ueb0101", []) + by_type.get("ueb0102", [])
        check(len(plants) == 1, "expected one factory")
        progress, hp, rally, queue = plants[0]
        expected = min(1, (t - 263) / 300)
        check(
            abs(progress - expected) < 0.000001 and rally != "-",
            "factory progress or rally",
        )
        if t >= 563:
            check(hp == 4800, "incorrect factory health")
        if 565 <= t <= 694:
            check(queue == "7/uel0105/0.000/0.000", "missing engineer order")
            workers = by_type.get("uel0105", [])
            check(
                len(workers) == 1 and abs(workers[0][0] - (t - 565) / 130) < 0.00000055,
                "engineer construction rate",
            )
        if t >= 695:
            check(
                any(w[:2] == (1, 150) for w in by_type.get("uel0105", [])),
                "first engineer unfinished",
            )


def samples(text):
    rows = ROW.findall(text)
    check(
        [(int(t), int(i)) for t, i, *_ in rows]
        == [(t, i) for t in TIMES for i in (1, 2)],
        "missing, duplicate or reordered AI samples",
    )
    errors = []
    for t, i, mass, energy, units in rows:
        try:
            milestone(int(t), float(mass), float(energy), units)
        except ValueError as err:
            errors.append(f"tick {t} army {i} {err}")
    return rows, errors


def read(path, name, seed, instrumented):
    run = read_log(path, AI_TICKS)
    validate(path, run, SimpleNamespace(mode="scenario", ticks=AI_TICKS))
    text = path.read_text()
    cfg = (
        f'scenario: "/maps/{name}/{name}_scenario.lua", '.lower()
        + f"ai_armies: 2, teams: 2, ai: true, seed: {seed}, create_initial_units: true, "
        f"ticks: Some({AI_TICKS}), script: " + ("Some(" if instrumented else "None")
    )
    check(text.count(cfg) == 1, f"wrong map or AI settings in {path}")
    codes = CODE.findall(text)
    check(len(codes) == 1, f"missing build identity in {path}")
    return run.ticks, codes[0], text


def audit(root, out, engine_hash, manifest):
    report = {
        "package": manifest,
        "engine": engine_hash,
        "script": sha(SCRIPT.read_bytes()),
        "ticks": AI_TICKS,
        "runs": {},
        "matches": 0,
    }
    codes = {}
    for seed in AI_SEEDS:
        folder = root / ("maps-ai" if seed == 17 else f"maps-ai-{seed}")
        baseline = json.loads((folder / "report.json").read_text())
        check(
            baseline["engine"] == engine_hash
            and baseline["package"] == manifest
            and baseline["seed"] == seed,
            "wrong observer control",
        )
        for name in MAPS:
            key = f"{name}-{seed}"
            peers, observations = [], []
            entry = {"samples_per_peer": len(TIMES) * 2}
            for peer in "AB":
                control, ident, _ = read(
                    folder / f"{name}-{peer}.log", name, seed, False
                )
                path = out / f"{key}-{peer}.log"
                trace, observed, text = read(path, name, seed, True)
                check(
                    ident == observed == codes.setdefault(peer, ident),
                    f"observer changed build in {path}",
                )
                rows, issues = samples(text)
                change = different_tick(control, trace, AI_TICKS)
                if change:
                    issues.append(
                        f"observed run differs from uninstrumented control at tick {change}"
                    )
                entry[peer] = {
                    "observer_difference": change,
                    "code": ident[1],
                    "trace_sha256": sha("".join(trace).encode()),
                    "samples_sha256": sha(json.dumps(rows).encode()),
                    "issues": issues,
                }
                observations.append(rows)
                peers.append(trace)
            entry["first_sample"] = next(
                (int(a[0]) for a, b in zip(*observations) if a != b), None
            )
            entry["first_checksum"] = different_tick(*peers, AI_TICKS)
            entry["observer_verified"] = not any(
                entry[p]["observer_difference"] for p in "AB"
            )
            report["matches"] += not (
                entry["first_sample"]
                or entry["first_checksum"]
                or entry["A"]["issues"]
                or entry["B"]["issues"]
            )
            report["runs"][key] = entry
    check(codes["A"] != codes["B"], "AI probes used identical builds")
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for opt in ("engine", "reference", "run", "out"):
        parser.add_argument("--" + opt, required=True, type=Path)
    args = parser.parse_args()
    out, root, ref, engine = (
        v.resolve() for v in (args.out, args.run, args.reference, args.engine)
    )
    runtime = root / "runtime"
    manifest = check_package(runtime)
    out.mkdir(parents=True, exist_ok=False)
    (out / "home").mkdir()
    with tempfile.TemporaryDirectory() as tmp:
        vault = Path(tmp).resolve()
        (vault / "maps").mkdir()
        for name in MAPS:
            (vault / "maps" / name).symlink_to(
                ref / "maps" / name, target_is_directory=True
            )
            for seed in AI_SEEDS:
                options = [
                    "--headless",
                    "--game-type",
                    "base",
                    "--map",
                    f"/maps/{name}/{name}_scenario.lua".lower(),
                    "--armies",
                    "2",
                    "--teams",
                    "2",
                    "--seed",
                    str(seed),
                    "--ticks",
                    str(AI_TICKS),
                ]
                for who, package in [("A", ref), ("B", runtime)]:
                    path = out / f"{name}-{seed}-{who}.log"
                    with process(
                        engine,
                        package,
                        path,
                        ["--script", SCRIPT],
                        vault=vault if who == "B" else None,
                        options=options,
                    ) as proc:
                        check(proc.wait(timeout=90) == 0, f"failed to run {path}")
    report = audit(root, out, sha(engine.read_bytes()), manifest)
    (out / "report.json").write_text(
        json.dumps(report, sort_keys=True, indent=2) + "\n"
    )
    print(f"{report['matches']}/{len(report['runs'])} AI comparisons agree, see {out}")
    return int(report["matches"] != len(report["runs"]))


if __name__ == "__main__":
    raise SystemExit(main())
