#!/usr/bin/env python3
"""Build two factories over the network, queue two workers at each and verify the race."""

import math
import re

import ui_session
from evidence import check

TICKS = 900
TYPES = ("ueb0101", "ueb0102")
SAMPLE = re.compile(
    r"lua: LINE t=(\d+) i=(\d+) mass=(\S+) power=(\S+) plant=(\S+) workers=(\S+)"
)
RESULT = re.compile(r"lua: PRODUCED a=(\d+) b=(\d+) winner=(\d+)\b")


def orders(path):
    rows = path.read_text().splitlines()
    check(rows[-1:] == [f"# end {TICKS}"], "unfinished factory recording")
    records = [r for r in rows if r and not r.startswith("#")]
    check(len(records) == 4, "expected one build and one production order per player")
    turns = [[], []]
    prev = 0
    for row in records:
        fields = row.split()
        t, player, seq, army, action, queue = map(int, fields[:6])
        check(
            prev <= t < TICKS
            and player in (0, 1)
            and army == player + 1
            and seq == len(turns[player])
            and seq < 2
            and not queue,
            f"invalid order {row}",
        )
        prev = t
        if seq == 0:
            site = (80 * army - 4.5, 10, 110.5)
            target = "g" + ",".join(str(int(v * (1 << 32))) for v in site)
            check(
                action == 8
                and fields[8:12] == [target, str(player), TYPES[player], "1"],
                f"wrong factory or construction site {row}",
            )
            turns[player].append(t)
        else:
            check(
                action == 7
                and fields[8] == "-"
                and fields[10:12] == ["uel0105", "2"]
                and t > turns[player][0] + 300
                and int(fields[9]) >= 2,
                f"wrong production order {row}",
            )
            turns[player].extend([t, int(fields[9])])
    check(
        all(len(x) == 3 for x in turns) and turns[0][-1] != turns[1][-1],
        "missing factory",
    )
    return records, turns


def audit(text, turns):
    rows = SAMPLE.findall(text)
    check(len(rows) == TICKS * 2, "missing production samples")
    ids = [{}, {}]
    finishes = [0, 0]
    for k, (stamp, army, mass, energy, plant, workers) in enumerate(rows):
        t, i = int(stamp), int(army) - 1
        check((t, i) == (k // 2 + 1, k % 2), "duplicate or out of order factory sample")
        start, queue, plant_id = turns[i]
        elapsed = t - start - 1
        kind, eid, progress, pending = plant.split("/")
        check(
            (kind, int(eid)) == ((TYPES[i], plant_id) if elapsed >= 0 else ("-", -1)),
            f"wrong factory at {stamp} for {army}",
        )
        work = max(0, min(300, elapsed))
        check(
            abs(float(progress) - (work / 300 if elapsed >= 0 else -1)) < 1e-6,
            f"wrong factory progress at {stamp}",
        )
        # The two exits take different amounts of time to free the pad.
        ages = [t - queue - 1, t - queue - 1 - (159, 163)[i]]
        active = [age for age in ages if age >= 0]
        done = sum(age >= 130 for age in active)
        check(int(pending) == (2 - done if active else 0), f"wrong queue at {stamp}")
        labor = sum(min(age, 130) for age in active)
        m = (
            (0.1 * t if t < 6 else 650 + max(0, elapsed) * 0.1)
            - work * (0.8, 0.7)[i]
            - 0.4 * labor
        )
        e = (
            (2 * t if t < 6 else 4000 + 2 * max(0, elapsed))
            - work * (7, 8)[i]
            - 2 * labor
        )
        check(
            abs(float(mass) - m) < 1e-5 and abs(float(energy) - e) < 1e-5,
            f"wrong factory funding at {stamp} for {army}",
        )
        units = (
            []
            if workers == "-"
            else sorted(
                [w.split("/") for w in workers.split("|")], key=lambda r: int(r[0])
            )
        )
        check(len(units) == len(active), f"wrong number of engineers at {stamp}")
        for index, (age, unit) in enumerate(zip(active, units)):
            uid, f, health, x, y, z, attached = unit
            check(
                int(uid) > plant_id and ids[i].setdefault(index, uid) == uid,
                "worker ID changed",
            )
            fraction = min(1, age / 130)
            check(
                abs(float(f) - fraction) < 1e-6
                and abs(float(health) - min(150, 1 + 150 * fraction)) < 0.0001,
                f"bad engineer health or progress at {stamp}",
            )
            check(
                int(attached) == (0 < age <= (130, 136)[i]),
                f"unexpected coupling at {stamp}",
            )
            check(
                all(math.isfinite(float(v)) for v in (x, y, z)),
                "nonfinite worker position",
            )
            if t == TICKS:
                check(
                    float(y) == 10
                    and float(z) > 113
                    and abs(float(x) - (80 * (i + 1) - 4.5)) < 3,
                    "worker failed to leave factory",
                )
        if done == 2 and not finishes[i]:
            finishes[i] = t
    check(
        len(set(ids[0].values()) | set(ids[1].values())) == 4 and all(finishes),
        "missing finished workers",
    )
    a, b = finishes
    winner = 0 if a == b else 1 if a < b else 2
    check(
        RESULT.findall(text) == [(str(a), str(b), str(winner))],
        "incorrect production result",
    )
    return rows, {
        "checkpoints": len(rows),
        "finish_ticks": finishes,
        "winner": winner,
        "final": rows[-2:],
    }


CASE = ui_session.Scenario(
    "production.lua", "production_orders.lua", TICKS, 2, orders, audit
)

if __name__ == "__main__":
    ui_session.main(CASE, __doc__)
