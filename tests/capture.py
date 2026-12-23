"""Check the opening of a 16-bot March Front match, including cross-faction captures."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import catalog, lockstep, review
from tools.bot_game import bot_game
from tools.lockstep import ROOT, require

# Measured with the original game on unmodified server 3b137b2cb. Beat
# zero is checked separately because it includes the role's catalog.
LAST = 2448
DRAIN = 8
GAMEPLAY = "5d418d7abc99a752c89dfce2e2dc21559f03ba5e535887ec788881636bbbc653"


def verify_trace(peer, role, reference):
    trace = lockstep.digests(peer / "digests", LAST)
    if role:
        require(trace[0] == catalog.verify(role, ROOT if role == "i" else reference), "raw rules changed")
    rows = "".join(f"{n} {trace[n]}\n" for n in range(1, LAST + 1))
    require(sha256(rows.encode()).hexdigest() == GAMEPLAY, "drift from native server")


def offline(server, reference, role):
    run = bot_game(server, reference, "marchfront", 127, (1, 2), "rush", "rush", LAST,
                   independent=role == "i")
    verify_trace(run, role, reference)


def network(pair, reference):
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    run = lockstep.play(
        ROOT / ".runs/basin-peer", inits, "marchfront", seed=127, bots=14,
        factions=(1, 2), personality="rush", watch="rush", last=LAST - DRAIN,
        drain=DRAIN, pace=7, timeout=90, negotiate=pair[0] != pair[1],
    )
    report = json.loads((run / "report.json").read_bytes())
    require(not report["ended"] and report["ticks"] == LAST + 1, "wrong opening length")
    require(report["native_ai"] == 16 and report["sources"] == 2 and not report["commands"],
            "expected 16 native armies without player input")
    for name, role in zip(("offer", "answer"), pair):
        peer = run / name
        log = (peer / "sim.log").read_text(errors="replace")
        for seat in (1, 2):
            require(log.count(f"BASIN native AI {seat} rush") == 1, "wrong seat controller")
        verify_trace(peer, None if report["negotiated"] else role, reference)
    review.review(run, reference)
    check_captures(run / "offer")
    print(f"PASS {pair} March Front, same captures and checksums through tick {LAST}")


def check_captures(peer):
    # Native entity IDs change on capture and can be recycled. Trace
    # each structure by blueprint and site across both owners instead.
    expected = {
        ("ueb1101", 46.5, 63.5): (1, 12, 1145),
        ("ueb1101", 46.5, 65.5): (1, 12, 1183),
        ("uab1101", 81.5, 63.5): (2, 7, 1196),
        ("uab1101", 81.5, 65.5): (2, 5, 1264),
        ("ueb0101", 41.5, 64.5): (1, 12, 1290),
        ("ueb1101", 48.5, 63.5): (1, 12, 1312),
        ("uab0101", 76.5, 64.5): (2, 11, 1376),
        ("uab1101", 83.5, 63.5): (2, 11, 1399),
        ("uab1101", 83.5, 65.5): (2, 11, 1421),
    }
    neighbor = ("uab1101", 83.5, 63.5)
    removed = {
        ("uab1101", 81.5, 63.5): 1436,
        ("uab1101", 81.5, 65.5): 1645,
        ("uab1101", 83.5, 65.5): 1719,
        ("uab0101", 76.5, 64.5): 1837,
        neighbor: 1856,
    }
    health = {}
    radar = {}
    # The two factories are working on different hulls when taken.
    bays = {
        ("uel0105", 41.5, 64.8): (1, 1289),
        ("ual0201", 76.5, 64.9): (2, 1375),
    }
    ownership = {}
    unfinished = []
    for army in range(1, 17):
        with (peer / f"army{army - 1}" / "view.jsonl").open() as stream:
            next(stream)
            foreign = "uab" if army % 2 else "ueb"
            for tick in range(LAST + 1):
                frame = json.loads(next(stream))
                require(frame["beat"] == tick, "view jumped over a simulation tick")
                if army == 8 and tick in (2406, 2407):
                    leader, = (u for u in frame["contacts"] if u[1] == "uel0001" and u[-1] == 0)
                    radar[tick] = len(frame["contacts"]), leader[7]
                    require(any(u[1] == "uab3101" and u[7] == 1 for u in frame["own"]),
                            "expected the radar station at the eighth base")
                if army == 16 and tick == 2448:
                    ready = [u[1] for u in frame["own"] if u[7] == 1]
                    require(ready.count("ual0201") == 3 and ready.count("ual0101") == 3,
                            "expected three tanks and three scouts in army 16")
                    require(any(u[1] == "ual0101" and (u[2], u[4]) == (15.7, 17.5) for u in frame["own"]),
                            "the first scout did not reach the far corner")
                for u in frame["own"]:
                    site = (u[1], u[2], u[4])
                    if site == neighbor and army == 11 and 1718 <= tick <= 1722:
                        health[tick] = u[5]
                    if site in bays and tick >= bays[site][1]:
                        require(0 < u[7] < 1, "expected a partially built unit")
                        unfinished.append((site, army, tick))
                    if u[1].startswith(foreign):
                        require(site in expected, f"unexpected transfer at {site}")
                    if site in expected and tick >= expected[site][2] - 1:
                        require(u[7] == 1, "incomplete captured site")
                        ownership.setdefault((site, tick), []).append(army)
    for site, (old, new, tick) in expected.items():
        require(ownership.get((site, tick - 1)) == [old], f"original owner missing at {site}")
        for t in range(tick, LAST + 1):
            owners = [new] if t < removed.get(site, LAST + 1) else []
            require(ownership.get((site, t), []) == owners, f"incorrect owner at {site} on tick {t}")
    require(radar == {2406: (124, 28), 2407: (145, 29)},
            "radar should reveal 21 more contacts and reacquire the opposing commander")
    require(health == {1718: 356, 1719: 356, 1720: 356, 1721: 106, 1722: 106},
            "blast must damage the neighboring generator two ticks after the first loss")
    require(sorted(unfinished) == sorted((site, *state) for site, state in bays.items()),
            "factory capture failed to cancel the unfinished engineer or tank")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=("ii", "rr", "ir", "ri"))
    parser.add_argument("--server", type=Path, help="also verify on an unmodified offline server")
    args = parser.parse_args()
    if args.server:
        for role in dict.fromkeys(args.pair or "ir"):
            offline(args.server, args.reference, role)
    for pair in [args.pair] if args.pair else ("ii", "rr", "ir", "ri"):
        network(pair, args.reference)
