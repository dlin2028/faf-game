"""Capture the four firing lanes with the same camera and time on both builds."""

import argparse
import json
import os
import re
import subprocess
from pathlib import Path

import build
import ground
from evidence import CODE, check, sha
from package_check import check_package

DRIVER = build.ROOT / "tests/vehicles.lua"
VEHICLES = ("kite", "rook", "anvil", "cairn")


def capture(root, engine, reference):
    package = root / "runtime"
    check_package(package)
    out = root / "vehicles"
    out.mkdir()
    scenario = root / "ground/fire.lua"
    check(scenario.read_text() == ground.script("fire"), "unexpected firing script")
    for side, game in (("A", reference), ("B", package)):
        folder = out / side
        folder.mkdir()
        check(
            "]]" not in str(folder) and '"' not in str(folder),
            "unsupported capture path",
        )
        command = [
            engine,
            "--game-dir",
            game,
            "--game-type",
            "base",
            "--map",
            "/maps/copper_basin/copper_basin_scenario.lua",
            "--armies",
            "2",
            "--teams",
            "2",
            "--no-ai",
            "--fog",
            "none",
            "--player",
            "1",
            "--seed",
            "17",
            "--window-size",
            "1440x900",
            "--ui-scale",
            "1",
            "--camera",
            "65,108,5",
            "--no-record",
            "--script",
            scenario,
            "--screenshot",
            folder / "end.png",
            "--screenshot-tick",
            "165",
            "--log",
            folder / "game.log",
            "--ui-lua",
            f"local folder=[[{folder}]]\n" + DRIVER.read_text(),
        ]
        if side == "A":
            command.extend(["--vault", root / "ground/vault"])
        with (folder / "console").open("wb") as log:
            subprocess.run(
                command,
                env={**os.environ, "RTS_NET_IROH": "0", "HOME": str(folder)},
                stdout=log,
                stderr=subprocess.STDOUT,
                timeout=100,
                check=True,
            )
    data = audit(root)
    (out / "index.html").write_text(gallery(data))
    (out / "report.json").write_text(json.dumps(data, indent=2) + "\n")


def gallery(data):
    template = Path(__file__).with_name("vehicles.html").read_text()
    views = []
    for unit, row in zip(ground.IDS, data["A"]["camera"]):
        name = row[0]
        images = [
            {
                "src": str(
                    Path(data[side]["shots"][name]["path"]).relative_to("vehicles")
                ),
                "code": data[side]["code"],
                "label": title,
            }
            for side, title in (
                ("A", "Installed game"),
                ("B", "Standalone · " + name.title()),
            )
        ]
        views.append(
            {
                "name": name.title(),
                "id": unit,
                "tick": row[1],
                "focus": list(map(float, row[2:5])),
                "images": images,
            }
        )
    return template.replace("__VIEWS__", json.dumps(views).replace("<", r"\u003c"))


def audit(root):
    out = root / "vehicles"
    data = {
        "driver": sha(DRIVER.read_bytes()),
        "scenario": sha(ground.script("fire").encode()),
    }
    trial = ground.audit(root / "ground", "fire")
    for side in "AB":
        folder = out / side
        log = (folder / "game.log").read_text()
        codes = CODE.findall(log)
        check(
            len(codes) == 1 and codes[0][1] == trial[side]["code"],
            "wrong captured game",
        )
        rows = [s.split() for s in re.findall(r"lua: INSPECT (.*)", log)]
        check([r[0] for r in rows] == list(VEHICLES), "incomplete vehicle captures")
        images = {}
        for index, row in enumerate(rows, 1):
            check(
                tuple(map(float, row[1:]))
                == (62 + 20 * index, 23 + 42 * index, 10, 108, 5, 2.25, 0.56),
                f"unexpected camera or tick {row}",
            )
            shots = list((folder / row[0]).glob("*.png"))
            check(len(shots) == 1, "missing or repeated vehicle screenshot")
            raw = shots[0].read_bytes()
            check(
                raw.startswith(b"\x89PNG\r\n\x1a\n")
                and raw.endswith(b"IEND\xaeB\x60\x82"),
                "invalid PNG",
            )
            images[row[0]] = {
                "path": str(shots[0].relative_to(root)),
                "sha256": sha(raw),
            }
        check(len({r["sha256"] for r in images.values()}) == 4, "repeated image")
        data[side] = {"camera": rows, "code": codes[0][1], "shots": images}
    check(data["A"]["camera"] == data["B"]["camera"], "different camera settings")
    return data


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for field in ("run", "engine", "reference"):
        parser.add_argument("--" + field, type=Path, required=True)
    args = parser.parse_args()
    capture(args.run.resolve(), args.engine.resolve(), args.reference.resolve())
