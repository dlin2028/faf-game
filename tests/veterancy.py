"""Promote a factory-built vehicle under fire, then finish a network match."""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from lockstep import ROOT, play, require
from play import Seat
from power import Builders
from review import review


# The second player fields a single combat vehicle. The first player
# sends engineers through its firing range and then returns fire.
# Each side finishes by sending its commander into the pass.
def orders(faction, scout):
    left, right = ("ue", "ua") if faction == 2 else ("ua", "ue")
    count = 2 if scout else 6
    # Scouts have lower damage and need longer to finish both targets.
    if scout:
        counter = 4000 if faction == 2 else 2150
        assault = counter + 270
    else:
        counter, assault = (1520, 1900) if faction == 2 else (1620, 1870)
    yield 65, 0, left + "l0001", "foundry", 30
    yield 65, 1, right + "l0001", "foundry", 96
    yield 415, 1, right + "b0101", "kite" if scout else "lance", 96
    for index in range(count):
        yield 415 + 5 * index, 0, left + "b0101", "fitter", 30
    yield 460, 0, left + "b0101", "kite", 30
    yield 600, 1, right + ("l0101" if scout else "l0201"), "move", 68.5
    for index in range(count):
        yield 610 + 170 * index, 0, left + "l0105", "move", 58.5
    yield counter, 0, left + "l0101", "move", 55.5
    yield assault, 0, left + "l0001", "engage", 64.5
    yield assault, 1, right + "l0001", "engage", 64.5


class Convoy(Builders):
    def __init__(self, stack, faction, scout):
        super().__init__(stack, False)
        self.steps = list(orders(faction, scout))

    def start(self, run):
        peers = [Seat(run / name, self.writers[i], i) for i, name in enumerate(("offer", "answer"))]
        for tick, i, bp, action, x in self.steps:
            deadline = time.monotonic() + 60
            while True:
                view = peers[i].read()
                if peers[i].desync is not None:
                    return
                if view and view["tick"] >= tick:
                    break
                require(time.monotonic() < deadline, "stalled convoy")
                time.sleep(.005)
            # Pick the engineer closest to its factory. Native entity IDs
            # can be reused when an earlier engineer is destroyed.
            ready = [u for u in view["own"] if u[1] == bp and u[7] == 1]
            require(ready, f"no completed {bp} at tick {tick}")
            actor = min(ready, key=lambda u: u[2])
            data = dict(unit=actor[0], x=x, z=64.5 if action in ("move", "engage") else 64,
                        replace=action in ("move", "engage"))
            peers[i].order(data, action)


def verify(run, faction, scout):
    report = json.loads((run / "report.json").read_text())
    require(report["map"] == "march" and report["factions"] == [3 - faction, faction], "wrong setup")
    require(report["ended"] and report["winner"] == 3 - faction, "expected a natural UEF victory")
    require(report["commands"] == (12 if scout else 20) and report["sources"] == 2,
            "incorrect number of commands or sources")
    prefix = "uel" if faction == 1 else "ual"
    vehicle = prefix + ("0101" if scout else "0201")
    hull = (29 if faction == 1 else 20) if scout else (300 if faction == 1 else 140)
    kills = []
    history = {}
    for side in ("offer", "answer"):
        commands = []
        prior = set()
        with (run / side / "view.jsonl").open() as stream:
            next(stream)
            for _ in range(report["ticks"]):
                frame = json.loads(next(stream))
                commands.extend(c["type"] for c in frame["cmds"])
                if side == "offer":
                    engineers = {u[0] for u in frame["own"] if u[1].endswith("0105") and u[7] == 1}
                    kills.extend(frame["beat"] for _ in prior - engineers)
                    prior = engineers
                else:
                    for unit in frame["own"]:
                        if unit[1] == vehicle and unit[7] == 1:
                            history[frame["beat"]] = unit[5:7]
        n = (2 if scout else 6) + 1 if side == "offer" else 1
        require(commands == ["BuildMobile"] + ["BuildFactory"] * n + ["Move"] * n + ["AggressiveMove"],
                f"wrong command stream on {side}")

    require(len(kills) == (2 if scout else 6), "unexpected engineer casualties")
    promotions = [tick for tick in history if tick - 1 in history and history[tick][1] > history[tick - 1][1]]
    require(promotions == ([kills[1]] if scout else [kills[2], kills[5]]), "wrong promotion timing")
    for rank, tick in enumerate(promotions, 1):
        cap = round(hull * (1 + rank * .1), 1)
        require(history[tick] == [cap, cap], "wrong hull strength after promotion")
    if not scout and faction == 2:
        hp, cap = history[promotions[-1] - 1]
        require(hp < cap, "expected a damaged tank before its second promotion")
    final_rank = len(promotions)
    healed = [t for t, (hp, cap) in history.items() if t > promotions[-1] and hp < cap and
              t + 1 in history and round(history[t + 1][0] - hp, 1) == final_rank / 10]
    require(len(healed) >= 5, "missing native regeneration after enemy fire")
    print(f"PASS {vehicle}, promotions at {promotions}, {len(healed)} regeneration ticks")


def battle(pair, reference, faction, scout):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        run = play(ROOT / ".runs/basin-peer", inits, "march", last=6500, pace=8, timeout=110,
                   negotiate=pair[0] != pair[1], controls=Convoy(stack, faction, scout),
                   factions=(3 - faction, faction))
    review(run, reference)
    verify(run, faction, scout)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=("rr", "ii", "ir", "ri"))
    parser.add_argument("--faction", type=int, choices=(1, 2), default=2, help="vehicle owner (1 UEF, 2 Aeon)")
    parser.add_argument("--scout", action="store_true", help="promote a scout instead of a tank")
    parser.add_argument("--audit", type=Path, help="check outcomes in an existing match")
    args = parser.parse_args()
    if args.audit:
        verify(args.audit, args.faction, args.scout)
        sys.exit()
    for pairing in ([args.pair] if args.pair else ("rr", "ii", "ir", "ri")):
        battle(pairing, args.reference.resolve(), args.faction, args.scout)
