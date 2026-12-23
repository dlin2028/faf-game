"""Defeat a stationary commander on Basin with a scout and four tanks."""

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


# Tick, seat, producer, ordinal, action and ground coordinates. Each move
# is issued after rollout and before any previous tank can be destroyed.
def orders(defender=1):
    yield 65, 0, "uel0001" if defender == 1 else "ual0001", 0, "build", 18, 64
    yield 65, 1, "ual0001", 0, "foundry", 96, 64
    yield 415, 1, "uab0101", 0, "kite", 96, 64
    for k in range(4):
        yield 425 + k * 5, 1, "uab0101", 0, "lance", 96, 64
    yield 510, 1, "ual0101", 0, "move", 47.5, 69.5
    for k in range(4):
        yield 660 + k * 170, 1, "ual0201", k, "move", 44.5 if k == 2 else 47.5, 60.5 + 2 * k


def request(view, bp, index, action, x, z):
    actors = [u for u in view["own"] if u[1] == bp]
    require(index < len(actors) and actors[index][7] == 1, f"missing completed {bp} #{index}")
    return dict(unit=actors[index][0], x=x, z=z, replace=action not in ("kite", "lance"))


class Siege(Builders):
    def __init__(self, stack, defender):
        super().__init__(stack, False)
        self.defender = defender

    def start(self, run):
        seats = [Seat(run / name, self.writers[i], i) for i, name in enumerate(("offer", "answer"))]
        for tick, i, bp, index, action, x, z in orders(self.defender):
            seat = seats[i]
            deadline = time.monotonic() + 25
            while True:
                view = seat.read()
                if seat.desync is not None:
                    return
                if view and view["tick"] >= tick:
                    break
                require(time.monotonic() < deadline, "siege stalled")
                time.sleep(0.005)
            seat.order(request(view, bp, index, action, x, z), action)


def verify(offer, answer, ticks, defender=1):
    commander, plant, health = (
        ("uel0001", "ueb1101", 12000) if defender == 1 else ("ual0001", "uab1101", 11000)
    )

    def views(peer):
        with (peer / "view.jsonl").open() as stream:
            next(stream)
            return [json.loads(next(stream)) for _ in range(ticks)]

    defenders, attackers = views(offer), views(answer)
    for seat, frames in enumerate((defenders, attackers)):
        expected = (
            [("BuildMobile", plant)]
            if not seat
            else [
                ("BuildMobile", "uab0101"),
                ("BuildFactory", "ual0101"),
                *[("BuildFactory", "ual0201")] * 4,
                *[("Move", None)] * 5,
            ]
        )
        cmds = [c for frame in frames for c in frame["cmds"]]
        require([(c["type"], c.get("bp")) for c in cmds] == expected, "unexpected siege orders")
        positions = {tuple(u[2:5]) for f in frames for u in f["own"] if u[1].endswith("0001")}
        require(len(positions) == 1, "commander moved")
    sight = [f["beat"] for f in attackers if any(c[1] == commander for c in f["contacts"])]
    require(sight and sight[0] < 660, "Kite failed to acquire the commander")
    formation = [u for u in attackers[1170]["own"] if u[1] in ("ual0101", "ual0201") and u[7] == 1]
    require(
        len(formation) == 5 and [u[0] for u in formation] == [c["units"][0] for c in cmds[-5:]],
        "expected separate moves for the scout and four completed tanks",
    )
    hit = {u[0] for f in attackers for u in f["own"] if u[1] == "ual0201" and u[7] == 1 and u[5] == 40}
    require(hit == {formation[3][0]}, "commander failed to hit the exposed tank")
    survivors = {u[0] for u in attackers[-5]["own"] if u[5] > 0}
    require(
        survivors.intersection(u[0] for u in formation) == {u[0] for u in formation} - hit,
        "unexpected casualties before reactor blast",
    )
    hp = [u[5] for f in defenders for u in f["own"] if u[1] == commander]
    require(
        hp[0] == health and sum(a - b >= 39 for a, b in zip(hp, hp[1:])) >= 300,
        "missing sustained tank damage",
    )
    require(
        [(u[1], u[5]) for u in defenders[-1]["own"]] == [(plant, 100)],
        "unexpected blast damage to the defender's generator",
    )
    require(
        [u[1] for u in attackers[-1]["own"]] == ["ual0001", "uab0101"],
        "attacking vehicles survived the blast",
    )
    print(f"PASS commander sighted at {sight[0]}, one tank lost to counterfire, Aeon wins in {ticks} ticks")


def siege(pair, reference, seed, defender):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        run = play(
            ROOT / ".runs/basin-peer",
            inits,
            "basin",
            seed=seed,
            last=3500,
            pace=8,
            timeout=90,
            negotiate=pair[0] != pair[1],
            controls=Siege(stack, defender),
            factions=(defender, 2),
        )
    audit(run, reference)


def audit(run, reference):
    review(run, reference)
    report = json.loads((run / "report.json").read_text())
    require(report["ended"] and report["winner"] == 2 and report["commands"] == 12, "incomplete siege")
    verify(run / "offer", run / "answer", report["ticks"], report["factions"][0])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    pairs = ("rr", "ii", "ir", "ri")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--pair", choices=pairs)
    mode.add_argument("--audit", type=Path, help="check a recorded browser siege")
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--seed", type=int, default=127)
    parser.add_argument("--defender", type=int, choices=(1, 2), default=1, help="1 for UEF or 2 for Aeon")
    args = parser.parse_args()
    if args.audit:
        audit(args.audit, args.reference)
    else:
        for pair in [args.pair] if args.pair else pairs:
            siege(pair, args.reference, args.seed, args.defender)
