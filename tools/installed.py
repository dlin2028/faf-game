"""Prepare a private Switchyard profile that runs the installed simulation."""

import argparse
import json
import os
from pathlib import Path
import shutil


OVERLAY = (
    "lua/RuleInit.lua",
    "lua/SessionInit.lua",
    "lua/runner.lua",
    "lua/runner.scm",
    "maps/switchyard/switchyard.scmap",
    "maps/switchyard/switchyard_save.lua",
    "maps/switchyard/switchyard_scenario.lua",
    "maps/switchyard/switchyard_script.lua",
)


def prepare_installed(root: Path, install: Path, work: Path) -> Path:
    """Stage only the shared game files and headless adapters in a new directory."""
    work = Path(work).resolve()
    install = Path(os.path.abspath(install))
    root = Path(root)
    for directory in (work, install):
        if any(c in "*?" or ord(c) < 32 for c in directory.as_posix()):
            raise ValueError(f"Unsupported character in mount path {directory}")

    work.mkdir(mode=0o700, parents=True)
    overlay = work / "overlay"
    for name in OVERLAY:
        target = overlay / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(root / name, target)
    hook = overlay / "switchyard-headless/lua/globalInit.lua"
    hook.parent.mkdir(parents=True)
    textures = (root / "adapter/headless.lua").read_bytes()
    categories = (root / "adapter/categories.lua").read_bytes()
    hook.write_bytes(textures + b"\n" + categories)

    mounts = (overlay, install / "gamedata/*.scd", install)
    lines = ["path = {"]
    for directory in mounts:
        path = json.dumps(directory.as_posix(), ensure_ascii=False)
        lines.append(f'    {{dir = {path}, mountpoint = "/"}},')
    lines.extend(["}", 'hook = {"/schook", "/switchyard-headless"}', "protocols = {}"])
    init = work / "init.lua"
    init.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return init


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1],
                        help="Switchyard data directory")
    parser.add_argument("--install", type=Path, required=True, help="Local game installation")
    parser.add_argument("--out", type=Path, required=True, help="New private profile directory")
    args = parser.parse_args()
    try:
        print(prepare_installed(args.root, args.install, args.out))
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
