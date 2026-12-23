"""Install a committed export twice and play through the two single-seat launchers."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile

from lan_match import ROOT, run


def install(archive, build, work):
    work.mkdir()
    subprocess.run(["tar", "-xf", archive], cwd=work, check=True)
    if (work / ".runs").exists() or (work / "node_modules").exists():
        raise ValueError("export contains local dependencies or run data")
    for pattern in ("*.scd", "*.scfareplay", "*.nx2"):
        if next(work.rglob(pattern), None):
            raise ValueError(f"unexpected game archive or recording {pattern}")
    subprocess.run(["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"], cwd=work, check=True)
    subprocess.run([sys.executable, "tools/build_peer.py", "--build", build], cwd=work, check=True)


def mounts(path):
    # The native engine prints a case-folded Windows-style path on macOS.
    log = path.read_text(errors="replace")
    rows = re.findall(r"DISK: AddSearchPath: '([^']+)', exposed as '([^']+)'", log)
    if not rows:
        raise ValueError(f"missing mount audit in {path}")
    return [(str(Path(src.replace('\\', '/')).resolve()), dest) for src, dest in rows]


def exercise(installs, pair, game, mode, march_allies=None):
    quarry = mode in ("quarry", "armor")
    front = mode in ("rallyfront", "marchfront")
    allies = "rush" if quarry or front else "adaptive" if mode in ("rally", "march") else None
    if mode.startswith("march") and march_allies:
        allies = march_allies
    folders = run(pair, game, True, allies, quarry=quarry, installs=installs,
                  armor=mode == "armor", siege=mode == "siege", rally=mode.startswith("rally"),
                  march=mode.startswith("march"), front=front, delta=mode == "delta")
    for i, folder in enumerate(folders):
        receipt = json.loads((folder / "receipt.json").read_text())
        if not (receipt["peer_confirmed"] and not receipt["desync_reports"] and receipt["ending"]):
            raise ValueError(f"incomplete result in {folder}")
        loaded = mounts(folder / ("offer" if i == 0 else "answer") / "sim.log")
        if pair[i] == "i":
            expected = [(str((installs[i] / rel).resolve()).lower(), dest)
                        for rel, dest in [("rigs", "/"), ("lua", "/lua/"), ("maps", "/maps/")]]
            if "d" not in pair:
                expected.insert(0, (str((installs[i] / "rigs/standard").resolve()).lower(), "/"))
            if loaded != expected:
                raise ValueError(f"unexpected independent search paths in {folder}: {loaded}")
        elif not any(src.endswith("/gamedata/units.scd") for src, _ in loaded):
            raise ValueError(f"reference archives absent in {folder}")
    return dict(pair=pair, mode=mode, map=receipt["map"], allies=allies, seed=receipt["seed"],
                folders=[str(p) for p in folders],
                ticks=receipt["ticks"], winner=receipt["ending"]["winner"],
                commands=receipt["commands"], checksums=receipt["checksums"], inputs=receipt["inputs"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build", type=Path, default=ROOT.parent / "scfa-re/build/macos-clang-arm64-release")
    parser.add_argument("--compare", type=Path, metavar="GAME", help="also play mixed matches in both directions")
    parser.add_argument("--armor", action="store_true", help="include tank combat and all sixteen replay views on Quarry")
    parser.add_argument("--combat", action="store_true", help="also test Siege, Rally 2v2 and Rally Front 8v8")
    parser.add_argument("--march", action="store_true", help="exercise the March 2v2 and 8v8 variants")
    parser.add_argument("--march-allies", choices=("easy", "adaptive", "rush"),
                        help="run both March team sizes with the chosen AI profile")
    parser.add_argument("--delta", action="store_true", help="play resource and tank duels on Delta")
    args = parser.parse_args()
    if args.march_allies:
        args.march = True
    revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    (ROOT / ".runs").mkdir(exist_ok=True)
    temp = Path(tempfile.mkdtemp(dir=ROOT / ".runs", prefix="install-"))
    print(f"Testing {revision} in {temp}", flush=True)
    archive = temp / "faf-game.tar"
    subprocess.run(["git", "archive", "--format=tar", "-o", archive, revision], cwd=ROOT, check=True)
    report = dict(revision=revision, archive=sha256(archive.read_bytes()).hexdigest(), results=[])
    installs = (temp / "Player One", temp / "Player Two")
    for dest in installs:
        install(archive, args.build.resolve(), dest)
    pairs = ["ii", "ir", "ri"] if args.compare else ["ii"]
    standard_only = (args.march or args.delta) and not (args.combat or args.armor)
    if args.compare and not standard_only:
        pairs.extend(["id", "di"])
    for pair in pairs:
        modes = [] if standard_only else ["armor" if args.armor else "quarry"]
        if "d" in pair:
            modes = ["duel"]
        elif args.combat:
            modes.extend(["siege", "rally", "rallyfront"])
        if args.march and "d" not in pair:
            modes.extend(["march", "marchfront"])
        if args.delta and "d" not in pair:
            modes.append("delta")
        for mode in modes:
            print(f"Testing {mode} on {pair}", flush=True)
            report["results"].append(exercise(installs, pair, args.compare, mode, args.march_allies))
            (temp / "installed.json").write_text(json.dumps(report, indent=2) + "\n")
    print("PASS two fresh installs, native search paths, results and matching receipts")


if __name__ == "__main__":
    main()
