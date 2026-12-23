"""Compare complete First Blood games with 16 native bots and no injected commands."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import catalog
from tools.bot_game import ENGINE, ROOT, bot_game, digests, require

# SHA-256 over each complete reference gameplay trace after the native catalog.
# The losing engineer is the first rollout of army 2 in each of these games.
CASES = {
    127: ("rush", (1, 2), 1115, "b09752682b01d6bc2b23655462d17718960c00166d8b94ee7103c39c9e6e416a"),
    91: ("adaptive", (1, 2), 1115, "a951473b7c99400cc6272d9c793d21a3691e60ce8b63bd0590e11a6f2f9a2ce2"),
    311: ("rush", (2, 1), 888, "bdc88b9415fdc2b01c4962eb4aec261a36864b1de9c42b8c074ba18319979264"),
    841: ("easy", (1, 2), 1012, "fc63eb47dfc03775b74f17bb121b64b5833c2eddf437f0e38521f8e32002bd0c"),
}


def losses(path):
    return re.findall(r"FIRSTBLOOD loss (\d+) (\d+) (\w+) at (\d+)", path.read_text(errors="replace"))


def check(server, reference, seed):
    profile, factions, last, baseline = CASES[seed]
    independent = reference is None
    rules = catalog.verify("i" if independent else "r", ROOT if independent else reference)
    run = bot_game(server, reference, "firstblood", seed, factions, profile, profile,
                   independent=independent)
    report = json.loads((run / "verified.json").read_text())
    require(report["ended"] and report["tick_count"] == last + 1, "unexpected decision tick")
    engineer = "uel0105" if factions[1] == 1 else "ual0105"
    events = losses(run / "out/server.log")
    require(events == [("2", "1048581", engineer, str(last))], "wrong casualty")
    require(events == losses(run / "replay/sim.log"), "replay casualty changed")
    expected = [[n, "victory" if n % 2 else "defeat", last] for n in range(1, 17)]
    require(report["results"] == expected, "unexpected army results")
    trace = digests(run / "digests", last)
    require(trace[0] == rules, "unexpected native catalog")
    rows = "".join(f"{n} {trace[n]}\n" for n in range(1, last + 1))
    require(sha256(rows.encode()).hexdigest() == baseline, "First Blood gameplay drift")
    print(f"PASS 16 native {profile} bots, seed {seed}, army 2 lost {engineer} at tick {last}")
    return trace[1:], events, report["results"]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--server", type=Path, default=ENGINE.with_name("server"))
    parser.add_argument("--compare", type=Path, metavar="GAME", help="also run the installed reference")
    parser.add_argument("--seed", type=int, choices=CASES)
    args = parser.parse_args()
    for seed in [args.seed] if args.seed else CASES:
        game = check(args.server, None, seed)
        if args.compare:
            installed = check(args.server, args.compare, seed)
            require(game == installed, "server disagreement")
            print("PASS every gameplay tick, first loss and all 16 outcomes matched")
