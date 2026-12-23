#!/usr/bin/env python3
"""Check a runtime tree against a clean build and scan for identical reference files."""

import argparse
import hashlib
import json
import tempfile
from pathlib import Path
from zipfile import ZipFile

import build


def files(root):
    if root.is_symlink() or not root.is_dir():
        raise ValueError(f"expected real directory {root}")
    for path in sorted(root.rglob("*")):
        if path.is_symlink() or not (path.is_dir() or path.is_file()):
            raise ValueError(f"non-regular entry {path}")
        if path.is_file():
            yield path


def manifest(root):
    return {
        p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in files(root)
    }


def check_package(root):
    with tempfile.TemporaryDirectory() as tmp:
        expected = build.build(Path(tmp) / "package")
    actual = manifest(root)
    if actual != expected:
        changed = sorted(k for k in set(actual) | set(expected) if actual.get(k) != expected.get(k))
        raise ValueError(f"package differs from audited inputs {changed}")
    with ZipFile(root / "gamedata/units.scd") as archive:
        expected_members = build.unit_files()
        if archive.namelist() != list(expected_members):
            raise ValueError("unexpected archive contents")
        for name in archive.namelist():
            if archive.read(name) != expected_members[name]:
                raise ValueError(f"wrong unit source {name}")
    return actual


def scan(root, reference):
    # A length mismatch rules out equality, so large audio and video files
    # never need to be read. Compare the actual bytes for matching sizes.
    by_length = {}

    def add(name, data):
        if not data:
            raise ValueError(f"empty input {name}")
        by_length.setdefault(len(data), []).append((name, data))

    for p in files(root):
        add(str(p), p.read_bytes())
    with ZipFile(root / "gamedata/units.scd") as archive:
        for name in archive.namelist():
            add(name, archive.read(name))

    hits, loose, entries, archives = [], 0, 0, 0

    def compare(name, data):
        for item, content in by_length[len(data)]:
            if content == data:
                hits.append([item, name])

    for path in files(reference):
        loose += 1
        if path.stat().st_size in by_length:
            compare(str(path), path.read_bytes())
        if path.suffix.lower() in (".scd", ".zip"):
            archives += 1
            with ZipFile(path) as archive:
                for info in archive.infolist():
                    if info.is_dir():
                        continue
                    entries += 1
                    if info.file_size in by_length:
                        compare(str(path) + "/" + info.filename, archive.read(info))
    if not entries or not archives:
        raise ValueError("no reference archive entries checked")
    if hits:
        raise ValueError(f"identical reference content {hits}")
    return {
        "loose_files": loose,
        "archives": archives,
        "archive_entries": entries,
        "identical_files": hits,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path)
    parser.add_argument("--reference", type=Path)
    args = parser.parse_args()
    result = {"files": check_package(args.package)}
    if args.reference:
        result["exact_match_scan"] = scan(args.package, args.reference)
    print(json.dumps(result, sort_keys=True, indent=2))
