#!/usr/bin/env python3
"""Measure how an installed game's moving weapon mount affects the simulation.

The normal builder never imports this module. Read only the constant blueprint
fields and the linked transforms. A third, temporary data directory lets us test
the contribution of motion without changing either input.
"""

import argparse
import json
import math
import re
import shutil
import struct
import tempfile
from pathlib import Path
from zipfile import ZipFile, ZipInfo

import build
import commander
import ground
import mount
import traverse
from evidence import check, sha
from package_check import manifest
from verify import Matrix

MOUNT = ("Bearing", "Pivot", "Boom", "Coupling", "Cradle", "Nozzle")
YOKES = ("Race", "Swivel", "Yoke", "Breech", "Yoke2", "Breech2")
ROOK_DRIVER = build.ROOT / "tests/rook_motion.lua"
DRIVER = build.ROOT / "tests/reference_motion.lua"


def field(source, name):
    # Read scalar assignments, never run the blueprint as a program.
    match = re.search(
        rf"""(?m)^\s*{re.escape(name)}\s*=\s*(?:['"]([^'"]+)['"]|([-+.\deE]+))\s*,""",
        source,
    )
    check(match is not None, "missing reference field " + name)
    return match[1] if match[1] else float(match[2])


def weapon_chain(mesh, muzzle):
    # The weighted count omits sockets. Use the total including unweighted bones.
    check(len(mesh) >= 48, "truncated SCM header")
    magic, version, offset = struct.unpack_from("<4sii", mesh)
    total = struct.unpack_from("<i", mesh, 44)[0]
    check(
        magic == b"MODL"
        and version == 5
        and offset >= 48
        and 0 < total <= (len(mesh) - offset) // 108,
        "invalid SCM header",
    )
    joints = []
    for i in range(total):
        *pose, start, parent = struct.unpack_from("<7fii", mesh, offset + 108 * i + 64)
        check(0 <= start < len(mesh) and -1 <= parent < total, "invalid bone record")
        check(all(map(math.isfinite, pose)), "invalid bone pose")
        name = mesh[start : mesh.index(b"\0", start)].decode("ascii").lower()
        joints.append((name, parent, tuple(pose[:3]), tuple(pose[3:])))
    ids = [i for i, j in enumerate(joints) if j[0] == muzzle.lower()]
    check(len(ids) == 1, "missing or ambiguous muzzle")
    path = []
    current = ids[0]
    while current != -1:
        check(len(path) < total, "cycle in weapon chain")
        path.append(joints[current])
        current = joints[current][1]
    return path[::-1]


def bind_clip(raw, chain, targets=MOUNT, *, anchor=None, parents=None):
    """Bind the weapon path to our mesh by name, keeping the original sample times."""
    check(len(raw) >= 36, "truncated SCA header")
    magic, version, count, duration, n, names_at, _, base, stride = struct.unpack_from(
        "<4siif5i", raw
    )
    check(
        magic == b"ANIM"
        and version == 5
        and math.isfinite(duration)
        and duration > 0
        and n > 0
        and count > 0
        and stride >= 8 + 28 * n
        and 36 <= names_at < base
        and base + 28 + count * stride <= len(raw),
        "invalid SCA header",
    )
    names = raw[names_at:base].lower().split(b"\0")[:n]
    selected = [row[0].encode("ascii") for row in chain]
    check(
        len(names) == n
        and len(selected) == len(targets)
        and len(set(selected)) == len(selected)
        and all(names.count(s) == 1 for s in selected),
        "missing or ambiguous motion track",
    )
    offsets = [28 * names.index(s) for s in selected]
    # The Kiln base uses two anchors to locate the gun when at rest.
    # Animated displacements are absolute from the hull in both clips.
    # Park the fixed anchor at the origin while the actuator is moving.
    if anchor:
        targets = (anchor, *targets)
        offsets.insert(0, None)
    size = len(targets)
    labels = b"".join(s.encode() + b"\0" for s in targets)
    links = struct.pack(
        f"<{size}i",
        *((parents or {}).get(label, i - 1) for i, label in enumerate(targets)),
    )
    start = 36 + len(labels)
    clip = bytearray(
        struct.pack(
            "<4siif5i",
            b"ANIM",
            5,
            count,
            duration,
            size,
            36,
            start,
            start + len(links),
            8 + 28 * size,
        )
    )
    clip.extend(labels + links + struct.pack("<7f", 0, 0, 0, 1, 0, 0, 0))
    for i in range(count):
        cursor = base + 28 + i * stride
        clip.extend(raw[cursor : cursor + 8])
        for off in offsets:
            if off is None:
                clip.extend(struct.pack("<7f", 0, 0, 0, 1, 0, 0, 0))
                continue
            at = cursor + 8 + off
            clip.extend(raw[at : at + 28])
    return bytes(clip), count


def vehicle_mount(name, bp, mesh):
    """Read the two hinge axes and follow each projectile's actual socket."""
    check(field(bp, "UniformScale") == mount.SCALES[name], "unexpected vehicle scale")
    joints = []
    parents = {}
    first = None
    for arm in ("", "Dual") if name == "rook" else ("",):
        chain = weapon_chain(mesh, field(bp, "TurretBone" + arm + "Muzzle"))
        yaw = field(bp, "TurretBoneYaw").lower()
        pitch = field(bp, "TurretBone" + arm + "Pitch").lower()
        check(len(chain) >= 4 and chain[1][0] == yaw, "bad yaw joint")
        if first is not None:
            check(chain[:2] == first[:2], "detached secondary gun")
        first = chain
        previous = "Swivel"
        suffix = "2" if arm else ""
        for idx, (joint, _, position, rotation) in enumerate(chain):
            if arm and idx < 2:
                continue
            if idx < 2:
                label = ("Base", "Swivel")[idx]
            elif joint == pitch:
                label = "Breech" + suffix
            elif idx == len(chain) - 1:
                label = "Port" + suffix
            else:
                label = f"Adapter{len(joints)}"
            if idx:
                parents[label] = previous
            joints.append((label, position, rotation))
            previous = label
        check("Breech" + suffix in parents, "missing pitch joint")
    return mount.transport(name, (joints, parents))


def inputs(reference):
    sources = {}
    with ZipFile(reference / "gamedata/units.scd") as z:
        names = {name.lower(): name for name in z.namelist()}

        def read(key):
            path = names[key.lower().lstrip("/")]
            raw = z.read(path)
            sources[path] = sha(raw)
            return raw

        bp = read("units/uel0001/uel0001_unit.bp").decode("latin1")
        mesh = read("units/uel0001/uel0001_lod0.scm")
        walk = read(field(bp, "AnimationWalk"))
        rate = field(bp, "AnimationWalkRate")
        check(isinstance(rate, float) and 0 < rate < 100, "invalid walk rate")
        chain = weapon_chain(mesh, field(bp, "TurretBoneMuzzle"))
        check(
            len(chain) == len(MOUNT)
            and chain[1][0] == field(bp, "TurretBoneYaw").lower()
            and chain[-2][0] == field(bp, "TurretBonePitch").lower(),
            "unexpected weapon chain",
        )
        clip, frames = bind_clip(walk, chain, anchor="Column")
        vehicles = {}
        for ident, name in zip(ground.IDS, ("kite", "rook", "anvil", "cairn")):
            stem = f"units/{ident}/{ident}"
            config = read(stem + "_unit.bp").decode("latin1")
            body = read(stem + "_lod0.scm")
            vehicles[f"units/{name}_lod0.scm"] = vehicle_mount(name, config, body)
            if name == "rook":
                arms = [
                    weapon_chain(body, field(config, "TurretBone" + arm + "Muzzle"))
                    for arm in ("", "Dual")
                ]
                check(all(len(a) == 5 for a in arms), "unexpected paired gun layout")
                # Both sockets are static. Only the frame, traverse and two
                # drives per side have animation tracks in the supplied clip.
                links = arms[0][:-1] + arms[1][2:-1]
                rate2 = field(config, "AnimationWalkRate")
                check(
                    isinstance(rate2, float) and 0 < rate2 < 100,
                    "invalid paired walk rate",
                )
                gait, count = bind_clip(
                    read(field(config, "AnimationWalk")),
                    links,
                    YOKES,
                    anchor="Plinth",
                    parents={"Yoke2": 2},
                )
    joints = mount.rig()
    check(tuple(j[0] for j in joints[2:8]) == MOUNT, "Forge mount changed")
    joints[1] = ("Column", (0, 0, 0), mount.IDENTITY)
    joints[2:8] = [(label, j[2], j[3]) for label, j in zip(MOUNT, chain)]
    report = {
        "sources": sources,
        "rate": rate,
        "frames": frames,
        "tracks": dict(zip(MOUNT, [r[0] for r in chain])),
        "driver": sha(DRIVER.read_bytes()),
        "paired": {
            "rate": rate2,
            "frames": count,
            "tracks": dict(zip(YOKES, [r[0] for r in links])),
            "driver": sha(ROOK_DRIVER.read_bytes()),
        },
    }
    vehicles["units/forge_lod0.scm"] = mount.model(joints, mount.draw_crawler)
    return (
        report,
        vehicles,
        {"units/measurement.sca": clip, "units/suspension.sca": gait},
    )


def install_control(root, origin, assets, motion):
    path = root / "gamedata/units.scd"
    with ZipFile(path) as z:
        files = {k: z.read(k) for k in z.namelist()}
    files.update(assets)
    if motion:
        files["units/forge_script.lua"] += (
            f"\nlocal motionRate={origin['rate']}\n".encode() + DRIVER.read_bytes()
        )
        with (root / "lua/sim/Vehicle.lua").open("ab") as module:
            module.write(
                f"\nlocal walkRate={origin['paired']['rate']}\n".encode()
                + ROOK_DRIVER.read_bytes()
            )
    with ZipFile(path, "w") as z:
        for name, data in files.items():
            entry = ZipInfo(name)
            entry.create_system = 0
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, data)


def fire_test(matrix):
    traverse.simulate(matrix, "fire", ground.script("fire"), ground.CASES["fire"])
    return inspect_fire(matrix.out)


def inspect_fire(folder):
    row = ground.audit(folder, "fire")
    projectiles = []
    for side in "AB":
        locations = []
        sensors = {}
        for t in range(1, row["ticks"] + 1):
            raw = (folder / f"fire-{side}.dump.{t}").read_text()
            # Compare entity IDs, army, position and orientation. Each
            # package has its own projectile blueprint names.
            shots = traverse.projectiles(raw)
            locations.append(shots)
            for item in re.findall(
                r"^(\d+) Script Some\(1\)  FxVec3 \{ x: [\d.]+, y: 0, z: [\d.]+ \}",
                raw,
                re.MULTILINE,
            ):
                sensors.setdefault(item, []).append(t)
        check(any(locations), "no rounds observed")
        intervals = [(ts[0], ts[-1]) for ts in sensors.values()]
        check(
            len(sensors) == 2
            and all(ts == list(range(ts[0], ts[0] + 50)) for ts in sensors.values()),
            "expected two five-second vision markers",
        )
        row[side]["sensors"] = [list(pair) for pair in sorted(intervals)]
        row[side]["projectiles"] = sha(json.dumps(locations).encode())
        projectiles.append(locations)
    row["first_projectile_difference"] = next(
        (i for i, (a, b) in enumerate(zip(*projectiles), 1) if a != b), None
    )
    return row


def matched(runs):
    return [
        name
        for name in commander.CASES
        if runs[name]["trace"] is None
        and runs[name]["observation"] is None
        and all(runs[name].get(s, {}).get("count", 0) == 0 for s in ("aim", "muzzle"))
    ]


def audit(out, runtime, engine):
    data = json.loads((out / "report.json").read_text())
    profiles = data["trials"]
    check(
        data["standalone"] == manifest(out / "package") == runtime
        and data["engine"] == engine
        and data["inputs"]["driver"] == sha(DRIVER.read_bytes())
        and data["inputs"]["paired"]["driver"] == sha(ROOK_DRIVER.read_bytes())
        and set(profiles) == {"standalone", "rest", "motion"},
        "changed motion controls",
    )
    archives = set()
    for name, trial in profiles.items():
        package = trial["package"]
        archives.add(package["gamedata/units.scd"])
        changed = {
            k for k in set(package) | set(runtime) if package.get(k) != runtime.get(k)
        }
        check(
            changed
            == {
                "standalone": set(),
                "rest": {"gamedata/units.scd"},
                "motion": {"gamedata/units.scd", "lua/sim/Vehicle.lua"},
            }[name],
            "unexpected control changes",
        )
        for case in commander.CASES:
            result, _ = commander.audit(out / name, case)
            check(
                json.loads(json.dumps(result)) == trial["runs"][case]
                and result["A"] == profiles["standalone"]["runs"][case]["A"],
                "changed commander evidence",
            )
        check(trial["matched"] == matched(trial["runs"]), "changed motion comparison")
        firing = inspect_fire(out / name)
        check(
            firing == trial["fire"]
            and firing["A"] == profiles["standalone"]["fire"]["A"],
            "changed ground comparison",
        )
        check(set(trial["traverse"]) == set(ground.IDS), "missing movement runs")
        for unit in ground.IDS:
            actual = traverse.inspect(out / name, unit)
            check(
                actual == trial["traverse"][unit]
                and actual["A"] == profiles["standalone"]["traverse"][unit]["A"],
                "changed movement data",
            )
    check(len(archives) == 3, "duplicate control assets")
    return data


def run(args):
    origin, models, clips = inputs(args.reference)
    matrix = Matrix(args)
    matrix.diagnostic = None
    out = matrix.out
    clean = matrix.root["B"]
    result = {
        "inputs": origin,
        "engine": matrix.report["engines"][0],
        "standalone": manifest(clean),
        "trials": {},
    }
    baseline = {}
    for profile in ("standalone", "rest", "motion"):
        print(profile, flush=True)
        matrix.out = out / profile
        (matrix.out / "home").mkdir(parents=True)
        matrix.report["runs"] = {}
        with tempfile.TemporaryDirectory(dir=out) as temp:
            package = clean
            if profile != "standalone":
                package = Path(temp) / "control"
                shutil.copytree(clean, package)
                install_control(
                    package,
                    origin,
                    clips if profile == "motion" else models,
                    profile == "motion",
                )
            matrix.root["B"] = package
            for name in commander.CASES:
                commander.probe(matrix, name)
                row = matrix.report["runs"][name]
                reference = (row["source_sha256"], row["A"])
                check(
                    baseline.setdefault(name, reference) == reference,
                    "different reference or driver",
                )
            result["trials"][profile] = {
                "package": manifest(package),
                "runs": matrix.report["runs"],
            }
            trial = result["trials"][profile]
            trial["fire"] = fire_test(matrix)
            trial["traverse"] = {
                unit: traverse.test(matrix, unit) for unit in ground.IDS
            }
    check(manifest(clean) == result["standalone"], "standalone files changed")
    for trial in result["trials"].values():
        trial["matched"] = matched(trial["runs"])
    (out / "report.json").write_text(
        json.dumps(result, indent=2, sort_keys=True) + "\n"
    )
    for name, trial in result["trials"].items():
        print(name, len(trial["matched"]), "/", len(commander.CASES))
    # A failed diagnostic is distinct from a known standalone discrepancy.
    return int(
        len(result["trials"]["motion"]["matched"]) != len(commander.CASES)
        or any(
            trial["fire"][k] is not None
            for trial in result["trials"].values()
            for k in ("observation", "trace", "first_projectile_difference")
        )
        or any(
            any(row["first"].values())
            for row in result["trials"]["motion"]["traverse"].values()
        )
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("engine", "reference", "out"):
        parser.add_argument("--" + name, type=Path, required=True)
    parser.set_defaults(other_engine=None)
    raise SystemExit(run(parser.parse_args()))
