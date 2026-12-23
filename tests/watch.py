"""Let the AI develop on March Front before sending both players into battle."""

import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from duel import Advance
from lockstep import ROOT, play, require
from review import review


def verify(run, response):
    report = json.loads((run / "report.json").read_text())
    require(report["map"] == "marchfront" and report["bots"] == 14, "wrong scenario")
    require(report["ended"] and report["winner"] == 1, "expected a complete UEF win")
    require(report["commands"] == report["sources"] == 2, "lost a move")
    require(report["decided"] > (1610 if response else 2350), "match ended before production checks")
    towers, tanks, followup = set(), set(), set()
    for army in range(3, 17):
        with (run / "offer" / f"army{army-1}" / "view.jsonl").open() as stream:
            next(stream)
            for tick in range(report["decided"] - 1):
                frame = json.loads(next(stream))
                require(not frame["cmds"], "unexpected external order on a bot army")
                if tick == 0:
                    commander = frame["own"][0]
                    x, z = commander[2], commander[4]
                if tick == 1510:
                    before = frame["own"][0][2]
        if response and army == 8:
            # The home commander finishes its local engagement, answers
            # the forward party's alert and moves west to its aid.
            require(before == x and frame["own"][0][2] < x-8, "missing response")
        for _, bp, px, _, pz, hp, capacity, fraction, *_ in frame["own"]:
            if bp.endswith("2104"):
                require((px, pz) == (x, z+3) and capacity == 1200, "wrong tower site or capacity")
                require(0 < hp < capacity and 0 < fraction < 1, "tower funding did not advance")
                towers.add(army)
            elif bp.endswith("0201") and fraction == 1:
                tanks.add(army)
            elif bp.endswith("0105") and fraction < 1:
                followup.add(army)
    if response:
        require(not towers, "unexpected defense spending during mass shortage")
        print("PASS idle commander responded and the bases held off on air defense")
    else:
        funded = set(range(3, 17)) - {9, 10, 12}
        require(towers == funded, f"unexpected air defense sites {sorted(towers)}")
        # Command delivery can move the damage draws relative to factory
        # choices. Check the exact histories within each game via review().
        require(tanks and tanks <= funded, f"unexpected tank crews {sorted(tanks)}")
        require(funded <= followup, "production stopped after the fourth rollout")
        print(f"PASS eleven air defense sites, tanks in armies {sorted(tanks)}, renewed production")


def match(pair, reference, response):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        orders = Advance(stack)
        orders.route = [(370 if response else 1190, (60.5, 68.5))]
        run = play(
            ROOT / ".runs/basin-peer", inits, "marchfront", seed=127, bots=14,
            last=2800, pace=7, timeout=90, controls=orders, personality="rush",
            negotiate=pair[0] != pair[1],
        )
    review(run, reference)
    verify(run, response)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pair", choices=("ii", "rr", "ri", "ir"))
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--response", action="store_true", help="press the attack during the first expansion")
    args = parser.parse_args()
    for pair in [args.pair] if args.pair else ("ii", "rr", "ri", "ir"):
        match(pair, args.reference, args.response)
