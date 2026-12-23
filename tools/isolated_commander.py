#!/usr/bin/env python3
"""Replay the generated commander experiments with only the candidate mounted."""

import argparse
import json
import re
import subprocess
from pathlib import Path
from types import SimpleNamespace

from commander import CASES
from compare_rts_traces import read_log, validate
from crossplay import container
from evidence import CODE, OPTIONS, check, different_tick, sha
from package_check import check_package


def run(root, linux_engine, image):
    source = root / "commander"
    native = json.loads((source / "report.json").read_text())
    package = check_package(root / "runtime")
    check(native["package"] == package, "experiment uses a different build")
    out = root / "commander-linux"
    out.mkdir()
    args = SimpleNamespace(linux_engine=linux_engine)
    report = {"package": package, "engine": sha(linux_engine.read_bytes()), "runs": {}}
    for case, (ticks, _, _) in CASES.items():
        row = native["runs"][case]
        script = source / (case + ".lua")
        check(sha(script.read_bytes()) == row["source_sha256"], "changed experiment")
        options = [v.replace("copper_relay", "copper_basin") for v in OPTIONS]
        options[-1] = str(ticks)
        path = out / (case + ".log")
        cmd = [
            *container(args, root / "runtime", out),
            "-v",
            f"{script}:/case.lua:ro",
            image,
            "/usr/local/bin/rts",
            *options,
            "--game-dir=/candidate",
            "--script=/case.lua",
            f"--log=/out/{case}.log",
        ]
        with path.with_suffix(".console").open("wb") as f:
            subprocess.run(
                cmd,
                stdout=f,
                stderr=subprocess.STDOUT,
                timeout=60,
                check=True,
                stdin=subprocess.DEVNULL,
            )
        trace = read_log(path, ticks)
        validate(path, trace, SimpleNamespace(ticks=ticks, mode="scenario"))
        text = path.read_text()
        ids = CODE.findall(text)
        sample = [l.split() for l in re.findall(r"lua: ENGAGE (.+)", text)]
        check(
            len(ids) == 1
            and len(sample) == ticks
            and re.findall(r"game over tick=(\d+)", text) == [str(ticks)],
            "incomplete isolated run",
        )
        result = {
            "code": ids[0][1],
            "trace_sha256": sha("".join(trace.ticks).encode()),
            "observations_sha256": sha(json.dumps(sample).encode()),
            "final": sample[-1],
        }
        check(result == row["B"], f"Linux and macOS candidate runs differ for {case}")
        ref = read_log(source / (case + "-A.log"), ticks)
        first = different_tick(ref.ticks, trace.ticks, ticks)
        check(first == row["trace"], f"reference mismatch changed for {case}")
        print(
            case, ticks, "Linux ticks agree with native B, first difference vs A", first
        )
        report["runs"][case] = result
    (out / "report.json").write_text(
        json.dumps(report, sort_keys=True, indent=2) + "\n"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", required=True, type=Path)
    parser.add_argument("--linux-engine", required=True, type=Path)
    parser.add_argument("--image", default="faf-game-check")
    args = parser.parse_args()
    run(args.run.resolve(), args.linux_engine.resolve(), args.image)
