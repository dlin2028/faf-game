import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from tools.lockstep import ROOT, check_verdict, digests, match, recording
from tools.rig import bastion, fitter, hangar, lance, pump, scout, sentry, skeleton, yard
from tools.terrain import basin, delta, terrain


class LockstepTests(unittest.TestCase):
    def test_live_ai_seat_has_no_command_socket(self):
        from tools.lockstep import start_peer
        for index, mode in ((0, 'watch'), (1, 'watch'), (1, 'opponent')):
            with tempfile.TemporaryDirectory() as directory, patch('tools.lockstep.subprocess.Popen') as launch:
                start_peer(Path(directory), ROOT / '.runs/basin-peer', ROOT / 'bin/SupComDataPath.lua',
                           index, 'ii', 127, 3406, 7, None if mode == 'watch' else object(), None,
                           scenario='marchfront', bots=14, personality='rush', **{mode: 'rush'})
                options = launch.call_args.kwargs
                self.assertEqual(options['env']['BASIN_INPUT_FD'], '-1')
                self.assertNotIn('pass_fds', options)
                self.assertEqual((options['cwd'] / 'schedule').read_bytes(), b'')

    def test_native_ai_has_two_network_sources(self):
        game = match('quarry', 91, bots=14, personality='rush', watch='adaptive')
        self.assertEqual(game.count('Human=true'), 2)
        self.assertEqual(game.count("AIPersonality='rush'"), 14)
        self.assertIn("BasinWatch='adaptive'", game)
        self.assertNotIn('BasinWatch', match('quarry', 91, bots=14))
        self.assertNotIn('BasinWatch', match('quarry', 91, bots=14, ai_lead='adaptive'))

    def test_delta_duel_keeps_the_original_ai_layout_separate(self):
        duel = match('delta', 127)
        self.assertIn('DeltaDuel=true', duel)
        self.assertEqual(duel.count('Human=true'), 2)
        self.assertNotIn('Human=false', duel)
        opening = match('delta', 91, bots=14)
        self.assertNotIn('DeltaDuel', opening)
        self.assertEqual(opening.count('Human=false'), 14)

    def test_front_opening_controllers(self):
        game = match('marchfront', 127, bots=14, personality='rush', watch='rush')
        self.assertIn("BasinWatch='rush'", game)
        self.assertEqual(game.count('Human=true'), 2)
        self.assertEqual(game.count("AIPersonality='rush'"), 14)

    def test_invalid_exhibition_settings(self):
        for options in (dict(scenario='delta', bots=14), dict(scenario='quarry', bots=2),
                        dict(scenario='firstblood', bots=14, ai_lead='easy')):
            with self.assertRaises(ValueError):
                match(seed=91, watch='rush', **options)

    def test_one_native_opponent(self):
        game = match('quarry', 91, bots=14, opponent='easy')
        self.assertIn("BasinOpponent='easy'", game)
        self.assertNotIn('BasinWatch', game)
        self.assertIn("BasinOpponent='rush'", match('march', 127, opponent='rush'))
        self.assertIn("BasinOpponent='rush'", match('march', 127, bots=2, opponent='rush'))
        self.assertIn("BasinOpponent='rush'", match('marchfront', 127, bots=14, opponent='rush'))
        with self.assertRaises(ValueError):
            match('front', 127, bots=14, opponent='rush')
        for options in (dict(bots=14, watch='rush'), dict(bots=14, ai_lead='easy'), dict(bots=2)):
            with self.assertRaises(ValueError):
                match('quarry', 91, opponent='easy', **options)

    def test_terrain_is_reproducible(self):
        self.assertEqual((ROOT / 'maps/basin/basin.scmap').read_bytes(), terrain(128, basin))
        self.assertEqual((ROOT / 'maps/delta/delta.scmap').read_bytes(), terrain(256, delta))

    def test_engineer_and_hangar_joints(self):
        self.assertEqual((ROOT / 'lua/hangar.scm').read_bytes(), hangar())
        for faction in (1, 2):
            self.assertEqual((ROOT / f'lua/fitter{faction}.scm').read_bytes(), fitter(faction))

    def test_rig_is_reproducible(self):
        self.assertEqual((ROOT / 'lua/pump.scm').read_bytes(), pump())
        self.assertEqual((ROOT / 'lua/bastion.scm').read_bytes(), bastion())
        self.assertEqual((ROOT / 'lua/sentry.scm').read_bytes(), sentry())
        self.assertEqual((ROOT / 'lua/marshal.scm').read_bytes(), skeleton())
        for faction in (1, 2):
            self.assertEqual((ROOT / f'lua/kite{faction}.scm').read_bytes(), scout(faction))
            self.assertEqual((ROOT / f'lua/lance{faction}.scm').read_bytes(), lance(faction))
            self.assertEqual((ROOT / f'lua/yard{faction}.scm').read_bytes(), yard(faction))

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

    def test_timed_extension_keeps_the_wire_requirement(self):
        from tools.lockstep import check_extra, histories
        first = {i: str(i) for i in range(10)}
        second = {i: str(i) for i in range(9)}
        trace = [str(i) for i in range(11)]
        sums = [first, second]
        self.assertEqual(histories(sums, 8), [trace[:9], trace[:9]])
        check_extra(sums, trace, 8)
        first[9] = 'changed'
        with self.assertRaisesRegex(ValueError, 'divergent extra beat 9'):
            check_extra(sums, trace, 8)
        first[9] = '9'
        second.pop(8)
        with self.assertRaisesRegex(ValueError, 'missing requested'):
            check_extra(sums, trace, 8)
        with self.assertRaisesRegex(ValueError, 'incomplete'):
            histories(sums, 8)
