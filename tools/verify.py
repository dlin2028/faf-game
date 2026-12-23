#!/usr/bin/env python3
"""Run the two-package headless lockstep and playback matrix in a new directory."""

import argparse
import json
import os
import platform
import re
import shutil
import subprocess
import tempfile
import time
from contextlib import ExitStack, contextmanager
from pathlib import Path
from types import SimpleNamespace

import build
from compare_rts_traces import read_log, validate
from evidence import (
    OPTIONS,
    TICKS,
    check,
    compare,
    first_difference,
    inspect,
    sha,
)


def modified_move(src, dest):
    lines = src.read_text().splitlines(keepends=True)
    for idx, line in enumerate(lines):
        match = re.search(r" g(\d+),", line)
        if match:
            x = int(match[1])
            delta = 16 << 32
            changed = x + delta if x < 128 << 32 else x - delta
            lines[idx] = line[: match.start(1)] + str(changed) + line[match.end(1) :]
            dest.write_text("".join(lines))
            return int(line.split()[0])
    raise ValueError("no ground move in recording")


@contextmanager
def process(engine, root, log, args, vault=None, options=OPTIONS, dump_range=None):
    env = {
        k: v for k, v in os.environ.items() if not k.startswith(("RTS_", "RUST_LOG"))
    }
    env.update(
        RTS_NET_IROH="0",
        RTS_TRACE_TICKS=f"1-{options[options.index('--ticks') + 1] if '--ticks' in options else TICKS}",
        HOME=str(log.parent / "home"),
    )
    if "--no-ai" not in options:
        env.update(
            RTS_DUMP_TICK=str(TICKS), RTS_DUMP_FILE=str(log.with_suffix(".dump"))
        )
    if dump_range:
        env.update(
            RTS_DUMP_TICK=dump_range,
            RTS_DUMP_FILE=str(log.with_suffix(".dump")),
            RTS_TRACE_PARTS="1",
            RTS_TRACE_RANDOM="1",
        )
    cmd = [engine, *options, f"--game-dir={root}", f"--log={log}", *args]
    if vault:
        cmd.append(f"--vault={vault}")
    with log.with_suffix(".console").open("wb") as out:
        proc = subprocess.Popen(
            cmd, stdout=out, stderr=subprocess.STDOUT, env=env, cwd=log.parent
        )
        try:
            yield proc
        finally:
            if proc.poll() is None:
                proc.kill()
            proc.wait()


def ready(proc, path, *, joining=False):
    role = "joining" if joining else "hosting,"
    deadline = time.monotonic() + 25
    while time.monotonic() < deadline and proc.poll() is None:
        if path.exists():
            match = re.search(rf"net harness: {role} .*? port=(\d+)", path.read_text())
            if match and 0 < int(match[1]) <= 65535:
                return "127.0.0.1:" + match[1]
        time.sleep(0.03)
    raise RuntimeError(f"peer did not bind a local port, see {path} and its .console")


class Matrix:
    def __init__(self, args):
        self.out = args.out.resolve()
        self.out.mkdir(parents=True, exist_ok=False)
        (self.out / "home").mkdir()
        self.engines = [
            args.engine.resolve(),
            (args.other_engine or args.engine).resolve(),
        ]
        self.root = {"A": args.reference.resolve(), "B": self.out / "package"}
        self.vault = self.out / "vault"
        files = build.build(self.root["B"])
        # Only the test maps are shared with the reference.
        shutil.copytree(self.root["B"] / "maps", self.vault / "maps")
        maps = {k: v for k, v in files.items() if k.startswith("maps/")}
        self.options = OPTIONS.copy()
        self.maps = maps
        self.external = None
        self.standard = getattr(args, "opening", False)
        self.fixture = sha(json.dumps([self.options, maps], sort_keys=True).encode())
        self.codes = {}
        self.report = {
            "platform": platform.platform(),
            "fixture": self.fixture,
            "package": files,
            "engines": [sha(p.read_bytes()) for p in self.engines],
            "runs": {},
            "rejected": [],
        }

    @contextmanager
    def terrain(self, name="SCMP_037"):
        # Link just this map into the candidate's private test vault. No
        # original files or links to the reference go in the package.
        folder = self.root["A"] / "maps" / name
        adapter = build.ROOT / "tests/relay_on_terrain.lua"
        with tempfile.TemporaryDirectory() as tmp:
            self.external = Path(tmp).resolve()
            (self.external / "maps").mkdir()
            (self.external / "maps" / folder.name).symlink_to(
                folder, target_is_directory=True
            )
            self.options[self.options.index("--map") + 1] = (
                f"/maps/{name}/{name}_scenario.lua".lower()
            )
            files = {
                p.name: sha(p.read_bytes()) for p in folder.iterdir() if p.is_file()
            }
            if self.standard:
                self.options.remove("--no-ai")
                self.report["profile"] = "two human slots, starting armies, sandbox"
            else:
                files["adapter"] = sha(adapter.read_bytes())
                self.options.extend(["--script", str(adapter)])
            stable = [arg for arg in self.options if arg != str(adapter)]
            self.fixture = sha(
                json.dumps([stable, self.maps, files], sort_keys=True).encode()
            )
            self.report.update(fixture=self.fixture, external_map=folder.name)
            yield

    def launch(self, i, which, path, args):
        options = self.options
        if self.standard and not args:
            options = options.copy()
            options[options.index("--armies") + 1] = "1"
            args = ["--player", "1"]
        return process(
            self.engines[i],
            self.root[which],
            path,
            args,
            self.vault if which == "A" else self.external,
            options,
        )

    def collect(self, path, which, mode, replay=None):
        result = inspect(path, mode, replay, standard=self.standard)
        code = result.stats["code"]
        check(
            self.codes.setdefault(which, code) == code,
            f"mounted code changed in {path}",
        )
        result.stats["package"] = which
        self.report["runs"][path.stem] = result.stats
        return result

    def offline(self, name, which, replay=None, i=0):
        path = self.out / f"{name}.log"
        args = [f"--replay={replay}"] if replay else []
        with self.launch(i, which, path, args) as proc:
            check(proc.wait(timeout=60) == 0, f"engine failed, see {path}")
        return self.collect(path, which, "replay" if replay else "scenario", replay)

    def industry(self):
        options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
        if self.external:
            options[options.index("--map") + 1] = self.options[
                self.options.index("--map") + 1
            ]
        options[-1] = "3000"
        expected = []
        for tick in (10, 100, 200, 300, 400, 500, 1000, 2500, 2600, 2610, 2700, 3000):
            mass = (
                0
                if tick < 100
                else 510
                if tick < 2600
                else 410
                if tick == 2600
                else 420
            )
            energy = min(5000, tick * 2 if tick < 2600 else 4500 + (tick - 2600) * 2)
            health = 150 - 30 * (tick // 100) if tick < 500 else 150
            expected.append(
                f"AUDIT tick={tick} stored={mass},{energy} health={health},150"
            )
        self.scripted("industry", options, "AUDIT", expected)

    def construction(self):
        options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
        options[-1] = "800"
        # A generator takes 250 fully supplied ticks at a draw of 3 mass
        # and 30 energy per second. Pause for 44 ticks after 100 paid steps.
        expected = []
        for t in (
            6,
            10,
            50,
            100,
            120,
            150,
            151,
            160,
            200,
            300,
            320,
            400,
            401,
            410,
            500,
            650,
            660,
            710,
            800,
        ):
            a = min(250, t - 6 if t <= 106 else 100 + max(0, t - 150))
            b = min(250, max(0, t - 401))
            working = a < 250 or 401 <= t < 651
            fraction = (a if a < 250 else b) / 250 if working else -1
            draw = "3,30" if working else "0,0"
            mass = 200 - 0.3 * (a + b)
            production = 2 * (max(0, t - 300) + max(0, t - 651))
            energy = 300 + 1500 * (t > 150) + production - 3 * (a + b)
            income = (
                300 if t == 6 else 1500 if t == 151 else 2 * (t > 300) + 2 * (t > 651)
            )
            expected.append(
                f"PLANT tick={t} progress={fraction:.6f} draw={draw} "
                f"stores={mass:.6g},{energy:.6g} income={income}"
            )
        self.scripted("construction", options, "PLANT", expected, use_external=False)

    def facilities(self):
        options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
        options[-1] = "600"
        expected = []
        for t in (11, 12, 21, 111, 161, 310, 311, 312, 375, 376, 600):
            work = min(300, t - 11)
            for army, (cost, power) in enumerate(((240, 2100), (210, 2400)), 1):
                mass = 650 + 0.1 * (t - 11) - cost * work / 300 if t <= 375 else 730
                energy = 4000 + 2 * (t - 11) - power * work / 300
                expected.append(
                    f"WORKS tick={t} army={army} active={str(work < 300).lower()} "
                    f"progress={work / 300:.6f} rally={80 * army - 4.5},115.5 stored={mass:.1f},{energy:g}"
                )
        self.scripted("facilities", options, "WORKS", expected, use_external=False)

    def charge(self):
        options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
        options[-1] = "400"
        expected = [
            f"CHARGE tick={tick} requested={10 if 2 <= tick <= 101 else 0:.6f} stored={5000 - 10 * min(100, tick - 1):.6f}"
            for tick in range(1, 401)
        ]
        self.scripted("charge", options, "CHARGE", expected, use_external=False)

    def outpost(self):
        options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
        options[-1] = "700"
        expected = []
        for tick in (1, 2, 100, 101, 150, 151, 300, 301, 302, 303, 400, 500, 700):
            loads = [20.0] * 6
            if tick <= 100:
                loads = [18.75, 18.75, 17.50, 18.75, 18.75, 17.50]
            elif tick <= 150:
                loads[-1] = 18.75
            # Silo work starts on the second tick. One idle tick separates
            # the first complete round and the energy-limited second one.
            active = tick - 1 - int(tick >= 302)
            energy = max(0, 5000 - 12 * active)
            mass = 500 - (5000 - energy) / 20
            expected.append(
                f"OUTPOST tick={tick} loads={','.join(f'{n:.2f}' for n in loads)} "
                f"ammo={int(tick >= 301)} stock={mass:.2f},{energy:.2f}"
            )
        self.scripted("outpost", options, "OUTPOST", expected, use_external=False)

    def forest(self):
        options = [arg.replace("copper_relay", "copper_basin") for arg in OPTIONS]
        options[-1] = "1200"
        expected = [
            f"GROVE tick={t} groups=114 mass=1234.50 energy=12946.50 trees={trees} damage={damage} lane={lane}"
            for t, trees, damage, lane in (
                (1, 1920, 0, 24),
                (20, 1920, 640, 24),
                (100, 1920, 640, 24),
                (300, 1920, 2351, 24),
                (450, 1798, 2719, 19),
                (600, 1615, 2356, 0),
                (850, 1492, 1842, 0),
                (1200, 1406, 1457, 0),
            )
        ]
        self.scripted("forest", options, "GROVE", expected, use_external=False)
        # The simulation checksum omits blueprint IDs and reclaim values.
        # Check them in entity creation order, including all duplicate trees.
        samples = []
        for who in "AB":
            text = (self.out / f"forest-{who}.log").read_text()
            samples.append(re.findall(r"lua: DEBRIS (.+)", text))
        self.report["forest"]["debris_sha256"] = check_debris(*samples)

    def deployment(self):
        options = self.options.copy()
        options[options.index("--armies") + 1] = "1"
        options[-1] = "600"
        options.extend(["--player", "1"])
        expected = []
        for t, count, hp in (
            (1, 0, 4050),
            (30, 0, 4050),
            (50, 22, 2950),
            (51, 22, 2950),
            (53, 41, 2931),
            (54, 41, 2912),
            (60, 55, 2898),
        ):
            busy = str(t < 51).lower()
            blocked = str(30 <= t < 51).lower()
            expected.append(
                f"LAND tick={t} busy={busy} blocked={blocked} hits={count} hp={hp} units=12000,150"
            )
        self.scripted("deployment", options, "LAND", expected, ends=False)

    def scripted(self, name, options, marker, expected, use_external=True, ends=True):
        script = build.ROOT / "tests" / (name + ".lua")
        ticks = int(options[options.index("--ticks") + 1])
        traces = []
        for i, who in enumerate("AB"):
            path = self.out / f"{name}-{who}.log"
            vault = self.vault if i == 0 else (self.external if use_external else None)
            with process(
                self.engines[i],
                self.root[who],
                path,
                [f"--script={script}"],
                vault=vault,
                options=options,
            ) as proc:
                check(proc.wait(timeout=60) == 0, f"{name} run failed: {path}")
            run = read_log(path, ticks)
            validate(path, run, SimpleNamespace(mode="scenario", ticks=ticks))
            text = path.read_text()
            observed = re.findall(r"lua: (" + marker + r" .+)", text)
            check(observed == expected, f"wrong {name} results {path}: {observed}")
            check(
                re.findall(r"game over tick=(\d+)", text)
                == ([str(ticks)] if ends else []),
                f"wrong end {path}",
            )
            traces.append(run.ticks)
        diff = next((t for t, (a, b) in enumerate(zip(*traces), 1) if a != b), None)
        check(diff is None, f"{name} traces differ at tick {diff}")
        self.report[name] = {
            "ticks": ticks,
            "checkpoints": expected,
            "trace_sha256": sha("".join(traces[0]).encode()),
            "script_sha256": sha(script.read_bytes()),
        }

    def run_peers(self, order, rejection=None, driver=None):
        name = rejection or order
        logs = [self.out / f"{name}-{role}.log" for role in ("host", "join")]
        files = [log.with_suffix(".rtsreplay") for log in logs]
        with ExitStack() as stack:
            peers = []
            for i, which in enumerate(order):
                role = (
                    ["--net-join", ready(peers[0], logs[0])]
                    if i
                    else ["--net-host", "2"]
                )
                args = [
                    *role,
                    "--net-port",
                    "0",
                    "--net-name",
                    f"racer{i}",
                    *(driver or ["--net-bot"]),
                    f"--record={files[i]}",
                ]
                peers.append(stack.enter_context(self.launch(i, which, logs[i], args)))
            if rejection:
                peers[1].wait(timeout=20)
                reason = "Different versions."
                texts = [p.read_text() for p in logs]
                check(
                    all(
                        reason in t and "net harness: launched" not in t for t in texts
                    ),
                    f"missing explicit refusal for {name}, see {logs}",
                )
                self.report["rejected"].append(name)
                return
            for p, log in zip(peers, logs):
                check(p.wait(timeout=60) == 0, f"network engine failed, see {log}")
        return logs, files

    def pair(self, order):
        logs, files = self.run_peers(order)
        results = [
            self.collect(log, which, "network", rec)
            for log, which, rec in zip(logs, order, files)
        ]
        compare(*results)
        print(
            f"{order} live match   {results[0].stats.get('score', 'sandbox')}   "
            f"{results[0].stats['applied']} moves   {TICKS} ticks",
            flush=True,
        )
        return results[0], files[0]

    def verify(self, regression):
        self.report["scope"] = "unmodified engine controls and mixed admission"
        a, b = (self.offline("idle-" + who, who, i=i) for i, who in enumerate("AB"))
        compare(a, b)
        check(self.codes["A"] != self.codes["B"], "need distinct game packages")
        for order in ("AB", "BA"):
            self.run_peers(order, "refused-" + order)
        self.industry()
        self.construction()
        self.facilities()
        self.charge()
        self.outpost()
        self.forest()
        if self.standard:
            self.deployment()
        for order in ("AA", "BB"):
            live, recording = self.pair(order)
            # Each session has its own adaptive network delays. Compare each
            # recording with its own live ticks on both packages.
            for i, who in enumerate("AB"):
                playback = self.offline(f"{order}-play-{who}", who, recording, i)
                compare(live, playback)
            if order == "AA":
                changed = self.out / "changed.rtsreplay"
                move = modified_move(recording, changed)
                altered = self.offline("changed", "B", changed, 1)
                difference = first_difference(playback, altered)
                check(
                    difference is not None and move <= difference <= move + 2,
                    f"altered order at {move}, first difference at {difference}",
                )
                self.report["negative"] = {
                    "move_tick": move,
                    "first_difference": difference,
                }
        if regression:
            regression = regression.resolve()
            compare(
                *(
                    self.offline("regression-" + who, who, regression, i)
                    for i, who in enumerate("AB")
                )
            )
            self.report["regression_sha256"] = sha(regression.read_bytes())
        (self.out / "report.json").write_text(
            json.dumps(self.report, sort_keys=True, indent=2) + "\n"
        )
        print(
            f"AA and BB controls verified. AB and BA refused before launch. See {self.out / 'report.json'}"
        )


def check_debris(reference, candidate):
    check(reference == candidate, "different tree identities or reclaim values")
    check(len(reference) == 1920, "incomplete breakup sample")
    last_group, last_index = 0, 0
    for line in reference:
        group, index, name, metal, power = line.split()
        group, index = int(group), int(index)
        check(
            (group == last_group + 1 and index == 1)
            or (group == last_group and group > 0 and index == last_index + 1),
            f"unexpected breakup order {line}",
        )
        check(
            re.fullmatch(r"/env/\w+/props/trees/\w+_prop\.bp", name)
            and 0 <= float(metal) < 5
            and 0 < float(power) < 50,
            f"invalid reclaim sample {line}",
        )
        last_group, last_index = group, index
    check(last_group == 114, "missing tree groups")
    return sha("\n".join(reference).encode())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("engine", "reference", "out"):
        parser.add_argument("--" + arg, required=True, type=Path)
    parser.add_argument(
        "--other-engine", type=Path, help="engine build for the second peer"
    )
    parser.add_argument(
        "--stock-controls",
        action="store_true",
        help="retained for older commands. All checks now use stock admission",
    )
    parser.add_argument(
        "--regression", type=Path, help="additional trusted local Copper Relay replay"
    )
    profile = parser.add_mutually_exclusive_group()
    profile.add_argument(
        "--opening",
        action="store_true",
        help="stock SCMP_037 opening with normal starting armies and no test script",
    )
    profile.add_argument(
        "--retail-terrain",
        action="store_true",
        help="run on locally supplied SCMP_037 instead of the original test terrain",
    )
    args = parser.parse_args()
    matrix = Matrix(args)
    with ExitStack() as stack:
        if args.retail_terrain or args.opening:
            stack.enter_context(matrix.terrain())
        matrix.verify(args.regression)


if __name__ == "__main__":
    main()
