"""Inspect generated files using synthetic registration records."""

import json
import math
import struct
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "tools" / "vehicles.py"
UNITS = """UEL0201 UEL0103 UEL0104 UEL0101 UEL0105 UEL0001 UEL0202 UEA0101
           UEA0102 UEA0103 UEA0203 UEB0101 UEB0102 UEB1101 UEB1103 UEB2101""".split()


def example(*ids):
    entries = []
    for identifier in ids:
        family = f"/units/{identifier.lower()}/model"
        entries.extend([
            ["Mesh", family + "_mesh", {"Source": family + "_mesh.bp"}],
            ["Unit", identifier, {"Display.MeshBlueprint": family.upper() + "_MESH",
                                  "AI.TargetBones.1": "Cab", "AI.TargetBones.2": "Root"}],
        ])
    return {"version": 1, "entries": entries, "defaults": {
        "Unit": {"Display.UniformScale": .5, "SizeX": 3, "SizeY": 2, "SizeZ": 4},
        "Mesh": {"LODs.1.MeshName": "detail.scm", "LODs.2.MeshName": ""},
    }}


class VehiclesTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        self.root = self.base / "standalone"

    def invoke(self, profile, *flags, error=None):
        file = self.base / "profile.json"
        file.write_text(json.dumps(profile), encoding="utf-8")
        result = subprocess.run([sys.executable, str(SCRIPT), str(file), str(self.root), *flags],
                                capture_output=True, text=True)
        if error:
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(error, result.stderr)
        else:
            self.assertEqual(result.returncode, 0, result.stderr)

    def inspect(self, data):
        magic, version, skeleton, skin, vertices, extra, nv, indices, ni, info, size, total = (
            struct.unpack_from("<4s11I", data))
        self.assertEqual((magic, version, extra, total), (b"MODL", 5, 0, 5))
        self.assertEqual(info + size, len(data))
        self.assertEqual(ni % 3, 0)
        for pos, label in [(64, b"NAME"), (skeleton, b"SKEL"), (vertices, b"VTXL"),
                           (indices, b"TRIS"), (info, b"INFO")]:
            self.assertEqual(pos % 32, 0)
            self.assertEqual(data[pos-4:pos], label)
        for i, name in enumerate((b"Root", b"Yaw", b"Pitch", b"Muzzle", b"Cab")):
            bone = struct.unpack_from("<23fIiII", data, skeleton + i*108)
            self.assertEqual(data[64 + bone[23]:].split(b"\0", 1)[0], name)
            self.assertEqual(bone[24], (-1, 0, 1, 2, 0)[i])
            self.assertEqual(bone[19:23], (1, 0, 0, 0))
            if i == 3:
                self.assertGreater(bone[18], 0)
        rows = [struct.unpack_from("<16fI", data, vertices + i*68) for i in range(nv)]
        self.assertEqual({v[16] for v in rows}, set(range(skin)))
        for row in rows:
            self.assertTrue(all(math.isfinite(x) for x in row))
            self.assertTrue(all(0 <= x <= 1 for x in row[12:16]))
            for start in (3, 6, 9):
                self.assertAlmostEqual(math.hypot(*row[start:start+3]), 1, places=5)
        for axis, length in zip(zip(*rows), (6, 4, 8)):
            self.assertAlmostEqual(max(axis) - min(axis), length, places=5)
        seen = set()
        for i in range(0, ni, 3):
            triplet = struct.unpack_from("<3H", data, indices + 2*i)
            seen.update(triplet)
            a, b, c = (rows[j] for j in triplet)
            u, v = [[p[k]-a[k] for k in range(3)] for p in (b, c)]
            cross = [u[k-2]*v[k-1] - v[k-2]*u[k-1] for k in range(3)]
            self.assertGreater(math.hypot(*cross), 0)
            self.assertAlmostEqual(sum(c*n for c, n in zip(cross, a[3:6])) / math.hypot(*cross),
                                   1, places=5)
        self.assertEqual(seen, set(range(nv)))

    def test_catalog(self):
        profile = example(*UNITS, "UNSELECTED")
        self.invoke(profile)
        self.assertEqual(len(list(self.root.rglob("*.scm"))), 2*len(UNITS))
        models = set()
        for identifier in UNITS:
            folder = self.root / "units" / identifier.lower()
            data = (folder / "detail.scm").read_bytes()
            self.assertEqual(data, (folder / "model_lod1.scm").read_bytes())
            self.inspect(data)
            models.add(data)
        self.assertEqual(len(models), len(UNITS))
        self.invoke(profile)
        self.assertEqual({p.read_bytes() for p in self.root.rglob("*.scm")}, models)

    def test_override(self):
        profile = example("NEW")
        profile["entries"][0][2]["LODs.1.MeshName"] = "/custom/first.scm"
        self.invoke(profile, "--role", "new=turret")
        self.inspect((self.root / "custom" / "first.scm").read_bytes())
        self.invoke(profile, "--role", "missing=turret", error="Unknown units")

    def test_invalid_paths(self):
        for name in ("../escape.scm", "/../escape.scm", "//escape.scm", "/units/f.lua",
                     "C:/escape.scm", "dir\\escape.scm", "/units/./escape.scm"):
            with self.subTest(path=name):
                profile = example("UEL0201")
                profile["entries"][0][2]["LODs.2.MeshName"] = name
                self.invoke(profile, error="Invalid virtual mesh path")
                self.assertFalse(self.root.exists())

    def test_link_and_conflict(self):
        self.root.mkdir()
        (self.root / "units").symlink_to(self.base)
        self.invoke(example("UEL0201"), error="Symlink")
        self.assertEqual(list(self.base.rglob("*.scm")), [])
        profile = example("UEL0201", "UEL0101")
        profile["defaults"]["Mesh"]["LODs.1.MeshName"] = "/same.scm"
        self.invoke(profile, error="Conflicting models")


if __name__ == "__main__":
    unittest.main()
