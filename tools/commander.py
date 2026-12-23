#!/usr/bin/env python3
"""Separate stationary fire, target motion, firing in motion and commander loss."""

import argparse
import json
import math
import re
from pathlib import Path
from types import SimpleNamespace

import build
from combat import diagnose
from compare_rts_traces import read_log, validate
from evidence import CODE, OPTIONS, check, different_tick, sha
from verify import Matrix, process

# Only the first commander fires in the first four experiments. The target
# remains in range during these short approaches and lateral displacements.
CASES = {
    "stationary": (300, True, None),
    "target": (300, True, (2, 90, 125)),
    "forward": (300, True, (1, 80, 114)),
    "lateral": (300, True, (1, 90, 108)),
    "exchange": (1200, False, None),
    "loss": (1600, False, None),
}


def aim_samples(text, ticks):
    rows = [row.split() for row in re.findall(r"lua: TRACK (.+)", text)]
    check(
        len(rows) == ticks
        and all(
            len(r) == 6
            and int(r[0]) == i
            and all(math.isfinite(float(v)) for v in r[1:])
            for i, r in enumerate(rows, 1)
        ),
        "missing, repeated or invalid firing geometry",
    )
    return rows


def driver(name):
    ticks, single, order = CASES[name]
    template = (build.ROOT / "tests/engagement.lua").read_text()
    header = f"local duration,single={ticks},{str(single).lower()}\n"
    if order:
        header += (
            "local active,destinationX,destinationZ=" + ",".join(map(str, order)) + "\n"
        )
    else:
        header += "local active,destinationX,destinationZ=nil,nil,nil\n"
    return header + template


def audit(out, name):
    ticks, single, order = CASES[name]
    script = out / (name + ".lua")
    check(script.read_text() == driver(name), "changed commander orders")
    traces = []
    geometry = []
    observations = []
    result = {"ticks": ticks, "order": order, "source_sha256": sha(script.read_bytes())}
    for who in "AB":
        path = out / f"{name}-{who}.log"
        run = read_log(path, ticks)
        validate(path, run, SimpleNamespace(ticks=ticks, mode="scenario"))
        text = path.read_text()
        versions = CODE.findall(text)
        check(
            len(versions) == 1
            and re.findall(r"game over tick=(\d+)", text) == [str(ticks)],
            f"wrong launch or end {path}",
        )
        rows = [line.split() for line in re.findall(r"lua: ENGAGE (.+)", text)]
        check(
            len(rows) == ticks
            and all(
                len(row) == 7 and int(row[0]) == i for i, row in enumerate(rows, 1)
            ),
            f"invalid combat logs {path}",
        )
        check(
            rows[0][1::3] == ["12000", "12000"] and int(rows[50][4]) < 12000,
            f"missing weapon fire in {path}",
        )
        if order:
            offset = 2 + 3 * (order[0] - 1)
            check(
                rows[-1][offset : offset + 2] != rows[99][offset : offset + 2],
                f"missing movement {path}",
            )
        if single:
            check(all(r[1] == "12000" for r in rows), f"target fired in {path}")
        result[who] = {
            "code": versions[0][1],
            "trace_sha256": sha("".join(run.ticks).encode()),
            "observations_sha256": sha(json.dumps(rows).encode()),
            "final": rows[-1],
        }
        if single:
            samples = aim_samples(text, ticks)
            result[who]["geometry_sha256"] = sha(json.dumps(samples).encode())
            geometry.append(samples)
        traces.append(run.ticks)
        observations.append(rows)
    check(result["A"]["code"] != result["B"]["code"], "same game")
    for key, seq in (("trace", traces), ("observation", observations)):
        result[key] = different_tick(*seq, ticks)
    if single:
        for key, fields in [("aim", slice(1, 3)), ("muzzle", slice(3, 6))]:
            different = [int(a[0]) for a, b in zip(*geometry) if a[fields] != b[fields]]
            result[key] = {"count": len(different)}
            if different:
                result[key].update(
                    first=different[0],
                    last=different[-1],
                    samples=[row[different[0] - 1][fields] for row in geometry],
                )
    return result, traces


def probe(matrix, name):
    ticks, single, _ = CASES[name]
    script = matrix.out / (name + ".lua")
    script.write_text(driver(name))
    options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
    options[-1] = str(ticks)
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
            check(proc.wait(timeout=60) == 0, f"failed commander run {path}")
    result, traces = audit(matrix.out, name)
    if result["trace"] and matrix.diagnostic:
        result["diagnosis"] = diagnose(
            matrix, matrix.diagnostic, name, options, script, traces, result["trace"]
        )
    print(
        name,
        "first different tick",
        result["trace"],
        "first different sample",
        result["observation"],
        "HP",
        *[result[w]["final"][1::3] for w in "AB"],
    )
    matrix.report["runs"][name] = result
    return bool(
        result["trace"]
        or result["observation"]
        or (single and (result["aim"]["count"] or result["muzzle"]["count"]))
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("engine", "reference", "out"):
        parser.add_argument("--" + key, type=Path, required=True)
    parser.add_argument("--diagnostic-engine", type=Path)
    parser.set_defaults(other_engine=None)
    args = parser.parse_args()
    matrix = Matrix(args)
    matrix.diagnostic = (
        args.diagnostic_engine.resolve() if args.diagnostic_engine else None
    )
    failures = sum(probe(matrix, name) for name in CASES)
    (matrix.out / "report.json").write_text(
        json.dumps(matrix.report, indent=2, sort_keys=True) + "\n"
    )
    return int(failures > 0)


if __name__ == "__main__":
    raise SystemExit(main())
