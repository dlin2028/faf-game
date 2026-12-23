"""Exercise headless session services with the standalone Switchyard data."""

import argparse
from contextlib import ExitStack
import os
from pathlib import Path
import re
import subprocess
import tempfile


SESSION = """__language = "US"
local marker = {}
assert(GetPreference("missing", marker) == marker)
assert(GetPreference("missing") == nil)
assert(HasLocalizedVO("XX") == false)
AudioSetLanguage("XX")
assert(type(__active_mods) == "table")
assert(type(__blueprints) == "table")
local cache = CreatePrefetchSet()
cache:Update({d3d_textures={"/invalid.dds"}, batch_textures={}, models={}, anims={}})
cache:Reset()
local ok, message = pcall(function() cache:Update({unrecognized_kind={}}) end)
assert(not ok and string.find(message, "unrecognized_kind"))
LOG("SESSION_PROBE_OK")
"""


def verify(folder, stage, output, expected=None):
    log = (folder / f"{stage}.log").read_text()
    trace = (folder / f"{stage}.tsv").read_text().replace("\\", "/")
    summary = "beats=1502 last-beat=1501 game-over=True desync-reports=0 digests=1502"
    if summary not in output or "crash=False" not in output or "SESSION_PROBE_OK" not in log:
        raise ValueError(f"{stage} failed\n{output}\n{log[-1800:]}")
    if not re.search(r"^open .*/maps/switchyard/switchyard\.scmap$", trace, re.M):
        raise ValueError(f"{stage} did not read the external map")
    digests = (folder / f"{stage}.txt").read_text().splitlines()
    if len(digests) != 1502 or any(not re.fullmatch(f"{i} (?!0{{32}})[0-9a-f]{{32}}", row)
                                   for i, row in enumerate(digests)):
        raise ValueError(f"Invalid digests for {stage}")
    if expected is not None and digests != expected:
        raise ValueError(f"{stage} diverged")
    return digests


def check(project, engine, run):
    init = run / "init.lua"
    init.write_text('path = {{dir = InitFileDir .. "/lua", mountpoint = "/lua"}}\n')
    lua = run / "lua"
    lua.mkdir()
    for entry in (project / "lua").iterdir():
        if entry.name != "SessionInit.lua":
            (lua / entry.name).symlink_to(entry)
    (lua / "SessionInit.lua").write_text(SESSION)
    map_dir = project / "maps/switchyard"
    common = [engine, "/notelemetry", "/prefs", "probe.prefs", "--checksum-period", "1"]
    mount = ["/init", init, "--extra-map", map_dir]
    env = dict(os.environ)
    env.pop("SWITCHYARD_FD", None)

    with ExitStack() as cleanup:
        jobs = {}
        for seat in range(2):
            folder = run / str(seat)
            folder.mkdir()
            command = [
                *common, *mount, "/log", "live.log", "--disk-trace", "live.tsv",
                "--live-match", project / "spec/launch.lua", "--live-uid", str(101 + seat),
                "--live-bind", "127.0.0.1", "--live-signal-dir", run / "signals",
                "--pace", "5", "--digests", "live.txt", "--record", folder / "run.scfareplay",
            ]
            with (folder / "out").open("wb") as out:
                process = subprocess.Popen(command, cwd=folder, env={**env, "HOME": str(folder)},
                                           stdout=out, stderr=subprocess.STDOUT)
            cleanup.callback(process.wait)
            cleanup.callback(process.terminate)
            jobs[folder] = process
        reference = None
        for folder, process in jobs.items():
            code = process.wait(timeout=40)
            output = (folder / "out").read_text()
            if code:
                raise ValueError(f"Live process exited {code}\n{output}")
            reference = verify(folder, "live", output, reference)

    for folder in jobs:
        playback = [*common, "--replay", folder / "run.scfareplay", "/log", "replay.log",
                    "--disk-trace", "replay.tsv", "--digests", "replay.txt"]
        options = dict(cwd=folder, env={**env, "HOME": str(folder)}, timeout=20,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        replay = subprocess.run([*playback, *mount], **options)
        if replay.returncode:
            raise ValueError(replay.stdout)
        verify(folder, "replay", replay.stdout, reference)

    for setup, directory, reason in [
        (project / "bin/SupComDataPath.lua", map_dir, "already exists"),
        (init, project / "maps", "single map directory"),
    ]:
        reject = subprocess.run([*playback, "/init", setup, "--extra-map", directory], **options)
        if reject.returncode != 4 or reason not in reject.stdout:
            raise ValueError(f"Expected mount rejection for {directory}\n{reject.stdout}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, default=Path.cwd())
    parser.add_argument("--engine", type=Path, default=Path(".local/yard-headless"))
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(dir=args.engine.resolve().parent) as scratch:
        check(args.project.resolve(), args.engine.resolve(), Path(scratch))
    print("Session checks passed on two peers and both replays. Both invalid map mounts failed.")
