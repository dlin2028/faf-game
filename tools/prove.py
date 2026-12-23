#!/usr/bin/env python3
"""Produce the local compatibility report with unmodified engine builds."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

import arena
import barrage
import build
import film
import motion_replays
import nomads_check
import nomads_platforms
import orbital_film
import standalone
import vehicle_views
from package_check import check_package, scan
from report import index

import nomads


def write(path, data):
    path.write_text(json.dumps(data, sort_keys=True, indent=2) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for opt in ("engine", "intel-engine", "linux-engine", "reference", "nomads", "out"):
        parser.add_argument("--" + opt, type=Path, required=True)
    parser.add_argument(
        "--fa-archive", type=Path, help="FAForever/fa 3841 zip for the v115 comparison"
    )
    parser.add_argument("--image", default="faf-game-check")
    parser.add_argument(
        "--regression", type=Path, help="trusted saved Copper Relay replay"
    )
    parser.add_argument(
        "--film",
        action="store_true",
        help="open two windows in sequence and encode the comparison with ffmpeg",
    )
    parser.add_argument("--jobs", type=int, default=4)
    args = parser.parse_args()
    out = args.out.resolve()
    engine = args.engine.resolve()
    ref = args.reference.resolve()
    for folder in (ref, build.ROOT, args.nomads.resolve()):
        if out.is_relative_to(folder):
            parser.error("choose a fresh output directory outside all input trees")
    for file in (engine, args.intel_engine, args.linux_engine, args.regression):
        if file and not file.is_file():
            parser.error(f"missing {file}")
    out.mkdir(parents=True, exist_ok=False)
    runtime = out / "runtime"
    write(out / "manifest.json", build.build(runtime))
    write(
        out / "package.json",
        {"files": check_package(runtime), "exact_match_scan": scan(runtime, ref)},
    )
    subprocess.run(
        [
            sys.executable,
            "-B",
            "-m",
            "unittest",
            "discover",
            "-s",
            build.ROOT / "tests",
        ],
        check=True,
    )
    results = {}

    def execute(name, tool=None, *options):
        print(f"Running {name}", flush=True)
        command = [
            sys.executable,
            "-B",
            build.ROOT / "tools" / ((tool or name) + ".py"),
            "--reference",
            ref,
            "--engine",
            engine,
            "--out",
            out / name,
            *options,
        ]
        with (out / (name + ".txt")).open("wb") as log:
            status = subprocess.run(
                command, check=False, stdout=log, stderr=subprocess.STDOUT
            ).returncode
        results[name] = status
        write(out / "exit-codes.json", results)
        if status != 0:
            print(f"{name} returned {status}, see {name}.txt", flush=True)

    for name in ("census", "commander", "ground", "combat", "salvage"):
        execute(name)
    execute("reference-check", "reference_motion")
    execute("unit-rules", "unit_rules")
    extra = ["--regression", args.regression.resolve()] if args.regression else []
    execute("mac", "verify", *extra)
    for name in ("production", "crossing", "duel", "reactor", "skirmish"):
        execute(name)
    execute("woodland", "skirmish", "--woodland")
    if all(
        (out / name / "report.json").is_file()
        for name in ("reference-check", "skirmish", "woodland")
    ):
        results["motion-replays"] = motion_replays.run(out, engine, ref)
        write(out / "exit-codes.json", results)
    for name, opts in [
        ("maps-ai", ["--seed", "17"]),
        ("maps-ai-47", ["--seed", "47"]),
        ("maps-empty", ["--no-ai"]),
        ("maps-human", ["--human"]),
    ]:
        execute(
            name,
            "check_maps",
            "--jobs",
            str(args.jobs),
            "--ticks",
            "1200" if name.startswith("maps-ai") else "6000",
            *opts,
        )
    execute("observer", "planning", "--run", out)
    for profile, opts in [("cross", []), ("cross-production", ["--production"])]:
        execute(
            profile,
            "crossplay",
            "--linux-engine",
            args.linux_engine.resolve(),
            "--image",
            args.image,
            *opts,
        )
    standalone.run(out, args)
    variant = out / "nomads"
    nomads.assemble(args.nomads.resolve(), variant)
    standalone.run(out, args, private=True)
    engines = [engine, args.intel_engine.resolve()]
    arena.run(out / "arm-host", engines, variant, 17, True)
    arena.run(out / "intel-host", engines[::-1], variant, 17, True)
    barrage.run(out / "salvo-arm", engines, variant)
    barrage.run(out / "salvo-intel", engines[::-1], variant)
    if args.fa_archive:
        results["nomads-check"] = nomads_check.run(
            engine,
            ref,
            args.nomads.resolve(),
            args.fa_archive.resolve(),
            variant,
            out / "nomads-check",
        )
        results["nomads-platforms"] = nomads_platforms.run(out, args)
        write(out / "exit-codes.json", results)
    if args.film:
        film.capture(out, engine, runtime, ref)
        film.encode(out)
        vehicle_views.capture(out, engine, ref)
        if args.fa_archive:
            orbital_film.capture(
                out, engine, ref, args.nomads.resolve(), args.fa_archive.resolve()
            )
            orbital_film.encode(out)
    failed = [
        name
        for name, code in results.items()
        if code not in (0, 1) or not (out / name / "report.json").is_file()
    ]
    if failed:
        print("Missing evidence in " + ", ".join(failed), file=sys.stderr)
        return 2
    status = index(out)
    return int(bool(status or any(results.values())))


if __name__ == "__main__":
    raise SystemExit(main())
