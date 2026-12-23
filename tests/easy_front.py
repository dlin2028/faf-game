"""Verify the Easy 8v8 opening through the first Skipper assault and hangar rollout."""

import argparse
from hashlib import sha256
import json
from pathlib import Path

from march_battle import ROOT, catalog, lockstep, require, review

# The native server with installed data supplies the gameplay baseline.
# Leave eight ticks for the network recorder to drain before stopping.
WIRE_END = 2880
LAST = WIRE_END + 8
GAMEPLAY = "5c8c4140a03e4c1922f9dd68541e3273a1fbf601a070b03032009c7e567bfb17"


def samples(peer, army, ticks):
    frames = {}
    with (peer / f"army{army - 1}/view.jsonl").open() as stream:
        next(stream)
        for tick in range(max(ticks) + 1):
            line = next(stream)
            if tick in ticks:
                frame = json.loads(line)
                require(frame["beat"] == tick, "wrong replay frame")
                frames[tick] = frame["own"]
    return frames


def check(peer):
    trace = lockstep.digests(peer / "digests", LAST)
    rows = "".join(f"{t} {trace[t]}\n" for t in range(1, LAST + 1))
    require(sha256(rows.encode()).hexdigest() == GAMEPLAY, "drift from native server")
    expected = {1885: 0, 1886: 1, 1957: 1, 2495: 4, 2502: 2, 2516: 1, 2531: 1, 2532: 0}
    for tick, units in samples(peer, 1, expected).items():
        bots = [u for u in units if u[1] == "uel0106"]
        require(len(bots) == expected[tick], f"wrong Skipper count at {tick}")
        if tick == 1957:
            require(bots[0][5:8] == [75, 75, 1], "first Skipper failed to complete")
        if tick == 2531:
            require(bots[0][2:5] == [55.7, 11.8, 60.5], "wrong firing position")
    crew = samples(peer, 2, (2805, 2844))
    for tick, count in [(2805, 1), (2844, 2)]:
        require(sum(u[1] == "ual0105" for u in crew[tick]) == count,
                f"wrong hangar production at {tick}")


def run(pair, reference):
    roots = {"r": reference, "i": ROOT}
    for role in set(pair):
        catalog.verify(role, roots[role])
    inits = [roots[role] / "bin/SupComDataPath.lua" for role in pair]
    path = lockstep.play(
        ROOT / ".runs/basin-peer", inits, "marchfront", seed=841, bots=14,
        factions=(1, 2), personality="easy", watch="easy", last=WIRE_END,
        drain=LAST-WIRE_END, pace=9, timeout=120, negotiate=pair[0] != pair[1],
    )
    report = json.loads((path / "report.json").read_bytes())
    require(not report["ended"] and report["ticks"] == LAST + 1, "wrong interval")
    require(report["native_ai"] == 16 and report["sources"] == 2 and not report["commands"],
            "wrong army control")
    review.review(path, reference)
    for name in ("offer", "answer"):
        check(path / name)
    print(f"PASS {pair} March Front, 16 Easy bots through tick {LAST} (timed opening)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=("ii", "rr", "ir", "ri"))
    args = parser.parse_args()
    for pairing in [args.pair] if args.pair else ("ii", "rr", "ir", "ri"):
        run(pairing, args.reference)
