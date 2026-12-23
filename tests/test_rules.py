import unittest

from registration_fixture import synthetic_profile
from tools.rules import render


class ProfileTests(unittest.TestCase):
    def test_order_across_batches(self):
        spec = synthetic_profile(extra=73)
        calls = [line for line in render(spec).splitlines() if line.startswith("Register")]
        self.assertEqual(len(calls), len(spec["entries"]))
        for (kind, name, _), call in zip(spec["entries"], calls):
            self.assertTrue(call.startswith("Register" + kind + "Blueprint{"))
            self.assertIn('["BlueprintId"]="' + name + '"', call)
            self.assertNotIn("BlueprintOrdinal", call)

    def test_arrays_masks_deletion_and_escaping(self):
        spec = synthetic_profile()
        spec["entries"][-1][-1]["Weapon.1.MaxHeightDiff"] = float("inf")
        script = render(spec)
        self.assertIn('["Caps"]=1', script)
        self.assertIn('["Flags"]=1', script)
        self.assertIn('["CommandCaps"]="39"', script)
        self.assertIn('["CommandCaps"]="RULEUCC_Stop"', script)
        self.assertIn('["Categories"]={"LAND","MOBILE","VISIBLETORECON"}', script)
        self.assertIn('["Categories"]={"LAND","MOBILE","VISIBLETORECON","TEST"}', script)
        self.assertIn(r'\034quote\034\010new line \092', script)
        self.assertEqual(script.count("MaxHeightDiff"), 1)
        self.assertIn('["MaxHeightDiff"]=10', script)

    def test_invalid_values(self):
        for patch in (
            {"Categories.0": "bad"},
            {"Categories.6": "gap"},
            {"General": 0},
            {"BlueprintId": "overridden"},
            {"Footprint.Flags": 256},
            {"Defense.Health": float("nan")},
        ):
            spec = synthetic_profile()
            spec["entries"][-1][-1].update(patch)
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                render(spec)


if __name__ == "__main__":
    unittest.main()
