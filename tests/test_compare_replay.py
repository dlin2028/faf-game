import unittest

from tools.compare_replay import compare_trace


class ReplayComparisonTests(unittest.TestCase):
    def test_each_catalog_has_its_own_pin(self):
        recorded = ['r', 'same']
        played = ['i', 'same']
        compare_trace(recorded, played, 'r', 'i')
        for ref, current in [('i', 'i'), ('r', 'r'), ('i', 'r')]:
            with self.subTest(reference=ref, independent=current):
                with self.assertRaisesRegex(ValueError, 'catalog'):
                    compare_trace(recorded, played, ref, current)

    def test_one_transient_difference_fails(self):
        with self.assertRaisesRegex(ValueError, 'tick 2:'):
            compare_trace(['r', 'a', 'b', 'c'], ['i', 'a', 'x', 'c'], 'r', 'i')

    def test_incomplete_or_extra_ticks_fail(self):
        for played in [['i', 'a'], ['i', 'a', 'b', 'b']]:
            with self.subTest(played=played):
                with self.assertRaisesRegex(ValueError, 'expected 3 ticks'):
                    compare_trace(['r', 'a', 'b'], played, 'r', 'i')
