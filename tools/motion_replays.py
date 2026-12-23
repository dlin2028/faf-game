#!/usr/bin/env python3
"""Retest the recorded moving battles with the installed motion tracks.

Run after the ordinary skirmish, woodland and reference-check stages.
The local variant keeps the standalone meshes. Only the two walking cycles
and their playback logic differ. It is never an input to the distributable ZIP.
"""

import argparse
import json
import shutil
import tempfile
from pathlib import Path
from types import SimpleNamespace
from zipfile import ZipFile

import build
import reference_motion
import skirmish
from evidence import check, commands, different_tick, sha
from package_check import check_package, manifest
from verify import process

SCENARIOS = {"skirmish": 600, "woodland": 6000}


def read(path):
    return json.loads(path.read_text())


def local_build(reference, destination):
    """Create the same local motion variant used in the replay comparisons."""
    for tree in (reference, build.ROOT):
        check(
            not destination.is_relative_to(tree),
            "choose a directory outside either game",
        )
    provenance = destination.with_name(destination.name + "-provenance.json")
    check(not provenance.exists(), "provenance file already exists")
    origin, _, clips = reference_motion.inputs(reference)
    build.build(destination)
    reference_motion.install_control(destination, origin, clips, True)
    info = {
        "scope": "Local tests only. Contains motion tracks from the installed game.",
        "inputs": origin,
        "package": manifest(destination),
    }
    with provenance.open("x") as output:
        output.write(json.dumps(info, indent=2, sort_keys=True) + "\n")
    print(destination, provenance)


def check_models(runtime, local):
    with (
        ZipFile(runtime / "gamedata/units.scd") as a,
        ZipFile(local / "gamedata/units.scd") as b,
    ):
        check(
            set(b.namelist()) - set(a.namelist())
            == {"units/measurement.sca", "units/suspension.sca"},
            "unexpected motion assets",
        )
        for key in a.namelist():
            if key != "units/forge_script.lua":
                check(b.read(key) == a.read(key), "motion control changed " + key)
            else:
                check(
                    b.read(key).startswith(a.read(key)),
                    "missing independent commander script",
                )


def inspect(root, run, pair, ticks, control, metadata):
    source = root / run
    recording = source / f"{pair}-host.rtsreplay"
    records, seen = commands(recording, ticks)
    check(
        commands(source / f"{pair}-join.rtsreplay", ticks) == (records, seen),
        "different recording on guest",
    )
    traces = {}
    results = {}
    for role in ("A", "B", "motion"):
        local = role == "motion"
        key = "B" if local else role
        path = (
            root / "motion-replays" / f"{run}-{pair}.log"
            if local
            else source / f"{pair}-play-{role}.log"
        )
        code = (
            control["trials"]["motion"]["fire"]["B"]["code"]
            if local
            else metadata["runs"][path.stem]["code"]
        )
        matrix = SimpleNamespace(
            ticks=ticks,
            codes={key: code},
            external=run == "woodland",
            report={"runs": {}},
        )
        traces[role], rows, _ = skirmish.observe(matrix, path, key, "replay", records)
        info = matrix.report["runs"][path.stem]
        if not local:
            check(
                json.loads(json.dumps(info)) == metadata["runs"][path.stem],
                "different baseline playback",
            )
        results[role] = {
            "code": code,
            "trace": info["trace_sha256"],
            "samples": sha(json.dumps(rows).encode()),
            "final": rows[-1],
        }
    check(
        len({row["code"] for row in results.values()}) == 3,
        "expected three distinct implementations",
    )
    for key in ("B", "motion"):
        results[key]["first"] = different_tick(traces["A"], traces[key], ticks)
        results[key]["same_observations"] = (
            results["A"]["samples"] == results[key]["samples"]
        )
    check(
        results["B"]["first"]
        == metadata["sessions"][pair]["first_playback_difference"],
        "changed standalone result",
    )
    return {
        "ticks": ticks,
        "orders": len(records),
        "recording": sha(recording.read_bytes()),
        **results,
    }


def measure(root, engine_hash):
    local = root / "motion-replays" / "local-only"
    controls = read(root / "reference-check/report.json")
    check(
        controls["engine"] == engine_hash
        and manifest(local) == controls["trials"]["motion"]["package"],
        "unexpected motion build or engine",
    )
    check_models(root / "runtime", local)
    matches = {}
    for run, ticks in SCENARIOS.items():
        metadata = read(root / run / "report.json")
        check(
            metadata["engines"] == [engine_hash, engine_hash]
            and metadata["package"] == controls["standalone"],
            "wrong recordings",
        )
        for pair in ("AA", "BB"):
            matches[run + "-" + pair] = inspect(
                root, run, pair, ticks, controls, metadata
            )
    return {
        "engine": engine_hash,
        "inputs": controls["inputs"],
        "package": controls["trials"]["motion"]["package"],
        "runs": matches,
    }


def audit(root, engine_hash):
    result = measure(root, engine_hash)
    check(
        json.loads(json.dumps(result)) == read(root / "motion-replays/report.json"),
        "motion replay evidence changed",
    )
    return result


def run(root, engine, reference):
    out = root / "motion-replays"
    runtime = root / "runtime"
    local = out / "local-only"
    controls = read(root / "reference-check/report.json")
    origin, _, clips = reference_motion.inputs(reference)
    check(
        origin == controls["inputs"]
        and check_package(runtime) == controls["standalone"],
        "different installed data or standalone build",
    )
    engine_hash = sha(engine.read_bytes())
    check(engine_hash == controls["engine"], "wrong executable")
    out.mkdir()
    (out / "home").mkdir()
    shutil.copytree(runtime, local)
    reference_motion.install_control(local, origin, clips, True)
    check(
        manifest(local) == controls["trials"]["motion"]["package"],
        "motion data changed",
    )
    with tempfile.TemporaryDirectory(dir=out) as folder:
        vault = Path(folder)
        (vault / "maps").mkdir()
        (vault / "maps/SCMP_016").symlink_to(
            reference / "maps/SCMP_016", target_is_directory=True
        )
        for name, ticks in SCENARIOS.items():
            for pair in ("AA", "BB"):
                recording = root / name / f"{pair}-host.rtsreplay"
                commands(recording, ticks)
                with process(
                    engine,
                    local,
                    out / f"{name}-{pair}.log",
                    [f"--replay={recording}"],
                    vault=vault if name == "woodland" else None,
                    options=[
                        "--headless",
                        "--game-type",
                        "base",
                        "--ticks",
                        str(ticks),
                    ],
                ) as task:
                    check(task.wait(timeout=90) == 0, "motion replay failed")
    data = measure(root, engine_hash)
    (out / "report.json").write_text(json.dumps(data, indent=2, sort_keys=True) + "\n")
    for name, row in data["runs"].items():
        print(
            name,
            "standalone",
            row["B"]["first"],
            "local motion",
            row["motion"]["first"],
            "same gameplay",
            row["motion"]["same_observations"],
        )
    return int(
        any(
            row["motion"]["first"] or not row["motion"]["same_observations"]
            for row in data["runs"].values()
        )
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, required=True)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument("--run", type=Path, help="verify an existing test run")
    modes.add_argument(
        "--build-local", type=Path, help="create a private motion variant only"
    )
    parser.add_argument("--engine", type=Path)
    args = parser.parse_args()
    if args.build_local:
        local_build(args.reference.resolve(), args.build_local.resolve())
        raise SystemExit(0)
    if not args.engine:
        parser.error("--run requires --engine")
    raise SystemExit(
        run(args.run.resolve(), args.engine.resolve(), args.reference.resolve())
    )
