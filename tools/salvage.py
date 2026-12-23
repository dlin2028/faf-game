#!/usr/bin/env python3
"""Place disabled hulls on generated terrain and compare the resulting salvage."""

import argparse
import json
import math
import re
import shutil
from pathlib import Path
from types import SimpleNamespace

import build
from compare_rts_traces import read_log, validate
from evidence import CODE, OPTIONS, check, sha
from verify import Matrix, process

PADS = (
    "uel0202",
    "uel0303",
    "ual0303",
    "xal0203",
    "url0202",
    "url0303",
    "uel0309",
    "uea0104",
    "uea0107",
    "uea0203",
    "uea0302",
    "uaa0310",
    "urs0201",
    "uab1303",
    "uas0102",
    "uas0103",
    "uas0201",
    "uas0202",
    "ues0103",
    "ues0201",
    "ues0202",
    "urs0103",
)
SCRIPT = build.ROOT / "tests/salvage.lua"
TICKS = 300


def create_map(matrix):
    folder = matrix.vault / "maps" / "yard"
    folder.mkdir()
    src = matrix.root["B"] / "maps" / "copper_basin"
    shutil.copyfile(src / "copper_basin.scmap", folder / "yard.scmap")
    for suffix in ("save", "scenario", "script"):
        data = (
            (src / f"copper_basin_{suffix}.lua")
            .read_text()
            .replace("copper_basin", "yard")
        )
        if suffix == "save":
            data += """
Scenario.Armies.ARMY_1.Units.Units.WRECKAGE={
    type='GROUP',name='WRECKAGE',Orders='',Platoon='',Units={
"""
            for i, unit in enumerate(PADS):
                x, z = 30 + 28 * (i % 8), 75 + 27 * (i // 8)
                heading = (i * 0.53) % 6.28
                data += (
                    f"pad{i}={{type='{unit}', Position={{{x},10,{z}}}, "
                    f"Orientation={{0,{heading},0}}, Orders='',Platoon=''}},\n"
                )
            data += "}}\n"
        (folder / f"yard_{suffix}.lua").write_text(data)
    return {p.name: sha(p.read_bytes()) for p in sorted(folder.iterdir())}


def sample(matrix, who, seed):
    path = matrix.out / f"yard-{seed}-{who}.log"
    opts = [arg.replace("copper_relay", "yard") for arg in OPTIONS]
    opts[-1] = str(TICKS)
    opts[opts.index("--seed") + 1] = str(seed)
    with process(
        matrix.engines[0],
        matrix.root[who],
        path,
        [f"--script={SCRIPT}"],
        vault=matrix.vault,
        options=opts,
    ) as proc:
        check(proc.wait(timeout=60) == 0, f"failed yard session {path}")
    run = read_log(path, TICKS)
    validate(path, run, SimpleNamespace(mode="scenario", ticks=TICKS))
    text = path.read_text()
    check(
        re.findall(r"game over tick=(\d+)", text) == [str(TICKS)], f"wrong end {path}"
    )
    identities = CODE.findall(text)
    check(len(identities) == 1, f"missing package ID {path}")
    matrix.codes[who] = identities[0][1]
    return (
        run.ticks,
        re.findall(r"lua: HULL (.+)", text),
        re.findall(r"lua: YARD (.+)", text),
    )


def verify_rows(rows, events):
    check(len(rows) == 14, "expected fourteen wrecks and eight empty pads")
    pads = set()
    ids = set()
    for row in rows:
        pad, entity, health, full, mass, energy, seconds, *box = row.split()
        pads.add(int(pad))
        ids.add(int(entity))
        check(
            0 < float(health) < float(full)
            and math.isclose(float(health), 0.9 * float(full))
            and float(energy) == 0
            and 0 < float(mass) < 50000
            and math.isclose(float(seconds) * 50, float(mass)),
            "invalid salvage values",
        )
        check(
            len(box) == 6
            and all(-30 < float(a) < float(b) < 30 for a, b in zip(box[:3], box[3:])),
            "invalid wreck collision volume",
        )
    check(pads == set(range(1, 15)) and len(ids) == 14, "duplicate or missing salvage")
    check(
        events
        == [
            f"tick={tick} start=14 mass={mass:.6f} removed={'true' if tick >= 40 else 'false'}"
            for tick, mass in [(2, 0), (10, 0), (20, 45), (40, 72), (80, 72), (300, 72)]
        ],
        "incorrect salvage or removal timeline",
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for opt in ("engine", "reference", "out"):
        parser.add_argument("--" + opt, required=True, type=Path)
    parser.set_defaults(other_engine=None)
    matrix = Matrix(parser.parse_args())
    matrix.report.update(
        terrain=create_map(matrix), script=sha(SCRIPT.read_bytes()), pads=PADS
    )
    for seed in (17, 47, 97):
        reference = sample(matrix, "A", seed)
        candidate = sample(matrix, "B", seed)
        check(matrix.codes["A"] != matrix.codes["B"], "same game used on both sides")
        ticks, rows, events = reference
        verify_rows(rows, events)
        check(
            reference == candidate, f"salvage behavior or traces differ at seed {seed}"
        )
        matrix.report["runs"][str(seed)] = {
            "ticks": len(ticks),
            "trace_sha256": sha("".join(ticks).encode()),
            "rows": rows,
            "events": events,
            "codes": matrix.codes.copy(),
        }
        print(f"Salvage seed {seed}, {len(rows)} wrecks and {len(ticks)} ticks agree")
    (matrix.out / "report.json").write_text(
        json.dumps(matrix.report, indent=2, sort_keys=True) + "\n"
    )


if __name__ == "__main__":
    main()
