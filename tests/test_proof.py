"""Exercise verify through two synthetic recordings and a fake replay executable."""

import json
import tempfile
import unittest
from pathlib import Path

from tools.proof import verify


ENGINE = """#!/usr/bin/env python3
import json
import sys
from pathlib import Path

def arg(name):
    return Path(sys.argv[sys.argv.index(name) + 1])

recording = arg("--replay")
data = json.loads(recording.read_text())
side = recording.parent.name
assert arg("/init").read_text() == side
assert str(arg("--focus")) == ("0" if side == "west" else "1")
assert str(arg("--checksum-period")) == "1"
arg("/prefs").open("x").close()
if "sim.log" in data:
    arg("/log").write_text(data["sim.log"])
arg("--digests").write_text(data["digests.txt"])
print(data["stdout.txt"])
sys.exit(data.get("exit", 0))
"""


def trace(scores, winner):
    tick = len(scores) * 10
    w, e = scores[-1]
    log = "".join(f"info: YARD score {i*10} {a} {b}\n" for i, (a,b) in enumerate(scores, 1))
    return {
        "sim.log": log + f"info: YARD end {tick} {w} {e} {winner}\n",
        "digests.txt": "".join(f"{i} {i+1:032x}\n" for i in range(tick+2)),
        "stdout.txt": (
            f"[test] GAME-ENDED beat {tick}\n"
            f"[test] beats={tick+2} last-beat={tick+1} game-over=True desync-reports=0 "
            f"digests={tick+2} load=0.1s play=1.0s\n"
            "[test] VERDICT ended=True recorded-checksum check skipped "
            "(checksum period 1, recorded at 50) crash=False\n"
        ),
    }


class ProofTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(dir=Path(__file__).resolve().parent)
        self.addCleanup(tmp.cleanup)
        self.run_dir = Path(tmp.name)
        self.engine = self.run_dir / "headless"
        self.engine.write_text(ENGINE)
        self.engine.chmod(0o700)
        self.inits = []
        (self.run_dir / "run.json").write_text('{"exits":[0,0]}')
        self.west = self.run_dir / "west"
        self.east = self.run_dir / "east"
        self.sample = trace([(0, 0)] * 8 + [(3*i, 0) for i in range(1, 21)], 1)
        for seat, folder in enumerate((self.west, self.east)):
            folder.mkdir()
            init = folder / "boot.lua"
            init.write_text(folder.name)
            self.inits.append(init)
            for filename, content in self.sample.items():
                (folder / filename).write_text(content)
            (folder / "match.scfareplay").write_text(json.dumps(self.sample))
            (folder / "links.csv").write_text(
                f"peer,state,sent,received\n{102-seat},connected,50,54\n"
            )
            (folder / "orders.csv").write_text("seq,issue_beat,shown_beat\n0,2,2\n")
            self.observe(seat, folder, 280, True)

    def observe(self, seat, folder, tick, active):
        count = int(active)
        with (folder / "stdout.txt").open("a") as out:
            out.write(f"LIVE: player {101+seat} (p), army {seat}, source {seat}, 1 peer(s), 0 scheduled order moments\n")
            out.write(f"LIVE: {count} orders given, {count} shown, 0 due with no unit; last beat shown {tick+1}\n")
        own = [[(seat << 20) + i, "sy_runner"] for i in range(3)]
        move = dict(b=2, cmd=(seat << 24) + 1, op="issue", type="Move", units=[own[0][0]])
        with (folder / "view.jsonl").open("w") as out:
            print(json.dumps(dict(format="scfa-bot-obs", army=seat, sources=[seat], every=1)), file=out)
            for beat in range(tick+2):
                cmds = [move] if active and beat == 2 else []
                print(json.dumps(dict(beat=beat, tick=min(beat, tick), own=own, cmds=cmds)), file=out)
            print('{"end":true,"cmds":[]}', file=out)

    def check(self, **kwargs):
        return verify(self.run_dir, self.engine, self.inits, **kwargs)

    def reject(self, reason):
        answer = self.check()
        self.assertFalse(answer["ok"], answer)
        self.assertNotIn("winner", answer)
        self.assertIn(reason, answer["error"])

    def test_both_replays_required(self):
        result = self.check()
        self.assertTrue(result["ok"], result)
        self.assertEqual([result["tick"], result["score"], result["winner"]], [280, [60, 0], 1])
        self.assertEqual(result["digests"], 282)
        west = dict(self.sample, exit=2)
        east = dict(self.sample)
        del east["sim.log"]
        (self.west / "match.scfareplay").write_text(json.dumps(west))
        (self.east / "match.scfareplay").write_text(json.dumps(east))
        failed = self.check()
        self.assertFalse(failed["ok"])
        self.assertIn("west replay", failed["error"])
        self.assertIn("east replay", failed["error"])
        self.assertIn("sim.log", failed["error"])

    def test_inactive_players_can_draw_at_limit(self):
        draw = trace([(0, 0)] * 150, 0)
        for seat, folder in enumerate((self.west, self.east)):
            for filename, content in draw.items():
                (folder / filename).write_text(content)
            (folder / "match.scfareplay").write_text(json.dumps(draw))
            (folder / "orders.csv").write_text("seq,issue_beat,shown_beat\n")
            self.observe(seat, folder, 1500, False)
        self.reject("no confirmed move")
        result = self.check(active=False)
        self.assertTrue(result["ok"], result)
        self.assertEqual((result["winner"], result["tick"]), (0, 1500))

    def test_changed_input_only_in_east_recording(self):
        changed = dict(self.sample)
        changed["digests.txt"] = changed["digests.txt"].replace("0 " + "0"*31 + "1\n", "0 " + "a"*32 + "\n", 1)
        (self.east / "match.scfareplay").write_text(json.dumps(changed))
        self.reject("east replay (digest mismatch at beat 0")

    def test_solo_only_requires_east(self):
        (self.run_dir / "run.json").write_text('{"mode":"solo","exits":[0,0]}')
        for seat, folder in enumerate((self.west, self.east)):
            (folder / "stdout.txt").write_text(self.sample["stdout.txt"])
            (folder / "orders.csv").write_text("seq,issue_beat,shown_beat\n")
            self.observe(seat, folder, 280, False)
            result = self.check(active=False)
            self.assertEqual(result["ok"], seat == 0, result)
        self.assertIn("east live", result["error"])

    def test_unordered_missing_and_truncated_digests(self):
        rows = self.sample["digests.txt"].splitlines(keepends=True)
        for bad in (rows[1:], rows[:5]+rows[6:], rows[:5]+rows[4:], rows[:-1], [rows[1], rows[0]]+rows[2:]):
            with self.subTest(first=bad[0], size=len(bad)):
                (self.west / "digests.txt").write_text("".join(bad))
                self.reject("digest")

    def test_peer_differs_despite_locally_matching_replay(self):
        bad = dict(self.sample)
        bad["digests.txt"] = bad["digests.txt"].replace("281 " + f"{282:032x}", "281 " + "b"*32)
        (self.east / "digests.txt").write_text(bad["digests.txt"])
        (self.east / "match.scfareplay").write_text(json.dumps(bad))
        self.reject("live peers (digest mismatch at beat 281")

    def test_native_failure_evidence(self):
        for old, new in (
            ("desync-reports=0", "desync-reports=1"),
            ("GAME-ENDED", "OTHER"),
            ("game-over=True", "game-over=False"),
            ("crash=False", "crash=False timeout=True"),
            ("ended=True", "ended=False"),
            ("[test] GAME", "[test] DESYNC-LINE bad\n[test] GAME"),
        ):
            with self.subTest(new=new):
                (self.west / "stdout.txt").write_text(self.sample["stdout.txt"].replace(old, new))
                self.reject("west live")

    def test_warnings_override_clean_native_summary(self):
        for warning, reason in (
            ("warning: Beat 0 checksum does not match: x vs y", "native checksum mismatch"),
            ("warning: Fault in file /lua/simInit.lua on line 23", "engine or Lua error"),
        ):
            for stream in ("stdout.txt", "sim.log"):
                with self.subTest(stream=stream, warning=warning):
                    path = self.west / stream
                    original = path.read_text()
                    path.write_text(original + warning + "\n")
                    replay = dict(self.sample)
                    replay[stream] += warning + "\n"
                    (self.east / "match.scfareplay").write_text(json.dumps(replay))
                    answer = self.check()
                    path.write_text(original)
                    self.assertFalse(answer["ok"])
                    self.assertNotIn("winner", answer)
                    self.assertIn(f"west live ({reason}", answer["error"])
                    self.assertIn(f"east replay ({reason}", answer["error"])

    def test_bad_scoring_and_mismatched_history(self):
        for old, new, reason in (
            ("score 10 0 0", "score 20 0 0", "invalid score"),
            ("score 10 0 0", "score 10 0 4", "invalid score"),
            ("score 90 3 0", "score 90 2 0", "invalid score"),
            ("end 280 60 0 1", "end 280 60 0 2", "invalid end"),
            ("end 280 60 0 1", "end 280 60 0 1\nYARD end 280 60 0 1", "extra event"),
            ("score 80 0 0", "score 80 1 0", "gameplay scores"),
        ):
            with self.subTest(new=new):
                (self.east / "sim.log").write_text(self.sample["sim.log"].replace(old, new))
                self.reject(reason)
        (self.east / "sim.log").write_text(trace([(0, 0)]*28, 0)["sim.log"])
        self.reject("invalid end")

    def test_traffic_exits_and_each_command_source(self):
        for file, old, new, reason in (
            ("links.csv", "50,54", "50,0", "two-way"),
            ("orders.csv", "0,2,2", "0,2,-1", "unshown order"),
            ("view.jsonl", "Move", "Stop", "invalid move"),
            ("view.jsonl", "[1]", "[0]", "observation army"),
            ("view.jsonl", "16777217", "1", "invalid move"),
            ("stdout.txt", "source 1", "source 0", "native player"),
            ("stdout.txt", "0 due", "1 due", "skipped"),
            ("sim.log", "info:", "warning: Lua runtime error", "Lua error"),
        ):
            path = self.east / file
            good = path.read_text()
            with self.subTest(file=file, new=new):
                path.write_text(good.replace(old, new))
                self.reject(reason)
            path.write_text(good)
        (self.run_dir / "run.json").write_text('{"exits":[1,0]}')
        self.reject("live process exits")

    def test_view_requires_exact_coverage_and_end(self):
        view = self.west / "view.jsonl"
        rows = view.read_text().splitlines(keepends=True)
        for bad in (rows[:7]+rows[8:], rows[:12]+rows[11:], rows[:-1], rows+rows[-1:], []):
            with self.subTest(length=len(bad)):
                view.write_text("".join(bad))
                self.reject("west live")
