#!/usr/bin/env python3
"""Capture one engagement in the verified 8v8 Arm host replay."""

import argparse
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import arena
import build
from compare_rts_traces import ERROR, read_log
from evidence import check, sha
from package_check import manifest

SOURCE = build.ROOT / "tests/front_frames.lua"
FIRST, LAST = 1550, 1739
CAMERA = (2275.0, 256.0, 23.0, 3.142)


def capture(run, engine, speed):
    out = run / "contact"
    out.mkdir()
    frames = out / "frames"
    frames.mkdir()
    (out / "home").mkdir()
    check(
        "]]" not in str(frames) and '"' not in str(frames), "unsupported capture path"
    )
    driver = f"local folder=[[{frames}]]\n" + SOURCE.read_text()
    args = [
        engine,
        "--game-type",
        "base",
        "--game-dir",
        run / "nomads",
        "--window-size",
        "1440x900",
        "--ui-scale",
        "1",
        "--screenshot",
        out / "last.png",
        "--screenshot-tick",
        "1770",
        "--log",
        out / "film.log",
        "--no-record",
        "--replay",
        run / "arm-host/host.rtsreplay",
        "--speed",
        str(speed),
        "--player",
        "1",
        "--fog",
        "none",
        "--camera",
        "2275,256,23",
        "--ui-lua",
        driver,
    ]
    with (out / "console").open("wb") as log:
        subprocess.run(
            args,
            env=dict(
                os.environ,
                RTS_NET_IROH="0",
                HOME=str(out / "home"),
                RTS_TRACE_TICKS="1-1770",
            ),
            stdout=log,
            stderr=subprocess.STDOUT,
            timeout=300,
            check=True,
        )


def inspect(run):
    out = run / "contact"
    host = run / "arm-host"
    meta = json.loads((host / "report.json").read_text())
    check(meta["package"] == manifest(run / "nomads"), "changed development package")
    observed = arena.audit(host, True)
    check(
        all(json.loads(json.dumps(v)) == meta[k] for k, v in observed.items()),
        "changed host match",
    )
    text = (out / "film.log").read_text()
    check(
        not ERROR.search(text)
        and re.findall(r"replay loaded commands=(\d+)", text) == ["2"],
        "invalid windowed playback",
    )
    reference = (host / "host.log").read_text()
    orders = r"command applied tick=\d+ line=([^\n]+)"
    applied = re.findall(orders, text)
    check(
        len(applied) == 2 and applied == re.findall(orders, reference),
        "replay orders differ",
    )
    rows = arena.SAMPLE.findall(text)
    check(
        len(rows) == 17 and rows == arena.SAMPLE.findall(reference)[:17],
        "match samples differ",
    )
    full = read_log(host / "host.log", arena.TICKS)
    replay = read_log(host / "replay-host.log", arena.TICKS)
    check(
        full.ticks == replay.ticks and len(replay.ticks) == arena.TICKS,
        "replay has a desync",
    )
    frames = sorted((out / "frames").glob("*/*.png"))
    samples = [row.split() for row in re.findall(r"lua: CLASH (.+)", text)]
    ticks = [int(row[0]) for row in samples]
    check(
        ticks == sorted(set(ticks)) == [int(p.parent.name) for p in frames],
        "bad frame order",
    )
    check(
        len(ticks) >= 180
        and FIRST <= ticks[0] <= FIRST + 1
        and LAST - 1 <= ticks[-1] <= LAST
        and 1600 in ticks,
        "incomplete footage",
    )
    # The stock renderer computes pitch from the zoom fraction. Different
    # window sizes round it to either 0.880 or 0.881 at zoom 23.
    camera = tuple(map(float, samples[0][1:]))
    check(
        camera[:-1] == CAMERA
        and camera[-1] in (0.880, 0.881)
        and all(tuple(map(float, row[1:])) == camera for row in samples),
        "camera changed",
    )
    hashes = {p.parent.name: sha(p.read_bytes()) for p in frames}
    check(len(set(hashes.values())) > 150, "too few distinct frames")
    return frames, {
        "replay": sha((host / "host.rtsreplay").read_bytes()),
        "source": sha(SOURCE.read_bytes()),
        "frames": hashes,
        "camera": camera,
        "fps": 10,
        "missing_ticks": sorted(set(range(FIRST, LAST + 1)) - set(ticks)),
        "host_and_playback_ticks": len(full.ticks),
        "windowed_snapshots": len(rows),
        "windowed_orders": applied,
        "log": sha((out / "film.log").read_bytes()),
    }


def encode(run):
    frames, meta = inspect(run)
    by_tick = {int(f.parent.name): f for f in frames}
    path = run / "caldera.mp4"
    with subprocess.Popen(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "image2pipe",
            "-framerate",
            "10",
            "-i",
            "pipe:0",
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
        stdin=subprocess.PIPE,
    ) as p:
        current = frames[0]
        for t in range(FIRST, LAST + 1):
            current = by_tick.get(t, current)
            p.stdin.write(current.read_bytes())
        p.stdin.close()
        check(p.wait(timeout=90) == 0, "encoding failed")
    info = json.loads(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_streams", "-of", "json", path]
        )
    )["streams"][0]
    check(
        (info["width"], info["height"], int(info["nb_frames"]))
        == (1440, 900, LAST - FIRST + 1),
        "invalid movie",
    )
    meta["movie"] = sha(path.read_bytes())
    shutil.copyfile(by_tick[1600], run / "caldera.png")
    (run / "contact.json").write_text(json.dumps(meta, sort_keys=True, indent=2) + "\n")
    print(path, "held ticks", meta["missing_ticks"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", type=Path, required=True)
    parser.add_argument("--engine", type=Path)
    parser.add_argument("--speed", type=int, choices=[1, 2], default=1)
    args = parser.parse_args()
    root = args.run.resolve()
    if args.engine:
        capture(root, args.engine.resolve(), args.speed)
    encode(root)
