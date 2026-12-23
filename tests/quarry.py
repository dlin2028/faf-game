"""Reproduce completed economic games with 16 native AI players and no network pilots."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import catalog
from tools.bot_game import ENGINE, ROOT, bot_game, digests, require

# Native reference server traces, excluding each installation's catalog at beat 0.
# Both teams start at zero. Some pumps can finish during the same simulation tick.
CASES = {
    91: ((1, 2), "adaptive", "rush", (15, 18), 898,
         "b076f0552a325d2b5310b9dd65bbe1f1468f041f28b7bbabcb0a5355f11b0fd7"),
    127: ((1, 2), "easy", "rush", (15, 18), 898,
          "ede33c270ef509c885324b303e4cc9676649bdf85e764143fa8b2abca4f8ac99"),
    841: ((1, 2), "easy", "easy", (8, 16), 902,
          "e6bb05cc826a599e03ea0882d68a683c6838ba8a2d202341e3e49916185a5a09"),
    311: ((2, 1), "rush", "adaptive", (17, 14), 898,
          "6f08b57e536d7dbc9b7a2160c3b0900e2cae400c50c6c35a655476502a15e5d7"),
}


def scores(log):
    rows = re.findall(r"QUARRY score (\d+) (\d+) at (\d+)", log.read_text(errors="replace"))
    scores = [(int(a), int(b), int(t)) for a, b, t in rows]
    require(scores and scores[0][:2] == (0, 0), "missing starting score")
    require(all(t < u for (_, _, t), (_, _, u) in zip(scores, scores[1:])), "invalid score order")
    require(all(max(a, b) < 16 for a, b, _ in scores[:-1]), "continued after decision")
    require(max(scores[-1][:2]) >= 16, "missing economic victory")
    return scores


def check(server, reference, seed, independent):
    factions, lead, others, final, tick, baseline = CASES[seed]
    rules = catalog.verify("i" if independent else "r", ROOT if independent else reference)
    run = bot_game(server, reference, "quarry", seed, factions, lead, others, independent=independent)
    record = json.loads((run / "verified.json").read_bytes())
    require(record["ended"] and record["tick_count"] == tick + 1, "wrong ending")
    history = scores(run / "out/server.log")
    require(history == scores(run / "replay/sim.log"), "score changes did not reproduce")
    require(history[-1] == (*final, tick), "wrong score or timing")
    winner = final.index(max(final))
    expected = [[i+1, "victory" if i % 2 == winner else "defeat", tick] for i in range(16)]
    require(record["results"] == expected, "wrong team results")
    trace = digests(run / "digests", tick)
    require(trace[0] == rules, "wrong catalog")
    rows = "".join(f"{n} {trace[n]}\n" for n in range(1, tick + 1))
    require(sha256(rows.encode()).hexdigest() == baseline, "Quarry gameplay drift")
    print(f"PASS 16 native bots at seed {seed}, team {winner+1} won {final}, {tick + 1} ticks")
    return trace[1:], history, expected


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--server", type=Path, default=ENGINE.with_name("server"))
    parser.add_argument("--compare", type=Path, metavar="GAME", help="also run the installed reference")
    parser.add_argument("--seed", type=int, choices=CASES)
    args = parser.parse_args()
    for seed in [args.seed] if args.seed else CASES:
        game = check(args.server, None, seed, True)
        if args.compare:
            require(game == check(args.server, args.compare, seed, False), "server disagreement")
            print("PASS every gameplay checksum, score change and army outcome matched")
