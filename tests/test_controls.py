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

    def test_tactical_orders_and_queue_flags(self):
        own = [[0, 'uel0001'], [1, 'ual0105'], [2, 'ueb0101'], [3, 'uab1101']]
        self.view.write_text(json.dumps(dict(beat=1, own=own)) + '\n')
        for action, clear, code in [('move', True, 0x80000000), ('build', True, 0x80000001),
                                    ('stop', False, 0x80000100), ('engage', True, 0x80000101),
                                    ('patrol', False, 0x102)]:
            self.seat.order(dict(unit=0, x=12, z=20, replace=clear), action)
            self.assertEqual(struct.unpack('=IffI', self.receive.recv(32)), (0, 12, 20, code))
        for unit, action in [(1, 'engage'), (2, 'patrol'), (3, 'stop')]:
            with self.assertRaises(ValueError):
                self.seat.order(dict(unit=unit, x=10, z=20), action)
        with self.assertRaises(ValueError):
            self.seat.order(dict(unit=0, x=10, z=20, replace=1))

    def test_generator_chosen_by_builder_and_grid(self):
        self.view.write_text(json.dumps(dict(beat=1, own=[[0, 'uel0001'], [1, 'ueb1101']])) + '\n')
        for unit, x in ((0, 8.5), (1, 8)):
            with self.assertRaises(ValueError):
                self.seat.order(dict(unit=unit, x=x, z=4), 'build')
        self.seat.order(dict(unit=0, x=8, z=4), 'build')
        self.assertEqual(struct.unpack('=IffI', self.receive.recv(32)), (0, 8, 4, 1))

    def test_faction_production_and_ownership(self):
        own = [[i, bp, 10, 12, 10, 100, 100, 1] for i, bp in enumerate(
            ['uel0001', 'ual0105', 'ueb0101', 'uab0101', 'ueb1101'])]
        own.append([5, 'ueb0101', 10, 12, 10, 50, 100, .5])
        self.view.write_text(json.dumps(dict(beat=1, own=own)) + '\n')
        for unit, action, code in [(0, 'foundry', 5), (1, 'foundry', 6), (1, 'build', 2),
                                   (2, 'fitter', 7), (3, 'fitter', 8), (2, 'kite', 11), (3, 'kite', 12),
                                   (2, 'lance', 13), (3, 'lance', 14)]:
            self.seat.order(dict(unit=unit, x=10, z=10), action)
            self.assertEqual(struct.unpack('=IffI', self.receive.recv(32)), (unit, 10, 10, code))
        for unit, action in [(1, 'fitter'), (2, 'build'), (4, 'foundry'), (4, 'fitter'),
                             (5, 'fitter'), (5, 'kite'), (5, 'lance'), (1, 'lance'), (1, 'kite'), (6, 'fitter'), (0, 'unknown')]:
            with self.assertRaises(ValueError):
                self.seat.order(dict(unit=unit, x=10, z=10), action)

    def test_quarry_deposits_and_bounds(self):
        self.view.write_text(json.dumps(dict(beat=1, own=[[0, 'uel0001'], [1, 'ual0105']])) + '\n')
        site = dict(unit=0, x=68.5, z=16.5)
        with self.assertRaises(ValueError):
            self.seat.order(site, 'pump')
        self.seat.quarry = True
        for x in (68, 69.5, 172, 256, float('nan')):
            with self.assertRaises(ValueError):
                self.seat.order(dict(site, x=x), 'pump')
        for unit, x in enumerate([68.5, 172.5]):
            self.seat.order(dict(site, unit=unit, x=x), 'pump')
            self.assertEqual(struct.unpack('=IffI', self.receive.recv(32)), (unit, x, 16.5, 9+unit))
        self.seat.order(dict(unit=0, x=254, z=255))
        self.assertEqual(struct.unpack('=Iff', self.receive.recv(32)), (0, 254, 255))

    def test_delta_orders_on_the_eastern_bank(self):
        self.view.write_text(json.dumps(dict(beat=1, own=[[0, 'ual0001']])) + '\n')
        self.seat.delta = True
        site = dict(unit=0, x=188.5, z=120.5)
        self.seat.order(site, 'pump')
        self.assertEqual(struct.unpack('=IffI', self.receive.recv(32)), (0, 188.5, 120.5, 10))
        with self.assertRaises(ValueError):
            self.seat.order(dict(site, z=121.5), 'pump')
        with self.assertRaises(ValueError):
            self.seat.order(dict(site, x=256), 'move')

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
