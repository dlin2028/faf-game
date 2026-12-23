#!/usr/bin/env python3
"""Run the native subset against Nomads v115 over RTS Core's pinned FAF 3841."""

import argparse
import hashlib
import json
import math
import re
import shutil
import tempfile
from contextlib import ExitStack
from pathlib import Path
from types import SimpleNamespace
from zipfile import ZipFile

import build
from compare_rts_traces import ERROR, read_log, validate
from evidence import CODE, OPTIONS, check, different_tick, sha
from package_check import manifest
from verify import process, ready

import nomads

ARCHIVE_SHA = "54133031f437a1dfea11131a1e926b63532fdcf5ab258dd63494eb120d1cd069"
BASIC = ("empty", "xnl0105", "xnl0201", "squad")
ROSTER = (
    *BASIC,
    "xnl0001",
    "xnb0101",
    "xnb1101",
    "xnb1103",
    "xnb2101",
    "xnb1105",
    "loadout",
)
# Duration, energy supply tick, manual shot tick, initial low-energy attempt.
FIRE = {
    "primary": (270, 25, 0, 0),
    "repeat": (185, 25, 30, 8),
    "early": (162, 10, 15, 0),
    "late": (162, 10, 42, 0),
    "threshold": (162, 10, 57, 0),
}
# End, heavy upgrade, manual reload and tactical orders. The second
# schedule exercises the other bank before fitting the heavy rack.
STRIKES = {
    "orbital": (6200, 2300, 5400, (2040, 5900)),
    "banks": (8400, 2600, 5630, (2040, 2560, 8100)),
}
SEEDS = {f"orbital-{seed}": seed for seed in (1, 2, 3, 4, 47, 181, 847, 1001)}
STRIKES.update(dict.fromkeys(SEEDS, STRIKES["orbital"]))
CASES = (*ROSTER, *FIRE, *STRIKES, "repair")
# Each isolated copy changes a single simulation parameter. These controls
# are never used to play a match or to produce candidate observations.
CONTROLS = {
    "foundation": ("repair", "local skirt=factory and 8", "local skirt=factory and 6"),
    "guidance": ("orbital", "MaxZigZag=3", "MaxZigZag=4"),
    "regeneration": (
        "repair",
        "RapidRepairBonus=factory and 27",
        "RapidRepairBonus=factory and 24",
    ),
}
TICKS = 300
ORBIT = "xno0001"
UNITS = (
    "xnl0001",
    "xnl0105",
    "xnl0201",
    "xnb0101",
    "xnb1101",
    "xnb1103",
    "xnb2101",
    ORBIT,
)
HP = dict(zip(UNITS, (10500, 130, 260, 2750, 500, 360, 1300, 80000)))
HP["xnb1105"] = 500


def digest(file):
    h = hashlib.sha256()
    with file.open("rb") as f:
        for block in iter(lambda: f.read(1048576), b""):
            h.update(block)
    return h.hexdigest()


def setup(folder, archive, ref, source):
    check(digest(archive) == ARCHIVE_SHA, "expected pinned FAF 3841 archive")
    with ZipFile(archive) as z:
        z.extractall(folder)
    fa = folder / "fa-3841"
    target = folder / "bin"
    target.mkdir()
    for base, file, key in (
        (fa, "setup/bin/init_local_development.lua", "fa"),
        (source, "setup/init_devnomads.lua", "nomads"),
    ):
        path = str(base).replace("\\", "/")
        check("'" not in path and "\n" not in path, "unsupported repository path")
        body = (base / file).read_text()
        token = f"your-{key}-repository-location"
        check(body.count(token) == 1, "unexpected development initializer")
        (target / Path(file).name).write_text(body.replace(token, path))
    check("]]" not in str(ref), "unsupported reference path")
    (folder / "fa_path.lua").write_text(f"fa_path=[[{ref}]]\n")
    return target / "init_devnomads.lua"


def duration(mode):
    if mode in STRIKES:
        return STRIKES[mode][0]
    if mode == "repair":
        return 1800
    return FIRE[mode][0] if mode in FIRE else TICKS


def options(case):
    opts = [x.replace("copper_relay", "copper_basin") for x in OPTIONS]
    opts[-1] = str(duration(case))
    opts[opts.index("--seed") + 1] = str(SEEDS.get(case, 17))
    return opts


def driver(mode):
    if mode in FIRE or mode in STRIKES or mode == "repair":
        setup = f"local limit={duration(mode)}\n"
        setup += (
            "local ids=EntityCategoryGetUnitList(categories.NOMADS)\ntable.sort(ids)\n"
        )
        setup += "for _,id in ipairs(ids) do LOG('NATIVE '..id) end\n"
        if mode in FIRE:
            _, supply, shot, attempt = FIRE[mode]
            setup += f"local supply,shot,attempt={supply},{shot},{attempt}\n"
            return setup + (build.ROOT / "tests/nomads_fire.lua").read_text()
        if mode == "repair":
            return setup + (build.ROOT / "tests/nomads_repair.lua").read_text()
        _, upgrade, reload_tick, orders = STRIKES[mode]
        setup += f"local upgrade,reload={upgrade},{reload_tick}\n"
        setup += "local strikes={" + ",".join(f"[{t}]=true" for t in orders) + "}\n"
        return setup + (build.ROOT / "tests/nomads_strike.lua").read_text()
    scenario = "squad" if mode == "loadout" else mode
    code = f"local mode='{scenario}'\n" + (build.ROOT / "tests/nomads.lua").read_text()
    if mode == "loadout":
        code += (build.ROOT / "tests/nomads_weapons.lua").read_text()
    return code


def weapons(text):
    rows = re.findall(r"lua: LOADOUT (\w+) (\d+)([^\n]*)", text)
    check([unit for unit, _, _ in rows] == list(UNITS), "incomplete weapon roster")
    counts = {}
    for unit, count, data in rows:
        records = data.split()
        check(
            len(records) == int(count)
            and all(len(item.split(":")) == 3 for item in records),
            "incorrect weapon list",
        )
        counts[unit] = records
    return counts


def fire_samples(text, mode):
    orbital = mode in STRIKES
    tag = "SHOT" if orbital else "FIRE"
    rows = [row.split() for row in re.findall(r"lua: " + tag + r" (.+)", text)]
    check(len(rows) == duration(mode), f"missing {tag} tick")
    for tick, row in enumerate(rows, 1):
        check(
            len(row) == (7 if orbital else 8) and int(row[0]) == tick,
            f"invalid {tag} tick or field count",
        )
        check(all(math.isfinite(float(n)) for n in row), "non-finite combat data")
    if orbital:
        check(
            all(row[5] in ("0", "1") and 0 < int(row[6]) <= 30000 for row in rows),
            "invalid salvo storage or target health",
        )
        for start in STRIKES[mode][3]:
            stop = start + 260
            check(
                rows[start - 1][5] == "1" and rows[start + 1][5] == "0",
                "missing launch",
            )
            check(
                int(rows[stop - 1][6]) < int(rows[start - 1][6]), "strike failed to hit"
            )
        check(
            float(rows[-1][3]) > 50 and float(rows[1499][3]) > 9, "missing rearm cost"
        )
    else:
        check(
            all(row[4] in ("0", "1") and 0 < int(row[1]) <= 2750 for row in rows),
            "invalid overcharge state or target health",
        )
        check(int(rows[0][1]) == 2750 and int(rows[-1][1]) < 1500, "inactive cannon")
        _, _, shot, _ = FIRE[mode]
        payments = [i for i, row in enumerate(rows, 1) if float(row[3]) > 0]
        check(len(payments) == int(bool(shot)), "unexpected overcharge payment count")
        if shot:
            t = payments[0]
            check(
                shot < t <= shot + 10 and float(rows[t - 1][3]) == 7500,
                "wrong overcharge payment",
            )
            check(
                int(rows[t - 2][1]) - int(rows[t - 1][1]) == 800,
                "wrong structure damage",
            )
            check(rows[t - 1][4] == "1" and rows[-1][4] == "0", "missing cooldown")
    return rows


def repair_samples(text):
    rows = [line.split() for line in re.findall(r"lua: REPAIR (.+)", text)]
    check(len(rows) == duration("repair"), "incomplete repair trial")
    for tick, row in enumerate(rows, 1):
        check(
            len(row) == 19 and int(row[0]) == tick, "invalid repair tick or field count"
        )
        check(all(math.isfinite(float(n)) for n in row), "non-finite repair data")
    for column, unit in zip((1, 7, 13), ("xnb0101", "xnb1101", "xnb1103")):
        health = [float(row[column]) for row in rows]
        cap = HP[unit]
        check(all(0 < value <= cap for value in health), "invalid repair health")
        check(health[0] == health[-1] == cap, "incomplete repair")
        for hit in (5, 702):
            start = hit - 1
            check(health[start] < health[start - 1], "no damage")
            check(
                all(h == health[start] for h in health[start : start + 601]),
                "repair too early",
            )
            check(health[start + 601] > health[start], "repair did not resume")
        if unit != "xnb0101":
            check(health[700] < cap, "repair was never interrupted")
        pose = rows[0][column + 1 : column + 6]
        check(
            all(row[column + 1 : column + 6] == pose for row in rows), "structure moved"
        )
        check(any(float(q) for q in pose[1:4]), "flat repair site")
    return rows


def samples(text, mode):
    if mode == "repair":
        return repair_samples(text)
    if mode in FIRE or mode in STRIKES:
        return fire_samples(text, mode)
    rows = [row.split() for row in re.findall(r"lua: ROSTER (.+)", text)]
    ids = UNITS if mode in ("squad", "loadout") else () if mode == "empty" else (mode,)
    check(len(rows) == TICKS, "missing Nomads tick")
    seen = {}
    for t, row in enumerate(rows, 1):
        check(
            len(row) == len(ids) + 1 and int(row[0]) == t,
            "missing actor or out-of-order tick",
        )
        for unit, cell in zip(ids, row[1:]):
            key, entity, hp, x, y, z = cell.split(":")
            check(
                unit == key and int(entity) >= 0 and float(hp) == HP[key],
                "wrong actor or health",
            )
            check(seen.setdefault(key, entity) == entity, "replaced actor")
            check(all(math.isfinite(float(n)) for n in (x, y, z)), "bad position")
            if t == 1 and key != ORBIT:
                check(
                    float(x) == 75 + 15 * (7 if key == "xnb1105" else UNITS.index(key))
                    and float(z) == 120,
                    "wrong spawn",
                )
            if t == TICKS and key in UNITS[:3]:
                check(abs(float(z) - 135) < 0.5, "order did not complete")
    check(len(set(seen.values())) == len(ids), "duplicate actor")
    return rows


def audit(out, mode):
    limit = duration(mode)
    src = (out / (mode + ".lua")).read_text()
    check(src == driver(mode), "Nomads input changed")
    result = {"script": sha(src.encode()), "ticks": limit}
    traces = []
    observations = []
    for side in "AB":
        runs = []
        for n in (1, 2):
            path = out / f"{mode}-{side}{n}.log"
            text = path.read_text()
            check(
                re.findall(r'"--seed", "(\d+)"', text) == [str(SEEDS.get(mode, 17))],
                "unexpected simulation seed",
            )
            versions = CODE.findall(text)
            check(
                len(versions) == 1 and (side == "B" or "FAF 3841" in versions[0][0]),
                "wrong reference version",
            )
            run = read_log(path, limit)
            # FAF emits blueprint validation notices while the reference
            # loads. Record every notice and fail on unexpected diagnostics.
            notices = []
            for line in text.splitlines():
                if not ERROR.search(line):
                    continue
                check(
                    side == "A"
                    and (
                        re.search(
                            r"WARN lua: (?:Blueprints\.lua - Preferences file is not found\.|Overriding the [xyz] axis of collision box of unit |Intel radius of )",
                            line,
                        )
                        or (
                            mode in STRIKES
                            and line.endswith(
                                "WARN lua: Nomads: SetSpecialAbilityAvailability called with ability name that isnt in the unit blueprint: LaunchTacMissile"
                            )
                        )
                    )
                    and not re.search(r"ERROR|panicked|DESYNC|failed", line),
                    f"unexpected diagnostic {line[:220]}",
                )
                notices.append(line.split("WARN lua: ")[1])
            check(
                len(run.ticks) == limit
                and run.finished == [limit]
                and not run.totals
                and not run.replays
                and "0000000000000000" not in run.ticks
                and re.findall(r"game over tick=(\d+)", text) == [str(limit)],
                "incomplete Nomads run",
            )
            ids = re.findall(r"lua: NATIVE (\w+)", text)
            check(
                len(ids) == len(set(ids)) and set(ids).issuperset(nomads.UNITS),
                "bad Nomads roster",
            )
            if side == "B":
                check(set(ids) == set(nomads.UNITS), "unexpected native roster")
            rows = samples(text, mode)
            details = None
            if mode == "loadout":
                raw = path.with_suffix(".dump").read_bytes()
                check(
                    len(raw.splitlines()) >= len(UNITS),
                    "missing entities in tick one dump",
                )
                details = {"weapons": weapons(text), "tick_1_entities": sha(raw)}
            runs.append((versions[0], ids, run.ticks, rows, sorted(notices), details))
        check(runs[0] == runs[1], f"repeat differs in {mode}-{side}")
        version, ids, ticks, rows, notices, details = runs[0]
        result[side] = {
            "build": version[0],
            "code": version[1],
            "nomads": ids,
            "trace": sha("".join(ticks).encode()),
            "observations": sha(json.dumps(rows).encode()),
            "notices": notices,
            "last": rows[-1],
        }
        if details:
            result[side].update(details)
        traces.append(ticks)
        observations.append(rows)
    check(result["A"]["code"] != result["B"]["code"], "same package")
    result["trace"] = different_tick(*traces, limit)
    result["observation"] = different_tick(*observations, limit)
    return result


def refusal(out, order, roster):
    identities = []
    for role, side in zip(("host", "join"), order):
        path = out / f"{order}-{role}.log"
        text = path.read_text()
        code = CODE.findall(text)
        check(
            code == [(roster[side]["build"], roster[side]["code"])]
            and "Different versions." in text
            and "net harness: launched" not in text
            and "trace tick=" not in text,
            f"expected explicit pre-launch version refusal in {path}",
        )
        identities.append({"side": side, "code": code[0][1], "log": digest(path)})
    return identities


def attempt(out, engine, init, reference, package, order, roster):
    addr = None
    with ExitStack() as stack:
        for i, (role, side) in enumerate(zip(("host", "join"), order)):
            log = out / f"{order}-{role}.log"
            opts = [x.replace("copper_relay", "copper_basin") for x in OPTIONS]
            opts[-1] = str(TICKS)
            if side == "A":
                opts[1:3] = ["--init", str(init)]
            args = ["--net-host", "2"] if i == 0 else ["--net-join", addr]
            args += [
                "--net-name",
                f"pilot{i}",
                "--net-port",
                "0",
                "--net-bot",
                "--no-record",
            ]
            p = stack.enter_context(
                process(
                    engine,
                    reference if side == "A" else package,
                    log,
                    args,
                    vault=out / "vault" if side == "A" else None,
                    options=opts,
                )
            )
            if i == 0:
                addr = ready(p, log)
            else:
                p.wait(timeout=30)
    return refusal(out, order, roster)


def audit_controls(out):
    data = {}
    for name, (case, before, after) in CONTROLS.items():
        ticks = duration(case)
        baseline = out / f"{case}-B1.log"
        log = out / f"control-{name}.log"
        runs = []
        versions = []
        for path in (baseline, log):
            run = read_log(path, ticks)
            validate(path, run, SimpleNamespace(ticks=ticks, mode="scenario"))
            runs.append(run.ticks)
            codes = CODE.findall(path.read_text())
            check(len(codes) == 1, "missing control build")
            versions.append(codes[0])
        check(
            versions[0][0] == versions[1][0] and versions[0][1] != versions[1][1],
            "invalid control identity",
        )
        first = different_tick(*runs, ticks)
        check(first is not None, f"missed {name} discrepancy")
        data[name] = {
            "case": case,
            "before": before,
            "after": after,
            "first": first,
            "log": digest(log),
        }
    return data


def controls(engine, package, out):
    original = package / "lua/NomadUnits.lua"
    source = original.read_text()
    with tempfile.TemporaryDirectory() as tmp:
        copy = Path(tmp).resolve() / "control"
        shutil.copytree(package, copy)
        for name, (case, before, after) in CONTROLS.items():
            check(source.count(before) == 1, "ambiguous control parameter")
            (copy / "lua/NomadUnits.lua").write_text(source.replace(before, after))
            opts = options(case)
            log = out / f"control-{name}.log"
            with process(
                engine, copy, log, [f"--script={out / (case + '.lua')}"], options=opts
            ) as p:
                check(p.wait(timeout=90) == 0, f"failed control {name}")
    result = audit_controls(out)
    (out / "controls.json").write_text(
        json.dumps(result, sort_keys=True, indent=2) + "\n"
    )


def run(engine, reference, source, archive, package, out):
    out.mkdir(parents=True, exist_ok=False)
    (out / "home").mkdir()
    meta = json.loads(
        (package.parent / (package.name + "-provenance.json")).read_text()
    )
    nomads.verify_source(source)
    check(
        manifest(package) == meta["package"] and meta["commit"] == nomads.REVISION,
        "wrong Nomads build",
    )
    for asset, digest_value in meta["assets"].items():
        check(digest(source / asset) == digest_value, "changed Nomads source")
    shutil.copytree(package / "maps/copper_basin", out / "vault/maps/copper_basin")
    report = {
        "engine": digest(engine),
        "package": meta["package"],
        "commit": nomads.REVISION,
        "archive": ARCHIVE_SHA,
        "runs": {},
    }
    with tempfile.TemporaryDirectory() as td:
        init = setup(Path(td).resolve(), archive, reference, source)
        for mode in CASES:
            script = out / (mode + ".lua")
            script.write_text(driver(mode))
            for side, game in (("A", reference), ("B", package)):
                opts = options(mode)
                if side == "A":
                    opts[1:3] = ["--init", str(init)]
                for n in (1, 2):
                    log = out / f"{mode}-{side}{n}.log"
                    with process(
                        engine,
                        game,
                        log,
                        [f"--script={script}"],
                        vault=out / "vault" if side == "A" else None,
                        options=opts,
                        dump_range="1" if mode == "loadout" else None,
                    ) as p:
                        check(p.wait(timeout=90) == 0, f"failed {log}")
            row = audit(out, mode)
            report["runs"][mode] = row
            print(mode, "checksum", row["trace"], "observations", row["observation"])
        report["refused"] = {
            order: attempt(
                out, engine, init, reference, package, order, report["runs"]["squad"]
            )
            for order in ("AB", "BA")
        }
    controls(engine, package, out)
    (out / "report.json").write_text(
        json.dumps(report, sort_keys=True, indent=2) + "\n"
    )
    return int(
        bool(report["refused"])
        or any(row["trace"] or row["observation"] for row in report["runs"].values())
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("engine", "reference", "source", "archive", "package", "out"):
        parser.add_argument("--" + key, type=Path, required=True)
    raise SystemExit(
        run(**{k: p.resolve() for k, p in vars(parser.parse_args()).items()})
    )
