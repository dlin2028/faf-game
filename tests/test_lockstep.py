import tempfile
import unittest
from pathlib import Path

from tools.lockstep import ROOT, check_verdict, digests, recording
from tools.rig import skeleton
from tools.terrain import basin, terrain


class LockstepTests(unittest.TestCase):
    def test_terrain_is_reproducible(self):
        self.assertEqual((ROOT / 'maps/basin/basin.scmap').read_bytes(), terrain(128, basin))

    def test_rig_is_reproducible(self):
        self.assertEqual((ROOT / 'lua/marshal.scm').read_bytes(), skeleton())

    def test_truncation(self):
        with self.assertRaises(ValueError):
            recording(b'broken\x00')

    def test_no_missing_or_repeated_ticks(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'digests'
            for beats in ([0], [0, 0], [0, 2], [1, 0], [0, 1, 2]):
                path.write_text(''.join(f'{beat} {"a"*32}\n' for beat in beats))
                with self.assertRaises(ValueError):
                    digests(path, 1)

    def test_rules_are_not_exempt(self):
        split = dict(first_divergence=0, differences=1, desync_reports=[1, 1])
        for negative in (False, True):
            with self.assertRaises(ValueError):
                check_verdict(split, negative)

    def test_negative_needs_both_peers(self):
        split = dict(first_divergence=1, differences=1, desync_reports=[1, 0])
        with self.assertRaises(ValueError):
            check_verdict(split, True)
        split['desync_reports'][1] = 1
        check_verdict(split, True)
