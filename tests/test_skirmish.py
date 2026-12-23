import contextlib
import io
import json
from pathlib import Path
import socket
import struct
import tempfile
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from tools import skirmish as game


INSTALLS = ["--west-install", "local-west", "--east-install", "local-east"]


class SkirmishTests(unittest.TestCase):
    def test_installs_are_explicit_and_teams_exclusive(self):
        for flags in ([], INSTALLS[:2], INSTALLS[2:], INSTALLS + ["--allies", "--coop"],
                      INSTALLS + ["--east-populate", "x", "--east-init", "y"]):
            with self.subTest(flags=flags), contextlib.redirect_stderr(io.StringIO()):
                with self.assertRaises(SystemExit):
                    game.arguments(flags)

    def test_match_contracts(self):
        for flags, teams in (([], (2, 3)), (["--coop"], (2, 2, 3)), (["--allies"], (2, 3, 2, 3))):
            config = game.match_config(game.arguments(INSTALLS + flags).fixture)
            for option in ('MatchSeed = 436', 'UnitCap = "500"', 'Victory = "demoralization"',
                           'TeamSpawn = "fixed"', '/maps/SCMP_001/SCMP_001_scenario.lua'):
                self.assertIn(option, config)
            for seat, team in enumerate(teams):
                spot = seat + 1
                self.assertIn(f"StartSpot = {spot}, Team = {team}, Faction = {seat%2+1}, "
                              f"PlayerColor = {spot}, ArmyColor = {spot}", config)
            for uid in (101, 102):
                self.assertIn(f'OwnerID = "{uid}", Human = true', config)
            self.assertEqual(config.count('Human = false, Civilian = false, AIPersonality = "adaptive"'),
                             len(teams) - 2)
            if flags:
                for rule in ('Share = "FullShare"', 'FogOfWar = "explored"', 'TeamLock = "locked"',
                             'PrebuiltUnits = "Off"', 'NoRushOption = "Off"'):
                    self.assertIn(rule, config)

    def test_profiles_stage_only_requested_files(self):
        with tempfile.TemporaryDirectory(dir=Path(__file__).parent) as tmp:
            root = Path(tmp).resolve()
            source = root / "startup.lua"
            source.write_text("function OnPopulate() end")
            for side in ("west", "east"):
                install = root / ("local " + side)
                folder = root / side
                init = game.profile(folder, install, source if side == "east" else None)
                self.assertFalse(install.exists())
                self.assertIn(str(install / "gamedata/*.scd"), init.read_text())
                overlay = folder / "overlay"
                expected = {"lua/SessionInit.lua", "skirmish/lua/globalInit.lua"}
                if side == "east":
                    expected.add("maps/scmp_001/scmp_001_script.lua")
                self.assertEqual({str(p.relative_to(overlay)) for p in overlay.rglob("*") if p.is_file()},
                                 expected)
                self.assertNotIn("categories", (overlay / "skirmish/lua/globalInit.lua").read_text())

    def test_private_portal_orders_only_its_starting_commander(self):
        local, native = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
        native.settimeout(1)
        with local, native, game.play.Portal(1, local) as portal:
            portal.RequestHandlerClass = game.PilotHandler
            unit = 1 << 20
            frame = dict(tick=7, own=[[unit, "pilot", 24, 0, 32, 100, 100]], contacts=[],
                         cmds=["private"])
            portal.snapshot = game.snapshot(1, game.STANDARD, frame, unit)
            thread = threading.Thread(target=portal.serve_forever, args=(0.01,), daemon=True)
            thread.start()

            def order(data, origin="http://" + portal.host):
                headers = {"Origin": origin, "Content-Type": "application/json"}
                return urlopen(Request(portal.url + "move", json.dumps(data).encode(), headers), timeout=2)

            try:
                with urlopen(portal.url + "state", timeout=2) as stream:
                    state = json.load(stream)
                self.assertEqual(state["commander"]["id"], unit)
                self.assertNotIn("cmds", state)
                for bad in (dict(x=1, z=1024), dict(x=0, z=2), dict(x=True, z=1), dict(id=0, x=8, z=9)):
                    with self.assertRaises(HTTPError) as error:
                        order(bad)
                    self.assertEqual(error.exception.code, 400)
                with self.assertRaises(HTTPError) as error:
                    order(dict(x=1, z=2), "https://untrusted.invalid")
                self.assertEqual(error.exception.code, 403)
                for x, z in ((1023.5, 0.5), (511, 442)):
                    with order(dict(x=x, z=z)) as stream:
                        self.assertTrue(json.load(stream)["ok"])
                    self.assertEqual(struct.unpack("=Iff", native.recv(64)), (unit, x, z))
            finally:
                portal.shutdown()
                thread.join()


REPLAY = """#!/usr/bin/env python3
import json, sys
from pathlib import Path

def option(key):
    return sys.argv[sys.argv.index(key)+1]

assert "/notelemetry" in sys.argv
assert option("--checksum-period") == "1"
record = Path(option("--replay"))
assert Path(option("/init")).parent == record.parent
sample = json.loads(record.read_text())
assert int(option("--focus")) == sample["focus"]
for option_name in ("--disk-trace", "--digests", "/log"):
    Path(option(option_name)).write_text(sample[option_name])
if "--bot-obs" in sys.argv:
    Path(option("--bot-obs")).write_text(sample["ai"])
print(sample["stdout"])
"""


class ProofTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(dir=Path(__file__).parent)
        self.addCleanup(temp.cleanup)
        self.run_dir = Path(temp.name).resolve()
        engine = self.run_dir / "engine"
        engine.write_text(REPLAY)
        engine.chmod(0o700)
        self.args = game.arguments(INSTALLS + ["--engine", str(engine)])
        self.inits = []
        self.scripts = []
        for seat, name in enumerate(("west", "east")):
            folder = self.run_dir / name
            folder.mkdir()
            self.inits.append(folder / "init.lua")
            self.scripts.append(folder / game.SCRIPT)
            sample = {
                "focus": seat,
                "--disk-trace": f"map {self.scripts[seat]}\n",
                "/log": "info: startup\n",
                "--digests": "".join(f"{i} {i+1:032x}\n" for i in range(4)),
                "stdout": (
                    "[test] content: 5 blueprints, 7 meshes, hash abcdef\n"
                    f"[test] loaded in 1.0s: 2 armies, focus {seat}\n"
                    "[test] beats=4 last-beat=3 game-over=True desync-reports=0 digests=4 load=1s\n"
                    "[test] VERDICT ended=False recorded-checksum check skipped "
                    "(checksum period 1, recorded at 50) crash=False\n"
                ),
            }
            (folder / "match.scfareplay").write_text(json.dumps(sample))
            (folder / "stdout.txt").write_text(
                sample["stdout"] + f"LIVE: player {101+seat} ({name.title()}), army {seat}, "
                f"source {seat}, 1 peer(s), 0 scheduled order moments\n"
                "LIVE: 1 orders given, 1 shown, 0 due with no unit; last beat shown 3\n"
            )
            (folder / "digests.txt").write_text(sample["--digests"])
            (folder / "files.tsv").write_text(sample["--disk-trace"])
            (folder / "sim.log").write_text(sample["/log"])
            (folder / "links.csv").write_text(f"peer,state,sent,received\n{102-seat},connected,4,7\n")
            (folder / "orders.csv").write_text("seq,issue_beat,shown_beat\n0,1,1\n")
            unit = seat << 20
            move = dict(op="issue", b=1, cmd=(seat << 24)+1, type="Move", units=[unit],
                        target=dict(ground=[506+seat*5, 0, 442]), clear=1)
            rows = [dict(format="scfa-bot-obs", army=seat, sources=[seat], every=1)]
            for beat in range(4):
                rows.append(dict(beat=beat, tick=min(beat, 2), own=[[unit]] if beat < 2 else [],
                                 contacts=[], cmds=[move] if beat == 1 else []))
            rows.append(dict(end=True, cmds=[]))
            (folder / "view.jsonl").write_text("".join(json.dumps(row)+"\n" for row in rows))

    def verify(self):
        return game.verify(self.run_dir, self.args, self.inits, self.scripts, [0, 0])

    def test_natural_end_requires_no_ui_or_winner(self):
        result = self.verify()
        self.assertTrue(result["ok"])
        self.assertEqual(result["last_beat"], 3)
        self.assertNotIn("winner", result)
        self.assertEqual(result["peers"]["east"]["moves"], 1)
        with self.assertRaises(ValueError):
            game.verify(self.run_dir, self.args, self.inits, self.scripts, [0, 2])

    def test_bad_native_evidence(self):
        for filename, before, after in (
            ("stdout.txt", "game-over=True", "game-over=False"),
            ("stdout.txt", "desync-reports=0", "desync-reports=1"),
            ("stdout.txt", "crash=False", "crash=True"),
            ("stdout.txt", "source 0", "source 1"),
            ("digests.txt", "0 " + "0"*31 + "1\n", ""),
            ("sim.log", "info: startup", "warning: Fault in file /bad.lua"),
            ("sim.log", "info: startup", "warning: Fault running lua script: object discarded"),
            ("orders.csv", "0,1,1", "0,1,-1"),
            ("links.csv", "4,7", "4,0"),
            ("view.jsonl", '"army": 0', '"army": 1'),
            ("view.jsonl", "506", "511"),
            ("view.jsonl", '"clear": 1', '"clear": 0'),
            ("view.jsonl", '"units": [0]', '"units": [1048576]'),
            ("files.tsv", "west/", "east/"),
        ):
            path = self.run_dir / "west" / filename
            original = path.read_text()
            with self.subTest(filename=filename, before=before):
                path.write_text(original.replace(before, after))
                with self.assertRaises(ValueError):
                    self.verify()
            path.write_text(original)

    def test_replay_script_fault_rejects_matching_digests_without_traceback(self):
        recording = self.run_dir / "east/match.scfareplay"
        sample = json.loads(recording.read_text())
        sample["/log"] += "warning: Fault running lua script: object discarded\n"
        recording.write_text(json.dumps(sample))
        with self.assertRaisesRegex(ValueError, "engine fault"):
            self.verify()

    def test_ai_activity_requires_its_own_perspective_and_new_units(self):
        unit = 2 << 20
        header = dict(army=2, sources=[])
        start = dict(beat=0, own=[[unit]])
        expansion = dict(beat=100, own=[[unit], [unit+1]])
        path = self.run_dir / "ai.jsonl"
        path.write_text(json.dumps(header) + "\n" + json.dumps(start) + "\n")
        with self.assertRaises(ValueError):
            game.ai_peak_units(self.run_dir, 2)
        with path.open("a") as stream:
            print(json.dumps(expansion), file=stream)
        self.assertEqual(game.ai_peak_units(self.run_dir, 2), 2)
        with self.assertRaises(ValueError):
            game.ai_peak_units(self.run_dir, 3)

    def test_changed_replay_fails_even_at_first_or_terminal_beat(self):
        for side, beat in (("west", 0), ("east", 3)):
            recording = self.run_dir / side / "match.scfareplay"
            sample = json.loads(recording.read_text())
            sample["--digests"] = sample["--digests"].replace(f"{beat+1:032x}", "f"*32)
            initial = recording.read_text()
            recording.write_text(json.dumps(sample))
            with self.assertRaisesRegex(ValueError, f"digest mismatch at beat {beat}"):
                self.verify()
            recording.write_text(initial)
