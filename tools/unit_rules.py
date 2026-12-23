#!/usr/bin/env python3
"""Compare resolved gameplay fields across the complete installed unit catalogs."""

import argparse
import csv
import json
import math
import re
from pathlib import Path
from types import SimpleNamespace

import build
from compare_rts_traces import read_log, validate
from evidence import CODE, OPTIONS, check, sha
from verify import Matrix, process

UNIT = [
    "SizeX",
    "SizeY",
    "SizeZ",
    "CollisionOffsetX",
    "CollisionOffsetY",
    "CollisionOffsetZ",
    "Footprint.SizeX",
    "Footprint.SizeZ",
    "Defense.MaxHealth",
    "Defense.RegenRate",
    "Economy.BuildCostMass",
    "Economy.BuildCostEnergy",
    "Economy.BuildTime",
    "Economy.BuildRate",
    "Economy.MaxBuildDistance",
    "Economy.ProductionPerSecondMass",
    "Economy.ProductionPerSecondEnergy",
    "Economy.StorageMass",
    "Economy.StorageEnergy",
    "Intel.VisionRadius",
    "Intel.WaterVisionRadius",
    "Intel.RadarRadius",
    "Intel.OmniRadius",
    "Intel.SonarRadius",
    "Physics.MaxAcceleration",
    "Physics.LayerChangeOffsetHeight",
    "Physics.MaxBrake",
    "Physics.MaxSpeed",
    "Physics.MaxSpeedReverse",
    "Physics.MaxSteerForce",
    "Physics.TurnRate",
    "Physics.TurnRadius",
    "Physics.BackUpDistance",
    "Physics.StandUpright",
    "Physics.RotateOnSpot",
    "Physics.RotateOnSpotThreshold",
]
WEAPON = [
    "BallisticArc",
    "AboveWaterFireOnly",
    "AboveWaterTargetsOnly",
    "Damage",
    "DamageRadius",
    "MinRadius",
    "MaxRadius",
    "RateOfFire",
    "MuzzleVelocity",
    "MuzzleVelocityReduceDistance",
    "MuzzleSalvoSize",
    "MuzzleSalvoDelay",
    "RackSalvoSize",
    "RackSalvoReloadTime",
    "RackSalvoChargeTime",
    "RackRecoilDistance",
    "FiringTolerance",
    "FiringRandomness",
    "TargetCheckInterval",
    "ProjectileLifetimeUsesMultiplier",
    "Turreted",
    "TurretDualManipulators",
    "TurretYaw",
    "TurretYawSpeed",
    "TurretYawRange",
    "TurretPitch",
    "TurretPitchSpeed",
    "TurretPitchRange",
    "UseFiringSolutionInsteadOfAimBone",
    "EnergyRequired",
    "EnergyDrainPerSecond",
]


def driver():
    def paths(columns):
        return (
            "{"
            + ",".join(
                "{" + ",".join(json.dumps(k) for k in s.split(".")) + "}"
                for s in columns
            )
            + "}"
        )

    return (
        f"local unitFields={paths(UNIT)}\nlocal weaponFields={paths(WEAPON)}\n"
        + (build.ROOT / "tests/unit_rules.lua").read_text()
    )


def decode(text):
    ids = re.findall(r"lua: SLOTS (\S+) (\d+)", text)
    slots = {name: int(n) for name, n in ids}
    check(ids and len(ids) == len(slots), "empty or duplicate unit list")
    rows = {}
    for name, index, values in re.findall(r"lua: VALUES (\S+) (\d+) (.+)", text):
        key = (name, int(index))
        check(
            name in slots and key not in rows and key[1] <= slots[name],
            "invalid weapon slot",
        )
        cols = UNIT if index == "0" else WEAPON
        cells = values.split()
        check(
            len(cells) == len(cols)
            and all(
                x in ("-", "?", "true", "false")
                or (column == "BallisticArc" and re.fullmatch(r"RULEUBA_[a-zA-Z]+", x))
                or math.isfinite(float(x))
                for column, x in zip(cols, cells)
            ),
            "bad values",
        )
        rows[key] = dict(zip(cols, cells))
    check(len(rows) == len(slots) + sum(slots.values()), "missing attribute rows")
    return slots, rows


def audit(out):
    source = (out / "read.lua").read_text()
    check(source == driver(), "changed attribute probe")
    meta = {
        "driver": sha(source.encode()),
        "unit_fields": UNIT,
        "weapon_fields": WEAPON,
    }
    data = []
    for k in "AB":
        log = out / (k + ".log")
        validate(log, read_log(log, 1), SimpleNamespace(ticks=1, mode="scenario"))
        raw = log.read_text()
        codes = CODE.findall(raw)
        check(len(codes) == 1, "missing build identity")
        slots, rows = decode(raw)
        data.append((slots, rows))
        meta[k] = {
            "code": codes[0][1],
            "units": len(slots),
            "weapons": sum(slots.values()),
            "ids_sha256": sha("\n".join(sorted(slots)).encode()),
            "log": sha(log.read_bytes()),
        }
    check(meta["A"]["code"] != meta["B"]["code"], "same data package")
    (a, left), (b, right) = data
    meta["missing"] = sorted(a.keys() - b.keys())
    meta["additional"] = sorted(b.keys() - a.keys())
    common = sorted(a.keys() & b.keys())
    check(common, "no common units")
    meta["differences"] = {}
    for name in common:
        delta = {}
        if a[name] != b[name]:
            delta["WeaponCount"] = [a[name], b[name]]
        for i in range(1 + min(a[name], b[name])):
            x, y = left[name, i], right[name, i]
            prefix = f"Weapon[{i}]." if i else ""
            for k in x:
                if x[k] != y[k]:
                    delta[prefix + k] = [x[k], y[k]]
        meta["differences"][name] = delta
    return meta


def csv_rows(data):
    yield ["unit", "field", "game", "faf-game"]
    for name, fields in data["differences"].items():
        for field, (a, b) in fields.items():
            yield [name, field, str(a), str(b)]


def check_csv(out, data):
    with (out / "differences.csv").open(newline="") as f:
        check(list(csv.reader(f)) == list(csv_rows(data)), "changed comparison table")


def comparison_page(data):
    fields = {
        "reference": data["A"]["units"],
        "candidate": data["B"]["units"],
        "differences": data["differences"],
        "missing": data["missing"],
        "additional": data["additional"],
    }
    payload = json.dumps(fields, sort_keys=True).replace("<", r"\u003c")
    return (
        Path(__file__).with_suffix(".html").read_text().replace("/* DATA */", payload)
    )


def run(args):
    m = Matrix(args)
    script = m.out / "read.lua"
    script.write_text(driver())
    options = OPTIONS[:-1] + ["1"]
    for k in "AB":
        log = m.out / (k + ".log")
        with process(
            m.engines[0],
            m.root[k],
            log,
            [f"--script={script}"],
            vault=m.vault if k == "A" else None,
            options=options,
        ) as p:
            check(p.wait(timeout=60) == 0, "failed to read catalog " + k)
    data = audit(m.out)
    data.update(package=m.report["package"], engines=m.report["engines"])
    with (m.out / "differences.csv").open("w", newline="") as f:
        csv.writer(f).writerows(csv_rows(data))
    (m.out / "index.html").write_text(comparison_page(data))
    (m.out / "report.json").write_text(
        json.dumps(data, indent=2, sort_keys=True) + "\n"
    )
    print(data["A"]["units"], data["B"]["units"], "registered units")
    print(sum(len(x) for x in data["differences"].values()), "field differences")
    return int(bool(data["missing"] or any(data["differences"].values())))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("engine", "reference", "out"):
        parser.add_argument("--" + name, type=Path, required=True)
    parser.set_defaults(other_engine=None)
    raise SystemExit(run(parser.parse_args()))
