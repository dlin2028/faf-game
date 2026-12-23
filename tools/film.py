#!/usr/bin/env python3
"""Record the same scene with both games and compare the actual camera telemetry."""

import argparse
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import build
from evidence import check, sha
from package_check import check_package

TICKS = list(range(72, 180))
SCENE = build.ROOT / "tests/showcase.lua"
FRAMES = build.ROOT / "tests/frames.lua"
CAMERA = (128.0, 128.0, 43.0, 3.142, 1.04)


def capture(root, engine, package, reference):
    for label, game in [("reference", reference), ("candidate", package)]:
        folder = root / ("film-" + label)
        folder.mkdir()
        frames = folder / "frames"
        frames.mkdir()
        check(
            "]]" not in str(frames) and '"' not in str(frames),
            "unsupported capture path",
        )
        script = f"local folder=[[{frames}]]\n" + FRAMES.read_text()
        args = [
            engine,
            "--game-type",
            "base",
            "--game-dir",
            game,
            "--window-size",
            "1440x900",
            "--ui-scale",
            "1",
            "--screenshot",
            folder / "end.png",
            "--screenshot-tick",
            "204",
            "--log",
            folder / "film.log",
            "--record",
            folder / "scene.rtsreplay",
            "--map",
            "/maps/copper_basin/copper_basin_scenario.lua",
            "--no-ai",
            "--armies",
            "2",
            "--teams",
            "2",
            "--seed",
            "17",
            "--script",
            SCENE,
            "--camera",
            "128,128,43",
            "--player",
            "1",
            "--fog",
            "none",
        ]
        if label == "reference":
            args.extend(["--vault", package])
        with (folder / "console").open("wb") as log:
            subprocess.run(
                [*args, "--ui-lua", script],
                env={**os.environ, "RTS_NET_IROH": "0"},
                stdout=log,
                stderr=subprocess.STDOUT,
                timeout=120,
                check=True,
            )


def audit(folder):
    log = (folder / "film.log").read_text()
    rows = [s.split() for s in re.findall(r"lua: FILM (.+)", log)]
    check([int(row[0]) for row in rows] == TICKS, "capture skipped or repeated a tick")
    check(all(tuple(map(float, row[1:])) == CAMERA for row in rows), "camera changed")
    stats = re.findall(r"lua: SHOWCASE army=(\d+) hp=(\d+)", log)
    check(
        [a for a, h in stats] == ["1", "2"]
        and all(0 < int(h) < 12000 for a, h in stats),
        "no two-way damage",
    )
    frames = sorted((folder / "frames").glob("*/*.png"))
    check(
        [f.parent.name for f in frames] == [f"{i:04}" for i in TICKS],
        "incomplete recording",
    )
    hashes = {f.parent.name: sha(f.read_bytes()) for f in frames}
    check(len(set(hashes.values())) > 50, "insufficient motion")
    return frames, {
        "frames": hashes,
        "health_at_175": [int(h) for a, h in stats],
        "log": sha((folder / "film.log").read_bytes()),
    }


def encode(root):
    report = {
        "camera": CAMERA,
        "fps": 10,
        "first_tick": TICKS[0],
        "last_tick": TICKS[-1],
        "scene": sha(SCENE.read_bytes()),
        "capture_driver": sha(FRAMES.read_bytes()),
    }
    command = ["ffmpeg", "-v", "error", "-y"]
    for label in ["reference", "candidate"]:
        folder = root / ("film-" + label)
        frames, report[label] = audit(folder)
        shutil.copyfile(frames[100 - TICKS[0]], root / (label + ".png"))
        command.extend(
            [
                "-framerate",
                "10",
                "-pattern_type",
                "glob",
                "-i",
                folder / "frames/*/*.png",
            ]
        )
    path = root / "comparison.mp4"
    subprocess.run(
        [
            *command,
            "-filter_complex",
            "[0:v][1:v]hstack=inputs=2",
            "-c:v",
            "libx264",
            "-crf",
            "17",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            path,
        ],
        check=True,
    )
    info = json.loads(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_streams", "-of", "json", path]
        )
    )["streams"][0]
    check(
        (info["width"], info["height"], int(info["nb_frames"]))
        == (2880, 900, len(TICKS)),
        "wrong encoded dimensions or duration",
    )
    report["movie"] = sha(path.read_bytes())
    (root / "film.json").write_text(json.dumps(report, indent=2) + "\n")
    print(path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", required=True, type=Path)
    parser.add_argument("--engine", type=Path)
    parser.add_argument("--reference", type=Path)
    parser.add_argument("--encode-only", action="store_true")
    args = parser.parse_args()
    root = args.run.resolve()
    if not args.encode_only:
        if not args.engine or not args.reference:
            parser.error("capture requires --engine and --reference")
        check_package(root / "runtime")
        capture(root, args.engine.resolve(), root / "runtime", args.reference.resolve())
    encode(root)
