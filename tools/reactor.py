#!/usr/bin/env python3
"""Verify two real orders, lethal fire, secondary destruction and loss of storage."""

import re
from functools import partial

import duel
import ui_session
from evidence import check

TICKS = 3000
SAMPLE = re.compile(r"lua: REACTOR tick=(\d+) a=([^\s]+) b=([^\s]+)")
orders = partial(duel.orders, ticks=TICKS, count=1)


def audit(text, times):
    rows = SAMPLE.findall(text)
    check(len(rows) == TICKS, "incomplete reactor observations")
    hits = [[], []]
    health = [12000, 12000]
    killed = [None, None]
    removed = [None, None]
    for tick, row in enumerate(rows, 1):
        check(int(row[0]) == tick, "missing or out of order reactor samples")
        for i, (start,) in enumerate(times):
            mode, hp, stored = row[i + 1].split(",")
            hp = int(hp)
            if hp == -1:
                check(
                    mode == "-1" and float(stored) == 0 and killed[i],
                    "lost hull or storage early",
                )
                if removed[i] is None:
                    removed[i] = tick
                continue
            check(removed[i] is None, "reactor returned after removal")
            check(
                float(stored) == (tick / 10 if tick < 6 else 650), "wrong mass reserve"
            )
            check(int(mode) == (1 if tick <= start else 2), "incorrect fire state")
            if killed[i]:
                check(hp == 0, "disabled hull recovered")
                continue
            recovered = min(12000, health[i] + 1)
            if hp == 0:
                killed[i] = tick
                if i == 0:
                    check(
                        killed[1] == tick - 1 and 100 < recovered <= 2500,
                        "missing secondary blast",
                    )
                else:
                    check(0 < recovered <= 100, "unexpected lethal hit")
                    hits[0].append(tick)
            elif hp != recovered:
                check(hp == recovered - 100 and hp > 0, "incorrect hit or regeneration")
                hits[1 - i].append(tick)
            health[i] = hp
    for (start,), shots in zip(times, hits):
        check(
            len(shots) >= 110
            and start < shots[0] <= start + 35
            and all(b - a == 10 for a, b in zip(shots, shots[1:])),
            "wrong shot spacing",
        )
    check(
        killed[1] is not None
        and killed[0] == killed[1] + 1
        and all(t and 21 <= t - killed[1] <= 23 for t in removed)
        and re.findall(r"lua: ENDREACTOR winner=(\d+)", text) == ["0"],
        "incorrect chain reaction, removal time or outcome",
    )
    return rows, {
        "checkpoints": len(rows),
        "winner": 0,
        "score": [0, 0],
        "events": {"hits": hits, "killed": killed, "removed": removed},
        "final": rows[-1],
    }


CASE = ui_session.Scenario("reactor.lua", "reactor_orders.lua", TICKS, 1, orders, audit)

if __name__ == "__main__":
    ui_session.main(CASE, __doc__)
