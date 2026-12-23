#!/usr/bin/env python3
"""Exercise lethal damage and weapon targeting. Report the first discrepancy and fail closed."""

import argparse
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from types import SimpleNamespace

import build
from compare_rts_traces import read_log, validate
from evidence import OPTIONS, check, sha
from verify import Matrix, process

# Target offset and first impact tick for seed 17. Forward and right at
# 16 units were used for calibration. Keep other angles and ranges separate.
TARGETS = {
    "contact": (0, 16, 13),
    "left": (-1, 16, 13),
    "right": (1, 16, 13),
    "diagonal": (8, 14, 15),
    "side": (16, 0, 22),
    "behind": (0, -16, 31),
    "range10": (0, 10, 11),
    "range12": (0, 12, 12),
    "range18": (0, 18, 13),
    "range20": (0, 20, 14),
    "range22": (0, 22, 14),
    "outside": (0, 24, None),
    "northwest": (-9.25, 13.5, 15),
    "southeast": (13.5, -12, 26),
    "southwest": (-18, -7.5, 25),
    "near": (-5.5, 0, 18),
    "edge": (0, 22.01, None),
    "northeast": (6, 8, 14),
}

PARTS = (
    "entities",
    "motion",
    "orders",
    "projectiles",
    "weapons",
    "economy",
    "rng",
    "mods",
)


def components(text, count):
    rows = []
    draws = []
    n = 0
    for line in text.splitlines():
        if "trace Lua random " in line:
            n += 1
        if hit := re.search(r"trace parts tick=(\d+) parts=(\[[\d, ]+\])", line):
            parts = json.loads(hit[2])
            check(
                len(parts) == len(PARTS) and int(hit[1]) == len(rows) + 1,
                "invalid trace parts",
            )
            rows.append(parts)
            draws.append(n)
            n = 0
    check(
        len(rows) == count,
        "missing component trace, use an engine with RTS_TRACE_PARTS",
    )
    return rows, draws


def diagnose(matrix, engine, name, options, source, traces, tick, *, replay=False):
    first = max(1, tick - 1)
    last = min(len(traces[0]), tick + 1)
    mode = "replay" if replay else "scenario"
    detail = {
        "first_mismatch": tick,
        "engine": sha(engine.read_bytes()),
        "mode": mode,
        "source_sha256": sha(source.read_bytes()),
        "peers": {},
    }
    parts = []
    for who, baseline in zip("AB", traces):
        path = matrix.out / f"{name}-{who}-detail.log"
        with process(
            engine,
            matrix.root[who],
            path,
            [f"--replay={source}" if replay else f"--script={source}"],
            vault=matrix.vault if who == "A" else matrix.external,
            options=options,
            dump_range=f"{first}-{last}",
        ) as proc:
            check(proc.wait(timeout=60) == 0, f"diagnostic run failed for {path}")
        run = read_log(path, len(baseline))
        validate(path, run, SimpleNamespace(ticks=len(baseline), mode=mode))
        check(run.ticks == baseline, f"diagnostic engine changed {who} simulation")
        text = path.read_text()
        hashes, draws = components(text, len(baseline))
        parts.append(hashes)
        frames = {}
        for t in range(first, last + 1):
            dump = path.with_suffix(f".dump.{t}")
            check(dump.is_file(), f"missing dump {dump}")
            frames[t] = {
                "dump": dump.name,
                "checksum": baseline[t - 1],
                "lua_random_calls": draws[t - 1],
                "weapons": re.findall(rf"trace weapon tick={t} (.*)", text),
                "mounts": re.findall(rf"trace mount tick={t} (.*)", text),
                "projectiles": re.findall(rf"trace projectile tick={t} (.*)", text),
            }
        detail["peers"][who] = frames
    differences = {}
    for t, (a, b) in enumerate(zip(*parts), 1):
        for part, x, y in zip(PARTS, a, b):
            if x != y:
                differences.setdefault(part, t)
    check(
        differences and min(differences.values()) == tick,
        "mismatch inconsistent with parts",
    )
    detail["first_difference_by_component"] = differences
    dest = matrix.out / f"{name}-detail.json"
    dest.write_text(json.dumps(detail, indent=2) + "\n")
    return {
        "file": dest.name,
        "first_components": [k for k, v in differences.items() if v == tick],
    }


def duel(matrix, case, seed, diagnostic_engine):
    name = f"{case}-{seed}"
    if case in TARGETS:
        dx, dz, first_hit = TARGETS[case]
        script = matrix.out / (name + ".lua")
        template = (build.ROOT / "tests/contact.lua").read_text()
        check(template.count("local dx, dz = 0, 16") == 1, "missing contact placement")
        script.write_text(
            template.replace("local dx, dz = 0, 16", f"local dx, dz = {dx}, {dz}")
        )
    else:
        script = build.ROOT / "tests" / (case + ".lua")
    options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
    ticks = 1500 if case == "rings" else 300
    options[-1] = str(ticks)
    options[options.index("--seed") + 1] = str(seed)
    result = {
        "script": sha(script.read_bytes()),
        "case": case,
        "seed": seed,
        "issues": [],
    }
    if case in TARGETS:
        result["target_offset"] = [dx, dz]
    traces = []
    for who in "AB":
        path = matrix.out / f"{name}-{who}.log"
        with process(
            matrix.engines[0],
            matrix.root[who],
            path,
            [f"--script={script}"],
            vault=matrix.vault if who == "A" else None,
            options=options,
        ) as proc:
            check(proc.wait(timeout=60) == 0, f"engine failed for {path}")
        run = read_log(path, ticks)
        try:
            validate(path, run, SimpleNamespace(ticks=ticks, mode="scenario"))
        except ValueError as error:
            result["issues"].append(str(error))
        text = path.read_text()
        rows = re.findall(r"lua: ((?:HIT|REMOVED|SCRAP|CONTACT|GRID|RADIUS) .+)", text)
        if case == "lethal":
            expected = [
                f"HIT tick={i * 10} hp={150 - i * 30} removed=false"
                for i in range(1, 6)
            ]
            expected.extend(
                ["SCRAP hp=135 mass=46.8 energy=0 time=0.936", "REMOVED true"]
            )
            if rows != expected:
                result["issues"].append(f"{who} unexpected damage or removal timing")
        elif case == "rings":
            expected = [
                "RADIUS tick=1 hp=12000,12000,12000,12000",
                "RADIUS tick=10 hp=0,12000,12000,12000",
                "RADIUS tick=11 hp=0,9501,11751,12000",
            ]
            # A full-health commander in the inner disk loses 2500. The
            # outer zone costs 250. Both incur two subsequent pressure hits.
            for t in range(50, ticks + 1, 50):
                inner = 9500 + t - 12
                outer = min(12000, 11750 + t - 12)
                expected.append(f"RADIUS tick={t} hp=-1,{inner},{outer},12000")
            if rows != expected:
                result["issues"].append(f"{who} incorrect reactor damage or recovery")
        elif case == "blackout":
            expected = [
                f"GRID tick={t} income={2 if t <= 50 else 0} removed={str(t > 50).lower()}"
                for t in range(10, 301, 10)
            ]
            expected.insert(8, "SCRAP hp=540 mass=67.5 energy=0 time=1.35")
            if rows != expected:
                result["issues"].append(f"{who} unexpected power loss or wreck")
        else:
            expected = []
            checkpoints = {1, *range(10, 301, 10)}
            impacts = (
                [] if first_hit is None else [first_hit + 10 * i for i in range(6)]
            )
            removed = impacts[-1] + 3 if impacts else 301
            if impacts:
                checkpoints.update(impacts)
                checkpoints.add(removed)
            for t in sorted(checkpoints):
                hits = sum(t >= at for at in impacts)
                expected.append(
                    f"CONTACT tick={t} hp={600 - 100 * hits} removed={str(t >= removed).lower()}"
                )
            if rows != expected:
                result["issues"].append(f"{who} unexpected hit times or health")
        if re.findall(r"game over tick=(\d+)", text) != [str(ticks)]:
            result["issues"].append(f"{who} wrong end of scenario")
        result[who] = {
            "observations": rows,
            "ticks": len(run.ticks),
            "trace_sha256": sha("".join(run.ticks).encode()),
        }
        traces.append(run.ticks)
    diff = next((t for t, (a, b) in enumerate(zip(*traces), 1) if a != b), None)
    if diff:
        result["issues"].append(f"trace mismatch at tick {diff}")
        if diagnostic_engine:
            result["diagnosis"] = diagnose(
                matrix, diagnostic_engine.resolve(), name, options, script, traces, diff
            )
    if result["A"]["observations"] != result["B"]["observations"]:
        result["issues"].append("different gameplay observations")
    return name, result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("engine", "reference", "out"):
        parser.add_argument("--" + arg, type=Path, required=True)
    parser.add_argument("--diagnostic-engine", type=Path)
    parser.add_argument(
        "--damage-seeds",
        type=int,
        default=21,
        help="run damage cases with seeds 1 to N",
    )
    args = parser.parse_args()
    if args.damage_seeds < 1:
        parser.error("--damage-seeds must be positive")
    args.other_engine = None
    matrix = Matrix(args)
    failures = 0
    matrix.report["damage_seeds"] = args.damage_seeds
    matrix.report["target_cases"] = list(TARGETS)
    with ThreadPoolExecutor(max_workers=3) as pool:
        for case in ("lethal", "blackout", "rings", *TARGETS):
            seeds = [17] if case in TARGETS else range(1, args.damage_seeds + 1)
            futures = [
                pool.submit(duel, matrix, case, seed, args.diagnostic_engine)
                for seed in seeds
            ]
            passed = 0
            for future in futures:
                name, result = future.result()
                matrix.report["runs"][name] = result
                if result["issues"]:
                    print(name, result["issues"])
                    failures += 1
                else:
                    passed += 1
            print(f"{case} {passed}/{len(seeds)} match", flush=True)
    (matrix.out / "report.json").write_text(
        json.dumps(matrix.report, indent=2, sort_keys=True) + "\n"
    )
    raise SystemExit(int(failures > 0))
