#!/usr/bin/env python3
"""Verify network fire orders, commander damage, regeneration and the timed round."""

import re

import ui_session
from evidence import check

TICKS = 1200
SAMPLE = re.compile(
    r"lua: DUEL tick=(\d+) state=(\d+),(\d+) hp=(\d+),(\d+) positions=([^\s]+)"
)


def orders(recording, ticks=TICKS, count=2):
    lines = recording.read_text().splitlines()
    check(lines[-1:] == [f"# end {ticks}"], "incomplete duel replay")
    records = [line for line in lines if line and not line.startswith("#")]
    check(len(records) == 2 * count, "missing fire orders")
    times = [[], []]
    last = -1
    for record in records:
        parts = record.split()
        t, player, seq, army = map(int, parts[:4])
        check(
            last <= t < ticks
            and player in (0, 1)
            and seq == len(times[player]) < count
            and army == player + 1
            and parts[4:]
            == [
                "1",
                "1",
                "-",
                "-",
                "-",
                str(player),
                "-",
                "0",
                "f2" if seq == 0 else "f1",
                "-",
                "-",
                "-",
                "-",
                "-",
            ],
            f"incorrect fire order {record}",
        )
        start = 1150 if seq else 20 + 100 * player
        check(start <= t < min(ticks, start + 90), f"unexpected order time {t}")
        times[player].append(t)
        last = t
    return records, times


def audit(text, times):
    rows = SAMPLE.findall(text)
    check(len(rows) == TICKS, "incomplete duel observations")
    health = [12000, 12000]
    hits = [[], []]
    for tick, row in enumerate(rows, 1):
        check(
            int(row[0]) == tick and row[5] == "80,108,80,125",
            f"wrong duel tick or position {tick}",
        )
        for i, (start, stop) in enumerate(times):
            state = 2 if start < tick <= stop else 1
            check(int(row[i + 1]) == state, f"fire mode did not change at tick {tick}")
            # A hit subtracts 100. Each damaged hull recovers one point per tick.
            hp = int(row[3 + i])
            recovered = min(12000, health[i] + 1)
            if hp < recovered:
                check(hp == recovered - 100 and hp > 0, f"unexpected damage at {tick}")
                hits[1 - i].append(tick)
            else:
                check(hp == recovered, f"unexpected regeneration at {tick}")
            health[i] = hp
    for (start, stop), impacts in zip(times, hits):
        check(
            len(impacts) >= 90
            and start < impacts[0] <= start + 35
            and stop - 10 <= impacts[-1] <= stop + 10
            and all(b - a == 10 for a, b in zip(impacts, impacts[1:])),
            "shot cadence or duration differs from fire orders",
        )
    winner = 1 if health[0] > health[1] else 2 if health[1] > health[0] else 0
    check(
        winner == 1
        and re.findall(r"lua: DUELRESULT winner=(\d+)", text) == [str(winner)],
        "incorrect duel outcome",
    )
    return rows, {
        "checkpoints": len(rows),
        "winner": winner,
        "score": health,
        "events": hits,
        "final": rows[-1],
    }


CASE = ui_session.Scenario("duel.lua", "duel_orders.lua", TICKS, 2, orders, audit)

if __name__ == "__main__":
    ui_session.main(CASE, __doc__)
