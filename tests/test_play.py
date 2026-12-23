import contextlib
import http.client
import io
import json
from pathlib import Path
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import unittest
from urllib.request import urlopen

from tools import play


class ViewTests(unittest.TestCase):
    def test_wait_for_matching_ticks_and_whole_records(self):
        with tempfile.TemporaryDirectory() as directory:
            run = Path(directory)
            west = run / "west"
            east = run / "east"
            west.mkdir()
            east.mkdir()
            stream = play.observations(run)
            self.assertEqual(next(stream).units, ())
            (west / "sim.log").write_bytes(b"info: YARD score 10 2 1\ninfo: YARD score 20 3 2\n")
            (west / "view.jsonl").write_text(
                '{"army":0}\n{"tick":10,"own":[[71,"sy_runner",20,0,32,10],[72,"sy_runner",2,0,4,0]]}\n'
                '{"tick":20,"own":[[71,"sy_runner",27,0,32,10]]}\n'
            )
            partial = east / "view.jsonl"
            partial.write_text('{"army":1}\n{"tick":10,"own":[[1048661,"sy_runner",100,0,64,10]]}')
            self.assertEqual(next(stream).units, ())
            with partial.open("a") as log:
                log.write("\n")
            self.assertEqual(next(stream), play.Field(10, (2, 1), (
                play.Runner(71, 0, 20, 32), play.Runner(1048661, 1, 100, 64))))
            with partial.open("a") as log:
                log.write('{"tick":20,"own":[]}\n{"end":true}\n')
            self.assertEqual(next(stream), play.Field(20, (3, 2), (play.Runner(71, 0, 27, 32),)))

    def test_cpu_contests_lane_when_enemy_closes_in(self):
        east = tuple(play.Runner(i + 1048580, 1, 68, z) for i, z in enumerate((32, 64, 96)))
        rival = tuple(play.Runner(i, 0, 60, z) for i, z in enumerate((32, 64, 96)))
        controller, engine = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
        with controller, engine:
            engine.settimeout(0.3)
            cpu = play.pilot(controller, 1)
            next(cpu)
            cpu.send(play.Field(1, (0, 0), east))
            moves = [struct.unpack("=Iff", engine.recv(64)) for _ in range(3)]
            self.assertEqual({m[0] for m in moves}, {1048580, 1048581, 1048582})
            for target, (_, x, z) in zip((32, 64, 96), sorted(moves)):
                self.assertLessEqual((x - 64) ** 2 + (z - target) ** 2, 100)
            cpu.send(play.Field(30, (0, 0), east + rival))
            unit, x, z = struct.unpack("=Iff", engine.recv(64))
            self.assertIn(unit, {1048580, 1048581, 1048582})
            self.assertNotEqual((x, z), next(m[1:] for m in moves if m[0] == unit))


class PortalTests(unittest.TestCase):
    def setUp(self):
        local, self.engine = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
        self.addCleanup(local.close)
        self.addCleanup(self.engine.close)
        self.engine.settimeout(0.2)
        self.server = play.Portal(0, local)
        self.addCleanup(self.server.server_close)
        self.field = play.Field(8, (0, 0), (play.Runner(1, 0, 18, 32), play.Runner(1048580, 1, 110, 96)))
        self.server.snapshot = (self.field, False, None, None)
        threading.Thread(target=self.server.serve_forever, args=(0.01,), daemon=True).start()
        self.addCleanup(self.server.shutdown)

    def request(self, route="state", body=None, **headers):
        connection = http.client.HTTPConnection(self.server.host, timeout=2)
        try:
            if body is not None:
                headers.setdefault("Origin", "http://" + self.server.host)
                headers.setdefault("Content-Type", "application/json")
            path = route if route.startswith("/") else self.server.prefix + route
            connection.request("GET" if body is None else "POST", path, body, headers)
            response = connection.getresponse()
            return response.status, json.loads(response.read())
        finally:
            connection.close()

    def test_state_and_native_replacement_datagrams(self):
        status, state = self.request()
        self.assertEqual(status, 200)
        self.assertEqual(state["seat"], 0)
        self.assertEqual(state["units"][1], {"id": 1048580, "side": 1, "x": 110, "z": 96})
        self.assertIsNone(state["winner"])
        self.assertIsNone(state["error"])
        for x, z in ((1, 127), (67.25, 45.5)):
            response = self.request("move", json.dumps(dict(id=1, x=x, z=z)))
            self.assertEqual(response, (200, {"ok": True}))
            self.assertEqual(self.engine.recv(64), struct.pack("=Iff", 1, x, z))

    def test_request_logs_never_include_the_private_seat_token(self):
        logs = io.StringIO()
        with contextlib.redirect_stderr(logs), contextlib.redirect_stdout(logs):
            self.assertEqual(self.request()[0], 200)
            self.assertEqual(self.request("move", "{}", Origin="http://example.test")[0], 403)
        self.assertFalse(self.server.prefix.strip("/") in logs.getvalue(),
                         "A request log exposed the private seat token")

    def test_forbidden_and_malformed_orders_send_nothing(self):
        valid = '{"id":1,"x":38,"z":20}'
        self.assertEqual(self.request("/state")[0], 403)
        self.assertEqual(self.request("state", Host="wrong.local")[0], 403)
        self.assertEqual(self.request("move", valid, Origin="http://example.test")[0], 403)
        self.assertEqual(self.request("move", valid, **{"Content-Type": "text/plain"})[0], 400)
        for payload in ("{}", "[]", "{", "null", '{"id":1,"x":NaN,"z":5}',
                        '{"id":1,"x":true,"z":5}', '{"id":true,"x":6,"z":5}',
                        '{"id":1048580,"x":6,"z":5}', '{"id":1,"x":0,"z":5}',
                        '{"id":1,"x":3,"z":127.1}', '{"id":1,"x":6,"z":5,"seat":1}'):
            self.assertEqual(self.request("move", payload)[0], 400)
        self.engine.setblocking(False)
        with self.assertRaises(BlockingIOError):
            self.engine.recv(64)

    def test_no_orders_while_verifying_or_after_draw(self):
        self.server.snapshot = (self.field, True, None, None)
        self.assertTrue(self.request()[1]["verifying"])
        self.assertEqual(self.request("move", '{"id":1,"x":3,"z":5}')[0], 409)
        self.assertFalse(self.server.delivered.is_set())
        self.server.snapshot = (self.field, False, 0, None)
        self.assertEqual(self.request()[1]["winner"], 0)
        self.assertEqual(self.request("move", '{"id":1,"x":3,"z":5}')[0], 409)
        self.assertTrue(self.server.delivered.is_set())


@unittest.skipUnless((play.ROOT / ".local" / "yard-headless").is_file(), "requires the local input build")
class LiveTests(unittest.TestCase):
    def test_idle_human_against_active_cpu(self):
        command = [sys.executable, str(play.ROOT / "tools" / "play.py"),
                   "--mode", "solo", "--pace", "5", "--no-open"]
        with subprocess.Popen(command, stdout=subprocess.PIPE, text=True) as game:
            try:
                self.assertTrue(game.stdout.readline().startswith("Run "))
                side, url = game.stdout.readline().split()
                self.assertEqual(side, "West")
                result = json.loads(game.stdout.readline())
                self.assertTrue(result["ok"], result)
                self.assertEqual(result["peers"]["west"]["moves"], 0)
                self.assertGreaterEqual(result["peers"]["east"]["moves"], 3)
                self.assertEqual(result["winner"], 2)
                with urlopen(url + "state", timeout=2) as response:
                    state = json.load(response)
                self.assertEqual(state["winner"], result["winner"])
                self.assertEqual(state["score"], result["score"])
                self.assertEqual(game.wait(timeout=5), 0)
            finally:
                if game.poll() is None:
                    game.terminate()


if __name__ == "__main__":
    unittest.main()
