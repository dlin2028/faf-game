"""Exercise the evidence checks independently of a display or network."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import lobby


def sample():
    entries = [
        "front end started",
        "lua: ROOM launched seat=2 version=2",
        "lua: ROSTER 2 ready=false",
        "lua: TEST seated 2",
        "lua: FRONT army=1 team=1 ai=false",
        "lua: FRONT army=2 team=2 ai=false",
        "lua: FRONT roster=kiln",
        "lua: FRONT roster=nomads",
        "lockstep: started local_peer=2 local_source=1",
        "lua: PRODUCTION xnl0201 x 3",
        "lua: PRODUCTION xnl0201 x 2",
    ]
    for n, kind in enumerate(("7", "1", "1", "2")):
        for source, unit in enumerate(("uel0201", "xnl0201")):
            content = [unit + " 2 -", "- 0 q1:1", "- 0 q1:-1", "- 1 -"][n]
            tick = 67 + n * 11
            entries.append(
                f"command applied tick={tick} line={tick} {source} {n} {source + 1} {kind} 0 - - - 1 {content} - - - - -"
            )
    entries += [
        "lockstep tick=201 delay=2 stats=Stats { turns_received: 201, commands_sent: 4, desyncs: 0, checksums_matched: 200 }",
        "lua: FRONT tick=210 leaders=0,1 winner=2",
        "game over tick=210",
        "lua: TEST RESULT 2 2",
        "lua: PRESSED Return to lobby",
        "front end started",
    ]
    return "\n".join(entries)


class LobbyAudit(unittest.TestCase):
    def test_reports_only_observed_checksums(self):
        result = lobby.inspect_log(sample(), 2, True)
        self.assertEqual(
            (result["matched"], result["end"], result["winner"]), (200, 210, 2)
        )

    def test_rejects_missing_or_inconsistent_evidence(self):
        for old, new in [
            ("desyncs: 0", "desyncs: 1"),
            ("checksums_matched: 200", "checksums_matched: 0"),
            ("checksums_matched: 200", "checksums_matched: 500"),
            ("commands_sent: 4", "commands_sent: 2"),
            ("q1:-1", "q2:-1"),
            ("q1:1", "q1:2"),
            ("TEST RESULT 2 2", "TEST RESULT 2 1"),
            ("game over tick=210", "game over tick=211"),
            ("PRODUCTION xnl0201 x 2", "PRODUCTION xnl0201 x 4"),
            ("local_source=1", "local_source=0"),
            ("ready=false", "ready=true"),
            ("ai=false", "ai=true"),
            ("PRESSED Return to lobby", "quit"),
            ("ROSTER", "WARN lua: ROSTER"),
        ]:
            with self.subTest(change=old), self.assertRaises(ValueError):
                lobby.inspect_log(sample().replace(old, new), 2, True)

    def test_rejects_unexpected_seat_or_variant(self):
        with self.assertRaises(ValueError):
            lobby.inspect_log(sample(), 1, True)
        with self.assertRaises(ValueError):
            lobby.inspect_log(sample(), 2, False)
