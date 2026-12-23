import contextlib
import io
import json
import os
from pathlib import Path
import socket
import struct
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from tools import war


def opening():
    lines = [f"R {role} 0 0 0 0" for role in range(1, 17)]
    lines.append("F 5 436")
    for army in range(1, 17):
        lines.append(f"A {army} {3-army%2} 1 0 1 78 91 9 6 0 0 0 0 0")
    lines.extend(["U 0 1 1 30 80 90 100 0 -1 0 0 0 1048576 2 1 40 70 90 100 0 -1 0 0 0",
                  "Z 5 2 0 0"])
    return "".join(f"info: HP {line}\n" for line in lines)


class Commands(unittest.TestCase):
    def setUp(self):
        self.state = dict(seat=1, units=[[0, 1, 1], [2, 1, 2], [3, 1, 12], [4, 1, 13],
                                         [1048576, 2, 1], [2097152, 3, 1]])

    def test_every_operation_and_zero_id(self):
        for op, ids, target, option in (
                (0, [0, 2], -1, 0), (1, [0], -1, 0), (2, [2], -1, 0), (3, [2], 1048576, 0),
                (4, [2], -1, 16), (5, [3], -1, 7), (5, [4], -1, 11), (6, [3, 4], -1, 0),
                (7, [], -1, 1), (8, [2], 0, 0), (8, [2], 2097152, 0)):
            packet = war.packet(dict(op=op, ids=ids, target=target, x=0, z=2048, option=option),
                                self.state)
            self.assertEqual(struct.unpack("<IIIffI", packet[:24]),
                             (op, len(ids), target % (2**32), 0, 2048, option))
            self.assertEqual([row[0] for row in struct.iter_unpack("<I", packet[24:])], ids)

    def test_reject_invalid_orders(self):
        for bad in (dict(ids=[0, 0]), dict(ids=[]), dict(ids=[True]), dict(op=True),
                    dict(ids=[2097152]), dict(ids=[1048576]), dict(ids=[0, 9]), dict(ids=list(range(129))),
                    dict(x=float("nan")), dict(z=2048.1), dict(z=-1), dict(x=True),
                    dict(op=8, target=1048576), dict(op=3, target=999), dict(op=4, option=17),
                    dict(op=5, ids=[3], option=9), dict(op=6), dict(op=7), dict(op=9),
                    dict(op=7, ids=[], option=2), dict(action="code")):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                war.packet(dict({"op": 0, "ids": [0], "x": 70, "z": 90}, **bad), self.state)

    def test_research_requires_only_the_players_commander(self):
        for option in (17, 18):
            for ids in ([2], [3], [4], [0, 2], [1048576], [2097152]):
                with self.subTest(option=option, ids=ids), self.assertRaises(ValueError):
                    war.packet(dict(op=5, ids=ids, option=option), self.state)
        for option in (2, 11, 16, 19):
            with self.subTest(option=option), self.assertRaises(ValueError):
                war.packet(dict(op=5, ids=[0], option=option), self.state)


class Launcher(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(dir=Path(__file__).parent)
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.args = war.arguments(["--no-open", "--mode", "duel", "--timeout", "8", "--extra-map",
                                   str(self.root / "highplain"), "--engine", str(self.root / "engine"),
                                   "--independent", str(self.root / "independent")])
        self.args.extra_map.mkdir()
        self.folder = self.root / "west"
        self.folder.mkdir()

    def test_sixteen_slots_and_explicit_profiles(self):
        args = war.arguments(["--mode", "bots", "--west-install", str(self.root / "licensed")])
        config = war.match_config(891, args.mode)
        for text in ('MatchSeed = 891', 'HighPlainSeed = 891', 'HighPlainPilots = "bots"',
                     'Victory = "sandbox"', 'UnitCap = "500"', 'OwnerID = "101"', 'OwnerID = "102"'):
            self.assertIn(text, config)
        self.assertEqual(config.count("Human = false, Civilian = true"), 14)
        self.assertEqual(config.count("Human = true"), 2)
        self.assertNotIn("AIPersonality", config)
        for seat in range(1, 17):
            side = 1 - seat % 2
            self.assertIn(f"StartSpot = {seat},\n            Team = {2+side}, Faction = 1, "
                          f"PlayerColor = {side+1}, ArmyColor = {side+1}", config)
        for seat, profile in ((1, args.west_install / "bin/SupComDataPath.lua"),
                              (2, args.independent / "bin/start.lua")):
            command = war.command(args, self.folder, seat, match=self.root / "match.lua")
            self.assertEqual(command[command.index("/init")+1], profile)
            if seat == 2:
                self.assertNotIn(str(args.west_install), " ".join(map(str, command)))
        self.assertFalse(args.west_install.exists())

    def test_invalid_launch_parameters(self):
        for flags in (["--seed", "0"], ["--timeout", "nan"], ["--pace", "-1"],
                      ["--extra-map", "wrong-map"]):
            with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
                war.arguments(flags)

    def test_live_and_replay_paths_and_inherited_socket(self):
        args = self.args
        init = args.independent / "bin/start.lua"
        init.parent.mkdir(parents=True)
        init.write_text("independent")
        (self.root / "other").write_text("private")
        match = self.root / "match.lua"
        match.write_text(war.match_config(436, "duel"))
        (self.root / "signal").mkdir()
        args.engine.write_text(f"#!{sys.executable}\n" + CHILD)
        args.engine.chmod(0o700)
        with contextlib.ExitStack() as stack:
            stack.enter_context(patch.dict(os.environ, {"SWITCHYARD_SKIRMISH": "stale"}))
            process, channel = war.launch(stack, self.folder, args, 1, match)
            channel.send(b"local")
            status = process.wait(timeout=8)
            self.assertEqual(status, 0, (self.folder / "stdout.txt").read_text())
        playback = war.replay(self.folder, args, 1)
        self.assertNotEqual(playback, self.folder)
        self.assertEqual((playback / "stdout.txt").read_text().strip(), "playback")

    def test_orders_at_the_same_tick_keep_submission_order(self):
        self.args.orders = self.root / "orders.json"
        self.args.orders.write_text(json.dumps([dict(seat=1, tick=5, op=7, ids=[], option=v)
                                               for v in (1, 0)]))
        (self.folder / "sim.log").write_text(opening())
        local, child = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
        with local, child:
            child.settimeout(1)
            pilot = war.Controller(self.folder, self.args, 1, local)
            pilot.poll()
            pilot.poll()
            self.assertEqual([struct.unpack("<IIIffI", child.recv(64))[-1] for _ in range(2)], [1, 0])
            pilot.close("verifying")
            self.assertEqual(json.loads((self.folder / "sent.json").read_text()), {"sent": 2})

    def test_east_lan_spectator_can_observe_both_sides_only(self):
        local, child = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
        args = war.arguments(["--join", "invite", "--mode", "bots"], lan=True)
        (self.folder / "sim.log").write_text(opening())
        with local, child, contextlib.ExitStack() as stack:
            pilot = war.controller(stack, self.folder, args, 2, local)
            server = pilot.server
            pilot.poll()
            with urlopen(server.url + "state", timeout=2) as response:
                state = json.load(response)
            self.assertEqual(state["seat"], 2)
            self.assertEqual([u[1] for u in state["units"]], [1, 2])
            headers = {"Content-Type": "application/json", "Origin": "http://" + server.host}
            with self.assertRaises(HTTPError) as error:
                urlopen(Request(server.url + "order", b'{"op":1,"ids":[1048576]}', headers), timeout=2)
            self.assertEqual(error.exception.code, 403)

    def test_private_state_and_order_service(self):
        local, child = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
        with local, child, contextlib.ExitStack() as stack:
            child.settimeout(1)
            pilot = war.controller(stack, self.folder, self.args, 1, local)
            server = pilot.server

            def read():
                with urlopen(server.url + "state", timeout=2) as response:
                    return json.load(response)

            def post(origin, body=b'{"op":1,"ids":[0]}'):
                headers = {"Content-Type": "application/json", "Origin": origin}
                with urlopen(Request(server.url + "order", body, headers),
                             timeout=2) as response:
                    return json.load(response)

            self.assertEqual(read()["phase"], "loading")
            (self.folder / "sim.log").write_text(opening())
            pilot.poll()
            self.assertEqual([u[0] for u in read()["units"]], [0])
            self.assertEqual(read()["armies"][1][5], -1)
            with self.assertRaises(HTTPError) as error:
                post("https://not-this-origin.invalid")
            self.assertEqual(error.exception.code, 403)
            self.assertEqual(post("http://" + server.host), {"ok": True})
            self.assertEqual(struct.unpack("<IIIffII", child.recv(64)), (1, 1, 0xffffffff, 0, 0, 0, 0))
            for option in (17, 18):
                order = dict(op=5, ids=[0], x=0, z=0, target=-1, option=option)
                self.assertEqual(post("http://" + server.host, json.dumps(order).encode()), {"ok": True})
                self.assertEqual(struct.unpack("<IIIffII", child.recv(64)),
                                 (5, 1, 0xffffffff, 0, 0, option, 0))
            pilot.close("verifying")
            self.assertIsNone(read()["winner"])
            with self.assertRaises(HTTPError):
                post("http://" + server.host)
            pilot.close("verified", dict(winner=2))
            self.assertEqual(read()["winner"], 2)


CHILD = """
import os, socket, sys
from pathlib import Path

def arg(flag):
    return sys.argv[sys.argv.index(flag)+1]

assert "/notelemetry" in sys.argv
assert Path(arg("/init")).read_text() == "independent"
assert Path(arg("--extra-map")).name == "highplain"
assert arg("--checksum-period") == "1" and arg("--focus") == "0"
assert "--bot-obs" not in sys.argv
for flag in ("/log", "/prefs", "--disk-trace", "--digests"):
    assert Path(arg(flag)).parent == Path.cwd()
if "--live-match" in sys.argv:
    assert arg("--live-uid") == "101" and arg("--live-bind") == "127.0.0.1"
    assert os.environ["SWITCHYARD_HIGHPLAIN"] == arg("--live-match")
    assert "SWITCHYARD_SKIRMISH" not in os.environ
    assert "HighPlainSeed" in Path(arg("--live-match")).read_text()
    assert socket.socket(fileno=int(os.environ["SWITCHYARD_FD"])).recv(10) == b"local"
    Path(arg("--record")).write_text("private")
    sibling = Path.cwd().parent / "other"
else:
    assert not any(k.startswith("SWITCHYARD_") for k in os.environ)
    assert Path(arg("--replay")).read_text() == "private"
    sibling = Path.cwd().parent.parent / "other"
    print("playback")
if sys.platform == "darwin":
    try:
        sibling.read_text()
    except PermissionError:
        pass
    else:
        raise RuntimeError("sibling file readable")
"""
