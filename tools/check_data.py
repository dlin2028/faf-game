"""Check the staged Switchyard tree and the directories exposed at runtime."""

import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys


MOUNTS = {"bin", "lua", "maps", "web", "adapter"}
GENERATED = {
    "lua/runner.scm": ("tools/mesh.py", "build"),
    "maps/switchyard/switchyard.scmap": ("tools/terrain.py", "terrain"),
}
TEXT = {".py", ".lua", ".bp", ".md", ".json", ".html", ".css", ".js", ".sh",
        ".toml", ".yml", ".yaml", ".ini", ".cfg", ".cpp", ".h"}
ROOT_TEXT = {".gitignore", ".gitattributes", "Makefile", "LICENSE"}
EXCLUDE = {".git", ".audit", "game", "build", "dist", "__pycache__"}
MANIFEST = "spec/sources.json"


def tracked_files():
    if not Path(".git").exists():
        raise ValueError("run in the Switchyard Git root")
    index = subprocess.check_output(["git", "ls-files", "--stage", "-z"])
    files = {}
    for record in index.decode().split("\0")[:-1]:
        header, name = record.split("\t", 1)
        mode, blob, stage = header.split()
        path = Path(name)
        if mode not in {"100644", "100755"} or stage != "0":
            raise ValueError(f"{name}: link, submodule or unresolved index entry")
        if not re.fullmatch(r"[A-Za-z0-9_./-]+", name) or EXCLUDE.intersection(name.lower().split("/")):
            raise ValueError(f"{name!r}: unsafe package path")
        if any(p.is_symlink() for p in (path, *path.parents)) or not path.is_file():
            raise ValueError(f"{name}: expected a regular file without symlinks")
        data = path.read_bytes()
        digest = hashlib.sha1 if len(blob) == 40 else hashlib.sha256
        if digest(f"blob {len(data)}\0".encode() + data).hexdigest() != blob:
            raise ValueError(f"{name}: working bytes differ from the index")
        if name not in GENERATED:
            if path.suffix not in TEXT and name not in ROOT_TEXT:
                raise ValueError(f"{name}: unexpected file type")
            if re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]", data.decode()):
                raise ValueError(f"{name}: binary or bytecode")
        files[name] = data
    return files


def check_directory(directory, files):
    if directory.is_symlink() or not directory.is_dir():
        raise ValueError(f"{directory}: expected a directory without symlinks")
    for path in directory.iterdir():
        if path.name.lower() == ".git" or path.is_symlink():
            raise ValueError(f"{path}: Git metadata or symlink")
        if path.is_dir():
            check_directory(path, files)
        elif path.as_posix() not in files:
            raise ValueError(f"{path}: untracked runtime file")


def unique_keys(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError(f"{MANIFEST}: duplicate key")
    return obj


def check():
    files = tracked_files()
    for mount in MOUNTS:
        if os.path.lexists(mount):
            check_directory(Path(mount), files)
    runtime = {name for name in files if name.split("/")[0].lower() in MOUNTS}
    manifest = json.loads(files[MANIFEST], object_pairs_hook=unique_keys)
    if not isinstance(manifest, dict):
        raise ValueError(f"{MANIFEST}: expected an object")
    if runtime != manifest.keys():
        raise ValueError(f"{MANIFEST}: check {sorted(runtime ^ manifest.keys())}")
    for name, entry in manifest.items():
        if not isinstance(entry, dict) or entry.keys() != {"sha256", "source"}:
            raise ValueError(f"{name}: expected sha256 and source")
        source = entry["source"]
        if (not isinstance(source, str) or not re.fullmatch(r"spec/sources/[\w.-]+\.md", source)
                or not files.get(source, b"").strip()):
            raise ValueError(f"{name}: missing provenance document")
        if hashlib.sha256(files[name]).hexdigest() != entry["sha256"]:
            raise ValueError(f"{name}: SHA-256 mismatch")
    for name, (script, function) in GENERATED.items():
        if script not in files or name not in files:
            raise ValueError(f"require {script} and {name}")
        command = f"import runpy, sys; sys.stdout.buffer.write(runpy.run_path('{script}')['{function}']())"
        if subprocess.check_output([sys.executable, "-IB", "-c", command]) != files[name]:
            raise ValueError(f"{name}: differs from {script}")
    print(f"Checked {len(files)} tracked files and {len(runtime)} runtime digests.")


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parents[1])
    try:
        check()
    except (KeyError, ValueError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f"Package check failed: {error}")
