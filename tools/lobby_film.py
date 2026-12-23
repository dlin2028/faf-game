"""Encode an accelerated host view from the actual lobby and game window."""

import argparse
import json
import re
import subprocess
from pathlib import Path

from evidence import check, sha


def inspect(folder):
    data = json.loads((folder / "lobby.json").read_text())
    frames = sorted((folder / "host/battle").glob("*/*.png"))
    ticks = [int(path.parent.name) for path in frames]
    host = (folder / "host/game.log").read_text()
    check(
        ticks and ticks == list(map(int, re.findall(r"lua: FRAME (\d+)", host))),
        "missing host capture",
    )
    check(
        len(set(ticks)) == len(ticks)
        and ticks[0] < 160
        and 0 < data["live"]["host"]["end"] - ticks[-1] <= 12,
        "incomplete timeline",
    )
    check(all(0 < b - a <= 14 for a, b in zip(ticks, ticks[1:])), "capture gap")

    def image(key):
        path = folder / data["images"][key]
        check(
            sha(path.read_bytes()) == data["captures"][data["images"][key]],
            "changed still",
        )
        return path

    sequence = (
        [image("host/waiting")] * 8
        + [image("host/ready")] * 12
        + [image("host/base")] * 12
        + frames
        + [image("host/result")] * 18
    )
    return sequence, {
        "ticks": ticks,
        "frames": {
            str(f.relative_to(folder)): sha(f.read_bytes()) for f in set(sequence)
        },
        "movie_frames": len(sequence),
        "fps": 8,
        "scope": "Silent, automated host view. Lobby and result held as stills. Approximately one battle capture per simulated second.",
    }


def encode_sequence(sequence, path, fps):
    args = [
        "ffmpeg",
        "-loglevel",
        "error",
        "-n",
        "-f",
        "image2pipe",
        "-framerate",
        str(fps),
        "-vcodec",
        "png",
        "-i",
        "-",
        "-an",
        "-vf",
        "pad=ceil(iw/2)*2:ceil(ih/2)*2",
        "-c:v",
        "libx264",
        "-threads",
        "4",
        "-crf",
        "17",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path,
    ]
    with subprocess.Popen(args, stdin=subprocess.PIPE) as ff:
        for frame in sequence:
            ff.stdin.write(frame.read_bytes())
        ff.stdin.close()
        check(ff.wait() == 0, "encoder failed")
    frames = int(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-select_streams",
                "v:0",
                "-show_entries",
                "stream=nb_frames",
                "-of",
                "csv=p=0",
                path,
            ]
        )
    )
    check(frames == len(sequence), "incorrect encoded frame count")
    print(path, frames, "frames")
    return sha(path.read_bytes())


def encode(folder):
    sequence, details = inspect(folder)
    details["movie"] = encode_sequence(sequence, folder / "match.mp4", details["fps"])
    (folder / "movie.json").write_text(json.dumps(details, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    encode(parser.parse_args().folder.resolve())
