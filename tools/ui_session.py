"""Verify lockstep sessions driven from the two players' UI VMs."""

import argparse
import json
import re
from dataclasses import dataclass
from pathlib import Path
from types import SimpleNamespace
from typing import Callable

import build
from compare_rts_traces import read_log, validate
from evidence import CODE, OPTIONS, check, compare, sha
from verify import Matrix, process


@dataclass(frozen=True)
class Scenario:
    script: str
    driver: str
    ticks: int
    sent_per_peer: int
    orders: Callable
    audit: Callable


def inspect(matrix, case, path, who, mode, recording, key=None):
    trace = read_log(path, case.ticks)
    sent = validate(path, trace, SimpleNamespace(mode=mode, ticks=case.ticks))
    text = path.read_text()
    identity = CODE.findall(text)
    check(
        len(identity) == 1 and identity[0][1] == matrix.codes[who],
        f"wrong game in {path}",
    )
    check(
        re.findall(r"game over tick=(\d+)", text) == [str(case.ticks)],
        f"bad game end in {path}",
    )
    records, times = case.orders(recording)
    observations, summary = case.audit(text, times)
    # Preserve every headless UI diagnostic. A stock base UI can report
    # callback errors even after a command reached the network.
    warnings = re.findall(r"WARN .*?headless_ui: (.+)", text)
    if who == "B":
        check(not warnings, f"candidate UI warning in {path}: {warnings[:1]}")
    info = {
        "package": who,
        "code": matrix.codes[who],
        "build": identity[0][0],
        "trace_sha256": sha("".join(trace.ticks).encode()),
        "ticks": case.ticks,
        "orders": records,
        **summary,
        "observations_sha256": sha(json.dumps(observations).encode()),
        "ui_warnings": warnings,
    }
    if mode == "network":
        stats = {
            k: int(v)
            for k, v in re.findall(r"(\w+):\s*(\d+)(?=[, }])", trace.totals[0])
        }
        check(
            sent == case.sent_per_peer
            and stats["turns_sent"] == case.ticks
            and stats["checksums_matched"] >= case.ticks - 100
            and text.count("net harness: launched") == 1,
            f"wrong network counters in {path}",
        )
        info["network"] = stats
    else:
        check(trace.replays == [len(records)], f"missing commands in replay {path}")
    matrix.report["runs"][key or path.stem] = info
    return trace.ticks, records, observations


def prepare(matrix, case):
    scenario, driver = [
        build.ROOT / "tests" / name for name in (case.script, case.driver)
    ]
    options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
    options[0] = "--headless-with-ui"
    options[-1] = str(case.ticks)
    files = {p.name: sha(p.read_bytes()) for p in (scenario, driver)}
    matrix.fixture = sha(
        json.dumps([options, matrix.maps, files], sort_keys=True).encode()
    )
    matrix.report.update(fixture=matrix.fixture, scripts=files)
    matrix.options = [*options, "--script", str(scenario)]
    return scenario, ["--ui-lua", driver.read_text()]


def run(matrix, case, playback=None):
    compare(*(matrix.offline("idle-" + who, who, i=i) for i, who in enumerate("AB")))
    check(matrix.codes["A"] != matrix.codes["B"], "expected distinct packages")
    _, driver = prepare(matrix, case)
    players = [playback.resolve()] * 2 if playback else matrix.engines
    matrix.report["playback_engines"] = [sha(p.read_bytes()) for p in players]
    matrix.report["scope"] = "stock controls and two-package playback"
    for order in ("AB", "BA"):
        matrix.run_peers(order, "refused-" + order, driver)
    for order in ("AA", "BB"):
        logs, replays = matrix.run_peers(order, driver=driver)
        left, right = [
            inspect(matrix, case, p, w, "network", f)
            for p, w, f in zip(logs, order, replays)
        ]
        check(left == right, f"{order} live commands, gameplay or tick hashes differ")
        for i, who in enumerate("AB"):
            path = matrix.out / f"{order}-play-{who}.log"
            args = [f"--replay={replays[0]}"]
            with process(
                players[i],
                matrix.root[who],
                path,
                args,
                vault=matrix.vault if who == "A" else None,
                options=[
                    "--headless",
                    "--game-type",
                    "base",
                    "--ticks",
                    str(case.ticks),
                ],
            ) as proc:
                check(proc.wait(timeout=60) == 0, f"failed playback in {path}")
            check(
                inspect(matrix, case, path, who, "replay", replays[0]) == left,
                f"different replay in {path}",
            )
        print(
            f"{order}   {case.script}   {case.ticks} ticks   both playbacks agree",
            flush=True,
        )
    finish(matrix)


def finish(matrix):
    n = sum(len(r.get("ui_warnings", [])) for r in matrix.report["runs"].values())
    matrix.report.update(reference_ui_warnings=n, ui_clean=n == 0)
    print(f"Reference UI warnings recorded separately: {n}")
    (matrix.out / "report.json").write_text(
        json.dumps(matrix.report, indent=2, sort_keys=True) + "\n"
    )


def main(case, description):
    parser = argparse.ArgumentParser(description=description)
    for arg in ("engine", "reference", "out"):
        parser.add_argument("--" + arg, type=Path, required=True)
    parser.add_argument("--other-engine", type=Path)
    parser.add_argument("--playback-engine", type=Path)
    args = parser.parse_args()
    run(Matrix(args), case, args.playback_engine)
