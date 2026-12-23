"""Adversarial tests for the evidence and package checkers. No game data needed."""

import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import bridge
import build
import crossing
from combat import components
from compare_rts_traces import read_log, validate
from evidence import TICKS, commands, compare, scores
from package_check import check_package, scan
from report import damage_summary
from verify import ready
from workshop import orders


class Scratch(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)
        self.file = self.root / "evidence.log"


class BridgeChecks(unittest.TestCase):
    def test_late_datagrams_require_clean_exit(self):
        for failure in (ConnectionRefusedError, BrokenPipeError):
            child = Mock()
            with patch.object(bridge, "_forward", side_effect=failure):
                child.wait.return_value = 0
                bridge.pump(None, None, None, None, child)
                child.wait.return_value = 1
                with self.assertRaises(failure):
                    bridge.pump(None, None, None, None, child)
                child.wait.side_effect = subprocess.TimeoutExpired("engine", 2)
                with self.assertRaises(failure):
                    bridge.pump(None, None, None, None, child)


class TraceChecks(Scratch):
    traces = (
        "trace tick=1 checksum=1111111111111111\n"
        "trace tick=2 checksum=2222222222222222\n"
        "sim ticks complete ticks=2\n"
    )
    net = (
        "lockstep: totals stats=Stats { turns_received: 2, commands_sent: 1, "
        "desyncs: 0, checksums_matched: 1 } lost=[]\n"
    )

    def parse(self, text, mode="network"):
        self.file.write_text(text)
        return validate(
            self.file, read_log(self.file, 2), SimpleNamespace(ticks=2, mode=mode)
        )

    def test_diagnostics_include_every_component_of_every_tick(self):
        trace = "trace parts tick=1 parts=[1,2,3,4,5,6,7,8]\n"
        last = trace.replace("tick=1", "tick=2")
        valid = trace + "trace Lua random a=None b=None\n" + last
        self.assertEqual(components(valid, 2)[1], [0, 1])
        for text in (trace, trace + trace, last, valid.replace(",8", "")):
            with self.assertRaises(ValueError):
                components(text, 2)

    def test_damage_summary_rejects_wrong_seed_and_incomplete_peers(self):
        runs = {}
        for case, seed in [
            ("lethal", 1),
            ("blackout", 1),
            ("rings", 1),
            ("contact", 17),
        ]:
            peer = {
                "ticks": 1500 if case == "rings" else 300,
                "trace_sha256": "d" * 64,
                "observations": ["done"],
            }
            runs[f"{case}-{seed}"] = {
                "case": case,
                "seed": seed,
                "issues": [],
                "A": peer,
                "B": peer.copy(),
            }
        data = {"damage_seeds": 1, "runs": runs}
        self.assertEqual(len(damage_summary(data)), 4)
        runs["lethal-1"]["seed"] = 2
        with self.assertRaises(ValueError):
            damage_summary(data)
        runs["lethal-1"]["seed"] = 1
        runs["blackout-1"]["B"]["ticks"] -= 1
        with self.assertRaises(ValueError):
            damage_summary(data)

    def test_missing_duplicate_out_of_order_and_truncated(self):
        self.assertEqual(self.parse(self.traces + self.net), 1)
        first, second, end = self.traces.splitlines(keepends=True)
        for bad in (
            second + end,
            first + end,
            first + first + second + end,
            second + first + end,
            first + second,
            self.traces + end,
            self.traces.replace("2 checksum", "3 checksum"),
            self.traces.replace("2222", "zzzz"),
            self.traces.replace("ticks=2", "ticks=1"),
        ):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                self.parse(bad + self.net)

    def test_bridge_uses_each_peers_bound_port(self):
        self.file.write_text(
            "net harness: hosting, waiting for players port=57820\n"
            'net harness: joining addr="127.0.0.1:57820" port=59111\n'
        )
        running = SimpleNamespace(poll=lambda: None)
        self.assertEqual(ready(running, self.file), "127.0.0.1:57820")
        self.assertEqual(ready(running, self.file, joining=True), "127.0.0.1:59111")
        with self.assertRaises(RuntimeError):
            ready(SimpleNamespace(poll=lambda: 2), self.file, joining=True)

    def test_network_must_be_live_and_healthy(self):
        for totals in (
            "",
            self.net * 2,
            self.net.replace("lost=[]", "lost=[1]"),
            self.net.replace("desyncs: 0", "desyncs: 2"),
            self.net.replace("checksums_matched: 1", "checksums_matched: 0"),
            self.net.replace("turns_received: 2", "turns_received: 0"),
            self.net.replace("commands_sent: 1", "commands_sent: -1"),
            self.net + "WARN lua: thread error\n",
            self.net + "lockstep: DESYNC tick=1\n",
            self.net + "replay loaded commands=12\n",
        ):
            with self.subTest(totals=totals), self.assertRaises(ValueError):
                self.parse(self.traces + totals)

    def test_replay_cannot_be_empty(self):
        for trailer in ("", "replay loaded commands=0\n", self.net):
            with self.assertRaises(ValueError):
                self.parse(self.traces + trailer, "replay")

    def test_one_bit_mismatch_then_reconvergence(self):
        a = SimpleNamespace(ticks=["0"] * TICKS, path="A")
        b = SimpleNamespace(ticks=a.ticks[:], path="B")
        b.ticks[408] = "1"
        with self.assertRaisesRegex(ValueError, "tick 409"):
            compare(a, b)

    def test_score_must_follow_every_distance_and_the_result(self):
        idle = "".join(
            f"RELAY tick={t} score=0,0 d2=6400,6400\n" for t in range(10, TICKS + 1, 10)
        )
        idle += f"RESULT tick={TICKS} winner=0 score=0,0\ngame over tick={TICKS}\n"
        self.assertEqual(scores(idle, False)[1]["rounds"], 600)
        with self.assertRaises(ValueError):
            scores(idle, True)
        for bad in ("winner=1", "d2=nan", "score=1,0", "game over tick=5999", "tick=0"):
            original = {
                "winner=1": "winner=0",
                "d2=nan": "d2=6400",
                "score=1,0": "score=0,0",
                "game over tick=5999": "game over tick=6000",
                "tick=0": "tick=10",
            }[bad]
            with self.assertRaises(ValueError):
                scores(idle.replace(original, bad, 1), False)

    def test_replay_requires_both_players_and_contiguous_sequences(self):
        valid = "10 0 0 1 2 0 - - g1,2,3 0\n11 1 0 2 2 0 - - g1,2,3 1\n# end 6000\n"
        self.file.write_text(valid)
        self.assertEqual(commands(self.file)[1], [1, 1])
        for bad in (
            valid.split("\n", 1)[1],
            valid.replace("11 1 0", "11 1 1"),
            valid[:-4],
        ):
            self.file.write_text(bad)
            with self.assertRaises(ValueError):
                commands(self.file)
        self.file.write_text(valid.replace("6000", "1200"))
        with self.assertRaises(ValueError):
            orders(self.file)


class CourierCombat(Scratch):
    def test_commands_identify_route_and_courier(self):
        records = [
            f"{tick} {i % 2} {i // 2} {i % 2 + 1} 2 0 - - g{x << 32},0,{152 << 32} {i} - 1 - - - - - -"
            for i, (x, tick) in enumerate(zip(crossing.LANES, (30, 30, 270, 270)))
        ]
        valid = "\n".join([*records, "# end 700", ""])
        self.file.write_text(valid)
        self.assertEqual(crossing.orders(self.file)[1], [30, 30, 270, 270])
        for bad in (
            valid.replace(" 3 - 1 ", " 1 - 1 "),
            valid.replace(f"g{48 << 32}", f"g{49 << 32}"),
            valid.replace("270 1", "390 1"),
        ):
            self.file.write_text(bad)
            with self.assertRaises(ValueError):
                crossing.orders(self.file)

    def test_combat_outcome_requires_impacts_and_survivor(self):
        times = [30, 30, 270, 270]
        rows = []
        for t in range(1, 701):
            for i, start in enumerate(times, 1):
                age = t - start
                if t != 1 and t % 10 and (i == 3 or age not in (119, 129, 132)):
                    continue
                health = (
                    150
                    if i == 3 or age < 119
                    else 50
                    if age < 129
                    else 0
                    if age < 132
                    else -1
                )
                distance = -1 if health < 0 else min(152, 90 + max(age, 0) * 0.18)
                rows.append(f"lua: CROSS tick={t} courier={i} hp={health} z={distance}")
        valid = "\n".join([*rows, "lua: CROSSING winner=1 score=1,0"])
        self.assertEqual(crossing.audit(valid, times)[1]["winner"], 1)
        for old, new in (
            ("hp=50", "hp=49"),
            ("tick=159", "tick=158"),
            ("tick=700 courier=3 hp=150 z=152", "tick=700 courier=3 hp=150 z=143"),
            ("winner=1", "winner=2"),
            ("tick=600 courier=1", "tick=600 courier=2"),
        ):
            with self.subTest(change=new), self.assertRaises(ValueError):
                crossing.audit(valid.replace(old, new, 1), times)


class Packaging(Scratch):
    def test_reproducible_tree_with_no_extraneous_entries(self):
        release = self.root / "release"
        self.assertEqual(build.build(release), build.build(self.root / "second"))
        check_package(release)
        (release / "unlisted.lua").write_text("unexpected")
        with self.assertRaises(ValueError):
            check_package(release)

    def test_no_links_or_existing_destination(self):
        release = self.root / "release"
        build.build(release)
        with self.assertRaises(FileExistsError):
            build.build(release)
        (release / "redirect").symlink_to(self.root)
        with self.assertRaises(ValueError):
            check_package(release)

    def test_unpacked_member_cannot_be_redistributed_under_another_name(self):
        release = self.root / "release"
        reference = self.root / "reference"
        reference.mkdir()
        build.build(release)
        with ZipFile(reference / "test.scd", "w") as archive:
            archive.writestr("other/file.lua", build.source("units/courier_script.lua"))
        with self.assertRaisesRegex(ValueError, "identical reference content"):
            scan(release, reference)


if __name__ == "__main__":
    unittest.main()
