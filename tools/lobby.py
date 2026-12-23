#!/usr/bin/env python3
"""Exercise two stock game windows over loopback with automated UI players."""

import argparse
import json
import os
import re
import subprocess
import time
from pathlib import Path
from types import SimpleNamespace

from compare_rts_traces import ERROR, read_log, validate
from evidence import sha
from package_check import manifest

SCRIPTS = Path(__file__).resolve().parents[1] / "tests/room"
SEATS = ("host", "guest")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def launch(engine, package, folder, address):
    folder.mkdir()
    require(
        not any(c in str(folder) for c in ('"', "\n", "\r", "]]")),
        "unsafe capture path",
    )
    prefix = f"local testFolder=[[{folder}]]\n" + (SCRIPTS / "observe.lua").read_text()
    script = (
        prefix + f"local address='{address}'\n" + (SCRIPTS / "menu.lua").read_text()
    )
    (folder / "menu.lua").write_text(script)
    play = folder / "play.lua"
    play.write_text(prefix + (SCRIPTS / "play.lua").read_text())
    args = [
        engine,
        "--game-dir",
        package,
        "--game-type",
        "base",
        "--window-size",
        "1440x900",
        "--ui-scale",
        "1",
        "--log",
        folder / "game.log",
        "--ui-lua",
        script,
    ]
    with (folder / "console").open("wb") as output:
        return subprocess.Popen(
            args,
            cwd=folder,
            stdout=output,
            stderr=subprocess.STDOUT,
            env={**environment(folder), "RTS_GAME_UI_LUA": str(play)},
        )


def environment(folder):
    clean = {k: v for k, v in os.environ.items() if not k.startswith("RTS_")}
    return dict(
        clean, HOME=str(folder), XDG_DATA_HOME=str(folder / "data"), RTS_NET_IROH="0"
    )


def run_windows(engine, package, out, timeout):
    procs = []
    start = time.monotonic()
    try:
        procs.append(launch(engine, package, out / "host", ""))
        while time.monotonic() - start < timeout:
            time.sleep(0.35)
            logs = []
            for name, proc in zip(SEATS, procs):
                path = out / name / "game.log"
                log = path.read_text(errors="replace") if path.exists() else ""
                require(proc.poll() is None, f"{name} exited early, see {path}")
                issue = next((s for s in log.splitlines() if ERROR.search(s)), None)
                require(not issue, f"{name} failed in {path} with {issue}")
                logs.append(log)
            if len(logs) == 1:
                if port := re.search(r"lua: ROOM open port=(\d+)", logs[0]):
                    procs.append(
                        launch(engine, package, out / "guest", "127.0.0.1:" + port[1])
                    )
                elif time.monotonic() - start > 35:
                    raise ValueError("host did not open its lobby")
            # Returning to the menu can race the asynchronous PNG writer.
            # Terminating the host here used to leave an empty result file.
            elif all(
                log.count("front end started") >= 2
                and f"screenshot saved path={out / seat / 'result'}/" in log
                for seat, log in zip(SEATS, logs)
            ):
                return
            elif time.monotonic() - start > 55 and any(
                "lockstep: started" not in log for log in logs
            ):
                raise ValueError("lobby did not start the game")
        raise ValueError("timed out waiting for both players to return to the menu")
    finally:
        for proc in procs:
            if proc.poll() is None:
                proc.terminate()
            try:
                proc.wait(4)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()


def orders(log):
    return re.findall(r"command applied tick=\d+ line=([^\n]+)", log)


def checkpoints(log):
    return re.findall(r"lua: (FRONT tick=[^\n]+)", log)


def inspect_log(log, seat, nomads):
    problem = ERROR.search(log)
    require(not problem, f"error on seat {seat}: {problem}")
    require(
        log.count("front end started") == 2 and "lua: PRESSED Return to lobby" in log,
        "menu did not return",
    )
    require(f"lua: TEST seated {seat}" in log, "wrong local seat")
    require(
        re.findall(r"lua: FRONT army=(\d+) .* ai=false", log) == ["1", "2"],
        "expected two player seats",
    )
    roster = ["kiln", "nomads" if nomads else "kiln"]
    require(re.findall(r"lua: FRONT roster=(\w+)", log) == roster, "wrong factions")
    require(
        f"lua: ROOM launched seat={seat} version={2 if nomads else 1}" in log,
        "wrong roster version",
    )
    if nomads:
        require(
            "lua: ROSTER 2 ready=false" in log, "ready not cleared after faction change"
        )
    require(
        len(
            re.findall(
                r"lockstep: started .*local_source=" + str(seat - 1) + r"\b", log
            )
        )
        == 1,
        "wrong command source",
    )
    result = re.findall(r"lua: FRONT tick=(\d+) .*?winner=([012])\b", log)
    require(len(result) == 1, "missing or ambiguous result")
    end, winner = result[0]
    require(re.findall(r"game over tick=(\d+)", log) == [end], "wrong end tick")
    require(f"lua: TEST RESULT {seat} {winner}" in log, "incorrect player result")
    events = orders(log)
    require(len(events) == 8, f"expected eight orders, found {len(events)}")
    for i, faction in enumerate(roster):
        own = [s.split() for s in events if s.split()[1] == str(i)]
        unit = "xnl0201" if faction == "nomads" else "uel0201"
        require(
            len(own) == 4
            and own[0][4] == "7"
            and own[0][10:12] == [unit, "2"]
            and own[1][12] == "q1:1"
            and own[2][12] == "q1:-1"
            and own[3][4] == "2",
            "wrong player input",
        )
    expected_unit = "xnl0201" if nomads and seat == 2 else "uel0201"
    require(
        re.findall(r"lua: PRODUCTION (\w+) x (\d+)", log)
        == [(expected_unit, "3"), (expected_unit, "2")],
        "incorrect production queue",
    )
    stats = re.findall(r"lockstep tick=(\d+) .*?stats=Stats \{ ([^}]+) \}", log)
    require(stats, "no network statistics")
    last = 0
    previous = 0
    for tick, fields in stats:
        data = {k: int(v) for k, v in re.findall(r"(\w+): (\d+)", fields)}
        require(data.get("desyncs") == 0, "missing stats or desync")
        matched = data.get("checksums_matched", 0)
        require(
            previous < int(tick) <= int(end)
            and last < matched <= int(tick)
            and int(tick) - 5 <= matched
            and data.get("turns_received", 0) > 0,
            "incomplete live checksums",
        )
        last = matched
        previous = int(tick)
    require(
        data.get("commands_sent") == 4 and int(end) - last <= 120,
        "orders or final network statistics missing",
    )
    return {
        "winner": int(winner),
        "end": int(end),
        "last_network_sample": int(tick),
        "matched": last,
        "desyncs": 0,
        "orders": events,
        "roster": roster,
        "returned_to_menu": True,
    }


def verify(engine, package, out, *, existing_engine_hash=None):
    nomads = "Nomads=true" in (package / "lua/Variant.lua").read_text()
    live = {}
    traces = []
    gameplay = None
    filesums = {}
    images = {}
    for seat, name in enumerate(SEATS, 1):
        folder = out / name
        log = (folder / "game.log").read_text()
        live[name] = inspect_log(log, seat, nomads)
        if seat == 1:
            gameplay = checkpoints(log)
        require(
            checkpoints(log) == gameplay and orders(log) == live["host"]["orders"],
            "windowed games diverged",
        )
        ticks = live[name]["end"]
        captures = ("waiting", "ready") if seat == 1 else ("join", "paired")
        for stage in (*captures, "base", "result"):
            shots = list((folder / stage).glob("*.png"))
            require(
                len(shots) == 1
                and shots[0].read_bytes().startswith(b"\x89PNG\r\n\x1a\n"),
                f"missing {stage} capture",
            )
            images[f"{name}/{stage}"] = str(shots[0].relative_to(out))
        files = list(folder.rglob("*.rtsreplay"))
        require(len(files) == 1, f"expected one local recording in {folder}")
        raw = files[0].read_text().splitlines()
        require(
            [s for s in raw if not s.startswith("#")] == orders(log),
            "recorded orders differ",
        )
        require(raw[-1] == f"# end {ticks}", "recording missing final tick")
        replay = folder / "playback.log"
        if engine is not None:
            with (folder / "playback.console").open("wb") as output:
                subprocess.run(
                    [
                        engine,
                        "--game-dir",
                        package,
                        "--game-type",
                        "base",
                        "--replay",
                        files[0],
                        "--headless",
                        "--ticks",
                        str(ticks),
                        "--log",
                        replay,
                    ],
                    check=True,
                    timeout=120,
                    stdout=output,
                    stderr=subprocess.STDOUT,
                    cwd=folder,
                    env={**environment(folder), "RTS_TRACE_TICKS": f"1-{ticks}"},
                )
        trace = read_log(replay, ticks)
        validate(replay, trace, SimpleNamespace(mode="replay", ticks=ticks))
        played = replay.read_text()
        require(
            trace.replays == [8]
            and orders(played) == orders(log)
            and checkpoints(played) == gameplay,
            "playback differs from live state or commands",
        )
        for source in (
            files[0],
            folder / "game.log",
            replay,
            folder / "menu.lua",
            folder / "play.lua",
        ):
            filesums[str(source.relative_to(out))] = sha(source.read_bytes())
        traces.append(trace.ticks)
    require(traces[0] == traces[1], "two recordings disagree during playback")
    return {
        "scope": "Two automated windowed players on loopback, same data directory",
        "live": live,
        "engine": sha(engine.read_bytes()) if engine else existing_engine_hash,
        "package": manifest(package),
        "files": filesums,
        "captures": {path: sha((out / path).read_bytes()) for path in images.values()},
        "match_samples": len(gameplay),
        "playback_ticks_matched": len(traces[0]),
        "final_playback_checksum": traces[0][-1],
        "images": images,
    }


def audit(folder, package, engine_hash):
    observed = verify(None, package, folder, existing_engine_hash=engine_hash)
    require(
        observed == json.loads((folder / "lobby.json").read_text()),
        "changed lobby inputs or outcomes",
    )
    return observed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", required=True, type=Path)
    parser.add_argument("--package", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--timeout", type=int, default=850)
    args = parser.parse_args()
    engine, package, out = (
        p.resolve(strict=True) for p in [args.engine, args.package, args.out.parent]
    )
    out = out / args.out.name
    out.mkdir()
    before = manifest(package)
    run_windows(engine, package, out, args.timeout)
    result = verify(engine, package, out)
    require(before == result["package"], "package changed during run")
    data = json.dumps(result, indent=2) + "\n"
    (out / "lobby.json").write_text(data)
    print(data)


if __name__ == "__main__":
    main()
