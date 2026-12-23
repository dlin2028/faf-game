"""Run an AI-only match on the native server and resimulate every tick."""

import argparse
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

if __package__:
    from .lockstep import (
        ENGINE,
        ROOT,
        check_sim,
        digests,
        headless_init,
        match,
        require,
    )
    from .reference_ai import replay
else:
    from lockstep import ENGINE, ROOT, check_sim, digests, headless_init, match, require
    from reference_ai import replay


def results(path):
    return [
        (int(n), outcome, int(t))
        for n, outcome, t in re.findall(
            r"DELTA result (\d+) (defeat|victory|draw) (\d+)",
            path.read_text(errors="replace"),
        )
    ]


def verify_results(report, count, events, opening):
    require(
        not report["error"] and report["beats"] == report["lastBeat"] + 1,
        "server failure",
    )
    players = report["players"]
    require(len(players) == count, "wrong army count")
    for i, p in enumerate(players):
        require(
            p["army"] == i + 1 and not p["human"] and p["team"] == 2 + i % 2,
            "wrong AI lineup",
        )
    if opening is not None:
        require(
            report["lastBeat"] == opening
            and not report["ended"]
            and report["stoppedBy"] == "--stop-beat",
            "incomplete opening",
        )
    else:
        require(report["ended"] and not report["stoppedBy"], "no natural finish")
        require(len(events) == count, "missing or repeated result")
        winning = {p["team"] for p in players if p["result"] == "victory"}
        require(
            len(winning) == 1 or all(p["result"] == "draw" for p in players),
            "ambiguous outcome",
        )
    declared = [(p["army"], p["result"]) for p in players if p["result"]]
    require(
        sorted((n, r) for n, r, _ in events) == declared,
        "different game and server outcomes",
    )


def verify(run, init, count, opening=None, *, independent=False):
    output = run / "out"
    report = json.loads((output / "result.json").read_text())
    check_sim(output / "server.log")
    events = results(output / "server.log")
    verify_results(report, count, events, opening)
    trace = digests(run / "digests", report["lastBeat"])
    replay(run / "replay", init, output / "game.scfareplay", trace)
    require(
        results(run / "replay/sim.log") == events, "replay result or timing changed"
    )
    record = {
        "reference": not independent,
        "network": False,
        "ended": report["ended"],
        "tick_count": len(trace),
        "results": events,
        "map": report["map"],
    }
    (run / "verified.json").write_text(json.dumps(record, indent=2) + "\n")
    print("PASS", record)


def bot_game(server, reference, scenario, seed, factions, lead, others, opening=None, *, independent=False):
    maps_for_match = {
        "delta": ("delta",),
        "quarry": ("delta", "quarry"),
        "firstblood": ("basin", "front", "march", "firstblood"),
        "marchfront": ("basin", "front", "march", "marchfront"),
    }
    if independent:
        require(scenario in maps_for_match and all(n in (1, 2) for n in factions),
                "expected Delta, First Blood, March Front or Quarry and UEF/Aeon")
        require(scenario not in ("delta", "marchfront") or opening is not None,
                "independent Delta and March Front require timed openings")
    require(1 <= seed < 2**24 - 1, "invalid seed")
    require(opening is None or opening > 0, "invalid opening length")
    require(server.is_file() and ENGINE.is_file(), "build both server and headless")
    runs = ROOT / ".runs"
    runs.mkdir(exist_ok=True)
    run = Path(tempfile.mkdtemp(dir=runs, prefix="bot-game-"))
    print(run, flush=True)
    maps = None
    if scenario in maps_for_match:
        if not independent:
            maps = run / "maps"
            for name in maps_for_match[scenario]:
                shutil.copytree(ROOT / "maps" / name, maps / name)
        count = 16
    else:
        require(
            re.fullmatch(r"(scmp|x1mp)_\d{3}", scenario),
            "expected stock map ID, delta, marchfront, quarry or firstblood",
        )
        count = 2
    if independent:
        init = ROOT / "bin/SupComDataPath.lua"
    else:
        init = headless_init(run / "init.lua", reference, maps, finish=True)
    (run / "game.lua").write_text(
        match(scenario, seed, factions, count - 2, others, ai_lead=lead)
    )
    command = [
        server.resolve(),
        "--match",
        run / "game.lua",
        "--out",
        run / "out",
        "/init",
        init,
        "--speed",
        "10",
        "--stop-beat",
        str(opening or 45000),
        "--timeout",
        "10",
        "--checksum-period",
        "1",
        "--digests",
        run / "digests",
        "/notelemetry",
    ]
    with (run / "stdout").open("wb") as f:
        subprocess.run(
            command,
            cwd=run,
            timeout=660,
            stdout=f,
            stderr=subprocess.STDOUT,
            check=True,
        )
    verify(run, init, count, opening, independent=independent)
    return run


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--server", type=Path, default=ENGINE.with_name("server"))
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument(
        "--map", default="delta", help="delta, marchfront, quarry or firstblood for 8v8 or a stock map for 1v1"
    )
    parser.add_argument(
        "--factions", nargs=2, type=int, choices=range(1, 5), default=(1, 2)
    )
    parser.add_argument("--seed", type=int, default=91)
    parser.add_argument(
        "--lead", choices=["easy", "adaptive", "rush"], default="adaptive"
    )
    parser.add_argument(
        "--others", choices=["easy", "adaptive", "rush"], default="rush"
    )
    parser.add_argument(
        "--opening",
        type=int,
        help="stop early at this beat, skip full-game requirement",
    )
    parser.add_argument("--independent", action="store_true", help="run First Blood, Quarry or a timed Delta or March Front opening without the installation")
    args = parser.parse_args()
    bot_game(
        args.server,
        args.reference,
        args.map,
        args.seed,
        args.factions,
        args.lead,
        args.others,
        args.opening,
        independent=args.independent,
    )
