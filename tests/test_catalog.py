"""Data gate and engine-level drift tests. The latter needs a local test build."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from tools import catalog, lockstep


class CatalogTests(unittest.TestCase):
    def test_standalone_source_matches_pin(self):
        catalog.verify('i', catalog.ROOT)

    def test_detect_local_change(self):
        with tempfile.TemporaryDirectory() as tmp:
            for name in ('bin', 'lua', 'rigs'):
                shutil.copytree(catalog.ROOT/name, Path(tmp)/name)
            source = Path(tmp) / 'lua/commanders.lua'
            source.write_text(source.read_text().replace('12000', '12001'))
            with self.assertRaisesRegex(ValueError, 'Unapproved i'):
                catalog.verify('i', Path(tmp))

    def test_march_clip_is_part_of_the_map_commitment(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            shutil.copytree(catalog.ROOT/'maps', root/'maps')
            clip = root / 'maps/march/uel0001.sca'
            clip.write_bytes(clip.read_bytes()[:-1])
            with patch.object(catalog, 'ROOT', root):
                for role in ('r', 'i'):
                    with self.assertRaisesRegex(ValueError, 'Unapproved map content'):
                        catalog.verify(role, root)

    def test_changed_blueprint_rejected_by_engine(self):
        engine = catalog.ROOT / '.runs/basin-peer'
        if not engine.is_file():
            self.skipTest('run tools/build_peer.py first')
        # Go directly to the local engine to test its independent check even
        # when the outer file verifier has not run. Never change the checkout.
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            for name in ('bin', 'lua', 'maps', 'rigs'):
                shutil.copytree(catalog.ROOT/name, base/name)
            source = base / 'lua/commanders.lua'
            source.write_text(source.read_text().replace('12000', '12001'))
            (base/'match.lua').write_text(lockstep.match('basin', 127))
            left, right = lockstep.sockets()
            with left, right:
                # No remote report is needed. The check must reject locally.
                env = dict(os.environ, BASIN_ROLES='ii', BASIN_SEAT='0',
                           BASIN_CONNECTED_FD=str(left.fileno()))
                command = [engine, '--live-match', base/'match.lua', '--live-uid', '1001',
                           '--live-bind', '127.0.0.1', '--live-signal-dir', base/'ice',
                           '--live-connect-seconds', '6', '/init', base/'bin/SupComDataPath.lua',
                           '/prefs', base/'prefs', '/notelemetry']
                peer = [str(x) if x != '1001' else '1002' for x in command]
                with subprocess.Popen(peer, cwd=base, stdout=subprocess.DEVNULL,
                                      stderr=subprocess.DEVNULL) as other:
                    try:
                        result = subprocess.run(command, env=env, cwd=base, pass_fds=(left.fileno(),),
                                                capture_output=True, timeout=10)
                    finally:
                        if other.poll() is None:
                            other.terminate()
                self.assertEqual(result.returncode, 65)
                self.assertIn(b'BASIN rejected: unapproved native rules', result.stderr)
