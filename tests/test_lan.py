import json
from pathlib import Path
import subprocess
import sys
import time
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from tools import lan, play


class ConnectionTests(unittest.TestCase):
    def test_private_addresses_only(self):
        for address in ("127.0.0.1", "10.10.0.1", "172.31.7.1", "192.168.8.1"):
            self.assertEqual(lan.private_ip(address), address)
        for address in ("0.0.0.0", "172.32.0.1", "169.254.1.1", "8.8.8.8", "localhost", "::1"):
            with self.assertRaises(ValueError):
                lan.private_ip(address)

    def test_native_offer_cannot_redirect_traffic(self):
        address = "10.0.0.2"
        candidate = dict(foundation="1", protocol="udp", priority=2114977791, ip=address, port=50888,
                         type="HOST_CANDIDATE", generation=0, id="0", relAddr=None, relPort=0)
        offer = dict(srcId=101, destId=102, password="a" * 26, ufrag="b" * 74, candidates=[candidate])
        self.assertEqual(json.loads(lan.signal(json.dumps(offer), 0, address)), offer)
        for change in ({"srcId": 102}, {"path": "../other"}, {"candidates": [candidate, candidate]},
                       {"candidates": [dict(candidate, ip="10.0.0.3")]},
                       {"candidates": [dict(candidate, port=80)]},
                       {"candidates": [dict(candidate, relAddr="10.0.0.3")]}):
            with self.assertRaises(ValueError):
                lan.signal(json.dumps(dict(offer, **change)), 0, address)


@unittest.skipUnless((play.ROOT / ".local/yard-headless").is_file(), "requires the local input build")
class SeparatePlayers(unittest.TestCase):
    def start(self, *options):
        cmd = [sys.executable, play.ROOT / "tools/lan.py", "--no-open", *options]
        process = subprocess.Popen(cmd, stdout=subprocess.PIPE, text=True)
        self.addCleanup(process.stdout.close)
        self.addCleanup(play.stop, process)
        line = process.stdout.readline()
        self.assertTrue(line.startswith("Run "))
        return process, Path(line[4:].strip())

    def invite(self, *options):
        west, capture = self.start("--host", "127.0.0.1", "--pace", "5", *options)
        line = west.stdout.readline()
        self.assertTrue(line.startswith("Invite "))
        return west, capture, line.split()[1]

    def result(self, process, success):
        code = process.wait(timeout=35)
        value = json.loads(process.stdout.read())
        self.assertEqual(code, 0 if success else 1, value)
        self.assertIs(value["ok"], success)
        if not success:
            self.assertNotIn("winner", value)
        return value

    def test_native_duel(self):
        west, first, invite = self.invite("--bot")
        east, second = self.start("--join", invite, "--bot", "--pace", "5")
        self.assertNotEqual(first, second)
        results = [self.result(process, True) for process in (west, east)]
        for key in ("tick", "score", "winner", "digests", "receipt"):
            self.assertEqual(results[0][key], results[1][key])
        self.assertEqual((first / "digests.txt").read_bytes(), (second / "digests.txt").read_bytes())
        for seat, folder in enumerate((first, second)):
            peer = results[seat]["peer"]
            self.assertEqual(peer["source"], seat)
            self.assertGreater(min(peer["sent"], peer["received"], peer["moves"]), 0)
            self.assertEqual((folder / "digests.txt").read_bytes(),
                             (folder / peer["replay"] / "digests.txt").read_bytes())
            self.assertFalse(list(folder.rglob("sig-*.json")))

    def test_disagreement_or_wrong_invite_stops_before_launch(self):
        for pace in ("5", "6"):
            west, first, invite = self.invite("--bot")
            if pace == "5":
                invite = invite[:-1] + ("1" if invite[-1] == "0" else "0")
            east, second = self.start("--join", invite, "--bot", "--pace", pace)
            for process, folder in ((west, first), (east, second)):
                self.result(process, False)
                self.assertFalse((folder / "stdout.txt").exists())

    def test_peer_disconnect_withholds_result(self):
        west, folder, invite = self.invite("--bot")
        east, _ = self.start("--join", invite, "--bot", "--pace", "5",
                             "--engine", folder / "missing-engine")
        self.result(east, False)
        self.result(west, False)
        self.assertFalse(list(folder.rglob("sig-*.json")))

    def test_two_private_boards_accept_only_local_moves(self):
        west, _, invite = self.invite()
        east, _ = self.start("--join", invite, "--pace", "5")
        urls = []
        for seat, player in enumerate((west, east)):
            url = player.stdout.readline().split()[1]
            urls.append(url)
            self.assertTrue(url.startswith("http://127.0.0.1:"))
            deadline = time.monotonic() + 5
            while True:
                with urlopen(url + "state", timeout=2) as response:
                    state = json.load(response)
                if len(state["units"]) == 6:
                    break
                self.assertLess(time.monotonic(), deadline)
                time.sleep(0.02)
            self.assertEqual(state["seat"], seat)
            self.assertIsNone(state["winner"])
            for side in (1 - seat, seat):
                unit = next(u for u in state["units"] if u["side"] == side)
                move = dict(id=unit["id"], x=60 + 8 * seat, z=32 + 32 * seat)
                request = Request(url + "move", json.dumps(move).encode(),
                                  {"Origin": url.rsplit("/", 2)[0], "Content-Type": "application/json"})
                if side == seat:
                    with urlopen(request, timeout=2) as response:
                        self.assertTrue(json.load(response)["ok"])
                else:
                    with self.assertRaises(HTTPError) as error:
                        urlopen(request, timeout=2)
                    self.assertEqual(error.exception.code, 400)
                    error.exception.close()
        for player, url in zip((west, east), urls):
            result = json.loads(player.stdout.readline())
            self.assertTrue(result["ok"], result)
            self.assertEqual(result["peer"]["moves"], 1)
            with urlopen(url + "state", timeout=2) as response:
                self.assertEqual(json.load(response)["winner"], result["winner"])
            self.assertEqual(player.wait(timeout=5), 0)
