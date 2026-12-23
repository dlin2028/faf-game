from pathlib import Path
import tempfile
import unittest

from tools import matrix


class MatrixTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.trace = self.root / "files.tsv"
        self.install = Path("/Engine Data")
        self.installed = Path("/Private/init.lua")
        self.standalone = Path("/Game/bin/SupComDataPath.lua")

    def test_standalone_normalizes_paths_but_forbids_archive_access(self):
        standalone = r"""map \game\bin\supcomdatapath.lua
map \game\bin\..\lua\SimInit.lua
map \game\bin\..\lua\RuleInit.lua
read \game\bin\..\lua\runner.scm
open \game\bin\..\maps\switchyard\switchyard.scmap
"""
        self.trace.write_text(standalone)
        evidence = matrix.dependencies(self.trace, "standalone", self.standalone, self.install)
        self.assertEqual(evidence["archives"], [])
        self.assertIn("/game/lua/runner.scm", evidence["assets"])
        for action in ("read", "open"):
            with self.subTest(missing=action):
                self.trace.write_text(standalone.replace(action, "stat"))
                with self.assertRaises(ValueError):
                    matrix.dependencies(self.trace, "standalone", self.standalone, self.install)
        for action in ("map", "open", "read", "stat"):
            with self.subTest(action=action):
                self.trace.write_text(standalone + action + " /other/Archive.SCD/file")
                with self.assertRaises(ValueError):
                    matrix.dependencies(self.trace, "standalone", self.standalone, self.install)

    def test_installed_requires_exact_maps_from_both_archives_and_overlay(self):
        paths = [
            "/private/init.lua",
            "/private/overlay/lua/ruleinit.lua",
            "/engine data/gamedata/mohodata.scd/lua/siminit.lua",
            "/engine data/gamedata/schook.scd/schook/lua/siminit.lua",
        ]
        text = "".join(f"map {path}\n" for path in paths)
        text += "read /private/overlay/lua/runner.scm\n"
        text += "open /private/overlay/maps/switchyard/switchyard.scmap\n"
        self.trace.write_text(text)
        evidence = matrix.dependencies(self.trace, "installed", self.installed, self.install)
        self.assertEqual(evidence["archives"], ["mohodata.scd", "schook.scd"])
        for path in paths:
            with self.subTest(path=path):
                self.trace.write_text(text.replace(f"map {path}", f"stat {path}\nmap /other{path}"))
                with self.assertRaises(ValueError):
                    matrix.dependencies(self.trace, "installed", self.installed, self.install)
        for action in ("read", "open"):
            with self.subTest(missing=action):
                self.trace.write_text(text.replace(f"{action} /private", f"{action} /other"))
                with self.assertRaises(ValueError):
                    matrix.dependencies(self.trace, "installed", self.installed, self.install)

    def test_speed_edit_is_confined_to_the_staged_copy(self):
        init = self.root / "init.lua"
        rules = self.root / "overlay/lua/RuleInit.lua"
        rules.parent.mkdir(parents=True)
        rules.write_bytes(b"MaxSpeed = 7,\r\nOtherSpeed = 7,\r\n")
        matrix.change_speed(init)
        self.assertEqual(rules.read_bytes(), b"MaxSpeed = 8,\r\nOtherSpeed = 7,\r\n")
        with self.assertRaises(ValueError):
            matrix.change_speed(init)

    def control(self, west, east, reports=15):
        for name, digests in (("west", west), ("east", east)):
            folder = self.root / name
            folder.mkdir(exist_ok=True)
            (folder / "stdout.txt").write_text(f"[headless] game-over=True desync-reports={reports}\n")
            (folder / "digests.txt").write_text("".join(
                f"{beat} {digest * 32}\n" for beat, digest in enumerate(digests)))
        return matrix.divergence(self.root)

    def test_native_mismatch_can_start_at_zero_or_later(self):
        self.assertEqual(self.control("ab", "bb")["first_difference"], 0)
        self.assertEqual(self.control("ab", "aa")["first_difference"], 1)

    def test_mismatch_needs_native_reports_and_different_valid_digests(self):
        for args in (("a", "b", 0), ("a", "a"), ("a", ""), ("a", "0"), ("x", "a")):
            with self.subTest(args=args), self.assertRaises(ValueError):
                self.control(*args)

    def test_crash_does_not_pass_the_control(self):
        row = dict(mode="control", result=dict(ok=False, error="engine crashed"))
        with self.assertRaises(ValueError):
            matrix.check_run(self.root, row, 1, {}, self.install)
