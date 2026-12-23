"""Exercise construction checks that outlive the commander's first assignment."""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import compare_replay
from lockstep import ENGINE, ROOT, catalog, play, require
from review import review
from scout import Patrol


# Seed, western faction, order submission, destination, observed defeat tick.
# Match the dispatch time on the wire before comparing a reference outcome.
ROUTES = [
    (157, 1, 65, 78.5, 1379),
    (293, 1, 139, 78.5, 1464),
    (571, 2, 115, 77.5, 1550),
    (571, 2, 117, 77.5, 1545),
    (333, 1, 78, 72.5, 1406),
]


def frames(peer, army, count):
    with (peer / f"army{army}" / "view.jsonl").open() as stream:
        next(stream)
        return [json.loads(next(stream)) for _ in range(count)]


def check(pair, reference, route):
    seed, west, delay, destination, defeat = route
    inits = [(ROOT if side == "i" else reference) / "bin/SupComDataPath.lua" for side in pair]
    with ExitStack() as stack:
        order = Patrol(stack)
        order.route = [(delay, (destination,))]
        run = play(ROOT / ".runs/basin-peer", inits, "marchfront", seed=seed, factions=(west, 3-west),
                   last=2400, pace=13, timeout=90, controls=order, opponent="rush", bots=14,
                   personality="rush", negotiate=pair[0] != pair[1])
    report = json.loads((run / "report.json").read_bytes())
    require(report["ended"] and report["winner"] == 1 and report["ticks"] == report["decided"] + 2,
            "wrong result")
    require(report["commands"] == 1 and report["sources"] == 2 and report["native_ai"] == 15,
            "expected two live sources, one move and fifteen native bots")
    if pair == "rr":
        # Also check both reference recordings on the independent game with
        # the unmodified replay engine, including the final victory event.
        print(compare_replay.check(run, ENGINE, catalog.verify("r", reference), catalog.verify("i", ROOT)))
    review(run, reference)
    player, rival = (frames(run / "offer", army, report["ticks"]) for army in range(2))
    commands = [cmd for frame in player for cmd in frame["cmds"]]
    require(len(commands) == 1 and commands[0]["type"] == "Move" and commands[0]["units"] == [0] and
            commands[0]["target"]["ground"] == [destination, 0, 64.5], "wrong order")
    issued = commands[0]["b"]
    require(issued == delay + 6, f"expected issue beat {delay + 6}, received {issued}")
    require(report["decided"] == defeat, "commander death shifted")
    health = [next((u[5] for u in frame["own"] if u[1].endswith("0001")), 0) for frame in rival]
    require(health.index(0) + 1 == defeat, "defeat did not follow commander loss")
    require(sum(a - b >= 99 for a, b in zip(health, health[1:])) > 100, "missing sustained fire")
    require(any(u[1].endswith("1101") and 0 < u[7] < 1 for frame in rival for u in frame["own"]),
            "no generator construction")
    print(f"PASS {pair} seed {seed}, order on beat {issued}, victory on tick {defeat}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pair", choices=("ii", "rr", "ir", "ri"), default="rr")
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--seed", type=int, choices=sorted({r[0] for r in ROUTES}))
    args = parser.parse_args()
    for route in ROUTES:
        if args.seed is None or args.seed == route[0]:
            check(args.pair, args.reference.resolve(), route)
