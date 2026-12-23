"""Run two human command sources and native AI teammates on Basin or Delta."""

import argparse
import json
from pathlib import Path

from lockstep import ROOT, play, require
from reference_ai import buildings
from review import review


# Simulation and outgoing checksums can lead the displayed stop. Leave
# room to exchange the last required packets and audit the extra ticks.
WIRE_END = {"basin": 943, "delta": 1278}
DRAIN = 8


def check_base(frames, personality, scenario):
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
    initial = factories[0][1][0]
    require(any(u[0] == initial and u[7] == 1 for u in frames[-1]["own"]), "unfinished factory")
    # The replay rounds construction progress to two decimal places. Use the
    # actual storage increase to test the transition to an active factory.
    require(frames[605]["eco"]["max"] == [650, 4000], "early storage change")
    require(frames[606]["eco"]["max"] == [730, 4000], "factory did not open")
    engineer = unit[:3] + "0105"
    production = {}
    for frame in frames:
        for u in frame["own"]:
            if u[1] == engineer:
                production.setdefault(u[0], []).append((frame["tick"], u))
    slow = personality == "easy" and scenario == "basin"
    second_exit = 908 if slow else 889
    third_start = second_exit + (20 if scenario == "delta" else 39)
    count = 3 if frames[-1]["tick"] >= third_start else 2
    followup = []
    if scenario == "delta" and frames[-1]["tick"] >= 1059:
        # After three engineers, track scouts and replacement engineers in issue order.
        seen = set(list(production)[:3])
        for frame in frames[1059:]:
            for u in frame["own"]:
                if u[0] not in seen and u[1] in (engineer, unit[:3] + "0101"):
                    followup.append((frame["tick"], u[1]))
                    seen.add(u[0])
        count += sum(kind == engineer for tick, kind in followup)
    require(len(production) == count, "wrong engineer count")
    first, second, *later = production.values()
    require(first[0][0] == 608 and first[0][1][7] == 0, "wrong engineer start")
    require(frames[738]["eco"]["max"] == [730, 4000], "early rollout")
    require(frames[739]["eco"]["max"] == [740, 4000], "missing engineer storage")
    require(first[-1][1][7] == 1, "unfinished first engineer")
    require(first[-1][1][2:5] != first[0][1][2:5], "engineer stayed in factory")
    start = 778 if slow else 759
    require(second[0][0] == start and second[0][1][7] == 0, "wrong second engineer start")
    require(second[-1][1][7] > 0.4, "second engineer production stalled")
    if later:
        require(frames[second_exit-1]["eco"]["max"][0] == 740, "early second rollout")
        require(frames[second_exit]["eco"]["max"][0] == 750, "missing second engineer")
        require(second[-1][1][2:5] != second[0][1][2:5], "second engineer stayed in factory")
        require(later[0][0][0] == third_start, "wrong third engineer start")
    pumps = [
        {"position": u[2:5], "progress": u[7]}
        for u in frames[838]["own"] if u[1] == stem + "1103"
    ]
    require(not any(f["cmds"] for f in frames), "unexpected network order on bot army")
    return {
        "generators": checks[:2],
        "factory": factories[0][1][1],
        "factory_start": 305,
        "factory_active": 606,
        "engineer": engineer,
        "engineer_start": first[0][0],
        "engineer_position": first[-1][1][2:5],
        "second_start": second[0][0],
        "second_progress": second[-1][1][7],
        "third_start": later[0][0][0] if later else None,
        "followup": followup,
        "extractor_tick": 838,
        "extractors": pumps,
    }


def opening(pair, reference, seed, personality, factions, scenario='basin'):
    end = WIRE_END[scenario]
    bots = 14 if scenario == 'delta' else 2
    inits = [
        (ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair
    ]
    run = play(
        ROOT / ".runs/basin-peer",
        inits,
        scenario,
        seed=seed,
        last=end,
        pace=15 if bots == 14 else 10,
        drain=DRAIN,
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
            frames = [json.loads(next(f)) for _ in range(end + DRAIN + 1)]
            results.append(check_base(frames, personality, scenario))
    if scenario == "delta":
        require(all(row["extractors"] for row in results), "base without extractor site")
        if seed == 91 and personality == "rush" and tuple(factions) == (1, 2):
            for army, row in enumerate(results, start=3):
                engineer = row["engineer"]
                scout = engineer[:3] + "0101"
                cycle = 60 if army % 2 else 59
                if army <= 10:
                    expected = [(1059 + n * cycle, scout) for n in range(4)]
                elif army == 16:
                    expected = [(1059, engineer), (1258, engineer)]
                else:
                    expected = [(1108, scout)]
                    if army <= 12:
                        expected.append((1108 + cycle, scout))
                        expected.append((1108 + 2 * cycle, engineer if army == 11 else scout))
                        if army == 12:
                            expected.append((1108 + 3 * cycle, scout))
                    else:
                        expected.append((1108 + cycle, engineer))
                require(row["followup"] == expected, f"wrong production sequence for army {army}")
            sites = [len(row["extractors"]) for row in results]
            require(sites == [3, 3, 2, 3, 3, 3, 3, 3, 3, 3, 2, 2, 3, 3], "wrong extractor sites")
            completed = [
                sum(site["progress"] == 1 for site in row["extractors"]) for row in results
            ]
            require(completed == [2, 2, 2, 2, 2, 1, 2, 2, 1, 2, 2, 1, 2, 2], "wrong extractor counts")
    (run / "bases.json").write_text(json.dumps(results, indent=2) + "\n")
    print(
        f"PASS {pair} {personality} seed {seed} {factions}, {bots} bases on {scenario} through tick {end}",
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
