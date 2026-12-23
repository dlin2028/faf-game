#!/usr/bin/env python3
"""Check two complete, fixed-length RTS Core headless logs (engine 4819e55).

Use a separate --log FILE for each run and RTS_TRACE_TICKS=1-N with --ticks N.
Run with Python 3.9+ after both processes have exited successfully.

    python3 compare_rts_traces.py --ticks 6000 --mode replay a.log b.log
    python3 compare_rts_traces.py --ticks 6000 --mode network host.log join.log

Use the same .rtsreplay for both replay runs. Log metadata alone cannot verify
file identity. For network tests, use two active peers and send at least one
player order. For a scripted offline test use --mode scenario. This compares
engine trace fields only. Check gameplay assertions and Lua events separately.
Exit 0 on a complete match, 1 on unequal checksums, 2 on inconclusive inputs.
"""

import argparse
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

TRACE = re.compile(r"\btrace\s+tick=(\d+)\s+checksum=([0-9a-fA-F]{16})\b")
END = re.compile(r"\bsim ticks complete\s+ticks=(\d+)\b")
REPLAY = re.compile(r"\breplay loaded\s+commands=(\d+)\b")
ERROR = re.compile(
    r"\bERROR\s|lockstep: DESYNC|differs from the reference|\bpanicked at\b|\bWARN (?:lua:|.*(?:Lua|lua).*failed)"
)


@dataclass
class Run:
    ticks: list = field(default_factory=list)
    finished: list = field(default_factory=list)
    replays: list = field(default_factory=list)
    totals: list = field(default_factory=list)
    error: str = ""


def read_log(path, limit):
    run = Run()
    with path.open(encoding="utf-8", errors="replace") as log:
        for line_no, line in enumerate(log, 1):
            if match := TRACE.search(line):
                number = int(match[1])
                expected = len(run.ticks) + 1
                if number != expected or number > limit:
                    raise ValueError(
                        f"{path}:{line_no} unexpected tick {number}, expected "
                        f"{expected if expected <= limit else 'end of trace'}"
                    )
                run.ticks.append(match[2].lower())
            elif match := END.search(line):
                run.finished.append(int(match[1]))
            elif match := REPLAY.search(line):
                run.replays.append(int(match[1]))
            elif "lockstep: totals" in line:
                run.totals.append(line)
            if not run.error and ERROR.search(line):
                run.error = f"line {line_no} {line.strip()[:300]}"
    return run


def validate(path, run, args):
    if run.error:
        raise ValueError(f"{path} reported an error on {run.error}")
    if len(run.ticks) != args.ticks or run.finished != [args.ticks]:
        raise ValueError(
            f"{path} has {len(run.ticks)} of {args.ticks} trace ticks "
            f"and completion markers {run.finished}"
        )
    if all(h == "0000000000000000" for h in run.ticks):
        raise ValueError(f"{path} has no nonzero world checksum")
    if args.mode == "replay":
        if len(run.replays) != 1 or run.replays[0] <= 0:
            raise ValueError(f"{path} needs one loaded replay with player commands")
    elif run.replays:
        raise ValueError(f"{path} loaded a replay in {args.mode} mode")
    if args.mode != "network":
        if run.totals:
            raise ValueError(f"{path} is a network run")
        return 0
    if len(run.totals) != 1:
        raise ValueError(f"{path} needs one lockstep totals line")
    line = run.totals[0]
    stats = {k: int(v) for k, v in re.findall(r"(\w+):\s*(\d+)\b", line)}
    if stats.get("desyncs") != 0 or not re.search(r"\blost=\[\]", line):
        raise ValueError(f"{path} has desyncs, lost peers, or missing status")
    if not stats.get("checksums_matched") or not stats.get("turns_received"):
        raise ValueError(f"{path} has no confirmed peer checksums or turns")
    if "commands_sent" not in stats:
        raise ValueError(f"{path} has no player command counter")
    return stats["commands_sent"]


def main():
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--mode", choices=("replay", "network", "scenario"), required=True)
    parser.add_argument("--ticks", type=int, required=True)
    parser.add_argument("a", type=Path)
    parser.add_argument("b", type=Path)
    args = parser.parse_args()
    if args.ticks < 1:
        parser.error("--ticks must be positive")
    try:
        if args.a.samefile(args.b):
            raise ValueError("provide two independent logs")
        a, b = (read_log(path, args.ticks) for path in (args.a, args.b))
        # Preserve the first difference even if RTS_REFERENCE stopped one run.
        for t, (left, right) in enumerate(zip(a.ticks, b.ticks), 1):
            if left != right:
                print(f"DIFFERENCE at tick {t}   A={left}   B={right}", file=sys.stderr)
                print(
                    f"Rerun both with RTS_DUMP_TICK={max(1, t - 1)}-{t} and separate RTS_DUMP_FILE paths.",
                    file=sys.stderr,
                )
                return 1
        sent = validate(args.a, a, args) + validate(args.b, b, args)
        if args.mode == "replay" and a.replays != b.replays:
            raise ValueError(f"replay command counts differ ({a.replays[0]} and {b.replays[0]})")
        if args.mode == "network" and sent == 0:
            raise ValueError("neither peer sent player commands")
    except (OSError, ValueError) as exc:
        print(f"INCONCLUSIVE   {exc}", file=sys.stderr)
        return 2
    print(f"MATCH   {args.mode}   {args.ticks} consecutive tick checksums agree")
    return 0


if __name__ == "__main__":
    sys.exit(main())
