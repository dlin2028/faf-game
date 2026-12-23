"""Capture the entire Caldera playback and check it against the live simulation logs."""

import argparse
import json
import os
import re
import subprocess
from pathlib import Path

import arena
import build
from compare_rts_traces import ERROR
from evidence import check, sha
from package_check import manifest

SOURCE = build.ROOT / "tests/exhibition.lua"


def capture(root, engine):
    out = root / "exhibition"
    out.mkdir()
    (out / "home").mkdir()
    check(
        not any(token in str(out) for token in ['"', "]]", "\n", "\r"]),
        "invalid output path",
    )
    ui = f"local folder=[[{out}]]\n" + SOURCE.read_text()
    cmd = [
        engine,
        "--game-type",
        "base",
        "--game-dir",
        root / "nomads",
        "--replay",
        root / "arm-host/host.rtsreplay",
        "--no-record",
        "--window-size",
        "1440x900",
        "--ui-scale",
        "1",
        # A macOS drawable can block for a second on a visibility change.
        # Bound the ticks that can elapse while a frame is in flight.
        "--vsync",
        "off",
        "--speed",
        "2.25",
        "--fog",
        "none",
        "--camera",
        "2048,2048,5200",
        "--player",
        "1",
        "--log",
        out / "game.log",
        "--ui-lua",
        ui,
    ]
    env = {k: v for k, v in os.environ.items() if not k.startswith("RTS_")}
    env.update(HOME=str(out / "home"), RTS_NET_IROH="0")
    with (out / "console").open("wb") as log:
        subprocess.run(
            cmd,
            env=env,
            cwd=out,
            stdout=log,
            stderr=subprocess.STDOUT,
            check=True,
            timeout=420,
        )


def inspect(root):
    out = root / "exhibition"
    host = root / "arm-host"
    meta = json.loads((host / "report.json").read_text())
    check(meta["package"] == manifest(root / "nomads"), "changed Nomads package")
    match = arena.audit(host, True)
    check(
        all(json.loads(json.dumps(v)) == meta[k] for k, v in match.items()),
        "host evidence changed",
    )
    log = (out / "game.log").read_text()
    check(
        not ERROR.search(log)
        and re.findall(r"replay loaded commands=(\d+)", log) == ["2"],
        "playback diagnostics failed",
    )
    orders = r"command applied tick=\d+ line=([^\n]+)"
    reference = (host / "host.log").read_text()
    applied = re.findall(orders, log)
    check(
        len(applied) == 2 and applied == re.findall(orders, reference),
        "different orders",
    )
    samples, results = arena.evaluate(log, True)
    check(samples == arena.SAMPLE.findall(reference), "different windowed game")
    check(all(v == meta[k] for k, v in results.items()), "different final results")
    check(
        re.findall(r"lua: EXHIBITION result tick=(\d+) winner=(\d+)", log)
        == [(str(arena.TICKS), str(results["winner"]))],
        "missing UI result",
    )
    shots = re.findall(
        r"lua: EXHIBITION shot=(\d+) tick=(\d+) x=([\d.]+) z=([\d.]+) zoom=([\d.]+)",
        log,
    )
    frames = sorted((out / "frames").glob("*/*.png"))
    final = list((out / "result").glob("*.png"))
    check(len(final) == 1, "expected one result screen")
    count = str(len(frames) + 1)
    check(
        re.findall(r"lua: EXHIBITION saved=(\d+) requested=(\d+)", log)
        == [(count, count)]
        and final[0].read_bytes().startswith(b"\x89PNG\r\n\x1a\n"),
        "not all replay images finished writing",
    )
    check({int(s[0]) for s in shots} == set(range(17)) | {18}, "missing views")
    ticks = [int(s[1]) for s in shots]
    check(
        ticks == sorted(set(ticks)) == [int(p.parent.name) for p in frames],
        "incomplete captures",
    )
    check(
        ticks[0] < 500
        and 0 < arena.TICKS - ticks[-1] <= 18
        and max(b - a for a, b in zip(ticks, ticks[1:])) <= 35,
        "capture timeline has gaps",
    )
    check(
        max(float(s[4]) for s in shots) > 3000 and min(float(s[4]) for s in shots) < 50,
        "missing map or detail shots",
    )
    paths = frames + final
    checksums = {str(p.relative_to(out)): sha(p.read_bytes()) for p in paths}
    check(
        len(set(checksums.values())) > len(frames) * 0.92, "too many duplicate frames"
    )
    return frames + final * 48, {
        "game_tick_range": [1, arena.TICKS],
        "camera_tick_range": [ticks[0], ticks[-1]],
        "samples": len(samples),
        "winner": results["winner"],
        "health": results["health"],
        "camera_script": sha(SOURCE.read_bytes()),
        "applied": applied,
        "replay": sha((host / "host.rtsreplay").read_bytes()),
        "log": sha((out / "game.log").read_bytes()),
        "frames": checksums,
        "frame_count": len(frames),
        "result": str(final[0].relative_to(out)),
        "fps": 16,
        "scope": "Silent accelerated replay. Frame requests begin after the engine starts UI automation. Final result held for three seconds.",
    }


def encode(root):
    from lobby_film import encode_sequence

    sequence, details = inspect(root)
    out = root / "exhibition"
    details["movie"] = encode_sequence(sequence, out / "match.mp4", details["fps"])
    (out / "movie.json").write_text(json.dumps(details, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", type=Path, required=True)
    parser.add_argument(
        "--engine", type=Path, help="Capture the game in a new window before encoding"
    )
    args = parser.parse_args()
    root = args.run.resolve()
    if args.engine:
        capture(root, args.engine.resolve())
    encode(root)
