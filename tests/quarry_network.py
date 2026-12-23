"""Play a full Quarry match with one or two players and fifteen or fourteen native bots."""

import argparse
from contextlib import ExitStack
from itertools import groupby
import json
from pathlib import Path
import subprocess
import sys

from quarry import ROOT, require, scores
from tools.bot_game import results
from tools.review import review
from tools.lockstep import play
from tools.play import PlayerWindows
from raid import Raid


CASES = {
    "rush": (91, 809, (15, 16)),
    "easy": (841, 898, (11, 16)),
}

NATIVE = {
    "rush": (91, 816, (17, 13)),
    "adaptive": (311, 816, (17, 13)),
    "easy": (841, 902, (11, 16)),
}


def one_player(pair, reference, personality):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    # Automate the four player actions without giving the opponent a control channel.
    controls = PlayerWindows(False, 0, {0: "mining"}, allies=personality, quarry=True, opponent=personality)
    try:
        run = play(ROOT / ".runs/basin-peer", inits, "quarry", seed=NATIVE[personality][0],
                   last=1160, pace=12, timeout=75, bots=14, personality=personality,
                   negotiate=pair[0] != pair[1], controls=controls, opponent=personality)
        controls.verify_bots(run, json.loads((run / "report.json").read_bytes()))
        return run
    finally:
        controls.close()


class QuarryRaid(Raid):
    quarry = True
    orders = [
        (65, "foundry", ("uel0001", "ual0001"), (83, 173), 23),
        (415, "kite", ("ueb0101", "uab0101"), (83, 173), 23),
        (530, "move", ("uel0101", "ual0101"), (121, 135), 16),
        (565, "pump", ("uel0001", "ual0001"), (68.5, 188.5), 16.5),
    ]


class OffsetRaid(QuarryRaid):
    # A two-cell change in the east factory site exercises the builder's
    # transition from turning to a stationary first construction tick.
    orders = [(65, "foundry", ("uel0001", "ual0001"), (82, 174), 24), *QuarryRaid.orders[1:]]


class QuarryArmor(Raid):
    quarry = True
    orders = [
        (65, "foundry", ("uel0001", "ual0001"), (83, 173), 23),
        (405, "lance", ("ueb0101", "uab0101"), (83, 173), 23),
        (590, "move", ("uel0201", "ual0201"), (121, 135), 16),
        (610, "pump", ("uel0001", "ual0001"), (68.5, 188.5), 16.5),
    ]


def skirmish(pair, reference, seed, armor, offset=False):
    scenario = QuarryArmor if armor else OffsetRaid if offset else QuarryRaid
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        return play(ROOT / ".runs/basin-peer", inits, "quarry", seed=seed,
                    last=1160, pace=12, timeout=75, bots=14, personality="rush",
                    negotiate=pair[0] != pair[1], controls=scenario(stack, False))


def verify_sortie(run, index, ticks, armor):
    with (run / "offer" / f"army{index}" / "view.jsonl").open() as f:
        next(f)
        frames = [json.loads(next(f)) for _ in range(ticks)]
    expected = ("uel0201", "ual0201") if armor else ("uel0101", "ual0101")
    departure = 585 if armor else 520
    commander, factory, vehicle = frames[departure]["own"]
    require(factory[7] == vehicle[7] == 1 and vehicle[1] == expected[index],
            "factory failed to launch a vehicle")
    actions = [(c["type"], c["units"], c.get("bp")) for f in frames for c in f["cmds"]]
    require(actions == [
        ("BuildMobile", [commander[0]], factory[1]),
        ("BuildFactory", [factory[0]], vehicle[1]),
        ("Move", [vehicle[0]], None),
        ("BuildMobile", [commander[0]], ("ueb1103", "uab1103")[index]),
    ], "wrong factory, deployment or pump orders")
    health = [u[5] for f in frames[departure:] for u in f["own"] if u[0] == vehicle[0]]
    require(any(0 < hp < vehicle[6] for hp in health), "no vehicle damage")
    if armor:
        # Human input can change the first shot tick. The number of hits
        # and damage per shell must still agree with the reference battle.
        expected_hp = ([300, 260, 220, 180, 140], [140, 116, 92, 68, 44, 20])[index]
        require([hp for hp, _ in groupby(health) if hp > 0] == expected_hp,
                "unexpected sequence of tank impacts")
    alive = any(u[0] == vehicle[0] and u[5] > 0 for u in frames[-1]["own"])
    require(alive == (index == 0), "unexpected vehicle loss")


def check(run, reference, personality="rush", raid_seed=None, armor=False, native=False):
    seed, tick, score = (NATIVE if native else CASES)[personality]
    if raid_seed is not None:
        seed, tick, score = raid_seed, 898, (15, 17)
    report = json.loads((run / "report.json").read_bytes())
    require(report["ended"] and report["map"] == "quarry" and report["bots"] == 14,
            "missing Quarry result")
    require(report["seeds"] == [seed, seed] and report["personality"] == personality, "wrong AI match")
    require(report["sources"] == 2 and report["commands"] == (4 if native else 8), "wrong network input")
    winner = score.index(max(score)) + 1
    require(report["winner"] == winner and report["decided"] == tick, "unexpected winner or timing")
    if native:
        require(report["opponent"] == personality and report["native_ai"] == 15,
                "expected a native AI opponent")
    review(run, reference)
    if raid_seed is not None:
        for index in (0, 1):
            verify_sortie(run, index, report["ticks"], armor)
    expected = [(i + 1, "victory" if i % 2 == winner - 1 else "defeat", tick) for i in range(16)]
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
        require(count >= 1 and (i >= (1 if native else 2) or count == owned), "missing active extractors")
        if native and i > 0:
            require(any(u[1].endswith("0101") and u[7] == 1 for u in frame["own"]),
                    "native opponent failed to open a factory")
        totals[i % 2] += count
    require(tuple(totals) == points[-1][:2], "observed production disagrees with score")
    print(f"PASS {report['pair']} 8v8 economic victory, {totals}, {report['ticks']} ticks")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=["rr", "ii", "ri", "ir"])
    parser.add_argument("--allies", choices=NATIVE, default="rush")
    combat = parser.add_mutually_exclusive_group()
    combat.add_argument("--native", action="store_true", help="play against a native AI with four human pump orders")
    combat.add_argument("--armor", action="store_true", help="send light tanks to fight before scoring")
    combat.add_argument("--offset", action="store_true", help="test the alternate factory sites in a scout raid")
    combat.add_argument("--raid", action="store_true", help="send scouts to fight before scoring")
    parser.add_argument("--seed", type=int, help="simulation seed for --raid or --armor (default 91)")
    args = parser.parse_args()
    if args.allies == "adaptive" and not args.native:
        parser.error("the Adaptive test requires --native")
    fight = args.raid or args.armor or args.offset
    if fight and args.allies != "rush":
        parser.error("the raid regression uses Rush allies")
    if not fight and args.seed is not None:
        parser.error("--seed requires --raid, --offset or --armor")
    for pair in [args.pair] if args.pair else ["ii", "rr", "ri", "ir"]:
        if args.native:
            run = one_player(pair, args.reference, args.allies)
            check(run, args.reference, args.allies, native=True)
            continue
        if fight:
            seed = 91 if args.seed is None else args.seed
            check(skirmish(pair, args.reference, seed, args.armor, args.offset), args.reference,
                  raid_seed=seed, armor=args.armor)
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
