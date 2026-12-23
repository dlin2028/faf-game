"""Reproduce two complete reference matches, including the full digest stream."""

import argparse
import json
import sys
from hashlib import sha256
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.bot_game import ENGINE, ROOT, bot_game, require

# Measured on macOS arm64 with scfa-re 3b137b2cb. The hashes include beat zero.
CASES = {
    "scmp_001": (
        127,
        15546,
        2,
        "f1e94ea6ae5632526ff76e3e4178489e68a1a35bf33477a0b17a6a9f856bb0d4",
    ),
    "delta": (
        91,
        17083,
        3,
        "bf2878c1e4bc032cf5cc2a02533f2e06fa47b6d1e2275892c6bd4ba8c4261e45",
    ),
}


def check(run, name):
    _, ticks, team, digest = CASES[name]
    data = json.loads((run / "verified.json").read_bytes())
    winners = [i for i, outcome, _ in data["results"] if outcome == "victory"]
    count = 16 if name == "delta" else 2
    require(data["ended"] and data["tick_count"] == ticks, "unexpected finish")
    require(
        sorted(winners) == list(range(team - 1, count + 1, 2)), "different winning team"
    )
    require(
        sha256((run / "digests").read_bytes()).hexdigest() == digest, "baseline drift"
    )
    print(f"PASS {name} team {team} won, all {ticks} ticks reproduced")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--server", type=Path, default=ENGINE.with_name("server"))
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--map", choices=CASES)
    args = parser.parse_args()
    for scenario in [args.map] if args.map else CASES:
        run = bot_game(
            args.server,
            args.reference,
            scenario,
            CASES[scenario][0],
            (1, 2),
            "adaptive",
            "rush",
        )
        check(run, scenario)
