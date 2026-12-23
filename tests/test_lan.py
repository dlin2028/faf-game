import socket
import unittest

from tools.lan import local_ip, read_exact, receipt, validate_signal


class LanTests(unittest.TestCase):
    def test_private_bind(self):
        for address in ('0.0.0.0', '224.0.0.1', '203.0.113.1', '::1', 'localhost'):
            with self.assertRaises(ValueError):
                local_ip(address)
        self.assertEqual(local_ip('192.168.1.5'), '192.168.1.5')

    def test_candidate_cannot_redirect(self):
        candidate = dict(protocol='udp', type='HOST_CANDIDATE', ip='127.0.0.1', port=3456)
        signal = dict(srcId=1001, destId=1002, candidates=[candidate])
        validate_signal(signal, 1001, 1002, '127.0.0.1')
        for source, target, ip in [(1002, 1001, '127.0.0.1'), (1001, 1002, '192.168.1.5')]:
            with self.assertRaises(ValueError):
                validate_signal(signal, source, target, ip)

    def test_short_report(self):
        a, b = socket.socketpair()
        with a, b:
            a.sendall(b'partial')
            a.close()
            with self.assertRaises(ValueError):
                read_exact(b, 97)

    def test_receipt_covers_both_commands_and_ticks(self):
        with self.assertRaises(ValueError):
            receipt([['a'], ['b']], [])
        checksums = [['a'], ['a']]
        original = receipt(checksums, [(1, 0, b'order')])
        for order in [(2, 0, b'order'), (1, 1, b'order'), (1, 0, b'other')]:
            self.assertNotEqual(original, receipt(checksums, [order]))
