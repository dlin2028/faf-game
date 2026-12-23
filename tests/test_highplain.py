"""Read a generated map independently of the authoring code."""

from array import array
import json
from pathlib import Path
import re
from struct import unpack
import subprocess
import sys
import tempfile
import unittest


class HighPlain(unittest.TestCase):
    def test_offline_build(self):
        script = Path(__file__).resolve().parents[1] / 'tools/highplain.py'
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory) / 'maps/highplain'
            out.mkdir(parents=True)
            battle = out / 'highplain_script.lua'
            battle.write_text('function OnStart() end\n')
            subprocess.run([sys.executable, script, '--output', out, '--probe'], check=True)
            self.assertEqual(battle.read_text(), 'function OnStart() end\n')
            plan = json.loads((out / 'highplain.json').read_bytes())
            self.assertEqual(plan['size'], 2048)
            self.assertEqual(len(plan['starts']), 16)
            self.assertEqual(len(plan['resources']), 408)
            self.assertEqual(sum(p['type'] == 'Mass' for p in plan['resources']), 344)
            self.assertEqual([(p['army'], p['team']) for p in plan['starts']],
                             [(n, 3 - n % 2) for n in range(1, 17)])
            save = (out / 'highplain_save.lua').read_text()
            self.assertEqual(save.count('resource=true'), 408)
            self.assertEqual(save.count('type=\'Blank Marker\''), 16)
            for texture in re.findall('/maps/highplain/([a-z]+[.]dds)',
                                      (out / 'highplain.scmap').read_bytes().decode('latin1')):
                self.assertEqual((out / texture).read_bytes()[:4], b'DDS ')
            with (out / 'highplain.scmap').open('rb') as stream:
                self.assertEqual(unpack('<4sIIIff', stream.read(24)),
                                 (b'Map\x1a', 2, 0xbeeffeed, 2, 2048, 2048))
                self.assertEqual(stream.read(22).decode('utf-16le'), 'High Plain\0')
                count, size = unpack('<II', stream.read(8))
                self.assertEqual(count, 0)
                self.assertEqual(stream.read(size)[:4], b'DDS ')
                self.assertEqual(unpack('<IIIf', stream.read(16)), (56, 2048, 2048, 1 / 128))
                rows = [array('H', stream.read(4098)) for _ in range(2049)]
                for row in rows:
                    if sys.byteorder != 'little':
                        row.byteswap()
                    self.assertTrue(row == row[::-1])
                    self.assertLessEqual(max(abs(a - b) for a, b in zip(row, row[1:])), 32)
                for a, b in zip(rows, rows[1:]):
                    self.assertLessEqual(max(abs(x - y) for x, y in zip(a, b)), 32)
                self.assertEqual(stream.read(10), b'\x00TTerrain\x00')
                stream.seek(-(2048 * 2048 + 4), 2)
                self.assertTrue(stream.read() == b'\x01' * (2048 * 2048) + bytes(4))
            locations = set()
            for p in plan['starts'] + plan['resources']:
                x, z = p['x'], p['z']
                self.assertNotIn((x, z), locations)
                locations.add((x, z))
                self.assertEqual({rows[j][i] for i in range(x - 4, x + 5)
                                  for j in range(z - 4, z + 5)}, {128 * p['y']})
            self.assertEqual(locations, {(2048 - x, z) for x, z in locations})


if __name__ == '__main__':
    unittest.main()
