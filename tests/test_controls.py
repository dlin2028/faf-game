import json
from pathlib import Path
import socket
import struct
import tempfile
import unittest

from tools.play import Seat


class ControlsTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name)
        send, self.receive = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
        self.addCleanup(send.close)
        self.addCleanup(self.receive.close)
        self.receive.settimeout(1)
        self.seat = Seat(self.path, send, 0)
        self.view = self.path / 'view.jsonl'
        self.view.write_text(json.dumps(dict(beat=1, own=[[0]])) + '\n')

    def test_only_own_units_and_valid_targets(self):
        for unit, x, z in ((1, 2, 3), (0, -3, 2), (0, 128, 1), (0, float('nan'), 5), (False, 2, 3)):
            with self.assertRaises(ValueError):
                self.seat.order(dict(unit=unit, x=x, z=z))
        self.seat.order(dict(unit=0, x=9, z=4))
        self.assertEqual(struct.unpack('=Iff', self.receive.recv(32)), (0, 9, 4))

    def test_only_complete_samples(self):
        with self.view.open('a') as stream:
            stream.write('{"beat":2,')
            stream.flush()
            self.assertEqual(self.seat.read()['beat'], 1)
            stream.write('"own":[]}\n')
        self.assertEqual(self.seat.read()['beat'], 2)
        with self.assertRaises(ValueError):
            self.seat.order(dict(unit=0, x=20, z=3))

    def test_desync_at_zero_blocks_orders(self):
        log = self.path / 'sim.log'
        log.write_text('warning: Beat 0 checksum does not match: a != b\n')
        with self.assertRaises(ValueError):
            self.seat.order(dict(unit=0, x=20, z=3))
        self.assertEqual(self.seat.desync, 0)
