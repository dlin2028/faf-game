#!/usr/bin/env python3
"""Play an installed commander skirmish over a trusted private IPv4 network."""

import argparse
import contextlib
import csv
from dataclasses import replace
import hashlib
import json
import os
from pathlib import Path
import select
import socket
import subprocess
import tempfile
import time

if __package__:
    from . import lan, play, skirmish
else:
    import lan
    import play
    import skirmish


def fingerprint(*values):
    return hashlib.sha256(json.dumps(values, separators=(",", ":")).encode()).hexdigest()


def run_live(boards, run, args, init, config, connection, link, portals):
    with contextlib.ExitStack() as stack:
        scratch = Path(stack.enter_context(tempfile.TemporaryDirectory(dir=run)))
        match = scratch / "scmp_001.lua"
        match.write_text(config)
        signals = scratch / "signal"
        signals.mkdir()
        seat = link.seat
        job, channel = skirmish.launch(stack, run, args, init, seat, match, bind=link.local)
        lan.introduce(link, signals, job)
        if not args.bot:
            portals.append(skirmish.portal(boards, seat, channel, args.fixture))
            play.open_portals(portals, args.no_open)
        frames = skirmish.frames(run / "view.jsonl", seat, args.fixture.every)
        deadline = time.monotonic() + 90 + args.stop_beat * max(args.pace, 5) / 1000
        while job.poll() is None:
            if time.monotonic() > deadline:
                raise TimeoutError("Native match timed out")
            if select.select([connection], [], [], 0)[0] and not connection.recv(1, socket.MSG_PEEK):
                raise ConnectionError("Other player disconnected")
            observation = next(frames) if frames else None
            if observation:
                unit, frame = observation
                if args.bot:
                    play.send_move(channel, unit, *args.fixture.targets[seat])
                    frames = None
                else:
                    portals[0].snapshot = skirmish.snapshot(seat, args.fixture, frame, unit)
            time.sleep(0.005 if frames else 0.05)
        if job.returncode:
            raise ValueError(f"Native game exited {job.returncode}. Check stdout.txt")
        for portal in portals:
            portal.snapshot = dict(portal.snapshot, phase="verifying")


def match(stack, run, args, portals):
    connection, link = lan.connect(stack, args)
    seat = link.seat
    config = skirmish.match_config(args.fixture)
    options = fingerprint(config, args.pace, args.stop_beat, args.fixture.every)
    link.agree("commander skirmish settings", options.encode())
    startup = play.ROOT / "adapter/populate.lua" if seat else None
    expected_script = (run / "overlay" if seat else args.install) / skirmish.SCRIPT
    init = skirmish.profile(run, args.install, startup)
    run_live(stack, run, args, init, config, connection, link, portals)
    metadata = dict(seat=seat, bot=args.bot, armies=args.fixture.armies, pace=args.pace,
                    init=str(init), script=str(expected_script), engine=str(args.engine))
    (run / "run.json").write_text(json.dumps(metadata, indent=2) + "\n")

    catalog, digests, script = skirmish.inspect_stream(run, seat, args.fixture, expected_script)
    last = len(digests) - 1
    peer = skirmish.check_live(run, seat, last, args.bot, args.fixture)
    focus = 2 if args.fixture == skirmish.COOP else seat
    timeout = 7200 if focus == 2 else 300
    replay = skirmish.replay(run, args.engine, init, focus, timeout)
    if skirmish.inspect_stream(replay, focus, args.fixture, expected_script) != (catalog, digests, script):
        raise ValueError("Local replay differs from the live catalog, digests or map script")
    peer.update(source=seat, script=script, replay=replay.name)
    if focus == 2:
        peer.update(ai_army=focus, ai_peak_units=skirmish.ai_peak_units(replay, focus))
    receipt = fingerprint(catalog, digests)
    connection.settimeout(timeout + 30)
    link.agree("catalog and digests", receipt.encode())
    link.agree("confirmation", b"verified")
    return dict(ok=True, armies=args.fixture.armies, last_beat=last, digests=len(digests),
                catalog=catalog, game_over=True, desync_reports=0, peer=peer, receipt=receipt)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    role = parser.add_mutually_exclusive_group(required=True)
    role.add_argument("--host", metavar="PRIVATE_IP", help="play West using the installed map startup")
    role.add_argument("--join", metavar="INVITE", help="play East using the replacement map startup")
    parser.add_argument("--install", type=Path, required=True, help="your licensed installation root")
    parser.add_argument("--engine", type=Path, default=play.ROOT / ".local/yard-headless")
    parser.add_argument("--coop", action="store_true", help="team up against one installed adaptive AI")
    parser.add_argument("--bot", action="store_true", help="automate your commander")
    parser.add_argument("--pace", type=int, default=100, help="milliseconds per beat, same for both players")
    parser.add_argument("--no-open", action="store_true", help="print the private pilot URL without opening it")
    args = parser.parse_args(argv)
    if not 0 <= args.pace <= 1000:
        parser.error("--pace must be 0 to 1000 ms")
    args.engine = args.engine.resolve()
    args.install = Path(os.path.abspath(args.install))
    args.stop_beat = 36000
    fixture = skirmish.COOP if args.coop else skirmish.STANDARD
    args.fixture = replace(fixture, every=min(fixture.every, max(1, 500 // max(1, args.pace))))
    run = play.new_run()
    portals = []
    with contextlib.ExitStack() as stack:
        try:
            result = match(stack, run, args, portals)
        except (OSError, ValueError, KeyError, IndexError, TypeError, RuntimeError,
                csv.Error, subprocess.TimeoutExpired) as exc:
            result = dict(ok=False, error=str(exc))
        print(json.dumps(result), flush=True)
        if portals:
            skirmish.finish_portals(portals, result)
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
