"""Complete network games with observation-driven pilots on both seats."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.lockstep import ROOT, require
from tools.review import review


def front_armies(run, report):
    """Both network seats and fourteen in-sim AIs must participate."""
    require(report["map"] in ("front", "rallyfront", "marchfront") and report["bots"] == 14, "incomplete teams")
    require(report["sources"] == 2 and report["commands"] == 2, "network orders")
    defenses = {}
    losses = [0, 0]
    for army in range(2, 16):
        path = run / "offer" / f"army{army}" / "view.jsonl"
        with path.open() as f:
            next(f)
            first = json.loads(next(f))["own"]
            require(len(first) == 1 and first[0][0] == army << 20, "incorrect AI spawn")
            produced = set()
            for _ in range(report["decided"] - 1):
                base = json.loads(next(f))["own"]
                alive = {u[0] for u in base if u[1].endswith("0105") and u[7] == 1 and u[5] > 0}
                produced.update(alive)
        require(any(u[1].endswith("0101") and u[7] == 1 for u in base), "no factory")
        require(len(produced) >= 2, "insufficient production")
        losses[army % 2] += len(produced - alive)
        require(any(u[0] in alive and abs(u[2] - first[0][2]) > 48 for u in base), "no advance")
        # Several armies cooperate on the same Sentry. Only its owner lists it.
        for unit in base:
            if unit[1].endswith("2101") and unit[5] > 0:
                defenses[army % 2] = unit
    require(set(defenses) == {0, 1}, "both teams must build forward defenses")
    for side, unit in defenses.items():
        require(unit[7] > 0.1 and abs(unit[2] - (46.5 if side else 81.5)) < 5,
                "insufficient construction at opposing base")
    if report["map"] == "rallyfront":
        expected = {(127, 1, "rush"): [6, 7], (91, 1, "adaptive"): [6, 7],
                    (311, 2, "rush"): [0, 7]}
        scenario = report["seeds"][0], report["factions"][0], report["personality"]
        if scenario in expected:
            require(losses == expected[scenario], f"unexpected engineer losses {losses}")
        print("PASS engineer losses before commander blast", losses)
    print("PASS all 14 allies advanced engineers and both teams built forward defenses")


def check_armor(folder, decisions, decided):
    with (folder / "view.jsonl").open() as stream:
        next(stream)
        frames = [json.loads(next(stream)) for _ in range(decided)]
    require([d["action"] for d in decisions[:5]] ==
            ["foundry", "lance", "lance", "engage", "engage"], "wrong armor opening")
    strikes = {d["data"]["unit"] for d in decisions if d["action"] == "engage"}
    require(len(strikes) == 2, "missing tank sortie")
    for actor in strikes:
        tanks = [u for frame in frames for u in frame["own"] if u[0] == actor and u[7] == 1]
        require(tanks and tanks[0][1] in ("uel0201", "ual0201"), "missing tank")
        require(abs(tanks[0][2]-tanks[-1][2]) > 15, "tank stayed at the base")
        require(any(0 < u[5] < u[6] for u in tanks), "tank never took fire")
        require(not any(u[0] == actor for u in frames[-1]["own"]), "expected tank loss before blast")
    print("PASS both tanks advanced, took damage and fell before the commander blast")


def check(run, reference, style, allies, front=False, seed=127, swap=False):
    report = json.loads((run / "report.json").read_bytes())
    factions = [2, 1] if swap else [1, 2]
    require(report["factions"] == factions and report["seeds"] == [seed, seed], "wrong setup")
    require(
        report["ended"] and report["winner"] == factions.index(1) + 1, "expected a complete UEF victory"
    )
    require(report["differences"] == 0 and report["desync_reports"] == [0, 0], "desync")
    if allies:
        require(report["bots"] == (14 if front else 2) and report["personality"] == allies, "missing native teammate")
    require(set(report["pilots"]) == {"1", "2"}, "missing pilot")
    for seat, log in report["pilots"].items():
        require(log["style"] == style, "wrong strategy")
        choices = [d["reason"] for d in log["decisions"]]
        require(
            "advance" in choices and (("power" in choices) == (style == "builder")),
            "missing pilot strategy",
        )
        name = "offer" if seat == "1" else "answer"
        if style == "armor":
            check_armor(run / name, log["decisions"], report["decided"])
        if style == "builder":
            with (run / name / "view.jsonl").open() as f:
                frames = [json.loads(line) for line in f if '"beat"' in line]
            plants = [
                u
                for frame in frames
                for u in frame["own"]
                if u[1] in ("uab1101", "ueb1101")
            ]
            require(any(u[5] == 600 for u in plants), "no completed generator")
            require(plants[-1][5] == 550, "incorrect outer blast damage")
    review(run, reference)
    if front:
        front_armies(run, report)


def launch(pair, style, reference, allies, front=False, seed=127, swap=False, rally=False, march=False):
    command = [
        sys.executable,
        ROOT / "tools/play.py",
        "--pair",
        pair,
        "--bot",
        "both",
        "--seed",
        str(seed),
        "--style",
        style,
        "--pace",
        "10" if front else "6",
        "--last",
        "3000" if style == "armor" else "2200",
        "--no-open",
        "--reference",
        reference,
    ]
    if rally:
        command += ["--rally"]
    if march:
        command += ["--march"]
    if swap:
        command += ["--factions", "2", "1"]
    if front:
        command += ["--front"]
    if allies:
        command += ["--allies", allies]
    child = subprocess.run(
        command, check=True, stdout=subprocess.PIPE, text=True, timeout=100
    )
    run = Path(child.stdout.splitlines()[0])
    print(run, flush=True)
    if march:
        report = json.loads((run / "report.json").read_text())
        require(report["map"] == ("marchfront" if front else "march"), "expected shared stride")
    if rally:
        report = json.loads((run / "report.json").read_text())
        require(report["map"] == ("rallyfront" if front else "rally"), "wrong deployment rules")
        for seat in ("offer", "answer"):
            release = 200 if front else 350
            require(f"RALLY weapons free at {release}" in (run / seat / "sim.log").read_text(), "no release")
    check(run, reference, style, allies, front, seed, swap)
    print(f"PASS {pair} {style} seed {seed} UEF seat {2 if swap else 1}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=["rr", "ii", "dd", "di", "id", "ri", "ir"])
    parser.add_argument("--allies", choices=["adaptive", "rush"])
    parser.add_argument("--style", choices=["charge", "builder", "armor"])
    parser.add_argument("--seed", type=int, default=127)
    parser.add_argument("--swap", action="store_true", help="put the UEF pilot in seat two")
    parser.add_argument("--front", action="store_true", help="8v8 with two charge pilots and 14 in-sim bots")
    rules = parser.add_mutually_exclusive_group()
    rules.add_argument("--march", action="store_true", help="use the shared commander walk cycle")
    rules.add_argument("--rally", action="store_true", help="use the commander deployment phase")
    args = parser.parse_args()
    if args.style == "armor" and (not args.march or args.allies or args.front):
        parser.error("The two-player armor regression uses --march")
    standard = args.rally or args.march
    if standard and "d" in (args.pair or ""):
        parser.error("Rally and March use standard seats on the valley map")
    if args.pair in ("ri", "ir") and not standard:
        parser.error("Original commander geometry requires --rally or --march in this regression")
    if args.front:
        args.allies = args.allies or "rush"
        args.style = args.style or "charge"
        if args.style != "charge":
            parser.error("the Front regression exercises charge pilots")

    pairs = ["ii", "rr", "ri", "ir"] if standard else ["ii", "dd" if args.front else "rr", "di", "id"]
    for pair in [args.pair] if args.pair else pairs:
        for style in [args.style] if args.style else ("charge", "builder"):
            launch(pair, style, args.reference, args.allies, args.front, args.seed, args.swap, args.rally, args.march)
