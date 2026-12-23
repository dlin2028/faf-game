"""Compare beats 0 to 80 with the full catalog against a candidate data root."""

import argparse
import contextlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys

from tools import play, skirmish


def capture(stack, root, engine, seat, init):
    folder = root / play.SIDES[seat]
    (folder / "moves").write_text("0.20 1\n0.45 2\n")
    command = [
        engine, "/init", init, "/notelemetry", "/prefs", folder / "player.prefs",
        "/log", folder / "sim.log", "--disk-trace", "files.tsv",
        "--live-match", play.ROOT / "spec/launch.lua", "--live-uid", str(101 + seat),
        "--live-bind", "127.0.0.1", "--live-signal-dir", root / "signal",
        "--live-connect-seconds", "10", "--pace", "15", "--stop-beat", "80",
        "--focus", str(seat), "--orders", "moves", "--order-log", "orders.csv",
        "--link-log", "links.csv", "--checksum-period", "1", "--digests", "digests.txt"
    ]
    with (folder / "stdout.txt").open("wb") as out:
        job = subprocess.Popen(command, cwd=folder, stdin=subprocess.DEVNULL,
                               stdout=out, stderr=subprocess.STDOUT)
    stack.callback(play.stop, job)
    return job


def read_opening(folder, exit_code):
    out = (folder / "stdout.txt").read_text()
    log = (folder / "sim.log").read_text()
    native = re.search(r"beats=81 last-beat=80 game-over=False desync-reports=(\d+) digests=81 ", out)
    catalog = re.search(r"content: (\d+) blueprints, (\d+) meshes, hash (\w+)", out)
    if (exit_code != 2 or not native or not catalog or "crash=False" not in out
            or "3 orders given, 3 shown, 0 due with no unit" not in out
            or re.search(r"(?im)^warning: Fault|^error:|stack traceback:", log)):
        raise ValueError(f"Incomplete opening in {folder}")
    rows = (folder / "digests.txt").read_text().splitlines()
    if len(rows) != 81 or any(not re.fullmatch(rf"{i} (?!0{{32}})[0-9a-f]{{32}}", line)
                              for i, line in enumerate(rows)):
        raise ValueError(f"Invalid digests in {folder}")
    return rows, dict(blueprints=int(catalog[1]), meshes=int(catalog[2]),
                      catalog=catalog[3], native_reports=int(native[1]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--install", type=Path, required=True)
    parser.add_argument("--engine", type=Path, default=play.ROOT.parent / "scfa-re/build/local-live/headless")
    parser.add_argument("--candidate", type=Path, default=play.ROOT / "bin/SupComDataPath.lua")
    args = parser.parse_args()
    run = play.new_run()
    for name in (*play.SIDES, "signal"):
        (run / name).mkdir()
    west = skirmish.profile(run / "west", args.install.resolve())
    maps = west.parent / "overlay/maps"
    shutil.copytree(play.ROOT / "maps", maps)
    script = maps / "switchyard/switchyard_script.lua"
    original = script.read_text()
    if original.count('"sy_runner"') != 1:
        raise ValueError("Review the test scenario unit selection")
    script.write_text(original.replace('"sy_runner"', '"uel0101"'))
    with contextlib.ExitStack() as stack:
        jobs = [capture(stack, run, args.engine.resolve(), i, init)
                for i, init in enumerate([west, args.candidate.resolve()])]
        exits = [job.wait(timeout=40) for job in jobs]
    a, installed = read_opening(run / "west", exits[0])
    b, candidate = read_opening(run / "east", exits[1])
    difference = next((i for i in range(81) if a[i] != b[i]), None)
    match = difference is None and installed["native_reports"] == candidate["native_reports"] == 0
    summary = dict(opening_only=True, matched=match, beats=81, first_difference=difference,
                   installed=installed, candidate=candidate, exits=exits)
    (run / "opening.json").write_text(json.dumps(summary, indent=2) + "\n")
    print(json.dumps(summary))
    return 0 if match else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, subprocess.TimeoutExpired) as error:
        print(f"Inconclusive opening: {error}", file=sys.stderr)
        sys.exit(2)
