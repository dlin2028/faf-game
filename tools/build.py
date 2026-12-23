"""Build original terrain and the unit archive without reading any installation."""

import argparse
import hashlib
import io
import json
import math
import struct
import zipfile
from functools import lru_cache
from pathlib import Path

import audio_bank
import materials
import mount

ROOT = Path(__file__).resolve().parents[1]


@lru_cache(maxsize=2)
def terrain(n=256):
    """A version 56 map with a level interior and raised flanks."""
    data = bytearray()

    def write(fmt, *values):
        data.extend(struct.pack("<" + fmt, *values))

    def floats(*values):
        write(str(len(values)) + "f", *values)

    region = "canyon" if n == 256 else "valley"
    preview = source(f"art/basin/{region}-preview.dds", binary=True)
    write("4sIIIffIhI", b"Map\x1a", 2, 0xBEEFFEED, 2, n, n, 0, 0, len(preview))
    data.extend(preview)
    write("iiif", 56, n, n, 1 / 128)
    # Broad east-west routes separated by eight folded ridges. Quantize
    # heights in the map's 1/128 unit storage before repeating each row.
    if n == 4096:
        wave = [
            int(
                48
                + 20 * math.sin(x * 0.011)
                + 16 * math.cos(x * 0.031)
                + 6 * math.cos(x * 0.092)
            )
            for x in range(n + 1)
        ]
        ridges = {0: struct.pack("<H", 1280) * (n + 1)}
        for z in range(n + 1):
            bank = max(0, abs(z % 512 - 256) - 154)
            if bank not in ridges:
                ridges[bank] = struct.pack(
                    "<4097H", *(1280 + bank * v // 2 for v in wave)
                )
            data.extend(ridges[bank])
    else:
        heights = source("art/basin/elevation.raw", binary=True)
        if len(heights) != 2 * (n + 1) ** 2:
            raise ValueError("wrong elevation grid size")
        data.extend(heights)
    data.extend(b"\x00TTerrainXP\0\0\0")
    write("i", 0)
    floats(
        1.1,
        -0.48,
        0.8,
        0.36,
        0.45,
        0.48,
        0.51,
        1,
        0.91,
        0.76,
        0.25,
        0.29,
        0.35,
        0.2,
        0.2,
        0.2,
        1,
        0.07,
        0.6,
        0.7,
        0.8,
        320,
        900,
    )
    if n == 256:
        write("B", 1)
        floats(
            8.5,
            4,
            0,
            0.07,
            0.31,
            0.37,
            0.04,
            0.73,
            0.11,
            0.08,
            4,
            0.3,
            0.3,
            72,
            0.46,
            -0.48,
            0.8,
            0.36,
            1,
            0.91,
            0.76,
            0.1,
            0.06,
        )
        data.extend(b"\0/maps/copper_basin/terrain/lake.dds\0")
        floats(0.054, 0.071, 0.132, 0.187)
        for dx, dz in (
            (0.027, 0.024),
            (-0.015, 0.012),
            (0.024, 0.003),
            (0.008, -0.011),
        ):
            floats(dx, dz)
            data.extend(b"/maps/copper_basin/terrain/wind.dds\0")
    else:
        write("B", 0)
        floats(*([0] * 23))
        data.extend(bytes(2))
        floats(1, 1, 1, 1)
        for _ in range(4):
            write("ffB", 0, 0, 0)
    write("i", 0)
    write("6I", 0, 0, 0, 0, 0, 0)
    for name, scale in (
        [("heath", 29), ("dust", 13), ("slate", 24), ("apron", 16), ("heath", 11)]
        + [("", 1)] * 5
        + [("grit", 29), ("sand", 13), ("fault", 24), ("panel", 16), ("grit", 11)]
        + [("", 1)] * 4
    ):
        if name:
            data.extend(f"/maps/copper_basin/terrain/{name}.dds".encode())
        write("Bf", 0, scale)
    # Two reserved words, decals, groups, dimensions, counts and mask sizes.
    mask = source(f"art/basin/{region}.dds", binary=True)
    write("8I", 0, 0, 0, 0, n, n, 0, len(mask))
    data.extend(mask)
    if n == 256:
        water = source("art/basin/water.dds", binary=True)
        write("3I", 0, 1, len(water))
        data.extend(water)
    else:
        write("2I", 0, 0)
    data.extend(bytes(3 * (n // 2) ** 2))
    data.extend(bytes([1]) * n**2)
    write("I", 0)
    return bytes(data)


UNITS = tuple(
    name + suffix
    for name in ("cell", "courier", "dynamo", "forge", "outrider", "silo")
    for suffix in ("_script.lua", "_unit.bp")
)
FILES = (
    "bin/SupComDataPath.lua",
    "lua/RuleInit.lua",
    "lua/Ground.lua",
    "lua/factions.lua",
    "lua/Variant.lua",
    "lua/TerrainTypes.lua",
    "lua/aibrain.lua",
    "lua/dataInit.lua",
    "lua/gamecolors.lua",
    "lua/platoon.lua",
    "lua/sim/Breakup.lua",
    "lua/sim/Assembly.lua",
    "lua/sim/Beacon.lua",
    "lua/sim/Field.lua",
    "lua/sim/Forest.lua",
    "lua/sim/ForestOffsets.lua",
    "lua/sim/Grid.lua",
    "lua/sim/Hull.lua",
    "lua/sim/Rupture.lua",
    "lua/sim/Planner.lua",
    "lua/sim/Recon.lua",
    "lua/sim/Facility.lua",
    "lua/sim/Front.lua",
    "lua/sim/Vehicle.lua",
    "maps/caldera/caldera_scenario.lua",
    "maps/cinder/cinder_save.lua",
    "maps/cinder/cinder_scenario.lua",
    "maps/cinder/cinder_script.lua",
    "lua/armordefinition.lua",
    "lua/sim/ScenarioUtilities.lua",
    "lua/simInit.lua",
    "lua/ScenarioFramework.lua",
    "lua/Salvage.lua",
    "lua/Derelicts.lua",
    "lua/Sites.lua",
    "lua/sim/Site.lua",
    "lua/sim/SalvageSites.lua",
    "lua/sim/prop.lua",
    "lua/Prelude.lua",
    "lua/UserSync.lua",
    "lua/userInit.lua",
    "lua/lazyvar.lua",
    "lua/keymap/keymapper.lua",
    "lua/maui/frame.lua",
    "lua/options/options.lua",
    "lua/options/optionslogic.lua",
    "lua/ui/uimain.lua",
    "lua/ui/panel.lua",
    "lua/ui/lobby/lobby.lua",
    "lua/ui/game/commandmode.lua",
    "lua/ui/game/gamemain.lua",
    "lua/ui/game/scoreaccum.lua",
    "lua/ui/game/rallypoint.lua",
    "lua/ui/game/rangeoverlayparams.lua",
    "maps/copper_basin/copper_basin_save.lua",
    "maps/copper_basin/copper_basin_scenario.lua",
    "maps/copper_basin/copper_basin_script.lua",
    "maps/copper_relay/copper_relay_scenario.lua",
    "maps/copper_relay/copper_relay_script.lua",
)


def source(name, *, binary=False):
    path = ROOT
    for part in Path(name).parts:
        path = path / part
        if path.is_symlink():
            raise ValueError(f"symlink in build input: {path}")
    return (
        path.read_bytes()
        if binary
        else path.read_text(encoding="utf-8").encode("utf-8")
    )


def unit_files():
    entries = {"units/" + name: source("units/" + name) for name in UNITS}
    entries["textures/ui/relief.dds"] = source("art/relief.dds", binary=True)
    entries["units/rally.scm"] = mount.rally()
    entries["units/tower_lod0.scm"] = mount.tower()
    entries["units/courier_lod0.scm"] = mount.courier()
    entries["units/forge_lod0.scm"] = mount.crawler()
    entries["units/works_lod0.scm"] = mount.factory(False)
    entries["units/hangar_lod0.scm"] = mount.factory(True)
    for name in (
        "dynamo",
        "mill",
        "cell",
        "silo",
        "ranger",
        "bastion",
        "pulse",
        "debris",
    ):
        entries["units/" + name + "_lod0.scm"] = mount.machine(name)
    entries.update(materials.art())
    for name in ("kite", "rook", "anvil", "cairn"):
        entries[f"units/{name}_lod0.scm"] = mount.transport(name)
    entries.update(materials.symbols())
    entries.update(audio_bank.sounds())
    return dict(sorted(entries.items()))


def generated():
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for name, data in unit_files().items():
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    return {
        **{
            f"maps/copper_basin/terrain/{k}.dds": source(
                f"art/basin/{k}.dds", binary=True
            )
            for k in (
                "heath",
                "dust",
                "slate",
                "apron",
                "grit",
                "sand",
                "fault",
                "panel",
                "lake",
                "wind",
            )
        },
        "gamedata/units.scd": buffer.getvalue(),
        "maps/copper_basin/copper_basin.scmap": terrain(),
        "maps/caldera/caldera.scmap": terrain(4096),
    }


def build(output=None):
    files = generated()
    if output is None:
        output = ROOT
    else:
        files.update({name: source(name) for name in FILES})
        output.mkdir(parents=True, exist_ok=False)
    for name, data in files.items():
        path = output / name
        if path.is_symlink() or not path.resolve().is_relative_to(output.resolve()):
            raise ValueError(f"unsafe build output: {path}")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    return {k: hashlib.sha256(v).hexdigest() for k, v in files.items()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--package", type=Path, help="Create a new runtime directory from the allowlist"
    )
    args = parser.parse_args()
    print(json.dumps(build(args.package), sort_keys=True, indent=2))
