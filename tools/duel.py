"""Play a complete Basin Duel with two live command sources and automatic fire."""

import argparse
from contextlib import ExitStack
import json
from pathlib import Path

from lockstep import ROOT, play, require
from scout import Patrol
from review import review


class Advance(Patrol):
    route = [(32, (60.5, 68.5))]


def duel(pair, reference, seed, factions):
    inits = [
        (ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair
    ]
    with ExitStack() as stack:
        run = play(
            ROOT / ".runs/basin-peer",
            inits,
            "basin",
            seed=seed,
            last=1850,
            pace=6,
            timeout=75,
            controls=Advance(stack),
            negotiate=pair[0] != pair[1],
            duel="d" in pair,
            factions=factions,
        )
    report = json.loads((run / "report.json").read_text())
    require(report["ended"] and report["commands"] == 2, "duel did not finish")
    review(run, reference)
    lethal = []
    for name in ("offer", "answer"):
        with (run / name / "view.jsonl").open() as stream:
            next(stream)
            frames = [json.loads(next(stream)) for _ in range(report["ticks"])]
        health = [frame["own"][0][5] if frame["own"] else 0 for frame in frames]
        hits = [a - b for a, b in zip(health, health[1:]) if a - b >= 99]
        require(len(hits) >= 100 and hits[0] == 100, "missing sustained weapons fire")
        require(
            any(b > a for a, b in zip(health, health[1:])),
            "no regeneration between shots",
        )
        lethal.append(next((i for i, v in enumerate(health) if v == 0), len(health)))
    expected = 0 if lethal[0] == lethal[1] else 1 if lethal[0] > lethal[1] else 2
    require(
        min(lethal) + 1 == report["decided"] and expected == report["winner"],
        "incorrect outcome",
    )
    print(f"PASS complete Duel, winner {expected}, first loss at tick {min(lethal)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--pair", choices=["ii", "rr", "dd", "di", "id", "ri", "ir"], default="ii"
    )
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--seed", type=int, default=127)
    parser.add_argument("--factions", type=int, choices=[1, 2], nargs=2, default=(1, 2))
    args = parser.parse_args()
    duel(args.pair, args.reference, args.seed, args.factions)
