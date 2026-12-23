"""Keep both gameplay seeds fixed and deliberately give army 3 conflicting AI profiles."""

import argparse
import json
from pathlib import Path
import sys
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import lockstep


def trial(pair, reference):
    root = lockstep.ROOT
    inits = [(root if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    start = lockstep.start_peer
    run = None

    def launch(folder, engine, init, seat, roles, seed, *args, **kwargs):
        nonlocal run
        run = folder
        # Inject the fault only in the answerer's launch table, before either
        # native simulation reads its input. Leave both audit paths untouched.
        normal = lockstep.match

        def config(*params, **keys):
            text = normal(*params, **keys)
            if seat == 1:
                return text.replace("AIPersonality='rush'", "AIPersonality='easy'", 1)
            return text

        with patch.object(lockstep, "match", config):
            return start(run, engine, init, seat, roles, seed, *args, **kwargs)

    # A normal match must fail its final verdict. Keep both recordings so
    # a failed negative test remains inspectable, including each source stream.
    with patch.object(lockstep, "start_peer", launch):
        try:
            lockstep.play(root / ".runs/basin-peer", inits, "basin", bots=2, seed=127,
                          personality="rush", last=200, pace=15, negotiate=True)
        except ValueError as error:
            if not str(error).startswith("desync at tick "):
                raise
        else:
            raise AssertionError("AI fault went undetected")
    report = json.loads((run / "report.json").read_bytes())
    lockstep.check_verdict(report, True)
    offer, answer = [(run / role / "launch.lua").read_text() for role in ("offer", "answer")]
    lockstep.require(report["seeds"] == [127, 127] and report["commands"] == 6, "wrong fixture")
    lockstep.require(offer.count("AIPersonality='rush'") == 2 and
                     answer == offer.replace("AIPersonality='rush'", "AIPersonality='easy'", 1),
                     "expected exactly one changed AI slot")
    print(f"PASS {pair} both peers detected the AI mismatch at tick {report['first_divergence']}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=lockstep.ROOT.parent / "game")
    args = parser.parse_args()
    for pairing in ("ri", "ir"):
        trial(pairing, args.reference)
