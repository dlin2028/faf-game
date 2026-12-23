"""Check a vehicle capture and two promotions during a timed Adaptive 8v8 opening."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import catalog, lockstep, review
from tools.bot_game import bot_game
from tools.lockstep import ROOT, require

# Original files on the unmodified server, revision 3b137b2cb. Tick zero
# authenticates each catalog separately and is excluded from this digest.
LAST = 3108
GAMEPLAY = "36c8efc6b6ca55f8c50409a11090916512a8d2347426514daf93878ce564da81"


def trace(peer, rules=None):
    values = lockstep.digests(peer / "digests", LAST)
    if rules is not None:
        require(values[0] == rules, "wrong rules digest")
    data = "".join(f"{t} {values[t]}\n" for t in range(1, LAST + 1))
    require(sha256(data.encode()).hexdigest() == GAMEPLAY, "Adaptive opening differs from server")
    return values


def offline(server, reference, role):
    rules = catalog.verify(role, ROOT if role == "i" else reference)
    run = bot_game(server, reference, "marchfront", 91, (1, 2), "adaptive", "adaptive",
                   LAST, independent=role == "i")
    return trace(run, rules)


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


def network(pair, reference):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    run = lockstep.play(
        ROOT / ".runs/basin-peer", inits, "marchfront", seed=91, bots=14,
        factions=(1, 2), personality="adaptive", watch="adaptive", last=LAST - 8,
        drain=8, pace=7, timeout=120, negotiate=pair[0] != pair[1],
    )
    report = json.loads((run / "report.json").read_bytes())
    require(not report["ended"] and report["ticks"] == LAST + 1, "wrong opening length")
    require(report["native_ai"] == 16 and report["sources"] == 2 and not report["commands"],
            "expected 16 native bots and two network sources")
    for name, role in zip(("offer", "answer"), pair):
        peer = run / name
        log = (peer / "sim.log").read_text(errors="replace")
        for seat in (1, 2):
            require(log.count(f"BASIN native AI {seat} adaptive") == 1, "incorrect AI assignment")
        rules = catalog.verify(role, ROOT if role == "i" else reference)
        trace(peer, None if report["negotiated"] else rules)
    review.review(run, reference)
    for name in ("offer", "answer"):
        check_transfer(run / name)
        check_bases(run / name)
    print(f"PASS {pair} Adaptive opening through tick {LAST}, captured tank promotes at tick 1710")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pair", choices=("rr", "ii", "ir", "ri"))
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--server", type=Path, help="also run the unmodified offline server and replays")
    args = parser.parse_args()
    pairs = [args.pair] if args.pair else ["rr", "ii", "ir", "ri"]
    if args.server:
        for role in sorted(set("".join(pairs))):
            offline(args.server, args.reference, role)
    for pair in pairs:
        network(pair, args.reference)
