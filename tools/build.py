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
    drivers = [entry for entry in entries if entry["file"].endswith("/headless/LiveLockstep.cpp")]
    if len(drivers) != 1 or Path(drivers[0]["directory"]).resolve() != build:
        raise ValueError("Expected one LiveLockstep.cpp entry in this build directory")
    compile_args = shlex.split(drivers[0]["command"])
    if "-DSCFA_HEADLESS_LIVE=1" not in compile_args:
        raise ValueError("Configure scfa-re with SCFA_HEADLESS_LIVE=ON")
    output = compile_args.index("-o") + 1
    native = compile_args[output]
    compile_args[output] = str(scratch / "seat.o")
    compile_args[compile_args.index(drivers[0]["file"])] = str(Path(__file__).with_name("seat.cpp").resolve())

    # The single-config CMake Ninja generator lists every input in link order.
    ninja = (build / "build.ninja").read_text()
    rule = re.search(r"^build headless: CXX_EXECUTABLE_LINKER\S* (.*)((?:\n  .*)+)", ninja, re.M)
    if not rule:
        raise ValueError("Expected a headless executable in a single-config CMake Ninja build")
    objects = shlex.split(rule[1].partition(" |")[0])
    if objects.count(native) != 1:
        raise ValueError("The link step does not name the live driver exactly once")
    objects[objects.index(native)] = compile_args[output]
    fields = dict(re.findall(r"^  (\w+) = (.*)", rule[2], re.M))
    flags = shlex.split(fields["FLAGS"] + " " + fields.get("LINK_FLAGS", ""))
    libraries = shlex.split(fields.get("LINK_PATH", "") + " " + fields["LINK_LIBRARIES"])
    link_args = [compile_args[0], *flags, *objects, "-o", str(scratch / "yard-headless"), *libraries]
    return compile_args, link_args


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
