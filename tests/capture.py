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
LAST = 1299
DRAIN = 8
GAMEPLAY = "0eb72535edabb0fd0e0aa3d5a765a824d6634229474d699ae6b24b6be4e3f4ea"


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
    }
    ownership = {}
    unfinished = []
    for army in range(1, 17):
        with (peer / f"army{army - 1}" / "view.jsonl").open() as stream:
            next(stream)
            foreign = "uab" if army % 2 else "ueb"
            for tick in range(LAST + 1):
                frame = json.loads(next(stream))
                for u in frame["own"]:
                    if 1289 <= tick and u[1] == "uel0105" and u[2] == 41.5 and u[4] == 64.8 and 0 < u[7] < 1:
                        unfinished.append((army, tick))
                    site = (u[1], u[2], u[4])
                    if u[1].startswith(foreign):
                        require(site in expected, f"unexpected transfer at {site}")
                    if site in expected and tick >= expected[site][2] - 1:
                        require(u[7] == 1, "incomplete captured site")
                        ownership.setdefault((site, tick), []).append(army)
    for site, (old, new, tick) in expected.items():
        require(ownership.get((site, tick - 1)) == [old], f"original owner missing at {site}")
        for t in range(tick, LAST + 1):
            require(ownership.get((site, t)) == [new], f"incorrect owner at {site} on tick {t}")
    require(unfinished == [(1, 1289)], "factory capture failed to cancel the unfinished engineer")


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
