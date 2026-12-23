"""Render the paid heavy launch on both builds and verify the two camera tracks."""

import argparse
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

import build
import nomads_check
from compare_rts_traces import read_log
from evidence import CODE, check, sha

DRIVER = build.ROOT / "tests/nomads_camera.lua"
TICKS = range(5890, 6020)
CAMERA = (150, 10, 120, 26, 1.35, 0.55)


def capture(root, engine, reference, source, archive):
    tests = root / "nomads-check"
    nomads_check.nomads.verify_source(source)
    nomads_check.audit(tests, "orbital")
    out = root / "orbital"
    out.mkdir()
    with tempfile.TemporaryDirectory() as tmp:
        init = nomads_check.setup(Path(tmp).resolve(), archive, reference, source)
        for side, game in [("A", reference), ("B", root / "nomads")]:
            folder = out / side
            frames = folder / "frames"
            frames.mkdir(parents=True)
            check(
                not any(c in str(frames) for c in ("]]", '"', "\n", "\r")),
                "invalid capture path",
            )
            options = (
                ["--init", init, "--vault", tests / "vault"]
                if side == "A"
                else ["--game-type", "base"]
            )
            command = [
                engine,
                "--game-dir",
                game,
                *options,
                "--map",
                "/maps/copper_basin/copper_basin_scenario.lua",
                "--armies",
                "2",
                "--teams",
                "2",
                "--no-ai",
                "--seed",
                "17",
                "--fog",
                "none",
                "--player",
                "1",
                "--window-size",
                "1200x800",
                "--ui-scale",
                "1",
                "--camera",
                "150,120,26",
                "--speed",
                "32",
                "--no-record",
                "--script",
                tests / "orbital.lua",
                "--log",
                folder / "game.log",
                "--screenshot",
                folder / "end.png",
                "--screenshot-tick",
                "6040",
                "--ui-lua",
                f"local folder=[[{frames}]]\n" + DRIVER.read_text(),
            ]
            with (folder / "console").open("wb") as console:
                subprocess.run(
                    command,
                    env={**os.environ, "HOME": str(folder), "RTS_NET_IROH": "0"},
                    stdout=console,
                    stderr=subprocess.STDOUT,
                    check=True,
                    timeout=210,
                )


def audit(root):
    tests = root / "nomads-check"
    trial = nomads_check.audit(tests, "orbital")
    check(
        trial["trace"] is None and trial["observation"] is None,
        "orbital simulation diverged",
    )
    evidence = {
        "driver": sha(DRIVER.read_bytes()),
        "scenario": trial["script"],
        "camera": list(CAMERA),
        "first_tick": TICKS.start,
        "last_tick": TICKS.stop - 1,
        "fps": 10,
    }
    for side in "AB":
        folder = root / "orbital" / side
        log = (folder / "game.log").read_text()
        check(
            CODE.findall(log) == [(trial[side]["build"], trial[side]["code"])],
            "wrong rendered build",
        )
        check(not re.search(r"\bERROR\b|thread error|panicked", log), "rendering error")
        telemetry = [s.split() for s in re.findall(r"lua: SALVO (.+)", log)]
        check(
            [int(row[0]) for row in telemetry] == list(TICKS),
            "skipped or repeated camera tick",
        )
        check(
            all(tuple(map(float, row[1:])) == CAMERA for row in telemetry),
            "camera drift",
        )
        headless = (tests / f"orbital-{side}1.log").read_text()
        samples = re.findall(r"lua: SHOT (.+)", log)
        check(
            len(samples) >= 6040
            and samples == re.findall(r"lua: SHOT (.+)", headless)[: len(samples)],
            "rendered economy or damage differs from the verified trial",
        )
        paths = sorted((folder / "frames").glob("*/*.png"))
        check(
            [p.parent.name for p in paths] == [str(t) for t in TICKS],
            "missing or extra screenshot",
        )
        frames = {p.parent.name: sha(p.read_bytes()) for p in paths}
        check(len(set(frames.values())) > 60, "frozen camera footage")
        evidence[side] = {
            "frames": frames,
            "log": sha(log.encode()),
            "rows": len(samples),
            "code": trial[side]["code"],
        }
    return evidence


def viewer(root):
    """Link each verified tick to its two individual source frames."""
    out = root / "orbital"
    log = root / "nomads-check/orbital-A1.log"
    rows = nomads_check.fire_samples(log.read_text(), "orbital")
    ticks = read_log(log, nomads_check.duration("orbital")).ticks
    samples = []
    for tick in TICKS:
        _, _, energy, _, progress, ammo, hp = rows[tick - 1]
        record = {
            "tick": tick,
            "health": int(hp),
            "ammo": int(ammo),
            "energy": float(energy),
            "progress": float(progress),
            "checksum": ticks[tick - 1],
        }
        for key, side in (("left", "A"), ("right", "B")):
            (frame,) = (out / side / "frames" / str(tick)).glob("*.png")
            check(
                re.fullmatch(r"[A-Za-z0-9_.-]+", frame.name),
                "unexpected screenshot filename",
            )
            record[key] = frame.relative_to(out).as_posix()
        samples.append(record)
    template = Path(__file__).with_name("orbital.html").read_text()
    return template.replace("__SAMPLES__", json.dumps(samples))


def encode(root):
    out = root / "orbital"
    report = audit(root)
    args = ["ffmpeg", "-v", "error", "-y"]
    for side in "AB":
        frames = out / side / "frames"
        shutil.copyfile(next((frames / "5979").glob("*.png")), out / f"{side}.png")
        args.extend(
            ["-framerate", "10", "-pattern_type", "glob", "-i", frames / "*/*.png"]
        )
    movie = out / "salvo.mp4"
    subprocess.run(
        [
            *args,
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
            movie,
        ],
        check=True,
    )
    info = json.loads(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_streams", "-of", "json", movie]
        )
    )["streams"][0]
    check(
        (info["width"], info["height"], int(info["nb_frames"]), info["avg_frame_rate"])
        == (2400, 800, len(TICKS), "10/1"),
        "unexpected dimensions or duration",
    )
    report["movie"] = sha(movie.read_bytes())
    (out / "index.html").write_text(viewer(root))
    (out / "report.json").write_text(
        json.dumps(report, sort_keys=True, indent=2) + "\n"
    )
    print(movie, len(TICKS), "frame pairs")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", type=Path, required=True)
    for arg in ("engine", "reference", "source", "archive"):
        parser.add_argument("--" + arg, type=Path)
    parser.add_argument("--encode-only", action="store_true")
    args = parser.parse_args()
    root = args.run.resolve()
    if not args.encode_only:
        inputs = (args.engine, args.reference, args.source, args.archive)
        if not all(inputs):
            parser.error("capture needs --engine, --reference, --source and --archive")
        capture(root, *(p.resolve() for p in inputs))
    encode(root)
