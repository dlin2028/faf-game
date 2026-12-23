"""Exercise the package checker in isolated Git indexes, without any commits."""

import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class PackageTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        self.git("init", "-q")
        self.write("tools/mesh.py", b"def build(): return b'\\0mesh'\n")
        self.write("tools/terrain.py", b"def terrain(): return b'\\0yard'\n")
        shutil.copy(Path(__file__).resolve().parents[1] / "tools/check_data.py", self.root / "tools")
        self.write(".gitignore", b"*.cache\n")
        self.write("spec/sources/test.md", b"Synthetic fixtures for checker tests.")
        self.write("lua/runner.scm", b"\0mesh")
        self.write("maps/switchyard/switchyard.scmap", b"\0yard")
        self.write("spec/sources.json", json.dumps({
            "lua/runner.scm": {"source": "spec/sources/test.md",
                                "sha256": hashlib.sha256(b"\0mesh").hexdigest()},
            "maps/switchyard/switchyard.scmap": {"source": "spec/sources/test.md",
                                                  "sha256": hashlib.sha256(b"\0yard").hexdigest()},
        }).encode())
        self.git("add", ".")

    def write(self, name, data):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

    def git(self, *args):
        subprocess.run(["git", *args], cwd=self.root, env=self.env, check=True)

    def check(self, error=None):
        result = subprocess.run([sys.executable, "-IB", "tools/check_data.py"],
                                cwd=self.root, env=self.env, capture_output=True, text=True)
        self.assertEqual(result.returncode, int(error is not None), result.stderr)
        if error:
            self.assertIn(error, result.stderr)

    def test_generated_files(self):
        self.check()
        self.write("tools/mesh.py", b"def build(): return b'changed'\n")
        self.git("add", ".")
        self.check("differs from tools/mesh.py")

    def test_ignored_file(self):
        self.write("web/debug/.local.cache", b"ignored")
        self.git("add", ".")
        self.check("untracked runtime file")

    def test_unreviewed_runtime(self):
        self.write("adapter/bridge.cpp", b"int i;")
        self.git("add", ".")
        self.check("adapter/bridge.cpp")

    def test_mounted_metadata_and_link(self):
        (self.root / "bin").symlink_to("tools", target_is_directory=True)
        self.check("symlink")
        (self.root / "bin").unlink()
        (self.root / "lua/.git").mkdir()
        self.check("Git metadata")

    def test_index_mode(self):
        (self.root / "alias.md").symlink_to("spec/sources/test.md")
        self.git("add", ".")
        self.check("alias.md")
        self.git("rm", "--cached", "-q", "alias.md")
        self.git("update-index", "--add", "--cacheinfo", "160000," + "1" * 40 + ",nested")
        self.check("nested")

    def test_digest(self):
        self.write("lua/runner.scm", b"replacement")
        self.check("differ from the index")
        self.git("add", ".")
        self.check("SHA-256 mismatch")

    def test_provenance(self):
        self.write("spec/sources/test.md", b"  ")
        self.git("add", ".")
        self.check("missing provenance")

    def test_binary_outside_mounts(self):
        self.write("tests/unused.lua", b"\x1bLua")
        self.git("add", ".")
        self.check("binary or bytecode")
        self.write("tests/unused.lua", b"")
        self.write("tests/log.pyc", b"")
        self.git("add", "-f", ".")
        self.check("unexpected file type")
