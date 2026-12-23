#!/usr/bin/env python3
"""Drive both players from their real UI VMs. Compare live and replayed construction."""

import math
import re

import ui_session
from evidence import check

TICKS = 1200
YARD = re.compile(
    r"lua: YARD tick=(\d+) army=(\d+) x=(\S+) z=(\S+) mass=(\S+) "
    r"energy=(\S+) income=(\S+) build=(\S+)"
)


def orders(recording):
    rows = recording.read_text().splitlines()
    check(rows[-1:] == [f"# end {TICKS}"], f"unfinished recording {recording}")
    records = [line for line in rows if line and not line.startswith("#")]
    check(len(records) == 8, f"expected eight orders in {recording}")
    times = [[], []]
    last = 0
    for row in records:
        fields = row.split()
        tick, player, sequence, army, action = map(int, fields[:5])
        check(
            last <= tick < TICKS
            and player in (0, 1)
            and army == player + 1
            and sequence == len(times[player])
            and sequence < 4
            and fields[9] == str(player),
            f"unexpected command {row}",
        )
        x = 48 + 160 * player
        target = [(x + 4.5, 10, 128.5), (x + 0.5, 10, 124.5), (x, 0, 152), (x, 0, 132)][
            sequence
        ]
        check(
            fields[8] == "g" + ",".join(str(int(n * (1 << 32))) for n in target)
            and (action, fields[10]) == ((8, "ueb1101") if sequence < 2 else (2, "-")),
            f"wrong order {row}",
        )
        times[player].append(tick)
        last = tick
    return records, times


def audit(text, times):
    rows = YARD.findall(text)
    check(len(rows) == 2 * TICKS // 10, "missing workshop observations")
    # Seed 17 and four builds. The two generators fail a tick apart.
    shutdown = (853, 854)
    trip = re.findall(r"lua: TRIP tick=(\d+) army=(\d+) gone=(\w+) income=(\d+)", text)
    expected = [
        (str(t), str(i), str(t >= stop).lower(), "2" if t >= stop else "4")
        for t in range(850, 857)
        for i, stop in enumerate(shutdown, 1)
    ]
    check(trip == expected, f"unexpected power cut {trip}")
    wrecks = re.findall(r"lua: YARDSCRAP (.+)", text)
    check(
        wrecks
        == [f"x={x} z=128.5 mass=67.5 energy=0 time=1.35" for x in (52.5, 212.5)],
        f"unexpected workshop wrecks {wrecks}",
    )
    for index, (tick, army, *values) in enumerate(rows):
        t, i = int(tick), int(army) - 1
        check(
            t == 10 * (1 + index // 2) and i == index % 2, f"wrong checkpoint {index}"
        )
        x, z, mass, energy, income, progress = map(float, values)
        check(all(math.isfinite(float(v)) for v in values), "invalid workshop state")
        # The applied turn precedes the first active construction tick by one.
        elapsed = [t - turn - 1 for turn in times[i][:2]]
        work = sum(max(0, min(age, 250)) for age in elapsed)
        produced = sum(max(0, age - 250) * 2 for age in elapsed)
        rate = sum(2 for age in elapsed if age > 250)
        if t >= shutdown[i]:
            rate -= 2
            produced -= 2 * (t - shutdown[i] + 1)
        active = [age / 250 for age in elapsed if 0 <= age < 250]
        check(
            abs(mass - (200 - work * 0.3)) < 1e-5
            and abs(energy - (2000 - 3 * work + produced)) < 1e-4
            and income == rate
            and abs(progress - (active[0] if active else -1)) < 1e-6,
            f"workshop accounting failed at tick {t} for army {army}: {values}, orders {times[i]}",
        )
        if t in (1200, 950):
            check(
                abs(x - (48 + 160 * i)) < 1
                and abs(z - (132 if t == 1200 else 152)) < 2
                and abs(mass - 50) < 1e-5
                and rate == 2,
                f"missing generator or movement at {t}",
            )
    return (rows, trip, wrecks), {
        "checkpoints": len(rows),
        "power_cut": trip,
        "wrecks": wrecks,
        "final": rows[-2:],
    }


if __name__ == "__main__":
    ui_session.main(
        ui_session.Scenario("workshop.lua", "orders.lua", TICKS, 4, orders, audit),
        __doc__,
    )
