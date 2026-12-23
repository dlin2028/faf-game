"""Verify all sixteen native AI armies on Delta, including an offline reference trace."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import catalog
from tools.bot_game import ENGINE, ROOT, bot_game, digests, require

# Measured on the unmodified reference server at engine revision 3b137b2cb.
# Beat zero is the native rules catalog, independently pinned for each role.
LAST = 1075
GAMEPLAY = "33f629f022219af90a28d2b1b3fe76831c312efb0cdf2e1d94d0b54f970efb83"


def validate(trace, rules):
    require(len(trace) == LAST + 1, "missing or extra simulation beats")
    require(trace[0] == rules, "unexpected native rules digest")
    rows = "".join(f"{n} {trace[n]}\n" for n in range(1, LAST + 1))
    require(sha256(rows.encode()).hexdigest() == GAMEPLAY, "8v8 AI opening drift")


def opening(server, reference, independent):
    rules = catalog.verify("i" if independent else "r", ROOT if independent else reference)
    run = bot_game(server, reference, "delta", 91, (1, 2), "adaptive", "rush", LAST,
                   independent=independent)
    report = json.loads((run / "verified.json").read_bytes())
    require(report["reference"] != independent and not report["ended"], "wrong opening mode")
    trace = digests(run / "digests", LAST)
    validate(trace, rules)
    print(f"PASS 16 AI armies, native server and replay through tick {LAST}")
    return trace


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--server", type=Path, default=ENGINE.with_name("server"))
    parser.add_argument("--compare", type=Path, metavar="GAME", help="also run the installed reference")
    args = parser.parse_args()
    independent = opening(args.server, None, True)
    if args.compare:
        installed = opening(args.server, args.compare, False)
        for tick in range(1, LAST + 1):
            require(installed[tick] == independent[tick], f"gameplay divergence at {tick}")
        print("PASS both catalogs verified, every gameplay checksum matched between the two servers")
