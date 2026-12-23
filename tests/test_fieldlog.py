import json
from pathlib import Path
import tempfile
import unittest

from tools import fieldlog


def report(moving=True):
    lines = [f"R {i} 10 20 50 1" for i in range(1, 17)]
    for tick in (5, 10, 20, 30, 35):
        lines.append(f"F {tick} 436")
        units = []
        for army in range(1, 17):
            side = 2 if army % 2 else 3
            alive = int(tick < 35 or side == 2)
            totals = "20 40 1 1 1" if tick >= 20 else "0 0 0 0 0"
            lines.append(f"A {army} {side} {alive} 1 1 20 30 5 7 {totals}")
            if alive:
                seen = int(army == 2)
                units.append(f"{army-1} {army} 1 90 90 80 100 {seen} 3 1 4 90")
                if tick >= 10:
                    units.append(f"{100+army} {army} 8 {tick if moving else 3} 3 80 90 0 -1 0 0 0")
        for start in range(0, len(units), 8):
            lines.append("U " + " ".join(units[start:start+8]))
        events = 0
        if tick == 5:
            pair = "5 0 1 4 9 8 6 5 20 1 2 5 3 0 4 5 4 3 2 20 1 3"
            lines += ["S " + pair, "I " + pair]
            events = 2
        lines.append(f"Z {tick} {len(units)} {events} {events}")
    lines.append("END 35 2")
    return "".join(f"info: HP {line}\n" for line in lines)


class FeedTest(unittest.TestCase):
    def test_only_complete_frames_and_no_hidden_enemies(self):
        feed = fieldlog.Feed(1, "solo", 436, 100)
        self.assertEqual(feed.state["phase"], "loading")
        lines = report().encode().splitlines()
        self.assertIsNone(feed.update(lines[:37]))
        frame = feed.update(lines[37:38])
        self.assertEqual(frame["tick"], 5)
        self.assertEqual(frame["units"][0][0], 0)
        self.assertEqual(frame["units"][0][8], -1)
        self.assertEqual(frame["units"][1][8:], [-1]*4)
        self.assertNotIn(3, {u[0] for u in frame["units"]})
        self.assertEqual(frame["armies"][1], [2, 3, 1] + [-1]*11)
        self.assertEqual(len(frame["shots"]), 1)
        self.assertEqual(len(frame["impacts"]), 1)
        self.assertIsNone(feed.update([]))
        latest = feed.update(lines[38:])
        self.assertEqual((latest["tick"], latest["phase"], latest["winner"]), (35, "verifying", None))
        self.assertEqual(latest["shots"], [])

    def test_spectator_batches_and_event_history(self):
        feed = fieldlog.Feed(2, "bots", 436, 4)
        first, rest = report().split("info: HP F 30 ")
        state = feed.update(first.encode().splitlines())
        self.assertEqual(len(state["units"]), 32)
        self.assertEqual(len(state["shots"]), 2)
        self.assertEqual(state["tick"], 20)
        self.assertEqual(state["armies"][1][5], 20)
        self.assertEqual(feed.update(("info: HP F 30 " + rest).encode().splitlines())["impacts"], [])

    def test_reject_partial_and_out_of_order_frames(self):
        for before, after in (("Z 5 16", "Z 5 15"), ("A 2 ", "A 3 "), ("R 7 ", "R 9 "),
                              ("F 20 ", "F 10 "), ("F 30 ", "F 29 "), ("F 10 ", "F 20 "),
                              ("S 5", "I 5\ninfo: HP S 5"), ("F 5 436", "F 5 32"),
                              ("END 35 2", "END 35 2\ninfo: HP END 35 2")):
            with self.subTest(before=before), self.assertRaises(ValueError):
                fieldlog.Feed(1, "duel", 436, 5).update(
                    report().replace(before, after, 1).encode().splitlines())


class VerificationTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.base = Path(work.name)
        self.roots = Path("/Private"), Path("/Independent"), Path("/Map/highplain")
        for seat in (1, 2):
            folder = self.base / str(seat)
            replay = folder / "replay"
            replay.mkdir(parents=True)
            profile = (["/Private/bin/SupComDataPath.lua",
                        "/Private/bin/../gamedata/mohodata.scd/lua/SimInit.lua",
                        "/Private/gamedata/schook.scd/schook/lua/SimInit.lua"] if seat == 1 else
                       ["/Independent/bin/start.lua", "/Independent/bin/../lua/SimInit.lua"])
            for directory in (folder, replay):
                paths = "".join(f"map {p}\n" for p in profile + ["/Map/highplain/highplain_script.lua"])
                (directory / "files.tsv").write_text(paths + "open /Map/highplain/highplain.scmap\n")
                (directory / "sim.log").write_text("warning: PROPS NUM\nwarning: Error opening missing Installed.Prefs\n" + report())
                (directory / "digests.txt").write_text("".join(f"{i} {i+1:032x}\n" for i in range(37)))
                (directory / "stdout.txt").write_text(
                    "[headless] content: 123 blueprints, 456 meshes, hash 1234567890ab\n"
                    f"[headless] loaded in 0.1s: 16 armies, focus {seat-1}\n"
                    f"LIVE: player {100+seat} (Seat), army {seat-1}, source {seat-1}, 1 peer(s),\n"
                    "LIVE: 1 orders given, 1 shown, 0 due with no unit; last beat shown 36\n"
                    "[headless] GAME-ENDED beat 35\n"
                    "[headless] beats=37 last-beat=36 game-over=True desync-reports=0 digests=37 load=0.2s\n"
                    "[headless] VERDICT ended=True mismatches=0 crash=False\n")
            (folder / "orders.csv").write_text("seq,issue_beat,shown_beat\n0,5,10\n")
            (folder / "links.csv").write_text(f"peer,state,sent,received\n{103-seat},connected,80,70\n")
            (folder / "match.scfareplay").write_bytes(b"recording")
        self.east = self.base / "2"

    def verify(self, seat):
        folder = self.base / str(seat)
        install, independent, extra_map = self.roots
        return fieldlog.verify_peer(folder, folder / "replay", seat, 436, "bots",
                                    install if seat == 1 else None, independent, extra_map)

    def test_finished_match_and_cross_machine_differences(self):
        west = self.verify(1)
        east = self.verify(2)
        result = fieldlog.compare(west, json.loads(json.dumps(east)))
        self.assertEqual((result["winner"], result["tick"], result["frames"], result["digests"]), (2, 35, 5, 37))
        self.assertEqual(result["teams"]["2"]["commanders"], 8)
        self.assertEqual(result["teams"]["3"]["commanders"], 0)
        for key in ("digest_hash", "scenario_hash", "catalog", "seed", "mode"):
            with self.subTest(key=key), self.assertRaises(ValueError):
                fieldlog.compare(west, dict(east, **{key: "changed"}))

    def test_failures_are_not_wins(self):
        tests = [
            ("replay/digests.txt", "0 " + f"{1:032x}", "0 " + f"{2:032x}"),
            ("digests.txt", "0 ", "1 "),
            ("stdout.txt", "desync-reports=0", "desync-reports=1"),
            ("replay/stdout.txt", "ended=True", "ended=False"),
            ("replay/sim.log", "90 90", "91 90"),
            ("sim.log", "END 35 2", "END 35 3"),
            ("sim.log", "info: HP END 35 2", ""),
            ("sim.log", "PROPS NUM", "Fault in file test.lua"),
            ("sim.log", "PROPS NUM", "Error running script"),
            ("sim.log", "PROPS NUM", "Beat 0 checksum does not match:"),
            ("replay/files.tsv", "open ", "stat "),
            ("files.tsv", "map ", "read /external/units.scd\nmap "),
            ("files.tsv", "map ", "read /Private/thing.lua\nmap "),
            ("orders.csv", "0,5,10", "0,10,5"),
            ("links.csv", "80,70", "80,0"),
            ("match.scfareplay", "recording", ""),
        ]
        for name, before, after in tests:
            with self.subTest(name=name, before=before):
                path = self.east / name
                text = path.read_text()
                self.assertIn(before, text)
                path.write_text(text.replace(before, after, 1))
                with self.assertRaises(ValueError):
                    self.verify(2)
                path.write_text(text)

    def test_reject_equal_but_idle_logs(self):
        for missing, rows in (("production", report().replace("20 40 1 1 1", "0 0 0 0 0")),
                              ("flight", report(moving=False))):
            with self.subTest(missing=missing):
                for folder in (self.east, self.east / "replay"):
                    (folder / "sim.log").write_text(rows)
                with self.assertRaises(ValueError):
                    self.verify(2)

    def test_unshown_submissions_and_callbacks_fail(self):
        (self.east / "sent.json").write_text('{"sent": 2}')
        with self.assertRaises(ValueError):
            self.verify(2)
        (self.east / "sent.json").write_text('{"sent": 1}')
        for directory in (self.east, self.east / "replay"):
            order = "info: HP O 9 2 7 0 0 -1 0 0\n"
            (directory / "sim.log").write_text(report().replace(
                "info: HP F 10", 2 * order + "info: HP F 10"))
        with self.assertRaises(ValueError):
            self.verify(2)
