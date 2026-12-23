#!/usr/bin/env python3
"""Measure unit ID coverage separately from simulation fidelity."""

import argparse
import json
import re
from pathlib import Path
from types import SimpleNamespace

import build
from compare_rts_traces import read_log, validate
from evidence import CODE, OPTIONS, check, sha
from verify import Matrix, process


def inspect(matrix):
    script = build.ROOT / "tests/census.lua"
    options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
    options[-1] = "1"
    sets = []
    for side in "AB":
        path = matrix.out / f"{side}.log"
        with process(
            matrix.engines[0],
            matrix.root[side],
            path,
            [f"--script={script}"],
            vault=matrix.vault if side == "A" else None,
            options=options,
        ) as proc:
            check(proc.wait(timeout=60) == 0, f"failed to load {path}")
        trace = read_log(path, 1)
        validate(path, trace, SimpleNamespace(mode="scenario", ticks=1))
        text = path.read_text()
        codes = CODE.findall(text)
        ids = re.findall(r"lua: REGISTERED (\S+)", text)
        salvage = re.findall(r"lua: SALVAGEONLY (\S+)", text)
        check(
            len(set(salvage)) == len(salvage) and set(salvage) <= set(ids),
            f"invalid salvage-only list in {path}",
        )
        check(
            len(codes) == 1 and ids and len(set(ids)) == len(ids),
            f"invalid unit list in {path}",
        )
        matrix.report["runs"][side] = {
            "unit_count": len(ids),
            "salvage_only": salvage,
            "code": codes[0][1],
            "ids_sha256": sha("\n".join(sorted(ids)).encode()),
        }
        sets.append(set(ids))
    a, b = sets
    salvage = set(matrix.report["runs"]["B"]["salvage_only"])
    check(salvage <= a, "unexpected salvage ID")
    matrix.report.update(
        script=sha(script.read_bytes()),
        missing=len(a - b),
        shared=len(a & b),
        salvage_only=len(salvage),
        shared_other=len((a & b) - salvage),
        additional=len(b - a),
    )
    (matrix.out / "report.json").write_text(
        json.dumps(matrix.report, indent=2, sort_keys=True) + "\n"
    )
    print(
        f"{len(a & b)}/{len(a)} reference unit IDs registered, including {len(salvage)} "
        f"salvage-only frames, {len(b - a)} candidate-only"
    )
    return int(bool(a - b))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for opt in ("engine", "reference", "out"):
        parser.add_argument("--" + opt, type=Path, required=True)
    parser.set_defaults(other_engine=None)
    raise SystemExit(inspect(Matrix(parser.parse_args())))
