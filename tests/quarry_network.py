"""Play a full Quarry match with two mining pilots and fourteen native bots."""

import argparse
import json
from pathlib import Path
import subprocess
import sys

from quarry import ROOT, require, scores
from tools.bot_game import results
from tools.review import review


CASES = {
    "rush": (91, 809, (15, 16)),
    "easy": (841, 898, (11, 16)),
}


def check(run, reference, personality="rush"):
    seed, tick, score = CASES[personality]
    report = json.loads((run / "report.json").read_bytes())
    require(report["ended"] and report["map"] == "quarry" and report["bots"] == 14,
            "missing Quarry result")
    require(report["seeds"] == [seed, seed] and report["personality"] == personality, "wrong AI match")
    require(report["sources"] == 2 and report["commands"] == 8, "wrong network input")
    require(report["winner"] == 2 and report["decided"] == tick, "unexpected winner or timing")
    review(run, reference)
    expected = [(i + 1, "defeat" if i % 2 == 0 else "victory", tick) for i in range(16)]
    points = scores(run / "offer/sim.log")
    require(points[-1] == (*score, tick), "wrong final score")
    for role in ("offer", "answer"):
        peer = run / role
        for folder in [peer] + [peer / f"army{i}" for i in range(16)]:
            require(scores(folder / "sim.log") == points, "score changes differ")
            require(results(folder / "sim.log") == expected, "wrong individual outcomes")
    # Recount from the private army views. Lua sees the completed buildings
    # on the next update after they first appear at full health in the views.
    totals = [0, 0]
    for i in range(16):
        with (run / "offer" / f"army{i}" / "view.jsonl").open() as f:
            next(f)
            for _ in range(report["decided"]):
                frame = json.loads(next(f))
        count = sum(u[1].endswith("1103") and u[5] == 600 and u[7] == 1 for u in frame["own"])
        require(count >= 1 and (i >= 2 or count == 4), "missing active extractors")
        totals[i % 2] += count
    require(tuple(totals) == points[-1][:2], "observed production disagrees with score")
    print(f"PASS {report['pair']} 8v8 economic victory, {totals}, {report['ticks']} ticks")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=["rr", "ii", "ri", "ir"])
    parser.add_argument("--allies", choices=CASES, default="rush")
    args = parser.parse_args()
    for pair in [args.pair] if args.pair else ["ii", "rr", "ri", "ir"]:
        proc = subprocess.run(
            [sys.executable, ROOT / "tools/play.py", "--pair", pair, "--seed", str(CASES[args.allies][0]),
             "--allies", args.allies,
             "--reference", args.reference, "--quarry", "--bot", "both", "--pace", "12",
             "--last", "1400", "--no-open"],
            stdout=subprocess.PIPE, check=True, text=True, timeout=90,
        )
        run = Path(proc.stdout.splitlines()[0])
        print(run, flush=True)
        check(run, args.reference, args.allies)
