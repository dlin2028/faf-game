#!/usr/bin/env python3
"""Compare the ground plant, rally point, steering and four firing lanes."""

import argparse
import json
import math
import re
from pathlib import Path
from types import SimpleNamespace

import build
from compare_rts_traces import read_log, validate
from evidence import CODE, OPTIONS, check, different_tick, sha
from verify import Matrix, process

CASES = {"move": 200, "queue": 650, "reversed": 650, "fire": 650}
IDS = ("uel0101", "uel0106", "uel0201", "uel0103")
HEALTH = dict(zip(IDS, (29, 75, 300, 200)))


def script(name):
    mode = "queue" if name == "reversed" else name
    return (
        f"local mode,duration,reverse='{mode}',{CASES[name]},{str(name == 'reversed').lower()}\n"
        + (build.ROOT / "tests/ground.lua").read_text()
    )


def samples(text, name):
    n = CASES[name]
    rows = [r.split() for r in re.findall(r"lua: GROUND (.+)", text)]
    check(
        len(rows) == n
        and all(len(row) == 5 and int(row[0]) == i for i, row in enumerate(rows, 1)),
        "incomplete or unordered ground observations",
    )
    queue = name in ("queue", "reversed")
    firing = name == "fire"
    summary = {}
    for index, unit in enumerate(IDS, 1):
        start = done = hit = lost = None
        hp = 600 if firing else HEALTH[unit]
        progress = 0
        for t, row in enumerate(rows, 1):
            sample = row[index]
            if sample == "-":
                check(queue and not start, "absent vehicle")
                continue
            if sample == "X":
                check(firing and hit, "lost target without damage")
                lost = lost or t
                continue
            fields = sample.split(":")
            check(
                not lost
                and len(fields) == 5
                and fields[0] == ("ueb1101" if firing else unit),
                "incorrect actor",
            )
            f, h, x, z = map(float, fields[1:])
            check(
                all(math.isfinite(v) for v in (f, h, x, z))
                and progress <= f <= 1
                and 0 < x < 256
                and 0 < z < 256,
                "invalid position or progress",
            )
            start = start or t
            progress = f
            if f == 1:
                done = done or t
            if firing:
                check(
                    h <= hp and f == 1 and x == 23 + 42 * index and z == 120,
                    "incorrect damage target",
                )
                if h < hp:
                    hit = hit or t
                hp = h
            else:
                check((queue or f == 1) and 0 < h <= hp, "incorrect vehicle state")
                if not queue and t <= 20:
                    check(
                        z == 108 and x == 23 + 42 * index, "vehicle moved before order"
                    )
        check(done, "missing completion")
        if firing:
            check(
                hit and (lost if index > 1 else 0 < hp < 600),
                "missing attack or target loss",
            )
            summary[unit] = {"first_hit": hit, "destroyed": lost, "last_hp": hp}
        else:
            check(
                h == hp and (z > 125 if queue else abs(z - 123) < 0.5),
                "vehicle did not arrive intact",
            )
            summary[unit] = {"start": start, "complete": done, "x": x, "z": z}
    if queue:
        previous = 10
        for unit in reversed(IDS) if name == "reversed" else IDS:
            entry = summary[unit]
            check(
                previous < entry["start"] < entry["complete"], "bad production sequence"
            )
            previous = entry["complete"]
    return rows, summary


def audit(out, name):
    n = CASES[name]
    driver = (out / (name + ".lua")).read_text()
    check(driver == script(name), "ground script changed")
    result = {"ticks": n, "driver": sha(driver.encode())}
    traces = []
    observations = []
    for who in "AB":
        path = out / f"{name}-{who}.log"
        run = read_log(path, n)
        validate(path, run, SimpleNamespace(mode="scenario", ticks=n))
        text = path.read_text()
        code = CODE.findall(text)
        check(
            len(code) == 1 and re.findall(r"game over tick=(\d+)", text) == [str(n)],
            "incorrect ground launch or end",
        )
        rows, summary = samples(text, name)
        result[who] = {
            "code": code[0][1],
            "trace": sha("".join(run.ticks).encode()),
            "observations": sha(json.dumps(rows).encode()),
            "units": summary,
        }
        traces.append(run.ticks)
        observations.append(rows)
    check(result["A"]["code"] != result["B"]["code"], "same game")
    result["trace"] = different_tick(*traces, n)
    result["observation"] = different_tick(*observations, n)
    result["vehicles"] = {
        unit: different_tick(*[[r[i] for r in seq] for seq in observations], n)
        for i, unit in enumerate(IDS, 1)
    }
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for opt in ("engine", "reference", "out"):
        parser.add_argument("--" + opt, type=Path, required=True)
    parser.set_defaults(other_engine=None)
    matrix = Matrix(parser.parse_args())
    failures = 0
    for name, n in CASES.items():
        path = matrix.out / (name + ".lua")
        path.write_text(script(name))
        options = [x.replace("copper_relay", "copper_basin") for x in OPTIONS]
        options[-1] = str(n)
        for who in "AB":
            log = matrix.out / f"{name}-{who}.log"
            with process(
                matrix.engines[0],
                matrix.root[who],
                log,
                [f"--script={path}"],
                vault=matrix.vault if who == "A" else None,
                options=options,
            ) as proc:
                check(proc.wait(timeout=60) == 0, f"failed {log}")
        row = audit(matrix.out, name)
        print(name, row["trace"], row["vehicles"])
        failures += bool(row["trace"] or row["observation"])
        matrix.report["runs"][name] = row
    (matrix.out / "report.json").write_text(
        json.dumps(matrix.report, sort_keys=True, indent=2) + "\n"
    )
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
