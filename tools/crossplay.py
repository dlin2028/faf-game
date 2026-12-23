#!/usr/bin/env python3
"""Check Linux standalone boot and two-way live play with the same independent package on both machines."""

import argparse
import json
import subprocess
from pathlib import Path

import crossing
import duel
import production
import reactor
import ui_session
from bridge import endpoint, pump
from evidence import OPTIONS, TICKS, check, compare, inspect, sha
from verify import Matrix, process, ready


def container(args, candidate, output, ticks=TICKS):
    return [
        "docker",
        "run",
        "-i",
        "--rm",
        "--network=none",
        "--read-only",
        "--tmpfs=/tmp",
        "-e",
        "HOME=/tmp",
        "-e",
        "RTS_NET_IROH=0",
        "-e",
        f"RTS_TRACE_TICKS=1-{ticks}",
        "-v",
        f"{candidate}:/candidate:ro",
        "-v",
        f"{output}:/out",
        "-v",
        f"{args.linux_engine.resolve()}:/usr/local/bin/rts:ro",
    ]


def crossplay(args, matrix, order, driver, mounts):
    directory = matrix.out / order
    directory.mkdir()
    a = matrix.out / (order + "-native.log")
    b = directory / "linux.log"
    with endpoint() as link:
        host = ["--net-host", "2"]
        native_role = (
            host
            if order == "native-host"
            else ["--net-join", "127.0.0.1:" + str(link.getsockname()[1])]
        )
        linux_role = (
            host if order == "linux-host" else ["--net-join", "127.0.0.1:29000"]
        )
        command = [
            *container(args, matrix.root["B"], directory),
            *mounts,
            "-v",
            f"{Path(__file__).resolve().with_name('bridge.py')}:/bridge.py:ro",
            args.image,
            "python3",
            "/bridge.py",
            "/usr/local/bin/rts",
            *matrix.options,
            "--game-dir=/candidate",
            "--log=/out/linux.log",
            "--record=/out/linux.rtsreplay",
            "--net-name",
            "linux",
            *driver,
            "--net-port",
            "29001",
            *linux_role,
        ]
        opts = [
            *native_role,
            "--net-name",
            "native",
            *driver,
            "--net-port",
            "0",
            f"--record={a.with_suffix('.rtsreplay')}",
        ]
        with b.with_suffix(".console").open("wb") as console:
            other = subprocess.Popen(
                command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=console
            )
            try:
                if order == "linux-host":
                    ready(other, b)
                with process(
                    matrix.engines[0],
                    matrix.root["B"],
                    a,
                    opts,
                    options=matrix.options,
                ) as native:
                    # Let the engine reserve its own port atomically. A port
                    # sampled on a temporary socket can already be in use
                    # by the time the second peer starts.
                    address = ready(native, a, joining=order == "linux-host")
                    native_port = int(address.rsplit(":", 1)[1])
                    pump(link, native_port, other.stdout, other.stdin, other)
                    check(
                        native.wait(timeout=90) == 0, f"native engine failed, see {a}"
                    )
                    check(other.wait(timeout=30) == 0, f"Linux engine failed, see {b}")
            finally:
                if other.poll() is None:
                    other.kill()
                other.wait()
    replay = a.with_suffix(".rtsreplay")
    playback_options = OPTIONS
    case = args.case
    if case:
        results = [
            ui_session.inspect(
                matrix,
                case,
                path,
                who,
                "network",
                path.with_suffix(".rtsreplay"),
                order + ("-native" if path == a else "-linux"),
            )
            for path, who in zip((a, b), "BB")
        ]
        check(results[0] == results[1], f"{order} cross-platform live mismatch")
        path = matrix.out / f"{order}-play-native.log"
        playback_options = [
            "--headless",
            "--game-type",
            "base",
            "--ticks",
            str(case.ticks),
        ]
        with process(
            matrix.engines[0],
            matrix.root["B"],
            path,
            [f"--replay={replay}"],
            options=playback_options,
        ) as proc:
            check(proc.wait(timeout=60) == 0, f"native replay failed {path}")
        check(
            ui_session.inspect(matrix, case, path, "B", "replay", replay) == results[0],
            "native combat replay differs",
        )
    else:
        results = [inspect(p, "network", p.with_suffix(".rtsreplay")) for p in (a, b)]
        compare(*results)
        for who, result in zip(("native", "linux"), results):
            check(matrix.codes["B"] == result.stats["code"], "wrong game identity")
            matrix.report["runs"][order + "-" + who] = result.stats
        compare(results[1], matrix.offline(order + "-play-native", "B", replay))
    # Feed the *same* native recording to the Linux candidate, in a fresh
    # offline container without the bridge, the reference or a map vault.
    playback = matrix.out / (order + "-play-linux")
    playback.mkdir()
    log = playback / "linux.log"
    cmd = [
        *container(args, matrix.root["B"], playback),
        *mounts,
        "-v",
        f"{replay}:/match.rtsreplay:ro",
        args.image,
        "/usr/local/bin/rts",
        *playback_options,
        "--game-dir=/candidate",
        "--replay=/match.rtsreplay",
        "--log=/out/linux.log",
    ]
    with log.with_suffix(".console").open("wb") as console:
        subprocess.run(
            cmd,
            stdin=subprocess.DEVNULL,
            stdout=console,
            stderr=subprocess.STDOUT,
            timeout=60,
            check=True,
        )
    if case:
        result = ui_session.inspect(
            matrix, case, log, "B", "replay", replay, order + "-play-linux"
        )
        check(result == results[0], "Linux combat replay differs")
        print(
            f"{order} cross-platform {case.script}, {case.ticks} ticks and both playbacks agree",
            flush=True,
        )
        return
    result = inspect(log, "replay", replay)
    check(
        result.stats["code"] == matrix.codes["B"],
        "unexpected package in Linux playback",
    )
    matrix.report["runs"][order + "-play-linux"] = result.stats
    compare(results[0], result)
    print(
        f"{order} cross-platform live   {results[0].stats['score']}   {TICKS} ticks",
        flush=True,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("engine", "linux-engine", "reference", "out"):
        parser.add_argument("--" + arg, required=True, type=Path)
    parser.add_argument("--image", default="faf-game-check")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--crossing",
        action="store_const",
        const=crossing.CASE,
        dest="case",
        help="run the two-wave courier combat scenario",
    )
    mode.add_argument(
        "--duel",
        action="store_const",
        const=duel.CASE,
        dest="case",
        help="run the commander duel with two fire orders per player",
    )
    mode.add_argument(
        "--reactor",
        action="store_const",
        const=reactor.CASE,
        dest="case",
        help="continue the commander duel through both deaths",
    )
    mode.add_argument(
        "--production",
        action="store_const",
        const=production.CASE,
        dest="case",
        help="build two factories and launch four workers",
    )
    args = parser.parse_args()
    args.other_engine = None
    matrix = Matrix(args)
    matrix.report["scope"] = "B vs B across platforms with offline A control"
    matrix.report["engines"][1] = sha(args.linux_engine.read_bytes())
    ref = matrix.offline("idle-A", "A")
    # The standalone container gets only the Linux executable, a clean
    # package and a new empty output directory. No relay or replay.
    directory = matrix.out / "isolated"
    directory.mkdir()
    log = directory / "boot.log"
    cmd = [
        *container(args, matrix.root["B"], directory),
        args.image,
        "/usr/local/bin/rts",
        *OPTIONS,
        "--game-dir=/candidate",
        "--log=/out/boot.log",
    ]
    with log.with_suffix(".console").open("wb") as console:
        subprocess.run(
            cmd,
            stdin=subprocess.DEVNULL,
            stdout=console,
            stderr=subprocess.STDOUT,
            timeout=60,
            check=True,
        )
    compare(ref, matrix.collect(log, "B", "scenario"))
    check(matrix.codes["A"] != matrix.codes["B"], "need different games")
    driver, mounts = ["--net-bot"], []
    if args.case:
        scenario, driver = ui_session.prepare(matrix, args.case)
        # Replay headers preserve the absolute test script path.
        mounts = ["-v", f"{scenario}:{scenario}:ro"]
        matrix.report["playback_engines"] = matrix.report["engines"]
    for order in ("native-host", "linux-host"):
        crossplay(args, matrix, order, driver, mounts)
    if args.case:
        ui_session.finish(matrix)
        return
    (matrix.out / "report.json").write_text(
        json.dumps(matrix.report, indent=2, sort_keys=True) + "\n"
    )


if __name__ == "__main__":
    main()
