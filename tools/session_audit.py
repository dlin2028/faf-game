"""Recompute agreement from independent logs and verify stock mixed admission failures."""

import json
import re
from pathlib import Path
from types import SimpleNamespace

from compare_rts_traces import read_log, validate
from evidence import CODE, check, different_tick, sha
from evidence import commands as moves


def paths(folder, pair):
    if pair in ("AA", "BB"):
        return [
            (f"{pair}-{part}", folder / f"{pair}-{part}.log", who)
            for part, who in zip(("host", "join", "play-A", "play-B"), pair + "AB")
        ]
    return [
        (f"{pair}-{part}", folder / path, "B")
        for part, path in (
            ("native", pair + "-native.log"),
            ("linux", pair + "/linux.log"),
            ("play-native", pair + "-play-native.log"),
            ("play-linux", pair + "-play-linux/linux.log"),
        )
    ]


def admission(folder, data, codes):
    check(
        set(data["rejected"]) == {"refused-AB", "refused-BA"}, "missing admission test"
    )
    for order in ("AB", "BA"):
        for part, who in zip(("host", "join"), order):
            log = (folder / f"refused-{order}-{part}.log").read_text()
            check(
                "Different versions." in log
                and all("Lua " + c in log for c in codes.values())
                and "net harness: launched" not in log
                and "lockstep: totals" not in log
                and [code for _, code in CODE.findall(log)] == [codes[who]],
                f"wrong refusal for {folder}/{order}-{part}",
            )


def audit(root: Path, profiles):
    standard = json.loads((root / "mac/report.json").read_text())
    codes = {k: standard["runs"]["idle-" + k]["code"] for k in "AB"}
    check(codes["A"] != codes["B"], "same game code")
    rows = []
    for profile in profiles:
        folder = root / profile
        data = json.loads((folder / "report.json").read_text())
        bridge = profile in ("cross", "cross-production")
        if not bridge:
            admission(folder, data, codes)
        for pair in ("native-host", "linux-host") if bridge else ("AA", "BB"):
            streams = []
            commands = []
            matched = []
            sources = paths(folder, pair)
            check(len({p.resolve() for _, p, _ in sources}) == 4, "duplicate logs")
            for i, (key, path, who) in enumerate(sources):
                row = data["runs"][key]
                ticks = row["ticks"]
                log = read_log(path, ticks)
                text = path.read_text()
                check(
                    sha("".join(log.ticks).encode()) == row["trace_sha256"]
                    and log.finished == [ticks]
                    and [c for _, c in CODE.findall(text)]
                    == [codes[who]]
                    == [row["code"]],
                    f"changed trace or package {path}",
                )
                mode = "network" if i < 2 else "replay"
                validate(path, log, SimpleNamespace(ticks=ticks, mode=mode))
                if i < 2:
                    for name in ("commands_sent", "checksums_matched", "turns_sent"):
                        val = row["network"][name]
                        check(
                            val > 0 and re.search(rf"\b{name}: {val}\b", log.totals[0]),
                            f"wrong {name} for {path}",
                        )
                    check(
                        row["network"]["turns_sent"] == ticks
                        and row["network"]["checksums_matched"] >= ticks - 100,
                        "incomplete traffic",
                    )
                    commands.append(row["network"]["commands_sent"])
                    matched.append(row["network"]["checksums_matched"])
                    raw = path.with_suffix(".rtsreplay").read_text().splitlines()
                    check(raw[-1] == f"# end {ticks}", f"truncated recording {path}")
                    orders = [line for line in raw if line and not line.startswith("#")]
                    if i == 0:
                        first = orders
                    else:
                        check(first == orders, f"wrong orders {path}")
                        if profile in ("mac", "cross", "skirmish", "woodland"):
                            _, applied = moves(path.with_suffix(".rtsreplay"), ticks)
                            counts = (
                                row.get("applied") or data["sessions"][pair]["applied"]
                            )
                            check(
                                applied == counts
                                and all(
                                    0 <= sent - used <= 4
                                    for sent, used in zip(commands, applied)
                                ),
                                f"wrong applied count {path}",
                            )
                        else:
                            check(
                                len(first) == sum(commands),
                                f"missing scripted orders {path}",
                            )
                else:
                    check(log.replays == [len(first)], "recording length changed")
                streams.append(log.ticks)
            for i, (_, _, who) in enumerate(sources[:2]):
                own = 2 + i if bridge else 2 + "AB".index(who)
                check(
                    streams[i] == streams[own], f"{profile} {pair} own replay differs"
                )
            check(streams[0] == streams[1], f"{profile} {pair} live traces differ")
            diff = different_tick(*streams[2:], ticks)
            if "sessions" in data:
                session = data["sessions"][pair]
                check(
                    session["first_live_difference"] is None
                    and diff == session["first_playback_difference"],
                    "wrong first mismatch",
                )
            else:
                check(diff is None, f"{profile} {pair} playback differs")
            rows.append(
                {
                    "profile": profile,
                    "pair": pair,
                    "ticks": ticks,
                    "commands": commands,
                    "applied": len(first),
                    "matched": matched,
                    "replay_difference": diff,
                }
            )
    return rows
