#!/usr/bin/env python3
"""Run one High Plain army on a trusted private IPv4 network."""

import contextlib
import hashlib
import json
from pathlib import Path
import select
import socket
import tempfile
import time

if __package__:
    from . import fieldlog, lan, play, skirmish_lan, war
else:
    import fieldlog
    import lan
    import play
    import skirmish_lan
    import war


def map_identity(directory):
    files = []
    for path in sorted(directory.rglob("*")):
        if path.is_symlink():
            raise ValueError("Expected a self-contained High Plain map")
        if path.suffix.lower() not in (".scmap", ".lua") or not path.is_file():
            continue
        digest = hashlib.sha256()
        with path.open("rb") as data:
            for block in iter(lambda: data.read(1024 * 1024), b""):
                digest.update(block)
        files.append((path.relative_to(directory).as_posix(), digest.hexdigest()))
    names = {name for name, _ in files}
    if not {"highplain.scmap", "highplain_script.lua", "highplain_scenario.lua"} <= names:
        raise ValueError("Incomplete High Plain map")
    return skirmish_lan.fingerprint(files)


def confirm(link, proof):
    if proof.get("ok") is not True or proof.get("seat") != link.seat + 1:
        raise ValueError("Missing local High Plain verification")
    common = {key: proof[key] for key in fieldlog.SHARED}
    payload = json.dumps(common, sort_keys=True, separators=(",", ":"), allow_nan=False)
    receipt = hashlib.sha256(payload.encode()).hexdigest()
    link.agree("High Plain live and replay evidence", receipt.encode())
    link.agree("High Plain confirmation", b"verified")
    return receipt


def play_live(boards, directory, args, connection, link, controllers, identity):
    seat = link.seat + 1
    config = war.match_config(args.seed, args.mode)
    settings = skirmish_lan.fingerprint(config, args.pace, identity)
    link.agree("High Plain map, rules and pace", settings.encode())
    with contextlib.ExitStack() as native:
        stage = Path(native.enter_context(tempfile.TemporaryDirectory(dir=directory)))
        signals = stage / "signal"
        signals.mkdir()
        match = stage / "match.lua"
        match.write_text(config, encoding="utf-8")
        job, channel = war.launch(native, directory, args, seat, match, bind=link.local)
        lan.introduce(link, signals, job)
        controller = war.controller(boards, directory, args, seat, channel)
        controllers.append(controller)
        if controller.server:
            play.open_portals([controller.server], args.no_open)
        deadline = time.monotonic() + args.timeout
        while job.poll() is None:
            if time.monotonic() >= deadline:
                raise TimeoutError("High Plain battle timed out")
            controller.poll()
            if select.select([connection], [], [], 0.01)[0]:
                if not connection.recv(1, socket.MSG_PEEK):
                    raise ConnectionError("Other player disconnected")
                time.sleep(0.01)
        if job.returncode:
            raise ValueError(f"High Plain exited {job.returncode}. Check stdout.txt")
        controller.poll()
        controller.close("verifying")


def run(boards, directory, args, controllers):
    identity = map_identity(args.extra_map)
    with contextlib.ExitStack() as network:
        connection, link = lan.connect(network, args)
        play_live(boards, directory, args, connection, link, controllers, identity)
        proof = war.verify_peer(directory, args, link.seat + 1)
        if proof["profile"] != ("installed" if args.install else "independent"):
            raise ValueError("Unexpected High Plain boot profile")
        if map_identity(args.extra_map) != identity:
            raise ValueError("High Plain map changed during the match")
        connection.settimeout(args.timeout)
        receipt = confirm(link, proof)
        return dict(proof, receipt=receipt, map_hash=identity)


def main(argv=None):
    args = war.arguments(argv, lan=True)
    directory = war.new_run()
    controllers = []
    with contextlib.ExitStack() as boards:
        try:
            settings = {k: v for k, v in vars(args).items() if k not in ("host", "join")}
            settings["seat"] = 1 if args.host is not None else 2
            (directory / "run.json").write_text(json.dumps(settings, default=str, indent=2) + "\n")
            result = run(boards, directory, args, controllers)
        except war.FAILURES as error:
            result = dict(ok=False, error=str(error))
        (directory / "result.json").write_text(json.dumps(result, indent=2) + "\n")
        for controller in controllers:
            controller.close("verified" if result["ok"] else "failed", result)
        print(json.dumps(result), flush=True)
        for controller in controllers:
            if controller.server and controller.server.visited.is_set():
                controller.server.delivered.wait(play.VERDICT_DELIVERY_TIMEOUT_SECONDS)
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
