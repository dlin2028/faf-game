#!/usr/bin/env python3
"""Send two couriers per player past stationary guns. Validate both live and replayed combat."""

import re

import ui_session
from evidence import check, commands

TICKS = 700
LANES = (48, 208, 24, 218)
STATE = re.compile(r"lua: CROSS tick=(\d+) courier=(\d+) hp=(-?\d+) z=(\S+)")


def orders(recording):
    records, seen = commands(recording, TICKS)
    check(seen == [2, 2], f"expected two moves per player in {recording}")
    times = [None] * 4
    for record in records:
        fields = record.split()
        t, player, sequence = map(int, fields[:3])
        actor = player + 2 * sequence
        x = LANES[actor]
        check(
            fields[8:12] == [f"g{x << 32},0,{152 << 32}", str(actor), "-", "1"]
            and (20 <= t < 160 if sequence == 0 else 260 <= t < 350),
            f"wrong courier, route or launch time in {record}",
        )
        times[actor] = t
    return records, times


def audit(text, times):
    rows = STATE.findall(text)
    events = [[] for _ in LANES]
    positions = [{} for _ in LANES]
    last = (0, 0)
    for tick, courier, health, z in rows:
        t, i, hp, distance = int(tick), int(courier) - 1, int(health), float(z)
        check(
            0 <= i < 4 and 1 <= t <= TICKS and (t, i) > last,
            "invalid crossing event sequence",
        )
        last = (t, i)
        check(
            distance == -1 if hp == -1 else 90 <= distance <= 153,
            "invalid courier position",
        )
        if t <= times[i]:
            check(hp == 150 and distance == 90, "courier changed before its move order")
        if not events[i] or events[i][-1][1] != hp:
            events[i].append((t, hp))
        else:
            check(t % 10 == 0, "unexpected extra sample")
        positions[i][t] = distance
    for i, track in enumerate(positions):
        check(
            set(range(10, TICKS + 1, 10)) <= track.keys() and events[i][0] == (1, 150),
            "missing courier samples",
        )
        if i == 2:
            check(
                events[i] == [(1, 150)] and track[TICKS] >= 150, "flank failed to cross"
            )
        else:
            check(
                [hp for _, hp in events[i]] == [150, 50, 0, -1],
                "expected two hits then removal",
            )
            (_, _), (first, _), (fatal, _), (gone, _) = events[i]
            check(
                110 <= first - times[i] <= 125
                and fatal == first + 10
                and 1 <= gone - fatal <= 6,
                f"unexpected damage timing for courier {i + 1}: {events[i]} after {times[i]}",
            )
            check(
                110 <= track[first] < track[fatal] <= 115, "wrong engagement position"
            )
    check(
        re.findall(r"lua: CROSSING winner=(\d+) score=(\d+),(\d+)", text)
        == [("1", "1", "0")],
        "wrong crossing outcome",
    )
    return rows, {
        "checkpoints": len(rows),
        "final": rows[-4:],
        "events": events,
        "score": [1, 0],
        "winner": 1,
    }


CASE = ui_session.Scenario(
    "crossing.lua", "crossing_orders.lua", TICKS, 2, orders, audit
)

if __name__ == "__main__":
    ui_session.main(CASE, __doc__)
