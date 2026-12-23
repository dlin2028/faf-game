from contextlib import redirect_stdout
import io
import json
import tempfile
import unittest
from pathlib import Path

from tools.bot_game import compare_games, verify_results
from tools.lockstep import check_sim, match
from tools.reference_ai import compare


class ReferenceAITests(unittest.TestCase):
    def test_server_slots(self):
        config = match("delta", 91, bots=14, ai_lead="adaptive", personality="rush")
        self.assertEqual(config.count("Human=false"), 16)
        self.assertEqual(config.count("AIPersonality='adaptive'"), 1)
        self.assertEqual(config.count("AIPersonality='rush'"), 15)
        for team in (2, 3):
            self.assertEqual(config.count(f"Team={team},"), 8)
        for color in range(1, 9):
            self.assertEqual(config.count(f"ArmyColor={color},"), 2)
        self.assertNotIn("OwnerID", config)
        self.assertEqual(match("scmp_001", 91, bots=2).count("OwnerID"), 2)

    def test_replay_must_match_entire_prefix(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "digests"
            expected = ["0" * 32, "1" * 32]
            lines = [f"{i} {v}\n" for i, v in enumerate(expected)]
            path.write_text("".join(lines))
            compare(expected, path)
            for case in (lines[:1], lines[::-1], [lines[0], f"1 {'2' * 32}\n"]):
                path.write_text("".join(case))
                with self.assertRaises(ValueError):
                    compare(expected, path)

    def test_partial_cannot_qualify_as_full(self):
        players = [
            {"army": 1, "team": 2, "human": False, "result": "defeat"},
            {"army": 2, "team": 3, "human": False, "result": "victory"},
        ]
        report = {
            "players": players,
            "error": "",
            "ended": True,
            "stoppedBy": "",
            "beats": 681,
            "lastBeat": 680,
        }
        events = [(1, "defeat", 619), (2, "victory", 680)]
        verify_results(report, 2, events, None)
        for change in (
            {"beats": 682},
            {"ended": False},
            {"stoppedBy": "--stop-beat"},
            {"error": "timeout"},
        ):
            with self.assertRaises(ValueError):
                verify_results({**report, **change}, 2, events, None)
        for wrong in (events[:1], events[:1] * 2, [(1, "victory", 619), events[-1]]):
            with self.assertRaises(ValueError):
                verify_results(report, 2, wrong, None)

    def test_compare_offline_games(self):
        rules = {"r": "a" * 32, "i": "b" * 32}
        with tempfile.TemporaryDirectory() as temp, redirect_stdout(io.StringIO()):
            ref, own = Path(temp) / "installed", Path(temp) / "independent"

            def fixture(run, role, ticks="12", end=2, scenario="same"):
                run.mkdir(exist_ok=True)
                (run / "game.lua").write_text(scenario)
                (run / "verified.json").write_text(json.dumps({
                    "reference": role == "r", "ended": True,
                    "tick_count": len(ticks) + 1, "results": [[1, "victory", end]],
                }))
                rows = [rules[role]] + [token * 32 for token in ticks]
                (run / "digests").write_text("".join(f"{n} {v}\n" for n, v in enumerate(rows)))

            fixture(ref, "r")
            fixture(own, "i")
            compare_games(ref, own, rules)
            with self.assertRaisesRegex(ValueError, "native rules"):
                compare_games(ref, own, {**rules, "i": rules["r"]})
            for ticks, first in [("32", 1), ("1", 2), ("123", 3)]:
                fixture(own, "i", ticks=ticks)
                with self.assertRaisesRegex(ValueError, f"divergence at tick {first}"):
                    compare_games(ref, own, rules)
                data = json.loads((own / "comparison.json").read_text())
                self.assertEqual(data["first_gameplay_divergence"], first)
            fixture(own, "i", end=1)
            with self.assertRaisesRegex(ValueError, "outcome"):
                compare_games(ref, own, rules)
            fixture(own, "i", scenario="other")
            with self.assertRaisesRegex(ValueError, "scenarios"):
                compare_games(ref, own, rules)

    def test_broken_ai_script(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "sim.log"
            path.write_text("warning: Error calling ExecutePlan")
            with self.assertRaises(ValueError):
                check_sim(path)
