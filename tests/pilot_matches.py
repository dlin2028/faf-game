"""Complete network games with observation-driven pilots on both seats."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.lockstep import ROOT, require
from tools.review import review


def check(run, reference, style, allies):
    report = json.loads((run / "report.json").read_bytes())
    require(
        report["ended"] and report["winner"] == 1, "expected a complete UEF victory"
    )
    require(report["differences"] == 0 and report["desync_reports"] == [0, 0], "desync")
    if allies:
        require(report["bots"] == 2 and report["personality"] == allies, "missing native teammate")
    require(set(report["pilots"]) == {"1", "2"}, "missing pilot")
    for seat, log in report["pilots"].items():
        require(log["style"] == style, "wrong strategy")
        choices = [d["reason"] for d in log["decisions"]]
        require(
            "advance" in choices and (("power" in choices) == (style == "builder")),
            "missing pilot strategy",
        )
        if style == "builder":
            name = "offer" if seat == "1" else "answer"
            with (run / name / "view.jsonl").open() as f:
                frames = [json.loads(line) for line in f if '"beat"' in line]
            plants = [
                u
                for frame in frames
                for u in frame["own"]
                if u[1] in ("uab1101", "ueb1101")
            ]
            require(any(u[5] == 600 for u in plants), "no completed generator")
            require(plants[-1][5] == 550, "incorrect outer blast damage")
    review(run, reference)


def launch(pair, style, reference, allies):
    command = [
        sys.executable,
        ROOT / "tools/play.py",
        "--pair",
        pair,
        "--bot",
        "both",
        "--style",
        style,
        "--pace",
        "6",
        "--last",
        "2200",
        "--no-open",
        "--reference",
        reference,
    ]
    if allies:
        command += ["--allies", allies]
    child = subprocess.run(
        command, check=True, stdout=subprocess.PIPE, text=True, timeout=100
    )
    run = Path(child.stdout.splitlines()[0])
    print(run, flush=True)
    check(run, reference, style, allies)
    print(f"PASS {pair} {style}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT.parent / "game")
    parser.add_argument("--pair", choices=["rr", "ii", "di", "id"])
    parser.add_argument("--allies", choices=["adaptive", "rush"])
    parser.add_argument("--style", choices=["charge", "builder"])
    args = parser.parse_args()
    for pair in [args.pair] if args.pair else ["ii", "rr", "di", "id"]:
        for style in [args.style] if args.style else ("charge", "builder"):
            launch(pair, style, args.reference, args.allies)
