"""Exercise the installed AI on a stock map in two native headless processes."""

import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path

if __package__:
    from .lockstep import ENGINE, ROOT, check_sim, digests, play, require
else:
    from lockstep import ENGINE, ROOT, check_sim, digests, play, require


def headless_init(path, game, maps=None, finish=False):
    game = game.resolve()
    require((game / "gamedata/schook.scd").is_file(), "missing reference hook archive")
    mounts = [(ROOT / "interop/headless", "/headless")]
    hooks = ["/schook", "/headless"]
    if maps:
        mounts.append((maps.resolve(), "/maps"))
    if finish:
        mounts.append((ROOT / "interop/finish", "/finish"))
        hooks.append("/finish")
    mounts.extend([(game / "gamedata/*.scd", "/"), (game, "/")])
    require(all("]]" not in str(source) for source, _ in mounts), "invalid path")
    entries = "".join(
        f"    {{dir=[[{source}]], mountpoint='{dest}'}},\n" for source, dest in mounts
    )
    path.write_text(
        "path = {\n"
        + entries
        + "}\nhook = {"
        + ", ".join(map(repr, hooks))
        + "}\nprotocols = {}\n"
    )
    return path


def compare(trace, path):
    lines = path.read_text().splitlines()
    require(len(lines) >= len(trace), f"{path}: missing replay ticks")
    for n, value in enumerate(trace):
        require(lines[n] == f"{n} {value}", f"{path}: AI replay drift at tick {n}")


def replay(folder, init, recording, trace, focus=None):
    folder.mkdir()
    command = [
        ENGINE,
        "--replay",
        recording,
        "/init",
        init,
        "/notelemetry",
        "/log",
        folder / "sim.log",
        "/prefs",
        folder / "prefs",
        "--checksum-period",
        "1",
        "--digests",
        "digests",
    ]
    if focus is not None:
        command += [
            "--focus",
            str(focus),
            "--bot-obs",
            "view.jsonl",
            "--bot-obs-every",
            "1",
        ]
    with (folder / "stdout").open("wb") as f:
        subprocess.run(
            command,
            cwd=folder,
            check=True,
            timeout=90 + len(trace) * 0.02,
            stdout=f,
            stderr=subprocess.STDOUT,
        )
    check_sim(folder / "sim.log")
    require(
        re.search(r"\bdesync-reports=0\b", (folder / "stdout").read_text()),
        "replay reported desync",
    )
    compare(trace, folder / "digests")
    if focus is not None:
        with (folder / "view.jsonl").open() as f:
            require(json.loads(next(f))["army"] == focus, "wrong AI")
            frames = [json.loads(next(f)) for _ in trace]
        require(
            all(f["beat"] == i for i, f in enumerate(frames)), "missing observation"
        )
        return frames


def buildings(frames):
    built = {}
    for frame in frames:
        for u in frame["own"]:
            if u[1][2] == "b" and u[7] == 1:
                built.setdefault(u[0], (u[1], frame["tick"]))
    return list(built.values())


def baseline(
    reference, scenario="scmp_001", personality="easy", bots=2, last=500, seed=91
):
    require(re.fullmatch(r"(scmp|x1mp)_\d{3}", scenario), "expected stock map ID")
    runs = ROOT / ".runs"
    runs.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=runs) as tmp:
        init = headless_init(Path(tmp) / "bootstrap.lua", reference)
        run = play(
            ENGINE,
            [init, init],
            scenario,
            seed=seed,
            last=last,
            pace=9,
            bots=bots,
            personality=personality,
            timeout=90 + last * 0.02,
        )
    init = headless_init(run / "reference-ai.lua", reference)
    report = run / "report.json"
    result = json.loads(report.read_text())
    result.update(bootstrap=init.name, ai_replay_verified=False)
    report.write_text(json.dumps(result, indent=2) + "\n")
    trace = digests(run / "offer/digests", last)
    construction = {}
    for focus in range(2, bots + 2):
        views = []
        for name in ("offer", "answer"):
            peer = run / name
            views.append(
                replay(
                    peer / f"army{focus}", init, peer / "match.scfareplay", trace, focus
                )
            )
        require(views[0] == views[1], "AI observations differ")
        completed = buildings(views[0])
        require(completed, f"army {focus + 1} did not finish a building")
        construction[focus + 1] = completed
        print(f"Army {focus + 1} built {completed}", flush=True)
    result.update(ai_replay_verified=True, construction=construction)
    report.write_text(json.dumps(result, indent=2) + "\n")
    print(
        f"PASS {bots} reference {personality} bots on {scenario} for {last + 1} ticks"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--map", default="scmp_001")
    parser.add_argument("--bots", type=int, choices=range(1, 7), default=2)
    parser.add_argument("--last", type=int, default=500)
    parser.add_argument("--seed", type=int, default=91)
    parser.add_argument(
        "--personality", choices=["easy", "adaptive", "rush"], default="easy"
    )
    args = parser.parse_args()
    baseline(
        args.reference, args.map, args.personality, args.bots, args.last, args.seed
    )
