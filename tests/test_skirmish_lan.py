import json
import os
from pathlib import Path
import subprocess
import sys
import time
import unittest
from urllib.request import Request, urlopen

from tools import play, skirmish


INSTALL = os.environ.get("SWITCHYARD_INSTALL")
NATIVE = INSTALL and (play.ROOT / ".local/yard-headless").is_file()


class CommanderLAN(unittest.TestCase):
    def start(self, *options):
        command = [sys.executable, play.ROOT / "tools/skirmish_lan.py",
                   "--install", INSTALL or "unused", "--pace", "3", "--no-open", *options]
        process = subprocess.Popen(command, stdout=subprocess.PIPE, text=True)
        self.addCleanup(process.stdout.close)
        self.addCleanup(play.stop, process)
        line = process.stdout.readline()
        self.assertTrue(line.startswith("Run "))
        return process, Path(line[4:].strip())

    def pair(self, west, east):
        host = self.start("--host", "127.0.0.1", *west)
        line = host[0].stdout.readline()
        self.assertTrue(line.startswith("Invite "))
        guest = self.start("--join", line.split()[1], *east)
        self.assertNotEqual(host[1], guest[1])
        return host, guest

    def test_different_teams_fail_before_mounting_or_play(self):
        for player, run in self.pair(["--coop", "--bot"], ["--bot"]):
            self.assertEqual(player.wait(timeout=10), 1)
            verdict = json.loads(player.stdout.read())
            self.assertFalse(verdict["ok"])
            self.assertNotIn("game_over", verdict)
            self.assertFalse((run / "init.lua").exists())
            self.assertFalse((run / "stdout.txt").exists())

    def verify(self, players, armies, board=None):
        results = []
        for seat, (process, run) in enumerate(players):
            result = json.loads(process.stdout.readline())
            self.assertTrue(result["ok"], result)
            self.assertTrue(result["game_over"])
            self.assertEqual(result["desync_reports"], 0)
            self.assertNotIn("winner", result)
            self.assertEqual(result["armies"], armies)
            self.assertEqual(result["digests"], result["last_beat"] + 1)
            peer = result["peer"]
            self.assertEqual((peer["source"], peer["moves"]), (seat, 1))
            self.assertGreater(min(peer["sent"], peer["received"], peer["observations"]), 0)
            root = run / "overlay" if seat else Path(os.path.abspath(INSTALL))
            self.assertEqual(peer["script"], str(root / skirmish.SCRIPT).lower())
            replay = run / peer["replay"]
            self.assertEqual((run / "digests.txt").read_bytes(), (replay / "digests.txt").read_bytes())
            if armies == 3:
                self.assertEqual(peer["ai_army"], 2)
                self.assertGreater(peer["ai_peak_units"], 1)
            if seat == 1 and board:
                with urlopen(board + "state", timeout=2) as response:
                    final = json.load(response)
                self.assertEqual(final["phase"], "verified")
                self.assertEqual(final["last_beat"], result["last_beat"])
            self.assertEqual(process.wait(timeout=10), 0)
            self.assertFalse(list(run.rglob("sig-*.json")))
            results.append(result)
        for key in ("receipt", "last_beat", "catalog"):
            self.assertEqual(results[0][key], results[1][key])
        west, east = (run for process, run in players)
        self.assertEqual((west / "digests.txt").read_bytes(), (east / "digests.txt").read_bytes())

    @unittest.skipUnless(NATIVE, "set SWITCHYARD_INSTALL and build the native launcher")
    def test_coop_with_installed_ai(self):
        players = self.pair(["--bot", "--coop"], ["--bot", "--coop"])
        self.verify(players, 3)

    @unittest.skipUnless(NATIVE, "set SWITCHYARD_INSTALL and build the native launcher")
    def test_duel_with_private_east_board(self):
        players = self.pair(["--bot"], [])
        board = players[1][0].stdout.readline().split()[1]
        self.assertTrue(board.startswith("http://127.0.0.1:"))
        deadline = time.monotonic() + 30
        while time.monotonic() < deadline:
            with urlopen(board + "state", timeout=2) as response:
                state = json.load(response)
            if state["commander"] is not None:
                break
            time.sleep(0.02)
        self.assertEqual(state["seat"], 1)
        self.assertIsNotNone(state["commander"])
        headers = {"Origin": board.rsplit("/", 2)[0], "Content-Type": "application/json"}
        request = Request(board + "move", b'{"x":511,"z":442}', headers)
        with urlopen(request, timeout=2) as response:
            self.assertTrue(json.load(response)["ok"])
        self.verify(players, 2, board)
