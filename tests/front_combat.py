"""Delay the Front advance so the flanking commanders can intercept engineers."""

import argparse
from collections import Counter
from contextlib import ExitStack
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from duel import Advance
from lockstep import ROOT, play, require
from review import review


def verify(run):
    report = json.loads((run / "report.json").read_text())
    require(report["map"] == "front" and report["bots"] == 14, "wrong formation")
    require(report["sources"] == report["commands"] == 2, "missing network move")
    require(report["ended"] and report["winner"] == 1, "expected UEF victory")
    # Count the first loss of a completed engineer before the commander's
    # blast. Track identities across frames, including the frame of removal.
    deaths = Counter()
    for i in range(2, 16):
        with (run / "offer" / f"army{i}" / "view.jsonl").open() as stream:
            next(stream)
            alive = set()
            for _ in range(report["decided"]):
                frame = json.loads(next(stream))
                current = {
                    unit[0] for unit in frame["own"]
                    if unit[1].endswith("0105") and unit[5] > 0 and unit[7] == 1
                }
                if alive - current:
                    deaths[frame["beat"]] += len(alive - current)
                alive = current
    require(sum(deaths.values()) >= 4, "insufficient combat on the flanks")
    require(max(deaths.values()) >= 2, "no simultaneous losses")
    print(f"PASS {report['pair']} pre-blast engineer losses by beat {dict(sorted(deaths.items()))}")


def run(pair, reference):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        orders = Advance(stack)
        orders.route = [(90, (60.5, 68.5))]
        folder = play(
            ROOT / ".runs/basin-peer", inits, "front",
            seed=127, bots=14, last=1750, pace=10, timeout=90,
            controls=orders, personality="rush", duel="d" in pair,
            negotiate=pair[0] != pair[1],
        )
    review(folder, reference)
    verify(folder)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    pairs = ("dd", "ii", "di", "id")
    parser.add_argument("--pair", choices=pairs)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    args = parser.parse_args()
    for pair in [args.pair] if args.pair else pairs:
        run(pair, args.reference)
