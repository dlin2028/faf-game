"""Fight a scout skirmish, then order both commanders to engage on Basin."""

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


class Raid(Builders):
    quarry = False
    orders = [
        (65, "foundry", ("uel0001", "ual0001"), (30, 96), 64),
        (415, "kite", ("ueb0101", "uab0101"), (30, 96), 64),
        (530, "move", ("uel0101", "ual0101"), (57, 71), 45),
        (820, "engage", ("uel0001", "ual0001"), (64.5, 64.5), 77.5),
    ]

    def start(self, run):
        seats = [Seat(run / name, self.writers[i], i, self.quarry)
                 for i, name in enumerate(("offer", "answer"))]
        for tick, action, units, columns, z in self.orders:
            deadline = time.monotonic() + 25
            while True:
                views = [seat.read() for seat in seats]
                if any(seat.desync is not None for seat in seats):
                    return
                if all(v and v["tick"] >= tick for v in views):
                    break
                require(time.monotonic() < deadline, "raid stalled")
                time.sleep(.005)
            for seat, view, x, bp in zip(seats, views, columns, units):
                actor, = [u for u in view["own"] if u[1] == bp]
                require(actor[7] == 1, "unfinished unit")
                seat.order(dict(unit=actor[0], x=x, z=z), action)


def verify(run):
    report = json.loads((run / "report.json").read_text())
    require(report["ended"] and report["commands"] == 8, "incomplete raid")
    require(report["winner"] == 1 and report["decided"] > 820, "unexpected victory")
    for index, name in enumerate(("offer", "answer")):
        with (run / name / "view.jsonl").open() as stream:
            next(stream)
            frames = [json.loads(next(stream)) for _ in range(report["ticks"])]
        commander, plant, scout = frames[515]["own"]
        require(plant[7] == scout[7] == 1, "factory failed to launch a scout")
        actions = [(c["type"], c["units"], c.get("bp")) for f in frames for c in f["cmds"]]
        require(actions == [
            ("BuildMobile", [commander[0]], plant[1]),
            ("BuildFactory", [plant[0]], scout[1]),
            ("Move", [scout[0]], None),
            ("AggressiveMove", [commander[0]], None),
        ], "unexpected command stream")
        require(any(c[1] is None and c[7] == 1 for f in frames[530:640] for c in f["contacts"]),
                "no radar contact before combat")
        health = [u[5] for f in frames[530:820] for u in f["own"] if u[0] == scout[0]]
        require(any(0 < hp < scout[6] for hp in health), "scout did not take damage")
        alive = any(u[0] == scout[0] and u[5] > 0 for u in frames[810]["own"])
        require(alive == (index == 0), "wrong scout survived")
        hits = [u[5] for f in frames[820:] for u in f["own"] if u[0] == commander[0]]
        require(sum(a - b >= 99 for a, b in zip(hits, hits[1:])) >= 100, "missing duel damage")
    print(f"PASS both factories produced scouts, UEF won both engagements in {report['ticks']} ticks")


def raid(pair, reference, march=False):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        run = play(ROOT / ".runs/basin-peer", inits, "march" if march else "basin", seed=127, last=2550, pace=9,
                   timeout=80, duel="d" in pair, negotiate=pair[0] != pair[1],
                   controls=Raid(stack, False), factions=(1, 2))
    review(run, reference)
    verify(run)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pair", choices=["ii", "rr", "dd", "di", "id", "ir", "ri"])
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--march", action="store_true", help="use the shared stride and standard commander rigs")
    args = parser.parse_args()
    if args.march and "d" in (args.pair or ""):
        parser.error("March uses standard seats")
    suite = ["ii", "rr", "ri", "ir"] if args.march else ["ii", "dd", "di", "id"]
    for pair in ([args.pair] if args.pair else suite):
        raid(pair, args.reference, args.march)
