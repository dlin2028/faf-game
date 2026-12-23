"""An observation-driven network player for Basin Duel."""

import json
import math
import threading

if __package__:
    from .lockstep import require
else:
    from lockstep import require


class ArmoredOpening:
    """Build a Foundry, dispatch Lances, then let the commander pursue."""

    def __init__(self, index, delta=False):
        self.site = (96 if index else 30, 64)
        self.enemy = (24.5 if index else 103.5, 64.5)
        self.limit = 6 if delta else 2
        self.projects = []
        if delta:
            self.site = (174 if index else 82, 114)
            self.enemy = (76.5 if index else 180.5, 113.5)
            x = 188.5 if index else 68.5
            self.projects = [
                ((x, 106.5), "extract", "pump"),
                ((x, 120.5), "extract", "pump"),
                ((180 if index else 76, 116), "power", "build"),
            ]
        self.retry = 0
        self.ordered = 0
        self.deployed = set()
        self.sent = 0
        self.started = False
        self.complete = False

    def decide(self, frame, commander):
        mass, energy = frame["eco"]["stored"]
        while self.projects:
            point, reason, action = self.projects[0]
            suffix = "1103" if action == "pump" else "1101"
            center = point if action == "pump" else (point[0]+.5, point[1]+.5)
            if any(u[1].endswith(suffix) and (u[2], u[4]) == center and u[7] == 1 for u in frame["own"]):
                self.projects.pop(0)
                self.retry = 0
                continue
            if frame["tick"] < self.retry:
                return None
            self.retry = frame["tick"] + 300
            return commander, point, reason, action
        if not self.started:
            if mass < 240 or energy < 2100:
                return None
            self.started = True
            return commander, self.site, "base", "foundry"

        yard = next((u for u in frame["own"] if u[1] in ("ueb0101", "uab0101") and u[5] > 0), None)
        if not yard:
            # A destroyed factory leaves the commander to defend the base.
            self.complete = True
            return None
        if yard[7] < 1:
            return None

        # Entity IDs can be reused after a casualty, even while the
        # replacement is still under construction.
        self.deployed.intersection_update(u[0] for u in frame["own"] if u[1].endswith("0201") and u[7] == 1 and u[5] > 0)
        for tank in frame["own"]:
            if tank[1] not in ("uel0201", "ual0201") or tank[0] in self.deployed:
                continue
            if tank[7] == 1 and tank[5] > 0:
                self.deployed.add(tank[0])
                self.sent += 1
                self.complete = self.sent == self.limit
                return tank, self.enemy, "sortie", "engage"
        cost, power = (56, 266) if yard[1] == "ueb0101" else (52, 260)
        if self.ordered < self.limit and mass >= cost and energy >= power:
            self.ordered += 1
            return yard, (yard[2], yard[4]), "reinforce", "lance"
        return None


class Pilot:
    """Decide from one army's observations and the public start markers."""

    def __init__(self, index, style, front=False):
        self.front = front
        self.style = style
        self.armor = ArmoredOpening(index, style == "delta") if style in ("armor", "delta") else None
        self.deposit = None
        self.destination = None
        self.last_contact = None
        self.seen = -100
        self.job = False
        self.next_order = 0
        self.index = index
        self.route = [
            (60.5 if not index else 68.5, 64.5),
            (94.5 if not index else 33.5, 64.5),
        ]
        if style == "delta":
            self.route = [(132.5 if index else 124.5, 113.5), self.armor.enemy]
        # Sweep the playable area if the rival has already left its base.
        scale = 2 if style == "delta" else 1
        self.patrol = [
            (scale*x, scale*z)
            for i, z in enumerate((20.5, 63.5, 107.5))
            for x in ((110.5, 18.5) if i % 2 == index else (18.5, 110.5))
        ]

    def decide(self, frame):
        tick = frame["tick"]
        if tick < (30 if self.front and self.style == "charge" else 55) or tick % 10 or tick < self.next_order:
            return None
        unit = next(
            (u for u in frame["own"] if u[1] in ("uel0001", "ual0001") and u[5] > 0),
            None,
        )
        if not unit:
            return None
        here = unit[2], unit[4]

        def send(point, reason, action="move", actor=unit):
            self.next_order = tick + 40
            if action == "move":
                self.destination = point
            return {
                "tick": tick,
                "reason": reason,
                "action": action,
                "data": {"unit": actor[0], "x": point[0], "z": point[1]},
            }

        if self.armor and not self.armor.complete:
            task = self.armor.decide(frame, unit)
            if task:
                actor, point, reason, action = task
                return send(point, reason, action, actor)
            if not self.armor.complete:
                return None

        if self.style == "mining":
            # Survey the home deposits. Wait for a completed pump before
            # issuing another order, allowing time for movement and building.
            x = 180.5 if self.index else 76.5
            sites = [(x + dx, 23.5 + dz) for dx in (-8, 8) for dz in (-7, 7)]
            built = {(u[2], u[4]) for u in frame["own"] if u[1].endswith("1103") and u[7] == 1}
            if self.deposit and self.deposit not in built and tick < self.next_order + 240:
                return None
            free = [p for p in sites if p not in built]
            if not free or frame["eco"]["stored"][0] < 36:
                return None
            self.deposit = min(free, key=lambda p: math.dist(p, here))
            return send(self.deposit, "extract", "pump")

        rival = next(
            (
                c
                for c in frame["contacts"]
                if c[1] in ("uel0001", "ual0001") and c[8] and c[8] > 0
                and c[10] % 2 != self.index
            ),
            None,
        )
        if rival:
            point = rival[4], rival[6]
            self.last_contact = point
            self.seen = tick
            distance = math.dist(here, point)
            if distance <= 19 or (
                self.destination and math.dist(self.destination, point) <= 19
            ):
                return None
            # Approach to firing distance while leaving room for the other commander.
            target = tuple(
                round(a + (b - a) * (1 - 12 / distance), 1) for a, b in zip(here, point)
            )
            return send(target, "pursue")

        # Give the engine time to report a loss after a contact disappears.
        if tick - self.seen <= 20:
            return None
        if self.style == "builder" and not self.job:
            self.job = True
            if frame["eco"]["stored"][0] >= 75 and frame["eco"]["stored"][1] >= 750:
                x = (80 if self.index else 46) if self.front else (102 if self.index else 24)
                decision = send((x, 68 if self.index else 60), "power", "build")
                self.next_order = tick + 170
                return decision

        if (
            self.destination
            and math.dist(here, self.destination) > 1.5
            and tick < self.next_order + 450
        ):
            return None
        if self.last_contact:
            point = self.last_contact
            self.last_contact = None
            if math.dist(here, point) > 4:
                return send(point, "investigate")
        if self.route:
            return send(self.route.pop(0), "advance")
        point = self.patrol.pop(0)
        self.patrol.append(point)
        return send(point, "search")


class Controller:
    def __init__(self, seat, style, front=False):
        self.front = front
        self.seat = seat
        self.style = style
        self.stop = threading.Event()
        self.thread = threading.Thread(target=self.run, daemon=True)
        self.failure = None

    def run(self):
        try:
            pilot = Pilot(self.seat.index, self.style, self.front)
            with (self.seat.folder / "decisions.jsonl").open("w") as record:
                while not self.stop.is_set():
                    for frame in self.seat.frames():
                        decision = pilot.decide(frame)
                        if decision:
                            self.seat.order(decision["data"], decision["action"], sample=frame)
                            print(json.dumps(decision), file=record, flush=True)
                    self.stop.wait(0.003)
        except Exception as error:  # noqa: BLE001 - re-raised when joining the pilot thread
            self.failure = error

    def close(self):
        self.stop.set()
        self.thread.join()
        if self.failure:
            raise self.failure


def verify(folder, index, style, ticks, *, observations=None, front=False):
    pilot = Pilot(index, style, front)
    decisions = []
    orders = []
    actors = {}
    with (observations or folder / "view.jsonl").open() as stream:
        require(json.loads(next(stream))["army"] == index, "wrong pilot view")
        for beat in range(ticks):
            frame = json.loads(next(stream))
            require(frame["beat"] == beat, "missing pilot observation")
            decision = pilot.decide(frame)
            if decision:
                decisions.append(decision)
                subject = decision["data"]["unit"]
                actors[subject] = next(u[1] for u in frame["own"] if u[0] == subject)
            orders.extend(frame["cmds"])
    logged = [
        json.loads(line)
        for line in (folder / "decisions.jsonl").read_text().splitlines()
    ]
    require(decisions == logged, "pilot decisions did not reproduce")
    require(len(orders) == len(decisions) > 0, "pilot order missing")
    for decision, cmd in zip(decisions, orders):
        data = decision["data"]
        action = decision["action"]
        expected = {"move": "Move", "engage": "AggressiveMove", "build": "BuildMobile",
                    "pump": "BuildMobile", "foundry": "BuildMobile", "lance": "BuildFactory"}[action]
        require(
            cmd["type"] == expected
            and cmd["units"] == [data["unit"]]
            and cmd["b"] >= decision["tick"],
            "pilot order changed",
        )
        if action in ("foundry", "lance", "build", "pump"):
            faction = actors[data["unit"]][:2]
            kind = {"foundry": "b0101", "lance": "l0201", "build": "b1101", "pump": "b1103"}
            require(cmd.get("bp") == faction + kind[action], "pilot blueprint changed")
        if action == "lance":
            require(cmd["target"] is None and not cmd["clear"], "tank production queue changed")
            continue
        target = cmd["target"]["ground"]
        require(
            math.dist([target[0], target[2]], [data["x"], data["z"]]) < 0.01,
            "pilot target changed",
        )
    return decisions
