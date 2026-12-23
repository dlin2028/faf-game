"""Play a full Quarry match with two network seats and fourteen native bots."""

import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import subprocess
import sys

from quarry import ROOT, require, scores
from tools.bot_game import results
from tools.review import review
from tools.lockstep import play
from raid import Raid


CASES = {
    "rush": (91, 809, (15, 16)),
    "easy": (841, 898, (11, 16)),
}


class QuarryRaid(Raid):
    quarry = True
    orders = [
        (65, "foundry", ("uel0001", "ual0001"), (83, 173), 23),
        (415, "kite", ("ueb0101", "uab0101"), (83, 173), 23),
        (530, "move", ("uel0101", "ual0101"), (121, 135), 16),
        (565, "pump", ("uel0001", "ual0001"), (68.5, 188.5), 16.5),
    ]


def skirmish(pair, reference, seed):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        return play(ROOT / ".runs/basin-peer", inits, "quarry", seed=seed,
                    last=1160, pace=12, timeout=75, bots=14, personality="rush",
                    negotiate=pair[0] != pair[1], controls=QuarryRaid(stack, False))


def verify_scout(run, index, ticks):
    with (run / "offer" / f"army{index}" / "view.jsonl").open() as f:
        next(f)
        frames = [json.loads(next(f)) for _ in range(ticks)]
    commander, factory, scout = frames[520]["own"]
    require(factory[7] == scout[7] == 1 and scout[1] in ("uel0101", "ual0101"),
            "factory failed to launch a scout")
    actions = [(c["type"], c["units"], c.get("bp")) for f in frames for c in f["cmds"]]
    require(actions == [
        ("BuildMobile", [commander[0]], factory[1]),
        ("BuildFactory", [factory[0]], scout[1]),
        ("Move", [scout[0]], None),
        ("BuildMobile", [commander[0]], ("ueb1103", "uab1103")[index]),
    ], "wrong factory, deployment or pump orders")
    health = [u[5] for f in frames[530:] for u in f["own"] if u[0] == scout[0]]
    require(any(0 < hp < scout[6] for hp in health), "no scout damage")
    alive = any(u[0] == scout[0] and u[5] > 0 for u in frames[-1]["own"])
    require(alive == (index == 0), "unexpected scout loss")


def check(run, reference, personality="rush", raid_seed=None):
    seed, tick, score = CASES[personality]
    if raid_seed is not None:
        seed, tick, score = raid_seed, 898, (15, 17)
    report = json.loads((run / "report.json").read_bytes())
    require(report["ended"] and report["map"] == "quarry" and report["bots"] == 14,
            "missing Quarry result")
    require(report["seeds"] == [seed, seed] and report["personality"] == personality, "wrong AI match")
    require(report["sources"] == 2 and report["commands"] == 8, "wrong network input")
    require(report["winner"] == 2 and report["decided"] == tick, "unexpected winner or timing")
    review(run, reference)
    if raid_seed is not None:
        for index in (0, 1):
            verify_scout(run, index, report["ticks"])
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
        owned = 1 if raid_seed is not None else 4
        require(count >= 1 and (i >= 2 or count == owned), "missing active extractors")
        totals[i % 2] += count
    require(tuple(totals) == points[-1][:2], "observed production disagrees with score")
    print(f"PASS {report['pair']} 8v8 economic victory, {totals}, {report['ticks']} ticks")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=["rr", "ii", "ri", "ir"])
    parser.add_argument("--allies", choices=CASES, default="rush")
    parser.add_argument("--raid", action="store_true", help="send scouts to fight before scoring")
    parser.add_argument("--seed", type=int, help="simulation seed for --raid (default 91)")
    args = parser.parse_args()
    if args.raid and args.allies != "rush":
        parser.error("the raid regression uses Rush allies")
    if not args.raid and args.seed is not None:
        parser.error("--seed requires --raid")
    for pair in [args.pair] if args.pair else ["ii", "rr", "ri", "ir"]:
        if args.raid:
            seed = 91 if args.seed is None else args.seed
            check(skirmish(pair, args.reference, seed), args.reference, raid_seed=seed)
            continue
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
