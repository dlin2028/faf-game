"""Send one live commander order against a native base on March, then audit both captures."""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from lockstep import ROOT, play, require
from review import review
from scout import Patrol


CASES = {
    127: ("rush", (1, 2)),
    91: ("adaptive", (1, 2)),
    841: ("easy", (1, 2)),
    311: ("rush", (2, 1)),
}


def check_support(ally, rival):
    def built(army, suffix):
        return {u[0] for frame in army for u in frame["own"] if u[1].endswith(suffix) and u[7] == 1}

    for team in (ally, rival):
        require(built(team, "b0101") and len(built(team, "l0105")) >= 3, "missing engineer production")
    require(built(ally, "l0101"), "missing allied scout")
    # Check an actual hit on a completed engineer before the reactor blast.
    health = {}
    for frame in rival:
        for unit in frame["own"]:
            if unit[1].endswith("l0105") and unit[7] == 1:
                if health.get(unit[0], 0) - unit[5] == 4:
                    return
                health[unit[0]] = unit[5]
    raise AssertionError("no scout fire on a rival engineer")


# Delivery is scheduled by the live session. Adjacent issue beats can
# produce different engagements, even for the same destination.
# Each entry gives the victory tick and surviving generator health
# immediately before the blast, observed on the reference pair.
BREACH_RESULTS = {
    62: (1375, []),
    65: (1374, []), 66: (1374, []),
    71: (1379, [156]),
    99: (1418, [140]),
    115: (1424, [35]), 116: (1435, []),
    117: (1429, [21.2]), 118: (1429, [21.2]),
    119: (1429, [15.8]), 120: (1429, [15.8]),
    121: (1440, []),
    122: (1434, []), 123: (1434, []), 124: (1434, []),
    125: (1444, [80, 39.4]), 126: (1445, [80, 39.4]),
    145: (1464, [192, 125.7]),
    147: (1459, [65.2]), 148: (1459, [65.2]),
}


def check_front(armies, profile, breach, issued):
    # A Sentry on the player's doorstep, recovered mass, and mobile armor
    # distinguish this route from a duel with inactive support slots.
    ids = set()
    recovered = 0
    for army in armies[2:]:
        require(any(u[1].endswith("l0105") and u[7] == 1 for frame in army for u in frame["own"]),
                "inactive support base")
        for frame in army:
            ids.update(u[1] for u in frame["own"])
            recovered = max(recovered, frame["eco"]["reclaimed"][0])
    if breach:
        require({"uab2101", "uel0201", "ueb0102", "uab0102"} <= ids, "missing Sentry, armor or air yards")
        if issued not in BREACH_RESULTS:
            require("uel0101" not in ids and "ual0101" not in ids, "unexpected scout production")
            require(recovered > 150, "missing reclamation at the allied factory")
        else:
            require(recovered > 140, "insufficient reclamation on delayed assault")
        print(f"Rush issue beat {issued}, peak reclaimed {recovered}")
    elif profile == "easy":
        require({"ual0101", "uel0101", "uab0102", "ueb0102"} <= ids, "missing scouts or air yards")
    else:
        require({"uab2101", "uel0201", "uel0101"} <= ids, "missing defense, tank or scout")
    require(recovered > 0, "no mass recovered by a support army")


def verify(run, reference, teams, front, breach=False):
    report = json.loads((run / "report.json").read_bytes())
    profile, factions = CASES[report["seeds"][0]]
    battlefield = "marchfront" if front else "march"
    require(report["map"] == battlefield and report["factions"] == list(factions), "wrong battlefield")
    bots = 14 if front else 2 if teams else 0
    if bots:
        require(report["bots"] == bots and report["personality"] == profile, "wrong allies")
    require(report["native_ai"] == 1 + bots and report["opponent"] == profile and not report.get("pilots"),
            "wrong opponent")
    require(report["sources"] == 2 and report["commands"] == 1, "expected one live order")
    require(report["ended"] and report["winner"] == 1 and report["ticks"] == report["decided"] + 2,
            "wrong result")
    review(run, reference)
    armies = []
    for index in range(2 + bots):
        with (run / "offer" / f"army{index}" / "view.jsonl").open() as stream:
            next(stream)
            armies.append([json.loads(next(stream)) for _ in range(report["ticks"])])
    player, opponent = armies[:2]
    commands = [cmd for frame in player for cmd in frame["cmds"]]
    require(len(commands) == 1 and commands[0]["type"] == "Move" and commands[0]["units"] == [0],
            "wrong human input")
    require(not any(frame["cmds"] for army in armies[1:] for frame in army), "unexpected input on computer army")
    destination = 78 if breach else 64 if front else 88
    require(any(frame["own"][0][2] > destination for frame in player), "player did not reach base")
    sites = {unit[0] for frame in opponent for unit in frame["own"] if unit[1].endswith("1101")}
    issued = commands[0]["b"]
    blocked = breach and issued in (65, 66)
    factory = [unit for frame in opponent for unit in frame["own"] if unit[1].endswith("0101")]
    if breach and issued == 71:
        # A pending check discards the blocked site, then the next check
        # advances past the yard before the commander lays a foundation.
        require(len(sites) == 2 and not factory, "unexpected factory after the blocked opening")
    else:
        require(len(sites) == 1 if blocked else len(sites) >= 4, "missing interrupted construction")
        require(factory, "missing factory site")
        progress = max(u[7] for u in factory)
        require(progress == 0 if blocked else 0 < progress < 1, "expected interrupted factory")
    health = [next((u[5] for u in frame["own"] if u[1].endswith("0001")), 0) for frame in opponent]
    require(sum(a - b >= 99 for a, b in zip(health, health[1:])) > 100, "missing sustained fire")
    require(health.index(0) + 1 == report["decided"], "incorrect death tick")
    # A late assault gives the scout time to damage a generator before the blast.
    def power(frame):
        return {u[0]: u[5] for u in frame["own"] if u[1].endswith("1101")}
    before = power(opponent[report["decided"] - 1])
    damage = 501 if factions[1] == 2 else 500
    expected = {key: hp - damage for key, hp in before.items() if hp > damage}
    if breach:
        require(commands[0]["target"]["ground"] == [78.5, 0, 64.5], "wrong assault destination")
        require(32 <= issued <= 47 or issued in BREACH_RESULTS, f"unverified issue beat {issued}")
        expected_result = BREACH_RESULTS.get(issued, (1370, [216]))
        require((report["decided"], list(before.values())) == expected_result,
                f"unexpected final defense for issue beat {issued}")
        require(player[-1]["own"][0][5] == 9500, "wrong damage at the blast site")
    elif front and profile == "easy":
        require(len(before) == 1 and 0 < next(iter(before.values())) < damage, "expected a damaged generator")
    else:
        require(len(before) == (0 if front else 2), "wrong number of generators")
    require(power(opponent[-1]) == expected, "wrong decay or blast damage")
    require(player[-1]["own"][0][5] < player[0]["own"][0][5], "missing reactor damage")
    if front:
        check_front(armies, profile, breach, issued)
    elif teams:
        check_support(*armies[2:])
    print(f"PASS {report['pair']} {profile} seed {report['seeds'][0]}, native commander lost at {report['decided']}")


def exercise(pair, seed, reference, teams, front, delay, breach=False):
    profile, factions = CASES[seed]
    inits = [(ROOT if role == "i" else reference) / "bin/SupComDataPath.lua" for role in pair]
    with ExitStack() as stack:
        player = Patrol(stack)
        destination = 78.5 if breach else 65.5 if front else 92.5
        player.route = [(delay, (destination,))]
        run = play(ROOT / ".runs/basin-peer", inits, "marchfront" if front else "march",
                   seed=seed, factions=factions,
                   last=2000, pace=14, timeout=80, controls=player, opponent=profile,
                   bots=14 if front else 2 if teams else 0, personality=profile,
                   negotiate=pair[0] != pair[1])
    verify(run, reference, teams, front, breach)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pair", choices=("ii", "rr", "ir", "ri"))
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--seed", type=int, choices=CASES, default=127)
    layout = parser.add_mutually_exclusive_group()
    layout.add_argument("--front", action="store_true", help="add fourteen native support armies")
    layout.add_argument("--teams", action="store_true", help="add two native teammates")
    parser.add_argument("--breach", action="store_true", help="advance into the Rush base on March Front")
    parser.add_argument("--delay", type=int, default=32, help="earliest observed beat to send the assault")
    args = parser.parse_args()
    if args.breach and not (26 <= args.delay <= 39 or 109 <= args.delay <= 120 or
                            args.delay in (56, 59, 65, 93, 139, 141)):
        parser.error("tested --breach delays are 26–39, 56, 59, 65, 93, 109–120, 139 and 141")
    if not args.breach and not 20 <= args.delay <= 100:
        parser.error("choose an opening beat from 20 through 100")
    if args.front and not args.breach and (args.seed not in (127, 91, 841) or not 26 <= args.delay <= 39):
        parser.error("Front regression covers Rush 127, Adaptive 91 and Easy 841, opening beats 26–39")
    if args.breach and (not args.front or args.seed != 127):
        parser.error("--breach requires --front and Rush seed 127")
    if args.teams and args.seed not in (127, 91, 841):
        parser.error("team regression covers Rush 127, Adaptive 91 and Easy 841")
    for pair in [args.pair] if args.pair else ("ii", "rr", "ir", "ri"):
        exercise(pair, args.seed, args.reference, args.teams, args.front, args.delay, args.breach)
