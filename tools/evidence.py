"""Assertions shared by the local and isolated Copper Relay checks."""

import hashlib
import math
import re
from types import SimpleNamespace

from compare_rts_traces import read_log, validate

TICKS = 6000
SCENARIO = "/maps/copper_relay/copper_relay_scenario.lua"
OPTIONS = [
    "--headless",
    "--game-type",
    "base",
    "--map",
    SCENARIO,
    "--armies",
    "2",
    "--teams",
    "2",
    "--no-ai",
    "--seed",
    "17",
    "--ticks",
    str(TICKS),
]
ROUND = re.compile(r"\bRELAY tick=(\d+) score=(\d+),(\d+) d2=([^,]+),([^\s]+)")
OUTCOME = re.compile(r"\bRESULT tick=(\d+) winner=(\d+) score=(\d+),(\d+)\b")
CODE = re.compile(r"game code hashed build=(.*?), Lua ([a-f0-9]{8}) ms=")


def check(ok, message):
    if not ok:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def scores(text, moving):
    rounds = ROUND.findall(text)
    check(len(rounds) == TICKS // 10, f"only {len(rounds)} scoring rounds")
    expected = [0, 0]
    distances = []
    for i, (tick, x, y, a, b) in enumerate(rounds, 1):
        check(int(tick) == 10 * i, f"out-of-order round {tick}")
        a, b = float(a), float(b)
        check(all(math.isfinite(n) and 0 <= n <= 32768 for n in (a, b)), f"invalid positions at {tick}")
        expected[0] += a < b
        expected[1] += b < a
        check([int(x), int(y)] == expected, f"wrong score at {tick}")
        distances.append((a, b))
    if moving:
        check(all(len(set(ds)) > 1 for ds in zip(*distances)), "both couriers must move")
        check(sum(expected) > 0, "no points scored")
    else:
        check(set(distances) == {(6400.0, 6400.0)}, "unexpected starting positions or idle movement")
    winner = 0 if expected[0] == expected[1] else 1 + int(expected[1] > expected[0])
    result = tuple(map(str, [TICKS, winner, *expected]))
    check(OUTCOME.findall(text) == [result], f"wrong outcome, expected {result}")
    check(re.findall(r"game over tick=(\d+)", text) == [str(TICKS)], "missing or early game over")
    return distances, {"winner": winner, "score": expected, "rounds": len(rounds)}


def commands(path, ticks=TICKS):
    lines = path.read_text().splitlines()
    check(lines[-1:] == [f"# end {ticks}"], f"{path} incomplete recording")
    records = [line for line in lines if line and not line.startswith("#")]
    check(records, f"{path} has no orders")
    seen = [0, 0]
    last = -1
    for order in records:
        fields = order.split()
        tick, player, seq, army, action = map(int, fields[:5])
        check(
            last <= tick < ticks
            and player in (0, 1)
            and seq == seen[player]
            and army == player + 1
            and action == 2
            and fields[8].startswith("g"),
            f"invalid or missing move before {order}",
        )
        seen[player] += 1
        last = tick
    check(min(seen) > 0, f"{path} needs orders from both players")
    return records, seen


def opening(path, text, mode):
    """An ongoing sandbox has no victory. Check both actors and resources."""
    moving = mode != "scenario"
    # The replay reader closes the session at the recording's # end marker.
    ends = re.findall(r"game over tick=(\d+)", text)
    check(
        ends == ([str(TICKS)] if mode == "replay" else []) and not OUTCOME.search(text),
        f"unexpected end of sandbox {path}",
    )
    check(
        "create_initial_units: true" in text and "scmp_037_scenario.lua" in text.lower(),
        f"wrong sandbox launch {path}",
    )
    stores = re.findall(
        r"economy army=(\d+) mass=650/650 \+0\.1/tick -0 energy=4000/4000 \+2/tick -0", text
    )
    check(stores == (["1", "2"] if moving else ["1"]), f"unexpected economy {path}")
    dump = path.with_suffix(".dump").read_text()
    actors = re.findall(
        r"^(\d+) Unit Some\((\d+)\) uel0001 FxVec3 \{ x: ([^,]+), y: ([^,]+), z: ([^ ]+) \}"
        r" FxQuat [^}]+\} 12000 12000 1 cmd",
        dump,
        re.MULTILINE,
    )
    check([row[1] for row in actors] == stores, f"missing starting units or unexpected health {path}")
    for i, (eid, army, x, y, z) in enumerate(actors):
        start = ((125.5, 194.5), (69.5, 89.5))[i]
        check(
            int(eid) == 36 + i and ((float(x), float(z)) != start) == moving,
            f"unexpected movement of army {army} in {path}",
        )
    return actors, {"sandbox": "ongoing", "final_actors": actors, "full_stores": stores}


def inspect(path, mode, recording=None, standard=False):
    run = read_log(path, TICKS)
    sent = validate(path, run, SimpleNamespace(mode=mode, ticks=TICKS))
    text = path.read_text()
    ident = CODE.findall(text)
    check(len(ident) == 1 and ident[0][1] != "00000000", f"{path} missing game identity")
    if standard:
        positions, stats = opening(path, text, mode)
    else:
        positions, stats = scores(text, mode != "scenario")
    stats.update(
        build=ident[0][0],
        code=ident[0][1],
        ticks=len(run.ticks),
        trace_sha256=sha("".join(run.ticks).encode()),
        observations_sha256=sha(str(positions).encode()),
    )
    if mode == "network":
        net = {
            k: int(v)
            for k, v in re.findall(r"(\w+):\s*(\d+)(?=[, }])", run.totals[0].split("Stats {")[-1])
        }
        # Lockstep sends the previous checksum. Each peer can still have
        # turns in flight on exit. Compare *every* local trace entry below.
        check(
            sent > 0
            and net.get("turns_sent") == TICKS
            and net["checksums_matched"] >= TICKS - 100
            and net["turns_received"] >= TICKS - 100,
            f"{path} insufficient network activity {net}",
        )
        check(text.count("net harness: launched") == 1, f"{path} missing live launch")
        stats["network"] = net
    if recording:
        records, seen = commands(recording)
        if standard:
            check(
                all(line.split()[9] == str(36 + int(line.split()[1])) for line in records),
                "orders were not for the two starting units",
            )
        stats.update(applied=seen, orders_sha256=sha("\n".join(records).encode()))
        if mode == "replay":
            check(run.replays == [len(records)], f"{path} wrong replay command count")
    return SimpleNamespace(path=path, ticks=run.ticks, positions=positions, stats=stats)


def different_tick(a, b, expected):
    check(len(a) == len(b) == expected, "truncated trace")
    return next((i for i, (x, y) in enumerate(zip(a, b), 1) if x != y), None)


def first_difference(left, right):
    return different_tick(left.ticks, right.ticks, TICKS)


def compare(left, right):
    tick = first_difference(left, right)
    if tick:
        raise ValueError(
            f"{left.path} vs {right.path} differ at tick {tick}: "
            f"{left.ticks[tick - 1]} vs {right.ticks[tick - 1]}"
        )
    check(left.positions == right.positions, f"{left.path} vs {right.path} different positions")
    for key in ("score", "winner", "rounds", "build", "orders_sha256"):
        check(left.stats.get(key) == right.stats.get(key), f"{left.path} vs {right.path} unequal {key}")
