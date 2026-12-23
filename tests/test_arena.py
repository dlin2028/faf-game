"""Malformed exhibitions must fail even if the peers repeat the same mistake."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import arena


def fixture():
    lines = ["width=4096 height=4096"]
    for i in range(1, 17):
        team = (i - 1) % 2 + 1
        kind = "nomads" if i % 4 in (2, 3) else "kiln"
        ids = ",".join(arena.SQUADS[kind])
        lines.extend(
            [
                f"FRONT roster={kind} army={i} deployed={ids}",
                f"FRONT army={i} team={team} x={team * 1000} z={i * 128} ai=true",
                f"FRONT built army={i} raiders=18 defenses=2",
            ]
        )
    for tick in range(100, 7201, 100):
        amount = 231 if tick == 200 else 224
        winner = 1 if tick == 7200 else "nil"
        lines.append(
            f"FRONT tick={tick} leaders=8,8 hp=100,90 units={amount} winner={winner}"
        )
    return "\n".join(lines + ["game over tick=7200"])


class ArenaChecks(unittest.TestCase):
    def test_deployment_and_result(self):
        samples, result = arena.evaluate(fixture(), True)
        self.assertEqual(len(samples), 72)
        self.assertEqual(result["winner"], 1)
        self.assertEqual(len(result["armies"]), 16)
        with self.assertRaises(ValueError):
            arena.evaluate(fixture(), False)

    def test_incomplete_evidence(self):
        for old, new in [
            ("team=1", "team=2"),
            ("x=1000", "x=4097"),
            ("ai=true", "ai=false"),
            ("roster=nomads", "roster=kiln"),
            ("xnl0105", "uel0105"),
            ("raiders=18", "raiders=0"),
            ("defenses=2", "defenses=1"),
            ("tick=300", "tick=200"),
            ("winner=nil", "winner=1"),
            ("winner=1", "winner=2"),
            ("units=231", "units=224"),
            ("leaders=8,8", "leaders=8,7"),
            ("game over tick=7200", "game over tick=7199"),
        ]:
            with self.subTest(change=old), self.assertRaises(ValueError):
                arena.evaluate(fixture().replace(old, new, 1), True)
