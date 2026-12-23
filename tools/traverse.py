"""Observe an individual weapon during two angled passes in opposite directions."""

import json
import math
import re
from types import SimpleNamespace

import build
import ground
from compare_rts_traces import read_log, validate
from evidence import CODE, OPTIONS, check, different_tick, sha
from verify import process

TICKS = 175
SHOTS = re.compile(
    r"^(\d+) Projectile Some\(1\) \S+ (FxVec3 .*? FxQuat \{[^}]+\})", re.MULTILINE
)


def driver(unit):
    check(unit in ground.IDS, "unexpected firing unit")
    return (
        f"local unitId,duration='{unit}',{TICKS}\n"
        + (build.ROOT / "tests/traverse.lua").read_text()
    )


def simulate(matrix, name, script, ticks):
    path = matrix.out / f"{name}.lua"
    path.write_text(script)
    options = [x.replace("copper_relay", "copper_basin") for x in OPTIONS]
    options[-1] = str(ticks)
    for side in "AB":
        with process(
            matrix.engines[0],
            matrix.root[side],
            matrix.out / f"{name}-{side}.log",
            [f"--script={path}"],
            vault=matrix.vault if side == "A" else None,
            options=options,
            dump_range=f"1-{ticks}",
        ) as task:
            check(task.wait(timeout=90) == 0, "weapon geometry run failed")


def projectiles(raw):
    poses = SHOTS.findall(raw)
    check(
        len(poses) == raw.count(" Projectile Some(1) ")
        and len({p[0] for p in poses}) == len(poses),
        "unreadable or duplicated projectile",
    )
    return poses


def observations(text, paired):
    rows = [line.split() for line in re.findall(r"lua: TRAVERSE (.*)", text)]
    check(len(rows) == TICKS, "incomplete movement trial")
    last = 600
    for i, row in enumerate(rows, 1):
        check(
            len(row) == (11 if paired else 9)
            and int(row[0]) == i
            and (paired or row[-1] == "-")
            and all(
                math.isfinite(float(v)) for v in (row[2:] if paired else row[2:-1])
            ),
            "invalid firing observation",
        )
        hp = int(row[1])
        check(0 <= hp <= last, "unexpected healing")
        last = hp
    check(rows[0][1] == "600" and last < 600, "target never hit")
    for i, x, z in ((0, 76, 108), (82, 85, 111), (-1, 76, 108)):
        check(
            math.hypot(float(rows[i][2]) - x, float(rows[i][4]) - z) < 0.5,
            "missed waypoint",
        )
    if paired:
        check(all(row[5:8] != row[8:] for row in rows), "missing second muzzle")
    return rows


def inspect(folder, unit):
    path = folder / f"{unit}.lua"
    check(path.read_text() == driver(unit), "altered movement orders")
    result = {"ticks": TICKS, "driver": sha(path.read_bytes())}
    series = []
    for side in "AB":
        log = folder / f"{unit}-{side}.log"
        text = log.read_text()
        run = read_log(log, TICKS)
        validate(log, run, SimpleNamespace(mode="scenario", ticks=TICKS))
        codes = CODE.findall(text)
        check(
            len(codes) == 1
            and re.findall(r"game over tick=(\d+)", text) == [str(TICKS)],
            "wrong movement run",
        )
        rows = observations(text, unit == "uel0106")
        shots = []
        moving = []
        seen = set()
        for tick, row in enumerate(rows, 1):
            raw = (folder / f"{unit}-{side}.dump.{tick}").read_text()
            check(f" Unit Some(1) {unit} " in raw, "missing firing unit")
            batch = projectiles(raw)
            shots.append(batch)
            fresh = {j for j, _ in batch} - seen
            seen.update(fresh)
            if fresh and tick > 1 and row[2:5] != rows[tick - 2][2:5]:
                moving.append(tick)
        check(
            any(i < 84 for i in moving) and any(i >= 84 for i in moving),
            "no projectiles in motion on one pass",
        )
        samples = {
            "trace": run.ticks,
            "vehicle": [r[2:5] for r in rows],
            "health": [r[1] for r in rows],
            "muzzle": [r[5:] for r in rows],
            "projectiles": shots,
        }
        series.append(samples)
        result[side] = {
            "code": codes[0][1],
            "moving": moving,
            "hp": int(rows[-1][1]),
            **{
                name: sha(json.dumps(values).encode())
                for name, values in samples.items()
            },
        }
    check(result["A"]["code"] != result["B"]["code"], "same game in movement trial")
    result["first"] = {
        key: different_tick(series[0][key], series[1][key], TICKS) for key in series[0]
    }
    return result


def test(matrix, unit):
    simulate(matrix, unit, driver(unit), TICKS)
    data = inspect(matrix.out, unit)
    print(unit, data["first"], flush=True)
    return data
