"""Replay the reference test inputs on the isolated Linux and Intel builds."""

import argparse
import json
import re
import subprocess
from pathlib import Path
from types import SimpleNamespace

import nomads_check as trials
from compare_rts_traces import read_log, validate
from crossplay import container
from evidence import CODE, check, different_tick, sha
from package_check import manifest
from verify import process

PLATFORMS = {"intel": ("macOS", "x86_64"), "linux": ("Linux", "aarch64")}


def trial(root, args, case, platform):
    candidate = root / "nomads"
    folder = root / "nomads-platforms" / platform
    script = root / "nomads-check" / (case + ".lua")
    log = folder / (case + ".log")
    opts = trials.options(case)
    if platform == "intel":
        with process(
            args.intel_engine.resolve(),
            candidate,
            log,
            [f"--script={script}"],
            options=opts,
        ) as p:
            check(p.wait(timeout=90) == 0, f"failed {case} on Intel")
    else:
        # Mount only the independent trial script, the development data
        # and this platform's output folder. No original installation.
        command = [
            *container(args, candidate, folder, ticks=trials.duration(case)),
            "-v",
            f"{script}:/trial.lua:ro",
            args.image,
            "/usr/local/bin/rts",
            *opts,
            "--game-dir=/candidate",
            f"--log=/out/{log.name}",
            "--script=/trial.lua",
        ]
        with log.with_suffix(".console").open("wb") as console:
            subprocess.run(
                command,
                check=True,
                stdin=subprocess.DEVNULL,
                stdout=console,
                stderr=subprocess.STDOUT,
                timeout=90,
            )


def check_launch(text, case, platform):
    launched = re.findall(r"launched args=(\[.*\])", text)
    check(len(launched) == 1, "missing simulation arguments")
    args = json.loads(launched[0])[1:]
    opts = trials.options(case)
    check(args[: len(opts)] == opts, "wrong platform scenario or seed")
    rest = args[len(opts) :]
    if platform == "intel":
        # Re-audits can be performed after moving the evidence directory.
        check(rest and rest[0].startswith("--game-dir=/"), "missing game directory")
        base = Path(rest[0].split("=", 1)[1]).parent
        expected = [
            f"--game-dir={base}/nomads",
            f"--log={base}/nomads-platforms/intel/{case}.log",
            f"--script={base}/nomads-check/{case}.lua",
        ]
    else:
        expected = [
            "--game-dir=/candidate",
            f"--log=/out/{case}.log",
            "--script=/trial.lua",
        ]
    check(rest == expected, "unexpected simulation inputs")


def inspect(root, case, platform, baseline):
    limit = trials.duration(case)
    log = root / "nomads-platforms" / platform / (case + ".log")
    text = log.read_text()
    os_name, arch = PLATFORMS[platform]
    check(
        re.findall(r'diagnostics: system .*? os=(\w+).*? arch="(\w+)"', text)
        == [(os_name, arch)],
        "unexpected platform",
    )
    check(
        CODE.findall(text) == [(baseline["B"]["build"], baseline["B"]["code"])],
        "unexpected package identity",
    )
    check_launch(text, case, platform)
    run = read_log(log, limit)
    validate(log, run, SimpleNamespace(ticks=limit, mode="scenario"))
    check(
        re.findall(r"game over tick=(\d+)", text) == [str(limit)], "missing game over"
    )
    samples = trials.samples(text, case)
    result = {"log": trials.digest(log), "ticks": limit}
    for side in "AB":
        ref = root / "nomads-check" / f"{case}-{side}1.log"
        ticks = read_log(ref, limit).ticks
        rows = trials.samples(ref.read_text(), case)
        check(
            sha("".join(ticks).encode()) == baseline[side]["trace"]
            and sha(json.dumps(rows).encode()) == baseline[side]["observations"],
            "changed baseline",
        )
        result[side] = {
            "trace": different_tick(ticks, run.ticks, limit),
            "observation": different_tick(rows, samples, limit),
        }
    return result


def audit(root):
    source = root / "nomads-check/report.json"
    baseline = json.loads(source.read_text())
    check(baseline["package"] == manifest(root / "nomads"), "different Nomads build")
    check(set(baseline["runs"]) == set(trials.CASES), "incomplete reference cases")
    for case in trials.CASES:
        check(
            (root / "nomads-check" / f"{case}.lua").read_text() == trials.driver(case),
            "scenario changed",
        )
    return {
        "baseline": trials.digest(source),
        "platforms": {
            key: {
                case: inspect(root, case, key, baseline["runs"][case])
                for case in trials.CASES
            }
            for key in PLATFORMS
        },
    }


def passed(row):
    return all(
        row[side][key] is None for side in "AB" for key in ("trace", "observation")
    )


def run(root, args):
    folder = root / "nomads-platforms"
    folder.mkdir()
    baseline = json.loads((root / "nomads-check/report.json").read_text())
    check(baseline["package"] == manifest(root / "nomads"), "different Nomads package")
    for platform in PLATFORMS:
        out = folder / platform
        out.mkdir()
        (out / "home").mkdir()
        for case in trials.CASES:
            check(
                (root / "nomads-check" / f"{case}.lua").read_text()
                == trials.driver(case),
                "unverified trial",
            )
            trial(root, args, case, platform)
    data = audit(root)
    data["engines"] = {
        key: trials.digest(getattr(args, key + "_engine")) for key in PLATFORMS
    }
    (folder / "report.json").write_text(
        json.dumps(data, sort_keys=True, indent=2) + "\n"
    )
    failures = 0
    for platform, runs in data["platforms"].items():
        bad = [case for case, row in runs.items() if not passed(row)]
        failures += len(bad)
        print(
            platform, len(runs) - len(bad), "of", len(runs), "matched. Differences", bad
        )
    return int(bool(failures))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("run", "intel-engine", "linux-engine"):
        parser.add_argument("--" + key, type=Path, required=True)
    parser.add_argument("--image", default="faf-game-check")
    args = parser.parse_args()
    raise SystemExit(run(args.run.resolve(), args))
