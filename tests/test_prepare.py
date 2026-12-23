"""Use a synthetic roster and scratch files, independent of any installation."""

import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from tools import prepare


def roster():
    rows = []
    units = ("uel0001 uel0105 uel0101 uel0201 uel0202 uel0103 uel0104 uea0101 "
             "uea0102 uea0103 uea0203 ueb0101 ueb0102 ueb1101 ueb1103 ueb2101")
    for unit in units.split():
        mesh = f"/units/{unit}/hull_mesh"
        rows.append(["Mesh", mesh, {}])
        rows.append(["Unit", unit, {"Display.MeshBlueprint": mesh}])
    return {"version": 1, "entries": rows, "defaults": {}}


def sources(source):
    scripts = ["bin/start.lua", "lua/SessionInit.lua", "lua/simInit.lua", "lua/dataInit.lua",
               "lua/sim/Nested.lua"]
    for role in ("script", "orders", "industry", "general", "combat", "report"):
        scripts.append(f"mission/highplain_{role}.lua")
    for script in scripts:
        path = source / script
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("-- Synthetic fixture\n")


def small_map(path):
    (path / "highplain.scmap").write_bytes(b"fixture")


class PrepareTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        base = Path(tmp.name)
        self.out = base / "output"
        self.source = base / "warfare"
        sources(self.source)
        self.profile = base / "sample.json"
        self.profile.write_text(json.dumps(roster()))
        self.pin = hashlib.sha256(self.profile.read_bytes()).hexdigest()
        generator = patch.object(prepare.highplain, "build", small_map)
        generator.start()
        self.addCleanup(generator.stop)

    def build(self, **options):
        prepare.prepare(self.out, source=self.source, **options)

    def test_full_and_inventory_only(self):
        self.build(profile=self.profile, pin=self.pin)
        runtime = self.out / "independent"
        self.assertTrue((runtime / "env").is_dir())
        self.assertTrue((runtime / "bin/start.lua").is_file())
        self.assertIn("RegisterUnitBlueprint", (runtime / "lua/RuleInit.lua").read_text())
        self.assertEqual(len(list(runtime.rglob("*.scm"))), 16)
        self.build(verify=True, profile=self.profile)
        self.profile.unlink()
        self.build(verify=True, pin=self.pin)
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            self.build(verify=True, pin="0" * 64)
        (runtime / "lua/RuleInit.lua").write_text("changed")
        with self.assertRaisesRegex(ValueError, "Inventory mismatch"):
            self.build(verify=True)

    def test_map_only(self):
        self.profile.unlink()
        self.build(map_only=True)
        self.build(map_only=True, verify=True)
        self.assertFalse((self.out / "independent").exists())
        mission = self.out / "maps/highplain"
        self.assertTrue((mission / "highplain_combat.lua").is_file())
        (mission / "unexpected.lua").write_text("keep")
        for verify in (True, False):
            with self.assertRaisesRegex(ValueError, "Unexpected output"):
                self.build(map_only=True, verify=verify)
        self.assertEqual((mission / "unexpected.lua").read_text(), "keep")

    def test_refresh_and_protect_local_changes(self):
        self.build(profile=self.profile)
        source = self.source / "lua/sim/Nested.lua"
        dest = self.out / "independent/lua/sim/Nested.lua"
        source.write_text("-- revision\n")
        with self.assertRaises(ValueError):
            self.build(profile=self.profile, verify=True)
        self.build(profile=self.profile)
        self.assertEqual(dest.read_bytes(), source.read_bytes())
        dest.write_text("private edits")
        with self.assertRaisesRegex(ValueError, "modified"):
            self.build(profile=self.profile)
        self.assertEqual(dest.read_text(), "private edits")

    def test_reject_profile_contamination(self):
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            self.build(profile=self.profile, pin="0" * 64)
        spec = roster()
        spec["entries"][0][2]["LODs.1.MeshName"] = "/bin/alt.scm"
        self.profile.write_text(json.dumps(spec))
        with self.assertRaisesRegex(ValueError, "mesh location"):
            self.build(profile=self.profile)
        self.assertFalse(self.out.exists())

    def test_unmanaged_receipt(self):
        self.out.mkdir()
        receipt = self.out / "highplain-map.json"
        receipt.write_text("{}")
        with self.assertRaisesRegex(ValueError, "Invalid inventory"):
            self.build(map_only=True)
        self.assertEqual(receipt.read_text(), "{}")

    def test_links_and_extra_data(self):
        self.build(profile=self.profile)
        path = self.out / "independent/env/extra.scd"
        path.symlink_to(self.profile)
        with self.assertRaisesRegex(ValueError, "symlink"):
            self.build(verify=True)
        path.unlink()
        path.write_text("unknown")
        with self.assertRaisesRegex(ValueError, "Unexpected output"):
            self.build(profile=self.profile)
        (self.source / "mission/highplain_extra.lua").symlink_to(self.profile)
        with self.assertRaisesRegex(ValueError, "symlink"):
            self.build(map_only=True)
