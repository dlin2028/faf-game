#!/usr/bin/env python3
"""Measure local map startup coverage. Any discrepancy makes the command fail."""

import argparse
import concurrent.futures
import json
import re
import tempfile
from pathlib import Path
from types import SimpleNamespace

import build
from compare_rts_traces import read_log, validate
from evidence import check, different_tick, sha
from verify import process

AI_TICKS = 1200
AI_SEEDS = (17, 47)

# Extra 10-minute idle runs cover occupied and abandoned sites, including
# charging artillery, defensive emplacements and an energy shortage.
EXTENDED = {
    "player": (
        "--human",
        ("SCMP_001", "SCMP_003", "SCMP_012", "SCMP_016", "SCMP_020", "SCMP_038"),
    ),
    "terrain": ("--no-ai", ("SCMP_001", "SCMP_023", "SCMP_025", "SCMP_038")),
}


def probe(args, vault, folder):
    name = folder.name
    scenario = f"/maps/{name}/{name}_scenario.lua".lower()
    options = [
        "--headless",
        "--game-type",
        "base",
        "--map",
        scenario,
        "--armies",
        "2",
        "--teams",
        "2",
        "--seed",
        str(args.seed),
        "--ticks",
        str(args.ticks),
    ]
    if args.no_ai:
        options.append("--no-ai")
    elif args.human:
        options[options.index("--armies") + 1] = "1"
        options.extend(["--player", "1"])
    logs = []
    row = {"map": name, "issues": []}
    for who, root in [("A", args.reference), ("B", args.out / "package")]:
        path = args.out / f"{name}-{who}.log"
        with process(
            args.engine,
            root,
            path,
            [],
            vault=vault if who == "B" else None,
            options=options,
        ) as proc:
            code = proc.wait(timeout=90)
        text = path.read_text() if path.exists() else ""
        if match := re.search(r"map props created spawned=(\d+) skipped=(\d+)", text):
            row[who + "_placed"], row[who + "_skipped"] = map(int, match.groups())
            if row[who + "_skipped"]:
                row["issues"].append(f"{who} missing prop definitions")
        unsupported = set(re.findall(r"lua: Unimplemented scenario unit (\S+)", text))
        if unsupported:
            row["issues"].append(
                f"{who} missing scenario units " + ", ".join(sorted(unsupported))
            )
        if code or not text:
            row["issues"].append(f"{who} process failed ({code})")
            continue
        try:
            run = read_log(path, args.ticks)
            validate(path, run, SimpleNamespace(ticks=args.ticks, mode="scenario"))
            logs.append(run.ticks)
        except ValueError as err:
            row["issues"].append(f"{who} {err}")
    if row.get("A_placed") != row.get("B_placed"):
        row["issues"].append("different prop counts")
    if len(logs) == 2:
        tick = different_tick(*logs, args.ticks)
        row["first_difference"] = tick
        if tick is not None:
            row["issues"].append(f"trace mismatch at tick {tick}")
        else:
            row["trace_sha256"] = sha("".join(logs[0]).encode())
    return row


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("engine", "reference", "out"):
        parser.add_argument("--" + arg, required=True, type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--no-ai", action="store_true", help="isolate map setup without initial armies"
    )
    mode.add_argument(
        "--human", action="store_true", help="one human starting army, no opponent"
    )
    parser.add_argument("--ticks", type=int, default=1)
    parser.add_argument("--jobs", type=int, default=2)
    parser.add_argument("--seed", type=int, default=17)
    parser.add_argument(
        "--map",
        dest="selected",
        action="append",
        type=str.upper,
        help="limit to one external map directory, e.g. SCMP_003. Repeat to test several",
    )
    args = parser.parse_args()
    check(1 <= args.ticks <= 6000, "expected 1 to 6000 ticks")
    args.engine, args.reference, args.out = (
        args.engine.resolve(),
        args.reference.resolve(),
        args.out.resolve(),
    )
    args.out.mkdir(parents=True, exist_ok=False)
    (args.out / "home").mkdir()
    files = build.build(args.out / "package")
    maps = sorted(
        p
        for p in (args.reference / "maps").iterdir()
        if p.is_dir() and re.fullmatch("SCMP_[0-9]+", p.name, re.IGNORECASE)
    )
    check(maps, "no retail maps in reference")
    if args.selected:
        requested = set(args.selected)
        maps = [m for m in maps if m.name.upper() in requested]
        missing = requested - {m.name.upper() for m in maps}
        check(not missing, f"missing maps {sorted(missing)}")
    with tempfile.TemporaryDirectory() as tmp:
        vault = Path(tmp).resolve()
        (vault / "maps").mkdir()
        for folder in maps:
            (vault / "maps" / folder.name).symlink_to(folder, target_is_directory=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
            rows = list(pool.map(lambda m: probe(args, vault, m), maps))
    matches = sum(not row["issues"] for row in rows)
    report = {
        "seed": args.seed,
        "ticks": args.ticks,
        "initial_armies": not args.no_ai,
        "human": args.human,
        "maps": rows,
        "matches": matches,
        "engine": sha(args.engine.read_bytes()),
        "package": files,
    }
    (args.out / "report.json").write_text(
        json.dumps(report, indent=2, sort_keys=True) + "\n"
    )
    print(f"{matches}/{len(rows)} map starts agree, see {args.out / 'report.json'}")
    return int(matches != len(rows))


if __name__ == "__main__":
    raise SystemExit(main())
