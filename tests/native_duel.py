"""Send one live commander order against a native base on March, then audit both captures."""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from lockstep import ROOT, play, require
from review import review
from scout import Patrol


CASES = {
    127: ("rush", (1, 2)),
    91: ("adaptive", (1, 2)),
    841: ("easy", (1, 2)),
    311: ("rush", (2, 1)),
}


class Assault(Patrol):
    # Only the first seat has an input channel. The opponent runs in both sims.
    route = [(32, (92.5,))]


def verify(run, reference):
    report = json.loads((run / "report.json").read_bytes())
    profile, factions = CASES[report["seeds"][0]]
    require(report["map"] == "march" and report["factions"] == list(factions), "wrong battlefield")
    require(report["native_ai"] == 1 and report["opponent"] == profile and not report.get("pilots"),
            "wrong opponent")
    require(report["sources"] == 2 and report["commands"] == 1, "expected one live order")
    require(report["ended"] and report["winner"] == 1 and report["ticks"] == report["decided"] + 2,
            "wrong result")
    review(run, reference)
    armies = []
    for index in (0, 1):
        with (run / "offer" / f"army{index}" / "view.jsonl").open() as stream:
            next(stream)
            armies.append([json.loads(next(stream)) for _ in range(report["ticks"])])
    player, opponent = armies
    commands = [cmd for frame in player for cmd in frame["cmds"]]
    require(len(commands) == 1 and commands[0]["type"] == "Move" and commands[0]["units"] == [0],
            "wrong human input")
    require(not any(frame["cmds"] for frame in opponent), "unexpected input on computer army")
    require(any(frame["own"][0][2] > 88 for frame in player), "player did not reach base")
    sites = {unit[0] for frame in opponent for unit in frame["own"] if unit[1].endswith("1101")}
    require(len(sites) >= 4, "missing interrupted construction")
    factory = [unit for frame in opponent for unit in frame["own"] if unit[1].endswith("0101")]
    require(factory and 0 < max(u[7] for u in factory) < 1, "expected interrupted factory")
    health = [next((u[5] for u in frame["own"] if u[1].endswith("0001")), 0) for frame in opponent]
    require(sum(a - b >= 99 for a, b in zip(health, health[1:])) > 100, "missing sustained fire")
    require(health.index(0) + 1 == report["decided"], "incorrect death tick")
    generators = [u[5] for u in opponent[-1]["own"] if u[1].endswith("1101")]
    remaining = 99 if factions[1] == 2 else 100
    require(generators == [remaining] * 2, "wrong decay or blast damage")
    require(player[-1]["own"][0][5] < player[0]["own"][0][5], "missing reactor damage")
    print(f"PASS {report['pair']} {profile} seed {report['seeds'][0]}, native commander lost at {report['decided']}")


def exercise(pair, seed, reference):
    profile, factions = CASES[seed]
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        run = play(ROOT / ".runs/basin-peer", inits, "march", seed=seed, factions=factions,
                   last=2000, pace=14, timeout=80, controls=Assault(stack), opponent=profile,
                   negotiate=pair[0] != pair[1])
    verify(run, reference)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pair", choices=("ii", "rr", "ir", "ri"))
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--seed", type=int, choices=CASES, default=127)
    args = parser.parse_args()
    for pair in [args.pair] if args.pair else ("ii", "rr", "ir", "ri"):
        exercise(pair, args.seed, args.reference)
