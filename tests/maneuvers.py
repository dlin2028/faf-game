"""Exercise reacquisition, movement and construction during a full March duel."""

import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from lockstep import ROOT, play, require
from play import Seat
from review import review
from scout import Patrol

# Earliest observed tick, action, west and east destinations.
OPEN = (60, "move", (60.5, 64.5), (68.5, 64.5))
ROUTES = {
    "build": [
        OPEN,
        (400, "build", (58, 60), (70, 70)),
        (620, "move", (59.5, 70.5), (68.5, 58.5)),
    ],
    "circle": [
        OPEN,
        (290, "move", (61, 56), (67, 72)),
        (400, "move", (70, 60), (58, 68)),
        (510, "move", (69, 71), (59, 57)),
        (640, "move", (58, 70), (70, 58)),
        (760, "move", (58, 59), (70, 69)),
    ],
    "retreat": [
        OPEN,
        (380, "move", (30, 54), (98, 74)),
        (640, "move", (60.5, 72.5), (68.5, 74.5)),
    ],
    "disengage": [
        OPEN,
        (340, "engage", (94, 32), (30, 96)),
        (540, "move", (39, 35), (88, 93)),
        (720, "stop", (40, 32), (89, 94)),
        (780, "engage", (64, 64), (64, 64)),
    ],
}
ACTIONS = {"move": "Move", "build": "BuildMobile", "engage": "AggressiveMove", "stop": "Stop"}


class Maneuvers(Patrol):
    def __init__(self, stack, name):
        super().__init__(stack)
        self.route = ROUTES[name]

    def start(self, run):
        seats = [Seat(run / side, self.writers[i], i) for i, side in enumerate(("offer", "answer"))]
        for tick, action, *targets in self.route:
            deadline = time.monotonic() + 20
            while True:
                frames = [s.read() for s in seats]
                if any(s.desync is not None for s in seats):
                    return
                if all(f and f["tick"] >= tick for f in frames):
                    break
                require(time.monotonic() < deadline, "commander move timed out")
                time.sleep(.005)
            for seat, frame, (x, z) in zip(seats, frames, targets):
                seat.order(dict(unit=frame["own"][0][0], x=x, z=z, replace=True), action)


def verify(run, name):
    report = json.loads((run / "report.json").read_text())
    require(report["ended"] and report["winner"] == 1, "expected a complete UEF victory")
    require(report["sources"] == 2 and report["commands"] == 2 * len(ROUTES[name]), "lost an order")
    for index, side in enumerate(("offer", "answer")):
        with (run / side / "view.jsonl").open() as stream:
            next(stream)
            frames = [json.loads(next(stream)) for _ in range(report["ticks"])]
        cmds = [c for frame in frames for c in frame["cmds"]]
        require([c["type"] for c in cmds] == [ACTIONS[m[1]] for m in ROUTES[name]], "wrong route")
        require(all(c["units"] == [index << 20] and c["clear"] for c in cmds), "wrong command recipient")
        commander = [frame["own"][0] for frame in frames[:1100]]
        health = [u[5] for u in commander]
        require(health[300] < health[0], "no first exchange")
        if name == "build":
            plants = [u for u in frames[550]["own"] if u[1].endswith("1101")]
            require(len(plants) == 1 and plants[0][5] == 600, "unfinished generator")
            require(health[540] > health[430] and health[600] < health[540], "weapon did not resume")
        elif name == "circle":
            for axis in (2, 4):
                samples = [u[axis] for u in commander[300:900]]
                require(max(samples) - min(samples) > 9, "commander did not circle")
            require(health[850] < health[300] - 3000, "no sustained moving fire")
        else:
            pause = 570 if name == "retreat" else 750
            require(frames[300]["contacts"] and not frames[pause]["contacts"], "failed to break contact")
            require(health[pause+50] > health[pause], "no regeneration outside combat")
            require(frames[1099]["contacts"] and health[1099] < health[pause], "no second exchange")


def match(pair, name, reference, seed):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        run = play(ROOT / ".runs/basin-peer", inits, "march", seed=seed, last=2700, pace=6,
                   timeout=70, controls=Maneuvers(stack, name), negotiate=pair[0] != pair[1])
    verify(run, name)
    review(run, reference)
    print("PASS", name, pair, seed, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=["rr", "ii", "ir", "ri"])
    parser.add_argument("--route", choices=ROUTES)
    parser.add_argument("--seed", type=int, default=127)
    args = parser.parse_args()
    for pair in ([args.pair] if args.pair else ["ir", "ri"]):
        for route in ([args.route] if args.route else ROUTES):
            match(pair, route, args.reference, args.seed)
