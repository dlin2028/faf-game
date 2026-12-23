"""Shared verification for complete two-team March Front games with 16 native bots."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import catalog, lockstep, review
from tools.bot_game import bot_game, results
from tools.lockstep import ROOT, require


def sample_frames(peer, army, ticks):
    frames = {}
    with (peer / f"army{army - 1}/view.jsonl").open() as stream:
        next(stream)
        for tick in range(max(ticks) + 1):
            line = next(stream)
            if tick in ticks:
                frame = json.loads(line)
                require(frame["beat"] == tick, "wrong replay frame")
                frames[tick] = frame
    return frames


def run_battle(description, personality, seed, last, gameplay, check, *, factions=(1, 2)):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=("ii", "rr", "ir", "ri"))
    parser.add_argument("--server", type=Path, help="also verify on an unmodified offline server")
    args = parser.parse_args()
    verdicts = [(n, "victory" if n % 2 == 0 else "defeat", last) for n in range(1, 17)]
    roots = {"r": args.reference, "i": ROOT}
    roles = dict.fromkeys(args.pair or "ir")
    rules = {role: catalog.verify(role, roots[role]) for role in roles}

    def verify_trace(peer, role, *, live=False):
        # Tick zero authenticates the catalog or the negotiated pair.
        # Live peers also exchange one final non-advancing tick.
        trace = lockstep.digests(peer / "digests", last + int(live))
        if role:
            require(trace[0] == rules[role], "raw rules changed")
        rows = "".join(f"{n} {trace[n]}\n" for n in range(1, last + 1))
        require(sha256(rows.encode()).hexdigest() == gameplay, "drift from native server")

    if args.server:
        for role in roles:
            run = bot_game(args.server, args.reference, "marchfront", seed, factions,
                           personality, personality, independent=role == "i")
            verify_trace(run, role)
            require(results(run / "out/server.log") == verdicts, "wrong offline army results")

    for pair in [args.pair] if args.pair else ("ii", "rr", "ir", "ri"):
        inits = [roots[role] / "bin/SupComDataPath.lua" for role in pair]
        run = lockstep.play(
            ROOT / ".runs/basin-peer", inits, "marchfront", seed=seed, bots=14,
            factions=factions, personality=personality, watch=personality, last=last + 40,
            pace=7, timeout=120, negotiate=pair[0] != pair[1],
        )
        report = json.loads((run / "report.json").read_bytes())
        require(report["ended"] and report["ticks"] == last + 2, "expected a natural finish")
        require(report["winner"] == 2 and report["decided"] == last, "wrong result")
        require(report["native_ai"] == 16 and report["sources"] == 2 and not report["commands"],
                "expected 16 native armies without player input")
        peers = (run / "offer", run / "answer")
        for peer, role in zip(peers, pair):
            log = (peer / "sim.log").read_text(errors="replace")
            for seat in (1, 2):
                require(log.count(f"BASIN native AI {seat} {personality}") == 1, "wrong seat controller")
            require(results(peer / "sim.log") == verdicts, "wrong live army results")
            verify_trace(peer, None if report["negotiated"] else role, live=True)
        review.review(run, args.reference)
        for peer in peers:
            for army in range(16):
                require(results(peer / f"army{army}/sim.log") == verdicts, "replay verdicts changed")
            check(peer)
        print(f"PASS {pair} March Front, 16 native {personality} bots, team 2 wins at tick {last}")
