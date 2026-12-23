#!/usr/bin/env python3
"""Link a private Switchyard driver using a completed scfa-re Ninja build."""

import argparse
import json
from pathlib import Path
import re
import shlex
import subprocess
import tempfile


def recipes(build, scratch):
    entries = json.loads((build / "compile_commands.json").read_text())
    # The single-config CMake Ninja generator lists every input in link order.
    ninja = (build / "build.ninja").read_text()
    rule = re.search(r"^build headless: CXX_EXECUTABLE_LINKER\S* (.*)((?:\n  .*)+)", ninja, re.M)
    if not rule:
        raise ValueError("Expected a headless executable in a single-config CMake Ninja build")
    objects = shlex.split(rule[1].partition(" |")[0])
    commands = []
    for source, adapter in (
        ("/headless/LiveLockstep.cpp", "seat.cpp"),
        ("/headless/HeadlessMain.cpp", "startup.cpp"),
        ("/moho/serialization/CPrefetchSet.cpp", "prefetch.cpp"),
        ("/moho/sim/Sim.cpp", "map_orders.cpp"),
    ):
        matches = [row for row in entries if row["file"].endswith(source)
                   and Path(row["directory"]).resolve() == build
                   and str(Path(row["output"]).relative_to(build)) in objects]
        if len(matches) != 1:
            raise ValueError(f"Expected one headless build entry for {source}")
        row = matches[0]
        args = shlex.split(row["command"])
        if adapter == "seat.cpp" and "-DSCFA_HEADLESS_LIVE=1" not in args:
            raise ValueError("Configure scfa-re with SCFA_HEADLESS_LIVE=ON")
        index = args.index("-o") + 1
        native = args[index]
        if objects.count(native) != 1:
            raise ValueError(f"Expected one link input for {source}")
        args[index] = str(scratch / Path(adapter).with_suffix(".o"))
        objects[objects.index(native)] = args[index]
        args[args.index(row["file"])] = str(Path(__file__).with_name(adapter).resolve())
        commands.append(args)
    fields = dict(re.findall(r"^  (\w+) = (.*)", rule[2], re.M))
    flags = shlex.split(fields["FLAGS"] + " " + fields.get("LINK_FLAGS", ""))
    libraries = shlex.split(fields.get("LINK_PATH", "") + " " + fields["LINK_LIBRARIES"])
    link_args = [commands[0][0], *flags, *objects, "-o", str(scratch / "yard-headless"), *libraries]
    return [*commands, link_args]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build", required=True, type=Path, help="path to scfa-re/build/local-live")
    build = parser.parse_args().build.resolve()
    output = Path.cwd() / ".local"
    output.mkdir(mode=0o700, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=str(output)) as temp:
        scratch = Path(temp)
        try:
            for command in recipes(build, scratch):
                subprocess.run(command, cwd=build, check=True)
        except (OSError, KeyError, ValueError) as error:
            parser.error(str(error))
        except subprocess.CalledProcessError as error:
            raise SystemExit(error.returncode) from None
        binary = scratch / "yard-headless"
        binary.chmod(0o700)
        print(binary.replace(output / binary.name))


if __name__ == "__main__":
    main()
