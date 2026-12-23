"""Run two human command sources and native AI teammates on Basin or Delta."""

import argparse
import json
from pathlib import Path

from lockstep import ROOT, play, require
from reference_ai import buildings
from review import review


def check_base(frames):
    first = frames[0]["own"][0]
    unit = first[1]
    stem = {"uel0001": "ueb", "ual0001": "uab"}[unit]
    checks = buildings(frames)
    require(
        checks[:2] == [(stem + "1101", 159), (stem + "1101", 303)],
        "wrong power build order or timing",
    )
    factories = [
        (f["tick"], u) for f in frames for u in f["own"] if u[1] == stem + "0101"
    ]
    require(factories and factories[0][0] == 305, "wrong factory start")
    require(factories[-1][1][7] > 0.8, "no sustained factory work")
    require(not any(f["cmds"] for f in frames), "unexpected network order on bot army")
    return {
        "generators": checks[:2],
        "factory": factories[0][1][1],
        "factory_start": 305,
        "progress": factories[-1][1][7],
    }


def opening(pair, reference, seed, personality, factions, scenario='basin'):
    bots = 14 if scenario == 'delta' else 2
    inits = [
        (ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair
    ]
    run = play(
        ROOT / ".runs/basin-peer",
        inits,
        scenario,
        seed=seed,
        last=560,
        pace=15 if bots == 14 else 10,
        drain=8,
        bots=bots,
        personality=personality,
        factions=factions,
        negotiate=pair[0] != pair[1],
    )
    review(run, reference)
    results = []
    for army in range(2, 2 + bots):
        with (run / "offer" / f"army{army}/view.jsonl").open() as f:
            next(f)
            results.append(check_base([json.loads(next(f)) for _ in range(561)]))
    (run / "bases.json").write_text(json.dumps(results, indent=2) + "\n")
    print(
        f"PASS {pair} {personality} seed {seed} {factions}, {bots} bases on {scenario} through tick 560",
        flush=True,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--map", choices=["basin", "delta"], default="basin")
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=["ii", "rr", "ri", "ir"])
    parser.add_argument("--seed", type=int, default=127)
    parser.add_argument(
        "--personality", choices=["easy", "adaptive", "rush"], default="adaptive"
    )
    parser.add_argument("--factions", type=int, nargs=2, choices=[1, 2], default=(1, 2))
    args = parser.parse_args()
    if args.pair:
        opening(args.pair, args.reference, args.seed, args.personality, args.factions, args.map)
    elif args.map == "delta":
        for pair in ("rr", "ii", "ri", "ir"):
            opening(pair, args.reference, 91, "rush", (1, 2), args.map)
    else:
        for pair in ("rr", "ii", "ri", "ir"):
            opening(pair, args.reference, 127, "adaptive", (1, 2))
        for pair in ("ri", "ir"):
            opening(pair, args.reference, 91, "easy", (1, 2))
            opening(pair, args.reference, 311, "rush", (2, 1))
