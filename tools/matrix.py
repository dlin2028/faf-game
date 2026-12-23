"""Run the live Switchyard regression matrix, including a native desync control."""

import argparse
import json
import ntpath
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

if __package__:
    from .installed import prepare_installed
else:
    from installed import prepare_installed


ROOT = Path(__file__).resolve().parents[1]
SIDES = ("west", "east")
CASES = (
    ("bots", "standalone", "standalone"),
    ("bots", "installed", "standalone"),
    ("bots", "standalone", "installed"),
    ("stock", "installed", "standalone"),
    ("stock", "standalone", "installed"),
    ("control", "changed", "standalone"),
)


def canonical(path):
    return ntpath.normpath(str(path)).replace("\\", "/").casefold()


def dependencies(trace, profile, init, install):
    """Require successful native maps, not file probes or archive listings."""
    text = trace.read_text(encoding="utf-8")
    mapped, accessed = set(), set()
    for line in text.splitlines():
        action, _, path = line.partition(" ")
        if action == "map":
            mapped.add(canonical(path))
        elif action in ("open", "read"):
            accessed.add(canonical(path))
    if profile == "standalone":
        if ".scd" in text.casefold():
            raise ValueError(f"standalone accessed an archive in {trace}")
        root = init.parent.parent
        required = [init, root / "lua/SimInit.lua", root / "lua/RuleInit.lua"]
    else:
        data = install / "gamedata"
        root = init.parent / "overlay"
        required = [init, root / "lua/RuleInit.lua",
                    data / "mohodata.scd/lua/SimInit.lua",
                    data / "schook.scd/schook/lua/SimInit.lua"]
    missing = set(map(canonical, required)) - mapped
    if missing:
        raise ValueError(f"{trace} missing maps {sorted(missing)}")
    assets = {canonical(root / "lua/runner.scm"), canonical(root / "maps/switchyard/switchyard.scmap")}
    if assets - accessed:
        raise ValueError(f"{trace} missing asset reads {sorted(assets - accessed)}")
    archives = {part for path in mapped | accessed for part in path.split("/") if part.endswith(".scd")}
    return dict(archives=sorted(archives), maps=sorted(map(canonical, required)), assets=sorted(assets))


def change_speed(init):
    rules = init.parent / "overlay/lua/RuleInit.lua"
    original = rules.read_bytes()
    if original.count(b"MaxSpeed = 7,") != 1:
        raise ValueError("expected one runner speed of 7 in the private profile")
    rules.write_bytes(original.replace(b"MaxSpeed = 7,", b"MaxSpeed = 8,"))


def divergence(run):
    reports = {}
    streams = []
    for side in SIDES:
        text = (run / side / "stdout.txt").read_text()
        counts = re.findall(r"\bgame-over=True desync-reports=(\d+)\b", text)
        if len(counts) != 1 or int(counts[0]) <= 0:
            raise ValueError(f"{side} lacks native desync reports at game over")
        reports[side] = int(counts[0])
        streams.append((run / side / "digests.txt").read_text().splitlines())
    for beat, pair in enumerate(zip(*streams)):
        if not all(re.fullmatch(rf"{beat} (?!0{{32}})[0-9a-f]{{32}}", line) for line in pair):
            raise ValueError(f"invalid control digest at beat {beat}")
        if pair[0] != pair[1]:
            return dict(first_difference=beat, desync_reports=reports)
    raise ValueError("no differing live digests")


def check_run(run, row, code, profiles, install):
    result = row["result"]
    control = row["mode"] == "control"
    if control:
        rejected = re.search(r"desync-reports=[1-9]|native checksum mismatch|digest mismatch at beat",
                             result["error"] or "")
        if code != 1 or result["ok"] is not False or not rejected:
            raise ValueError("play.py did not reject the changed runner speed")
        row["divergence"] = divergence(run)
    elif code or result["ok"] is not True or result["error"] is not None:
        raise ValueError(result.get("error") or f"play.py exited {code}")
    elif result["digests"] != result["tick"] + 2:
        raise ValueError("incomplete gameplay digests")

    row["dependencies"] = {}
    for seat, side in enumerate(SIDES):
        profile = row[side]
        peer = result["peers"][side]
        if not control and (peer["source"] != seat or peer["moves"] != peer["orders"]
                            or min(peer["orders"], peer["sent"], peer["received"]) <= 0):
            raise ValueError(f"inactive {side} source or link")
        live = run / side
        replay = run / peer["replay"]
        if replay.parent != live or not (live / "match.scfareplay").stat().st_size:
            raise ValueError(f"missing {side} recording or playback")
        for directory in (live, replay):
            evidence = dependencies(directory / "files.tsv", profile, profiles[profile], install)
            row["dependencies"][str(directory.relative_to(run))] = evidence


def launch(row, args, profiles):
    engine = args.stock_engine if row["mode"] == "stock" else args.engine
    scheduled_orders = row["mode"] in ("stock", "control")
    row["engine"] = str(engine)
    command = [sys.executable, ROOT / "tools/play.py", "--mode", "bots",
               "--west", profiles[row["west"]], "--east", profiles[row["east"]],
               "--pace", str(args.pace), "--engine", engine]
    if scheduled_orders:
        command.append("--stock")
    proc = subprocess.run(command, cwd=ROOT, stdout=subprocess.PIPE, text=True)
    first, _, payload = proc.stdout.partition("\n")
    run = Path(first.removeprefix("Run "))
    if not first.startswith("Run ") or not run.is_absolute():
        raise ValueError("play.py did not supply a capture directory")
    row.update(run=str(run), exit=proc.returncode, result=json.loads(payload))
    check_run(run, row, proc.returncode, profiles, args.install)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--install", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--engine", type=Path, default=ROOT / ".local/yard-headless")
    parser.add_argument("--stock-engine", type=Path, default=ROOT.parent / "scfa-re/build/local-live/headless")
    parser.add_argument("--pace", type=int, default=6, help="milliseconds per tick")
    parser.add_argument("--out", type=Path, help="new private directory for profiles and matrix.json")
    args = parser.parse_args(argv)
    args.install = Path(os.path.abspath(args.install))
    args.engine = args.engine.resolve()
    args.stock_engine = args.stock_engine.resolve()
    try:
        if args.out:
            out = args.out.resolve()
            out.mkdir(mode=0o700, parents=True)
        else:
            (ROOT / ".local").mkdir(exist_ok=True)
            out = Path(tempfile.mkdtemp(prefix="matrix-", dir=ROOT / ".local"))
        profiles = {"standalone": ROOT / "bin/SupComDataPath.lua"}
        for name in ("installed", "changed"):
            profiles[name] = prepare_installed(ROOT, args.install, out / name)
        change_speed(profiles["changed"])
    except (OSError, ValueError) as exc:
        parser.error(str(exc))

    rows = []
    target = out / "matrix.json"
    print("Report", target)
    print("Mode     West        East        Result  Details", flush=True)
    for mode, west, east in CASES:
        row = dict(mode=mode, west=west, east=east, ok=False)
        rows.append(row)
        try:
            launch(row, args, profiles)
            result = row["result"]
            if mode == "control":
                detail = f"rejected at beat {row['divergence']['first_difference']}"
            else:
                orders = [result["peers"][s]["orders"] for s in SIDES]
                detail = (f"tick {result['tick']} score {result['score']} winner {result['winner']} "
                          f"orders {orders} digests {result['digests']}")
            row["ok"] = True
        except (OSError, ValueError, KeyError, TypeError) as exc:
            row["error"] = detail = str(exc)
        status = "PASS" if row["ok"] else "FAIL"
        print(f"{mode:8} {west:11} {east:11} {status:7} {detail[:180]}", flush=True)
        passed = len(rows) == len(CASES) and all(item["ok"] for item in rows)
        target.write_text(json.dumps(dict(ok=passed, rows=rows), indent=2) + "\n")
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
