"""Verify 16 native AIs in two live simulations against the offline reference games."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re

import first_blood
import quarry
from tools import catalog, lockstep, review
from tools.bot_game import results
from tools.lockstep import ROOT, require


def settings(scenario, seed):
    if scenario == "quarry":
        factions, lead, others, score, last, baseline = quarry.CASES[seed]
        return factions, lead, others, last, baseline, score.index(max(score)) + 1
    profile, factions, last, baseline = first_blood.CASES[seed]
    return factions, profile, profile, last, baseline, 1


def verify(run, scenario, seed, pair, reference):
    factions, lead, others, last, baseline, winner = settings(scenario, seed)
    report = json.loads((run / "report.json").read_text())
    require(report["map"] == scenario and report["pair"] == pair and report["seeds"] == [seed, seed],
            "wrong match")
    require(report["native_ai"] == 16 and report["sources"] == 2 and not report["commands"],
            "expected 16 native computers and no injected orders")
    require(report["ended"] and report["ticks"] == last + 2 and report["decided"] == last,
            "wrong match duration")
    require(report["winner"] == winner, "wrong winner")
    expected = [(index + 1, "victory" if index % 2 == winner - 1 else "defeat", last)
                for index in range(16)]
    for name, role in zip(("offer", "answer"), pair):
        peer = run / name
        log = peer / "sim.log"
        seats = re.findall(r"BASIN native AI (\d+) (\w+)", log.read_text(errors="replace"))
        require(seats == [("1", lead), ("2", others)], "wrong network seat controllers")
        require(results(log) == expected, "wrong individual results")
        if scenario == "quarry":
            require(quarry.scores(log)[-1] == (*quarry.CASES[seed][3], last), "wrong pump count")
        else:
            casualty = "uel0105" if factions[1] == 1 else "ual0105"
            require(first_blood.losses(log) == [("2", "1048581", casualty, str(last))], "wrong casualty")
        trace = lockstep.digests(peer / "digests", last + 1)
        if not report["negotiated"]:
            rules = catalog.verify(role, ROOT if role == "i" else reference)
            require(trace[0] == rules, "raw catalog mismatch")
        # The server has neither the live opening negotiation nor the
        # final non-advancing network packet. Both are audited by play().
        rows = "".join(f"{n} {trace[n]}\n" for n in range(1, last + 1))
        require(sha256(rows.encode()).hexdigest() == baseline, "drift from offline AI game")
    review.review(run, reference)
    for i in range(16):
        with (run / "offer" / f"army{i}" / "view.jsonl").open() as stream:
            next(stream)
            built = set()
            for _ in range(last):
                frame = json.loads(next(stream))
                require(not frame["cmds"], "unexpected external order")
                built.update(unit[1][-4:] for unit in frame["own"] if unit[7] == 1)
            require({"0101", "0105"} <= built, f"army {i+1} did not independently produce an engineer")
    print(f"PASS {scenario} {pair} seed {seed}, 16 native bots matched the server through tick {last}")


def exercise(scenario, seed, pair, reference):
    factions, lead, others, last, _, _ = settings(scenario, seed)
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    run = lockstep.play(
        ROOT / ".runs/basin-peer", inits, scenario, seed=seed, factions=factions,
        bots=14, personality=others, watch=lead, last=last + 40, pace=7,
        timeout=75, negotiate=pair[0] != pair[1],
    )
    verify(run, scenario, seed, pair, reference)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--map", choices=("firstblood", "quarry"), default="firstblood")
    parser.add_argument("--pair", choices=("rr", "ii", "ir", "ri"))
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--seed", type=int, choices=first_blood.CASES)
    group.add_argument("--all-seeds", action="store_true")
    args = parser.parse_args()
    default = 127 if args.map == "firstblood" else 91
    for seed in first_blood.CASES if args.all_seeds else [args.seed or default]:
        for pair in [args.pair] if args.pair else ("ii", "rr", "ir", "ri"):
            exercise(args.map, seed, pair, args.reference)
