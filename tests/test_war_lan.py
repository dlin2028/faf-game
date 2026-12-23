from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import unittest

from tools import lan, play, war_lan


def tiny_map(folder):
    folder.mkdir(parents=True)
    for name in ("highplain.scmap", "highplain_script.lua", "highplain_scenario.lua"):
        (folder / name).write_bytes(name.encode())


class AgreementTests(unittest.TestCase):
    def test_map_identity_excludes_paths_and_detects_rules_changes(self):
        with tempfile.TemporaryDirectory() as root:
            maps = [Path(root) / side / "highplain" for side in ("west", "east")]
            for folder in maps:
                tiny_map(folder)
            west, east = maps
            identity = war_lan.map_identity(west)
            self.assertEqual(identity, war_lan.map_identity(east))
            (east / "highplain_script.lua").write_text("different")
            self.assertNotEqual(identity, war_lan.map_identity(east))
            (east / "borrowed.lua").symlink_to(west / "highplain_script.lua")
            with self.assertRaises(ValueError):
                war_lan.map_identity(east)

    def exchange(self, **changed):
        common = dict(ok=True, seed=436, mode="bots", catalog="test", digests=69, frames=8,
                      digest_hash="a" * 64, scenario_hash="b" * 64, tick=67, winner=3,
                      teams={2: {"lost": 21}, 3: {"lost": 16}}, callbacks=[2, 1])
        west = dict(common, seat=1, profile="installed", sent=90, received=82, orders=3)
        east = dict(common, seat=2, profile="independent", sent=82, received=90, orders=5)
        east.update(changed)
        with ExitStack() as stack:
            channels = socket.socketpair()
            key = secrets.token_bytes(24)
            links = []
            for seat, channel in enumerate(channels):
                stack.enter_context(channel)
                channel.settimeout(2)
                stream = stack.enter_context(channel.makefile("rwb"))
                links.append(lan.Link(stream, key, seat, "127.0.0.1", "127.0.0.1"))
            with ThreadPoolExecutor(max_workers=2) as pool:
                return list(pool.map(war_lan.confirm, links, [west, east]))

    def test_profiles_and_local_counters_can_differ(self):
        west, east = self.exchange()
        self.assertEqual(west, east)
        self.assertEqual(len(west), 64)

    def test_different_evidence_withholds_result(self):
        for change in ({"digest_hash": "c" * 64}, {"scenario_hash": "c" * 64}, {"winner": 2},
                       {"catalog": "another"}, {"callbacks": [2, 0]}, {"digests": 68}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                self.exchange(**change)


class BattleTests(unittest.TestCase):
    root = play.ROOT

    def launch(self, *options):
        start = ("from pathlib import Path; import sys; from tools import play, war_lan; "
                 "play.ROOT = Path(sys.argv.pop(1)); sys.exit(war_lan.main())")
        command = [sys.executable, "-B", "-c", start, self.root,
                   "--mode", "bots", "--no-open", "--pace", "3", *options]
        job = subprocess.Popen(command, stdout=subprocess.PIPE, text=True)
        self.addCleanup(job.stdout.close)
        self.addCleanup(play.stop, job)
        line = job.stdout.readline()
        self.assertTrue(line.startswith("Run "))
        return job, Path(line[4:].strip())

    def pair(self, seed):
        west = self.launch("--host", "127.0.0.1", "--seed", "436")
        invitation = west[0].stdout.readline()
        self.assertTrue(invitation.startswith("Invite "))
        east = self.launch("--join", invitation.split()[1], "--seed", seed)
        self.assertNotEqual(west[1], east[1])
        return west, east

    def test_different_seeds_stop_before_launch(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.root = Path(tmp)
            tiny_map(self.root / ".local/maps/highplain")
            for job, directory in self.pair("437"):
                self.assertEqual(job.wait(timeout=15), 1)
                verdict = json.loads(job.stdout.read())
                self.assertFalse(verdict["ok"])
                self.assertNotIn("winner", verdict)
                self.assertIn("disagree", verdict["error"])
                self.assertNotIn("join", json.loads((directory / "run.json").read_text()))
                self.assertFalse((directory / "match.scfareplay").exists())

    @unittest.skipUnless(os.environ.get("SWITCHYARD_TEST_HIGHPLAIN"), "opt in to the full native battle")
    def test_independent_pair(self):
        players = self.pair("436")
        results = []
        for seat, (job, directory) in enumerate(players, 1):
            output, _ = job.communicate(timeout=1800)
            result = json.loads(output.splitlines()[-1])
            self.assertEqual(job.returncode, 0, result)
            self.assertTrue(result["ok"], result)
            self.assertEqual(result["seat"], seat)
            self.assertEqual(result["profile"], "independent")
            self.assertGreater(min(result["sent"], result["received"]), 0)
            self.assertEqual(result["digests"], result["tick"] + 2)
            self.assertTrue((directory / "match.scfareplay").stat().st_size)
            self.assertFalse(list(directory.rglob("sig-*.json")))
            results.append(result)
        for key in ("receipt", "digest_hash", "scenario_hash", "winner"):
            self.assertEqual(results[0][key], results[1][key])
        west, east = (directory for _, directory in players)
        self.assertEqual((west / "digests.txt").read_bytes(), (east / "digests.txt").read_bytes())
