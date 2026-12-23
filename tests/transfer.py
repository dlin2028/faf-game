"""Verify ownership, promotion and construction in a complete Adaptive 8v8 battle."""
import json

from march_battle import require, run_battle

# Measured on the unmodified server at revision 3b137b2cb with the original game.
LAST = 4152
GAMEPLAY = "48960ccce1b8801c8d011fca45615aa316d2610a5d9238ccf077ddc047cf1d0b"


def check_transfer(peer):
    # Read both sides of the handover. The unit is recreated under the
    # new owner, so following just its original entity ID loses the tank.
    expected = {
        1437: (2, 140, 140),
        1438: (2, 154, 154),
        1670: (2, 154, 154),
        1671: (3, 154, 154),
        1709: (3, 154, 154),
        1710: (3, 168, 168),
        1756: (3, 5.7, 168),
        1757: None,
    }
    ids = {}
    found = {tick: [] for tick in expected}
    for army in (2, 3):
        with (peer / f"army{army - 1}" / "view.jsonl").open() as stream:
            next(stream)
            for tick in range(max(expected) + 1):
                frame = json.loads(next(stream))
                if tick not in expected:
                    continue
                require(frame["beat"] == tick, "incorrect frame")
                for unit in frame["own"]:
                    if unit[1] == "ual0201" and unit[2:5] == [82.3, 12, 68.3]:
                        require(ids.setdefault(army, unit[0]) == unit[0], "tank changed within army")
                        found[tick].append((army, unit[5], unit[6]))
    for tick, state in expected.items():
        require(found[tick] == ([state] if state else []), f"tank transfer drift at {tick}")
    require(ids[2] != ids[3], "missing entity handover")


def check_bases(peer):
    # Compare construction, damage and scout positions. The live checksum
    # alone does not identify the unit or the cause of a divergence.
    samples = {
        (14, "uab1101"): {
            1951: (102.5, 100.5, 1, 0),
            1999: (102.5, 100.5, 227.3, .38),
            2359: (102.5, 100.5, 600, 1),
        },
        (12, "uab3101"): {
            1960: (116.5, 80.5, 1, 0),
            2171: (116.5, 80.5, 10, 1),
        },
        (7, "ueb0102"): {
            2420: (18.5, 43.5, 1565.4, .35),
            2421: (18.5, 43.5, 1463.2, .35),
        },
        (16, "uab3101"): {
            3535: (116.5, 112.5, 4.3, .43),
        },
        (12, "ual0101"): {
            3630: (108.5, 81.5, 20, 1),
            3800: (70.2, 68.2, 20, 1),
        },
        (16, "ual0101"): {
            2760: (111.5, 114.4, 20, 1),
            2800: (112.5, 115.7, 20, 1),
        },
    }
    for (army, blueprint), steps in samples.items():
        with (peer / f"army{army - 1}" / "view.jsonl").open() as stream:
            next(stream)
            entity = None
            for tick in range(max(steps) + 1):
                row = next(stream)
                if tick not in steps:
                    continue
                frame = json.loads(row)
                matches = [u[0] for u in frame["own"] if u[1] == blueprint
                           and (u[2], u[4], u[5], u[7]) == steps[tick]]
                require(frame["beat"] == tick and len(matches) == 1,
                        f"army {army} expected {blueprint} at tick {tick}")
                require(entity is None or entity == matches[0], f"replacement {blueprint}")
                entity = matches[0]


def check_hangar(peer):
    # The first worker descends on the platform before driving south.
    # The hangar takes a second order while the land line makes scouts.
    path = {3919: (12.8, 91.5), 3924: (12.2, 91.5), 3945: (12, 94.2), 3958: (12, 96.1)}
    with (peer / "army12/view.jsonl").open() as stream:
        next(stream)
        worker = None
        for tick in range(max(path) + 1):
            row = next(stream)
            if tick not in path:
                continue
            frame = json.loads(row)
            require(frame["beat"] == tick, "hangar frame missing")
            units = [u for u in frame["own"] if u[1] == "uel0105" and u[2] == 18.5]
            ready = [u[0] for u in units if tuple(u[3:5]) == path[tick] and u[7] == 1]
            require(len(ready) == 1 and worker in (None, ready[0]), "engineer rollout drift")
            worker = ready[0]
        require(any(u[0] != worker and u[4] == 91.5 and u[7] == 0 for u in units),
                "missing second hangar engineer")


def check_battle(peer):
    check_transfer(peer)
    check_bases(peer)
    check_hangar(peer)


if __name__ == "__main__":
    run_battle(__doc__, "adaptive", 91, LAST, GAMEPLAY, check_battle)
