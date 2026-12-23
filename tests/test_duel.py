"""Duel rig, verdict and final checksum regressions."""

from pathlib import Path
import tempfile
import unittest

from tools import duelrig, lockstep


class DuelTests(unittest.TestCase):
    def test_duel_assets_are_generated(self):
        for i, name in enumerate(("uel0001", "ual0001")):
            folder = lockstep.ROOT / "rigs/units" / name
            mesh = folder / (name + "_lod0.scm")
            animation = folder / (name + ("_awalk.sca" if i else "_a001.sca"))
            self.assertEqual(mesh.read_bytes(), duelrig.encode(duelrig.gantry(i)))
            self.assertEqual(animation.read_bytes(), duelrig.walk(i))

    def test_engineer_rigs_are_generated(self):
        for i, name in enumerate(("uel0101", "ual0101")):
            mesh = lockstep.ROOT / "rigs/units" / name / (name + "_lod0.scm")
            self.assertEqual(mesh.read_bytes(), duelrig.encode(duelrig.scout(i)))
        for i, name in enumerate(("uel0105", "ual0105")):
            folder = lockstep.ROOT / "rigs/units" / name
            mesh = folder / (name + "_lod0.scm")
            self.assertEqual(mesh.read_bytes(), duelrig.encode(duelrig.fitter(i)))
            if i:
                self.assertEqual((folder / "ual0105_aopen01.sca").read_bytes(), duelrig.unfold())

    def test_final_exchange_requires_matching_overlap(self):
        trace = [f"{n:032x}" for n in range(60)]
        closing = dict(terminal_checksums=trace[-16:])
        wire = [dict(enumerate(trace[:58])), dict(enumerate(trace[:59]))]
        self.assertEqual(lockstep.histories(wire, 59, closing), [trace, trace])
        with self.assertRaises(ValueError):
            lockstep.histories(wire, 59)
        with self.assertRaises(ValueError):
            lockstep.histories([dict(enumerate(trace[:44]))], 59, closing)
        wire[0][57] = "0" * 32
        with self.assertRaisesRegex(ValueError, "terminal checksum mismatch"):
            lockstep.histories(wire, 59, closing)
        del wire[0][54]
        with self.assertRaisesRegex(ValueError, "non-contiguous"):
            lockstep.histories(wire, 59, closing)

    def test_scoring_is_not_a_timeout(self):
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder)
            (p / "sim.log").write_text("info: BASIN victory 0 at 3\n")
            (p / "digests").write_text("".join(f"{t} {t:032x}\n" for t in range(5)))
            (p / "stdout").write_text("game-over=False\nVERDICT ended=False\n")
            with self.assertRaises(ValueError):
                lockstep.finish(p, 100)
            (p / "stdout").write_text("game-over=True\nVERDICT ended=True\n")
            with self.assertRaises(ValueError):
                lockstep.finish(p, 3)
            result = lockstep.finish(p, 100)
            self.assertEqual((result["winner"], result["last"]), (0, 4))
