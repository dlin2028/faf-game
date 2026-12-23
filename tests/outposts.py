"""Attack during the first contested tower builds on March Front."""

import argparse
from collections import Counter
from contextlib import ExitStack
import csv
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from duel import Advance
from lockstep import ROOT, play, require
from review import review


def verify(run, interrupted):
    report = json.loads((run / "report.json").read_text())
    require(report["map"] == "marchfront" and report["bots"] == 14, "wrong scenario")
    require(report["ended"] and report["winner"] == 2, "expected Aeon victory")
    require(report["commands"] == report["sources"] == 2, "lost a move")
    require(report["decided"] > 2000, "ended before the outposts were contested")
    sites = {}
    hits = Counter()
    for army in range(1, 17):
        with (run / "offer" / f"army{army-1}" / "view.jsonl").open() as stream:
            next(stream)
            previous = None
            for beat in range(report["decided"]):
                frame = json.loads(next(stream))
                if army > 2:
                    require(not frame["cmds"], "external order on a native AI army")
                for _, bp, x, _, z, hp, _, fraction, *_ in frame["own"]:
                    if bp.endswith("0001") and army <= 2:
                        # A Sentry deals 50. The commander regenerates one
                        # point and may take a simultaneous 100-point hit.
                        if previous and previous - hp in (49, 149):
                            hits[army] += 1
                        previous = hp
                    if bp.endswith(("2101", "0101", "0102")):
                        key = (army, bp, x, z)
                        sites[key] = max(fraction, sites.get(key, 0))

    if interrupted:
        for key in ((7, "ueb2101", 81.5, 63.5), (3, "ueb2101", 73.5, 55.5),
                    (12, "uab2101", 46.5, 63.5)):
            require(0 < sites.get(key, 0) < 1, f"expected unfinished site {key}")
        # The second player's order can shift the tie-breaking draw.
        # Require the concrete product on schedules with a reference trace.
        beats = []
        for peer in ("offer", "answer"):
            with (run / peer / "orders").open() as orders:
                beats.append(int(next(csv.DictReader(orders))["issue_beat"]))
        expected = {(991, 991): "uab0101", (992, 991): "uab0101", (991, 993): "uab0102"}
        factories = [bp for (a, bp, x, z), built in sites.items()
                     if a == 12 and bp in ("uab0101", "uab0102") and (x, z) == (96.5, 78.5) and built > 0]
        require(len(factories) == 1, f"missing or duplicated forward factory {factories}")
        if tuple(beats) in expected:
            require(factories[0] == expected[tuple(beats)], f"wrong choice for moves at {beats}")
        print(f"PASS three interrupted outposts and {factories[0]} after moves at {beats}")
    else:
        for key in ((9, "ueb2101", 81.5, 63.5), (8, "uab2101", 46.5, 63.5)):
            require(sites.get(key) == 1, f"incomplete Sentry {key}")
        require(hits[1] >= 20 and hits[2] >= 1, f"missing Sentry hits {hits}")
        require((9, "ueb0101", 72.5, 60.5) in sites and (9, "ueb0101", 80.5, 68.5) in sites,
                "engineer failed to relocate and restart the workshop")
        print(f"PASS tower fire on both commanders {dict(hits)} and both workshop retries")


def match(pair, reference, interrupted):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        orders = Advance(stack)
        orders.route = [(985 if interrupted else 905, (60.5, 68.5))]
        run = play(
            ROOT / ".runs/basin-peer", inits, "marchfront", seed=127, bots=14,
            last=2600, pace=9, timeout=90, controls=orders, personality="rush",
            negotiate=pair[0] != pair[1],
        )
    review(run, reference)
    verify(run, interrupted)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pair", choices=("ii", "rr", "ri", "ir"))
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--interrupted", action="store_true", help="advance during the second wave")
    args = parser.parse_args()
    for pair in [args.pair] if args.pair else ("ii", "rr", "ri", "ir"):
        match(pair, args.reference, args.interrupted)
