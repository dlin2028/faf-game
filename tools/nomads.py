#!/usr/bin/env python3
"""Construct a private Nomads development package using the user's local checkout."""

import argparse
import json
import subprocess
from pathlib import Path
from zipfile import ZipFile, ZipInfo

import build
import materials
import mount
from evidence import check, sha
from package_check import manifest

REVISION = "2fd7a874ae4556558d7844f259737a3b30d27c90"
UNITS = (
    "xnl0001",
    "xnl0105",
    "xnb0101",
    "xnb1101",
    "xnb1103",
    "xnl0201",
    "xnb2101",
    "xno0001",
    "xnb1105",
)


def verify_source(source):
    def git(*args):
        return (
            subprocess.check_output(["git", "-C", str(source), *args]).decode().strip()
        )

    check(
        git("rev-parse", "HEAD") == REVISION
        and not git("status", "--porcelain", "--untracked-files=no"),
        "expected the clean tracked Nomads v115 checkout",
    )
    return git("ls-files", "units", "env/common/decals/Tarmacs").splitlines()


def assemble(source, out):
    tracked = {s.lower(): s for s in verify_source(source)}
    artwork = {}
    for size in (6, 12):
        for layer in ("01_albedo", "02_albedo", "03_albedo", "01_normals"):
            key = f"env/common/decals/tarmacs/tar{size}x_nomads_{layer}.dds"
            path = source / tracked[key]
            check(
                not path.is_symlink() and source in path.resolve().parents,
                "unsafe Nomads foundation texture",
            )
            artwork[key] = path.read_bytes()
    for name in UNITS:
        for suffix in ("_lod0.scm", "_albedo.dds", "_normalsts.dds", "_specteam.dds"):
            key = "units/" + name + "/" + name + suffix
            path = source / tracked[key]
            check(
                not path.is_symlink() and source in path.resolve().parents,
                "unsafe asset",
            )
            artwork[key] = path.read_bytes()
    for uid, clip in [
        ("xnl0001", "walk"),
        ("xno0001", "warpentry01"),
        ("xnb1103", "awork"),
        ("xnb2101", "apermopen"),
        ("xnb1105", "apermopen"),
    ]:
        key = f"units/{uid}/{uid}_{clip}.sca"
        path = source / tracked[key]
        check(
            not path.is_symlink() and source in path.resolve().parents,
            "unsafe animation",
        )
        artwork[key] = path.read_bytes()
    build.build(out)
    (out / "lua/Variant.lua").write_text("Nomads=true\n")
    for fname in (
        "NomadUnits.lua",
        "sim/Nomad.lua",
        "sim/Ordnance.lua",
        "sim/Impact.lua",
        "SimCallbacks.lua",
        "sim/tasks/EnhanceTask.lua",
    ):
        (out / "lua" / fname).parent.mkdir(parents=True, exist_ok=True)
        (out / "lua" / fname).write_bytes(build.source("lua/" + fname))
    archive = out / "gamedata/units.scd"
    packed = {**artwork, **materials.ordnance()}
    for effect in ("vent", "weld"):
        path = f"effects/emitters/{effect}_emit.bp"
        packed[path] = build.source(path)
    packed["units/dart_lod0.scm"] = mount.machine("dart")
    with ZipFile(archive, "a") as z:
        for key, data in sorted(packed.items()):
            entry = ZipInfo(key)
            entry.create_system = 0
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, data)
    with ZipFile(archive) as z:
        check(
            z.testzip() is None and len(z.namelist()) == len(set(z.namelist())),
            "bad archive",
        )
        for k, data in packed.items():
            check(z.read(k) == data, f"changed Nomads asset {k}")
    audit = {
        "source": "https://github.com/FAForever/nomads",
        "commit": REVISION,
        "version": 115,
        "use": "Private development under user-stated permission. Redistribution has not been verified.",
        "attribution": (source / "mod_info.lua").read_text().splitlines()[:5],
        "units": UNITS,
        "assets": {tracked[k]: sha(v) for k, v in artwork.items()},
        "package": manifest(out),
    }
    (out.parent / (out.name + "-provenance.json")).write_text(
        json.dumps(audit, sort_keys=True, indent=2) + "\n"
    )
    print("Local development package", out, len(artwork), "Nomads assets")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    args = p.parse_args()
    assemble(args.source.resolve(), args.out.resolve())
