#!/usr/bin/env python3
"""Package the base runtime and play an idle-seat skirmish from the extracted ZIP."""

import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path
from types import SimpleNamespace
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from compare_rts_traces import read_log, validate
from crossplay import container
from evidence import CODE, check, sha
from package_check import check_package, manifest
from verify import process

# The commander is lost before the time limit. Request exactly the number of
# simulated ticks so the completion marker, trace and victory event must agree.
TICKS = 6020
NOMADS_TICKS = 4480
OPTIONS = [
    "--headless",
    "--game-type",
    "base",
    "--map",
    "/maps/cinder/cinder_scenario.lua",
    "--armies",
    "2",
    "--teams",
    "2",
    "--seed",
    "17",
    "--fog",
    "none",
    "--player",
    "1",
    "--ticks",
    str(TICKS),
]


def pack(source, dest, files):
    with ZipFile(dest, "x", compression=ZIP_DEFLATED) as z:
        for name in sorted(files):
            info = ZipInfo("faf-game/" + name)
            info.external_attr = 0o100644 << 16
            z.writestr(
                info,
                (source / name).read_bytes(),
                compress_type=ZIP_DEFLATED,
                compresslevel=7,
            )
    dest.with_suffix(".zip.sha256").write_text(
        sha(dest.read_bytes()) + "  " + dest.name + "\n"
    )


def unpack(path, out, files):
    with ZipFile(path) as z:
        check(
            z.namelist() == ["faf-game/" + key for key in sorted(files)],
            "unexpected archive members",
        )
        for name, digest in files.items():
            check(sha(z.read("faf-game/" + name)) == digest, f"wrong bytes for {name}")
        z.extractall(out)
    check(manifest(out / "faf-game") == files, "extracted files differ")


def audit(out, private=False):
    duration = NOMADS_TICKS if private else TICKS
    final = (
        ("0,1", "250,25964", "17", "2") if private else ("0,1", "0,25992", "16", "2")
    )
    peers = []
    for platform in ("native", "linux"):
        log = out / platform / "boot.log"
        text = log.read_text()
        trace = read_log(log, duration)
        validate(log, trace, SimpleNamespace(ticks=duration, mode="scenario"))
        identity = CODE.findall(text)
        check(
            len(identity) == 1 and identity[0][1] != "00000000",
            "missing build identity",
        )
        check(
            re.findall(r"FRONT army=(\d+) team=(\d+) x=\d+ z=\d+ ai=(\w+)", text)
            == [("1", "1", "false"), ("2", "2", "true")],
            "wrong players",
        )
        check(
            re.findall(r"game over tick=(\d+)", text) == [str(duration)],
            "wrong game over tick",
        )
        if private:
            rosters = re.findall(r"FRONT roster=(\w+) army=(\d+) deployed=(\S+)", text)
            check(
                [(r[0], r[1]) for r in rosters] == [("nomads", "1"), ("kiln", "2")]
                and {
                    "xno0001",
                    "xnl0001",
                    "xnl0105",
                    "xnl0201",
                    "xnb0101",
                    "xnb1101",
                    "xnb1103",
                }.issubset(rosters[0][2].split(",")),
                "missing mixed deployment",
            )
        rows = re.findall(
            r"FRONT tick=(\d+) leaders=(\d+,\d+) hp=(\d+,\d+) units=(\d+) winner=(\w+)",
            text,
        )
        check(
            [int(r[0]) for r in rows] == [*range(100, duration, 100), duration],
            "missing observations",
        )
        check(
            all(r[-1] == "nil" for r in rows[:-1]) and rows[-1][1:] == final,
            "unexpected outcome",
        )
        peers.append((trace.ticks, identity[0], rows))
    check(peers[0] == peers[1], "standalone traces or gameplay differ")
    trace, ident, rows = peers[0]
    return {
        "ticks": duration,
        "winner": 2,
        "code": ident[1],
        "trace": sha("".join(trace).encode()),
        "observations": sha(json.dumps(rows).encode()),
    }


def run(root, args, private=False):
    root = root.resolve()
    duration = NOMADS_TICKS if private else TICKS
    options = OPTIONS.copy()
    options[-1] = str(duration)
    if private:
        options.extend(["--faction", "1=nomads", "--faction", "2=kiln"])
        data = root / "nomads"
        files = manifest(data)
        check(
            files
            == json.loads((root / "nomads-provenance.json").read_text())["package"],
            "Nomads files changed",
        )
    else:
        data = root / "runtime"
        files = check_package(data)
    archive = root / ("faf-game-nomads-dev.zip" if private else "faf-game.zip")
    if not archive.exists():
        pack(data, archive, files)
    out = root / ("nomads-standalone" if private else "standalone")
    with tempfile.TemporaryDirectory() as tmp:
        temp = Path(tmp).resolve()
        unpack(archive, temp, files)
        game = temp / "faf-game"
        for name in ("native", "linux"):
            directory = out / name
            directory.mkdir(parents=True, exist_ok=False)
            path = directory / "boot.log"
            if name == "native":
                (directory / "home").mkdir()
                with process(
                    args.engine.resolve(), game, path, [], options=options
                ) as child:
                    check(child.wait(timeout=90) == 0, "failed native boot")
            else:
                cmd = [
                    *container(args, game, directory, ticks=duration),
                    args.image,
                    "/usr/local/bin/rts",
                    *options,
                    "--game-dir=/candidate",
                    "--log=/out/boot.log",
                ]
                with path.with_suffix(".console").open("wb") as log:
                    subprocess.run(
                        cmd,
                        check=True,
                        stdin=subprocess.DEVNULL,
                        stdout=log,
                        stderr=subprocess.STDOUT,
                        timeout=90,
                    )
    result = audit(out, private)
    result.update(
        package=files,
        archive=sha(archive.read_bytes()),
        engines=[sha(p.read_bytes()) for p in (args.engine, args.linux_engine)],
    )
    (out / "report.json").write_text(json.dumps(result, indent=2) + "\n")
    print(archive, result["ticks"], result["code"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for opt in ("engine", "linux-engine", "run"):
        parser.add_argument("--" + opt, type=Path, required=True)
    parser.add_argument("--image", default="faf-game-check")
    parser.add_argument("--private-nomads", action="store_true")
    args = parser.parse_args()
    run(args.run, args, args.private_nomads)
