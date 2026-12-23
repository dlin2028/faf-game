"""Reject incomplete battle evidence even when reported outcomes look right."""

import json
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import barrage
import crossplay
import ground
import nomads_check
import nomads_platforms
from commander import aim_samples


class FieldData(unittest.TestCase):
    def test_geometry_needs_every_tick_and_finite_values(self):
        log = "lua: TRACK 1 0 0 2 3 4\nlua: TRACK 2 0 0 2 3 4\n"
        self.assertEqual(aim_samples(log, 2)[1][-1], "4")
        for bad in (
            log.splitlines()[0],
            log + log,
            log.replace("TRACK 2", "TRACK 1"),
            log.replace("0 0", "nan 0"),
            log.replace("0 0", "0"),
            log.replace("2 3 4", "2 inf 4"),
        ):
            with self.assertRaises(ValueError):
                aim_samples(bad, 2)

    def test_movement_needs_all_four_units_and_an_arrival(self):
        def row(t):
            cells = [
                f"{u}:1:{ground.HEALTH[u]}:{23 + 42 * i}:{108 if t <= 20 else 123}"
                for i, u in enumerate(ground.IDS, 1)
            ]
            return f"lua: GROUND {t} " + " ".join(cells)

        log = "\n".join(row(t) for t in range(1, 201))
        self.assertEqual(len(ground.samples(log, "move")[1]), 4)
        for bad in (
            log.replace("uel0103", "uel0106", 1),
            log.replace("123", "108"),
            log.replace("191:108", "inf:108", 1),
            log + log,
            log.replace(" 100 ", " 101 "),
        ):
            with self.assertRaises(ValueError):
                ground.samples(bad, "move")


class NomadsData(unittest.TestCase):
    def test_platform_trials_bind_seed_and_script(self):
        for platform, paths in (
            ("linux", ["/candidate", "/out/orbital-47.log", "/trial.lua"]),
            (
                "intel",
                [
                    "/run/nomads",
                    "/run/nomads-platforms/intel/orbital-47.log",
                    "/run/nomads-check/orbital-47.lua",
                ],
            ),
        ):

            def audit(args, platform=platform):
                nomads_platforms.check_launch(
                    "launched args=" + json.dumps(args), "orbital-47", platform
                )

            args = [
                "rts",
                *nomads_check.options("orbital-47"),
                *[
                    f"--{key}={path}"
                    for key, path in zip(("game-dir", "log", "script"), paths)
                ],
            ]
            audit(args)
            wrong = args.copy()
            wrong[wrong.index("--seed") + 1] = "17"
            for bad in (
                wrong,
                args[:-1],
                args + ["--seed=1"],
                args[:-1] + ["--script=/other.lua"],
            ):
                with self.assertRaises(ValueError):
                    audit(bad)

    def test_platform_checks_both_traces_and_observations(self):
        row = {key: {"trace": None, "observation": None} for key in "AB"}
        self.assertTrue(nomads_platforms.passed(row))
        for side in row.values():
            for field in side:
                side[field] = 1
                self.assertFalse(nomads_platforms.passed(row))
                side[field] = None

    def test_delays_need_a_complete_history(self):
        log = """lockstep: started local_peer=1 delay=2 start_tick=0
lockstep: input delay from=2 to=4
lockstep: input delay from=4 to=3
lockstep: input delay from=3 to=2
lockstep: totals stats=Stats {} delay=2 lost=[]"""
        self.assertEqual(barrage.held_turns(log), 2)
        for bad in (
            log.replace("from=4", "from=6"),
            log.replace("to=4", "to=5").replace("from=4", "from=5"),
            log.replace("delay=2 lost", "delay=3 lost"),
            log + "\n" + log,
        ):
            with self.assertRaises(ValueError):
                barrage.held_turns(bad)

    def test_overcharge_requires_payment_impact_and_cooldown(self):
        def row(t):
            hp = 2750 if t == 1 else 2000 if t < 22 else 1200
            cost = 7500 if t == 22 else 0
            return f"lua: FIRE {t} {hp} 8000 {cost} {int(22 <= t < 100)} 2 3 4"

        log = "\n".join(row(t) for t in range(1, 163))
        self.assertEqual(len(nomads_check.samples(log, "early")), 162)
        for bad in (
            log.replace("2 3 4", "2 nan 4", 1),
            log.replace("7500", "0"),
            log.replace("7500", "7499"),
            log.replace("8000 0 ", "8000 7500 ", 1),
            log.replace("22 1200", "22 2000", 1),
            log.replace("7500 1", "7500 0"),
            log.replace("8000 0 0", "8000 0 1"),
        ):
            with self.assertRaises(ValueError):
                nomads_check.samples(bad, "early")

    def test_both_salvos_must_launch_rearm_and_damage(self):
        def row(t):
            hp = 30000 - 4000 * (t >= 2140) - 8000 * (t >= 6000)
            ammo = int(1900 <= t <= 2040 or 5800 <= t <= 5900)
            return f"lua: SHOT {t} 650 80000 51.6 0.25 {ammo} {hp}"

        log = "\n".join(row(t) for t in range(1, 6201))
        self.assertEqual(len(nomads_check.samples(log, "orbital")), 6200)
        for bad in (
            log.replace("0.25 1 30000", "0.25 0 30000"),
            log.replace("0.25 1 26000", "0.25 0 26000"),
            log.replace("18000", "26000"),
            log.replace("51.6", "10"),
            log.replace("SHOT 300 ", "SHOT 301 "),
        ):
            with self.assertRaises(ValueError):
                nomads_check.samples(bad, "orbital")

    def test_seed_sweep_reuses_orders_and_the_second_bank_must_fire(self):
        original = nomads_check.driver("orbital")
        for name in nomads_check.SEEDS:
            self.assertEqual(nomads_check.driver(name), original)

        def row(t):
            hp = 30000 - 2000 * (t >= 2110) - 4000 * (t >= 2650) - 8000 * (t >= 8200)
            ammo = int(1900 <= t <= 2040 or 2510 <= t <= 2560 or 7800 <= t <= 8100)
            return f"lua: SHOT {t} 650 80000 51.6 0.25 {ammo} {hp}"

        log = "\n".join(row(t) for t in range(1, 8401))
        self.assertEqual(len(nomads_check.samples(log, "banks")), 8400)
        for bad in (
            log.replace("0.25 1 28000", "0.25 0 28000"),
            log.replace("24000", "28000"),
        ):
            with self.assertRaises(ValueError):
                nomads_check.samples(bad, "banks")

    def test_repair_needs_both_hits_on_a_stable_slope_and_full_recovery(self):
        def row(t):
            line = f"lua: REPAIR {t}"
            for maximum, rate in ((2750, 2.7), (500, 0.5), (360, 0.4)):
                hp = maximum
                for hit in (5, 702):
                    if t >= hit:
                        hp -= 100
                        hp = min(
                            maximum,
                            hp
                            + rate * max(0, min(t, 702 if hit == 5 else t) - hit - 600),
                        )
                line += f" {hp} 11.2 0.6 0 0 0.8"
            return line

        log = "\n".join(row(t) for t in range(1, 1801))
        self.assertEqual(len(nomads_check.samples(log, "repair")), 1800)
        for bad in (
            log.replace(row(702), row(701).replace("701 ", "702 ", 1)),
            log.replace(row(1000), row(1303).replace("1303 ", "1000 ", 1)),
            log.replace("0.6 0 0 0.8", "0 0 0 1"),
            log.replace("11.2", "nan", 1),
            log.replace(row(1800), ""),
        ):
            with self.assertRaises(ValueError):
                nomads_check.samples(bad, "repair")

    def test_weapon_counts_need_an_entry_for_each_actor_and_mount(self):
        rows = [f"lua: LOADOUT {key} 0" for key in nomads_check.UNITS]
        rows[0] = "lua: LOADOUT xnl0001 1 Primary:100:22"
        text = "\n".join(rows)
        self.assertEqual(nomads_check.weapons(text)["xnl0001"], ["Primary:100:22"])
        for bad in (
            text.replace("1 Primary", "2 Primary"),
            text.replace("Primary:100:22", "Primary"),
            text.replace("xno0001", "xnl0001"),
            "\n".join(rows[:-1]),
        ):
            with self.assertRaises(ValueError):
                nomads_check.weapons(bad)

    def test_complete_squad_keeps_actor_ids_health_and_orders(self):
        def row(t):
            units = []
            for i, unit in enumerate(nomads_check.UNITS):
                z = 135 if i < 3 and t > 60 else 120
                units.append(f"{unit}:{i}:{nomads_check.HP[unit]}:{75 + 15 * i}:10:{z}")
            return f"lua: ROSTER {t} " + " ".join(units)

        log = "\n".join(row(t) for t in range(1, 301))
        self.assertEqual(len(nomads_check.samples(log, "squad")), 300)
        for bad in (
            log.replace("xno0001:7", "xno0001:0", 1),
            log.replace("xnl0105:1", "xnl0105:9", 1),
            log.replace(":135 ", ":120 "),
            log.replace(":80000:", ":0:", 1),
            log.replace(" 201 ", " 202 ", 1),
        ):
            with self.assertRaises(ValueError):
                nomads_check.samples(bad, "squad")

    def test_trace_covers_the_actual_match_duration_in_linux(self):
        args = SimpleNamespace(linux_engine=Path("engine"))
        for t in (300, 5970, 6000, 6020, 7200):
            cmd = crossplay.container(args, Path("data"), Path("output"), ticks=t)
            self.assertIn(f"RTS_TRACE_TICKS=1-{t}", cmd)
