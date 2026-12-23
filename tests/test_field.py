"""Tests for scenario evidence that can disagree even when tick hashes match."""

import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import duel
import planning
import production
import reactor
from salvage import verify_rows
from skirmish import terrain_results
from verify import check_debris


class FieldChecks(unittest.TestCase):
    def test_ai_milestones_reject_missing_orders_bad_health_and_early_handoff(self):
        leader = "1:uel0001:40:50:1:12000:-:"
        generators = "2:ueb1101:41:49:1:600:-:|3:ueb1101:41:51:1:600:-:"
        site = f"{leader}|{generators}"
        planning.milestone(262, 525.1, 3254, site)
        with self.assertRaises(ValueError):
            planning.milestone(
                262, 525.1, 3254, site.replace("-:|", "-:8/ueb0101/35/50|", 1)
            )
        yard = f"{site}|4:ueb0101:35:50:1:4800:35,55:7/uel0105/0.000/0.000"
        sample = f"{yard}|5:uel0105:35:50.3347:0.269231:41.3846:-:"
        planning.milestone(600, 283.3, 2898.1875, sample)
        for old, new in (
            ("7/uel0105/0.000/0.000", ""),
            ("12000", "11999"),
            ("0.269231", "0.26923"),
            ("35,55", "-"),
        ):
            with self.assertRaises(ValueError):
                planning.milestone(600, 283.3, 2898.1875, sample.replace(old, new))

    def test_production_orders_require_both_sites_and_both_workers(self):
        lines = []
        for i in (0, 1):
            site = "g" + ",".join(
                str(int(x * (1 << 32))) for x in (75.5 + 80 * i, 10, 110.5)
            )
            lines.append(
                f"30 {i} 0 {i + 1} 8 0 - - {site} {i} ueb010{i + 1} 1 - - - - - -"
            )
        for i in (0, 1):
            lines.append(f"404 {i} 1 {i + 1} 7 0 - - - {2 + i} uel0105 2 - - - - - -")
        valid = "\n".join([*lines, "# end 900"])
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "game.rtsreplay"
            path.write_text(valid)
            self.assertEqual(production.orders(path)[1], [[30, 404, 2], [30, 404, 3]])
            for bad in (
                valid.replace("uel0105 2", "uel0105 1", 1),
                valid.replace("ueb0102", "ueb0101"),
                valid.replace("3 uel0105", "2 uel0105"),
                valid.replace("404", "300"),
            ):
                path.write_text(bad)
                with self.assertRaises(ValueError):
                    production.orders(path)

    def test_duel_rejects_false_health_fire_state_and_winner(self):
        times = [[25, 1155], [125, 1155]]
        rows = []
        hp = [12000, 12000]
        for t in range(1, duel.TICKS + 1):
            state = [2 if a < t <= b else 1 for a, b in times]
            for i, (start, stop) in enumerate(times):
                hp[1 - i] = min(12000, hp[1 - i] + 1)
                if start < t <= stop and (t - start) % 10 == 0:
                    hp[1 - i] -= 100
            rows.append(
                f"lua: DUEL tick={t} state={state[0]},{state[1]} hp={hp[0]},{hp[1]} positions=80,108,80,125"
            )
        text = "\n".join([*rows, "lua: DUELRESULT winner=1"])
        self.assertEqual(duel.audit(text, times)[1]["score"], hp)
        for bad in (
            text.replace("winner=1", "winner=2"),
            text.replace("state=2,1", "state=1,1", 1),
            text.replace("11900", "11899", 1),
            text.replace(rows[499], rows[500]),
        ):
            with self.assertRaises(ValueError):
                duel.audit(bad, times)

    def test_duel_rejects_wrong_army_and_changed_commands(self):
        records = [
            f"{t} {p} {s} {p + 1} 1 1 - - - {p} - 0 f{2 - s} - - - - -"
            for t, p, s in [(26, 0, 0), (135, 1, 0), (1157, 1, 1), (1160, 0, 1)]
        ]
        valid = "\n".join([*records, "# end 1200"])
        with tempfile.TemporaryDirectory() as scratch:
            path = Path(scratch) / "round.rtsreplay"
            path.write_text(valid)
            self.assertEqual(duel.orders(path)[1], [[26, 1160], [135, 1157]])
            for bad in (
                valid.replace("f2", "f1", 1),
                valid.replace("135 1 0 2", "135 1 0 1"),
                valid.replace(records[1], records[0]),
                valid.replace("1200", "1199"),
            ):
                path.write_text(bad)
                with self.assertRaises(ValueError):
                    duel.orders(path)

    def test_reactor_requires_chain_reaction_removal_and_storage_loss(self):
        times = [[25], [125]]
        hp = [12000, 12000]
        killed = None
        rows = []
        for t in range(1, reactor.TICKS + 1):
            sides = []
            for i, (start,) in enumerate(times):
                attack = times[1 - i][0]
                stored = t / 10 if t < 6 else 650
                if killed and t >= killed + 21:
                    sides.append("-1,-1,0")
                    continue
                if killed:
                    hp[i] = 0
                else:
                    hp[i] = min(12000, hp[i] + 1)
                    if t > attack and (t - attack) % 10 == 0:
                        hp[i] = max(0, hp[i] - 100)
                        if not hp[i]:
                            killed = t
                sides.append(f"{2 if t > start else 1},{hp[i]},{stored}")
            rows.append(f"lua: REACTOR tick={t} a={sides[0]} b={sides[1]}")
        text = "\n".join([*rows, "lua: ENDREACTOR winner=0"])
        self.assertEqual(
            reactor.audit(text, times)[1]["events"]["killed"], [killed + 1, killed]
        )
        for changed in (
            text.replace("a=2,0,650", "a=2,999,650", 1),
            text.replace("b=2,0,650", "b=-1,-1,0", 1),
            text.replace("-1,-1,0", "-1,-1,650", 1),
            text.replace("winner=0", "winner=2"),
            text.replace(rows[-1], ""),
        ):
            with self.assertRaises(ValueError):
                reactor.audit(changed, times)

    def test_salvage_requires_distinct_pads_and_valid_boxes(self):
        rows = [f"{n} {90 + n} 450 500 72 0 1.44 -1 -1 -1 1 1 1" for n in range(1, 15)]
        events = [
            f"tick={t} start=14 mass={m}.000000 removed={str(t >= 40).lower()}"
            for t, m in zip([2, 10, 20, 40, 80, 300], [0, 0, 45, 72, 72, 72])
        ]
        verify_rows(rows, events)
        for bad in (rows[1:], [rows[3], *rows[1:]], [*rows[:-1], rows[-1][:-1] + "-1"]):
            with self.assertRaises(ValueError):
                verify_rows(bad, events)
        with self.assertRaises(ValueError):
            verify_rows(rows, events[:-1])

    def test_debris_requires_full_order_and_reclaim_values(self):
        rows = [
            f"{g} {i} /env/test/props/trees/pine_prop.bp 1 5"
            for g in range(1, 115)
            for i in range(1, 18 if g <= 96 else 17)
        ]
        self.assertEqual(len(check_debris(rows, rows)), 64)
        changed = rows.copy()
        changed[15] = changed[15][:-1] + "6"
        with self.assertRaises(ValueError):
            check_debris(rows, changed)
        for bad in (
            rows[1:],
            rows[::-1],
            [rows[0], *rows[:-1]],
            [*rows[:-1], rows[-1][:-1] + "NaN"],
        ):
            with self.assertRaises(ValueError):
                check_debris(bad, bad)

    def test_commander_death_requires_loss_of_storage_and_identified_orders(self):
        text = (
            'scenario: "/maps/scmp_016/scmp_016_scenario.lua"\n'
            "create_initial_units: true, script: None\n"
            "map props created spawned=4357 skipped=0\n"
            "economy army=1 mass=650/650 +0.1/tick -0 energy=4000/4000 +2/tick -0\n"
            "economy army=2 mass=0/0 +0/tick -0 energy=0/0 +0/tick -0\n"
        )
        trees = "1 Prop None /env/desert/props/trees/groups/test\n"
        unit = (
            "4385 Unit Some(1) uel0001 FxVec3 { x: 100, y: 10, z: 50 } "
            "FxQuat { x: 0, y: 0, z: 0, w: 1 } 2500 12000 1 cmd []\n"
        )
        moves = ["9 0 0 1 2 0 - - g1,0,2 4385", "9 1 0 2 2 0 - - g2,0,1 4386"]
        with tempfile.TemporaryDirectory() as scratch:
            path = Path(scratch) / "replay.log"
            dump = path.with_suffix(".dump")
            dump.write_text(trees + unit)
            self.assertEqual(terrain_results(path, text, moves)[0][1], [2500, 0])
            for commands in (moves[:1], [], [moves[0], moves[1][:-1] + "5"]):
                with self.assertRaises(ValueError):
                    terrain_results(path, text, commands)
            for invalid in (
                trees,
                unit,
                trees + unit * 2,
                trees + unit.replace("2500", "13000"),
            ):
                dump.write_text(invalid)
                with self.assertRaises(ValueError):
                    terrain_results(path, text, moves)
