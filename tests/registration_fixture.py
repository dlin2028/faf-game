"""Write a synthetic profile for the original Switchyard standalone map."""

import argparse
import json
from pathlib import Path


def synthetic_profile(extra=0):
    source = "/lua/RuleInit.lua"
    defaults = {
        "Mesh": {"Source": source, "UniformScale": 1, "LODs.1.LODCutoff": 240},
        "Projectile": {"Source": source, "Categories.1": "SIGNAL", "Display.MeshBlueprint": "/lua/sy_chassis"},
        "Prop": {"Source": source, "SizeX": 1, "SizeZ": 1, "Display.MeshBlueprint": "/lua/sy_chassis"},
        "Unit": {
            "Source": source,
            "ScriptModule": "/lua/runner.lua",
            "ScriptClass": "Runner",
            "Categories.1": "LAND",
            "Categories.2": "MOBILE",
            "Categories.3": "VISIBLETORECON",
            "Categories.4": "TEST",
            "SizeX": 1,
            "SizeY": 0.6,
            "SizeZ": 1.4,
            "Footprint.SizeX": 1,
            "Footprint.SizeZ": 1,
            "Footprint.OccupancyCaps": "OC_LAND",
            "Footprint.Flags": "0",
            "Display.MeshBlueprint": "/lua/sy_chassis",
            "Defense.MaxHealth": 100,
            "Defense.Health": 100,
            "Intel.VisionRadius": 192,
            "General.CommandCaps": "39",
            "General.ToggleCaps": "3",
            "Physics.BuildOnLayerCaps": "9",
            "Physics.MaxSpeed": 7,
            "Physics.MaxAcceleration": 14,
            "Physics.MaxBrake": 14,
            "Physics.TurnRate": 360,
            "Physics.MotionType": "RULEUMT_Land",
        },
    }
    entries = [
        ["Mesh", "/lua/sy_chassis", {"LODs.1.MeshName": "/lua/runner.scm"}],
        ["Projectile", "sy_pulse", {"Description": "test \"quote\"\nnew line \\ end"}],
        ["Prop", "sy_post", {"Footprint.Flags": "FPFLAG_IgnoreStructures"}],
        ["Unit", "sy_runner", {"Categories.4": None}],
        ["Unit", "sy_monitor", {
            "General.CommandCaps": "RULEUCC_Stop",
            "General.ToggleCaps": "RULEUTC_WeaponToggle",
            "Physics.BuildOnLayerCaps": "Land",
            "Weapon.1.Label": "sample",
            "Weapon.1.DummyWeapon": True,
            "Weapon.1.MaxHeightDiff": None,
            "Weapon.2.Label": "second",
            "Weapon.2.MaxHeightDiff": 10,
            "Weapon.2.DummyWeapon": False,
        }],
    ]
    entries.extend(["Unit", f"sy_probe_{i}", {"SizeY": 0.5 + i / 10000}] for i in range(extra))
    return {
        "version": 1,
        "footprints": [
            {"Name": "track", "SizeX": 1, "SizeZ": 1, "OccupancyCaps": "1", "MaxSlope": 0.5},
        ],
        "defaults": defaults,
        "entries": entries,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--extra", type=int, default=0)
    args = parser.parse_args()
    args.output.write_text(json.dumps(synthetic_profile(args.extra), indent=2) + "\n", encoding="utf-8")
