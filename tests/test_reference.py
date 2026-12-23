"""Synthetic inputs for the local installation probes. No game data required."""

import struct
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import mount
import reference_motion
import traverse
import unit_rules


class MotionInputs(unittest.TestCase):
    def test_controller_paths_follow_parents_and_unweighted_sockets(self):
        data = bytearray(mount.transport("rook"))
        # Sockets can be unweighted and absent from the first count.
        struct.pack_into("<i", data, 12, 2)
        for suffix in ("", "2"):
            chain = reference_motion.weapon_chain(data, "Port" + suffix)
            self.assertEqual(
                [entry[0] for entry in chain],
                [
                    "base",
                    "plinth",
                    "race",
                    "swivel",
                    "yoke" + suffix,
                    "breech" + suffix,
                    "port" + suffix,
                ],
            )
        with self.assertRaises(ValueError):
            reference_motion.weapon_chain(data, "unknown")
        struct.pack_into("<i", data, 48 + 96, 0)
        with self.assertRaisesRegex(ValueError, "cycle"):
            reference_motion.weapon_chain(data, "Port2")
        with self.assertRaises(ValueError):
            reference_motion.weapon_chain(data[:10], "Port")

    def test_visible_barrel_ends_at_the_firing_socket(self):
        for name, scale in mount.SCALES.items():
            joints, parents = mount.battery(name)
            rest = mount.rest_positions(joints, parents, scale)
            mesh = mount.transport(name)
            header = struct.unpack_from("<4s11i", mesh)
            vertices = [
                struct.unpack_from("<16f4B", mesh, header[4] + i * 68)
                for i in range(header[6])
            ]
            self.assertLess(len(vertices), 65536)
            self.assertLess(
                max(struct.unpack_from(f"<{header[8]}H", mesh, header[7])),
                len(vertices),
            )
            for suffix in ("", "2") if name == "rook" else ("",):
                key = "Breech" + suffix
                bone = [j[0] for j in joints].index(key)
                start, end = rest[key], rest["Port" + suffix]
                # At least one complete ring of the gun face lies in
                # the plane of the muzzle, centred over the launch point.
                axis = mount.unit_vector(tuple(x - y for x, y in zip(end, start)))
                face = []
                for v in vertices:
                    if v[16] != bone:
                        continue
                    delta = tuple(v[i] * scale - end[i] for i in range(3))
                    projection = sum(x * y for x, y in zip(axis, delta))
                    self.assertLessEqual(projection, 1e-6)
                    if abs(projection) < 1e-6:
                        face.append(delta)
                self.assertGreaterEqual(len(face), 12)
                for component in zip(*face):
                    self.assertAlmostEqual(sum(component) / len(face), 0, places=6)

    def test_moving_guns_need_both_passes_and_two_distinct_sockets(self):
        def line(i):
            x, z = (85, 111) if 2 < i < 84 else (76, 108)
            return f"lua: TRAVERSE {i} {601 - i} {x} 10 {z} 77 10 109 75 10 109"

        log = "\n".join(line(i) for i in range(1, traverse.TICKS + 1))
        self.assertEqual(len(traverse.observations(log, True)), traverse.TICKS)
        for bad in (
            log.replace("75 10", "77 10", 1),
            log.replace("75 10", "nan 10", 1),
            log.replace("85 10", "76 10"),
            log + log,
            log.replace(" 599 ", " 700 "),
        ):
            with self.assertRaises(ValueError):
                traverse.observations(bad, True)

    def test_unreadable_projectile_is_not_a_quiet_tick(self):
        for raw in (
            "5 Projectile Some(1) incomplete",
            "7 Projectile Some(1) bad FxVec3 broken",
        ):
            with self.assertRaises(ValueError):
                traverse.projectiles(raw)

    def test_tracks_bind_by_name_not_export_order(self):
        chain = [(str(i),) for i in range(6)]
        names = b"5\x004\x003\x002\x001\x000\x00"
        raw = struct.pack("<4siif5i", b"ANIM", 5, 1, 1.0, 6, 36, 48, 72, 176)
        raw += names + bytes(24 + 28 + 8)
        raw += b"".join(struct.pack("<7f", i, 0, 0, 1, 0, 0, 0) for i in range(6))
        clip, n = reference_motion.bind_clip(raw, chain)
        self.assertEqual(n, 1)
        start = struct.unpack_from("<i", clip, 28)[0] + 36
        self.assertEqual(
            [struct.unpack_from("<f", clip, start + 28 * i)[0] for i in range(6)],
            [5, 4, 3, 2, 1, 0],
        )
        for invalid in (raw[:-1], raw.replace(names, b"4" + names[1:]), raw[:10]):
            with self.assertRaises(ValueError):
                reference_motion.bind_clip(invalid, chain)
        paired, _ = reference_motion.bind_clip(
            raw, chain, reference_motion.YOKES, anchor="Plinth", parents={"Yoke2": 2}
        )
        links, base = struct.unpack_from("<ii", paired, 24)
        self.assertEqual(
            struct.unpack_from("<7i", paired, links), (-1, 0, 1, 2, 3, 2, 5)
        )
        self.assertEqual(
            struct.unpack_from("<7f", paired, base + 36), (0, 0, 0, 1, 0, 0, 0)
        )
        self.assertEqual(struct.unpack_from("<f", paired, base + 64)[0], 5)

    def test_read_only_scalar_fields(self):
        self.assertEqual(
            reference_motion.field("# Speed = 5,\n Speed = 2.5,", "Speed"), 2.5
        )
        self.assertEqual(
            reference_motion.field(" Barrel = 'muzzle',", "Barrel"), "muzzle"
        )
        with self.assertRaises(ValueError):
            reference_motion.field("Speed = run(),", "Speed")


class GameValues(unittest.TestCase):
    def test_ballistic_arc_identifiers_are_limited_to_the_matching_field(self):
        values = [
            "RULEUBA_LowArc" if col == "BallisticArc" else "-"
            for col in unit_rules.WEAPON
        ]
        log = "lua: SLOTS a 1\nlua: VALUES a 0 " + " ".join(
            ["-"] * len(unit_rules.UNIT)
        )
        log += "\nlua: VALUES a 1 " + " ".join(values)
        _, rows = unit_rules.decode(log)
        self.assertEqual(rows["a", 1]["BallisticArc"], "RULEUBA_LowArc")
        for bad in (
            log.replace("-", "RULEUBA_LowArc", 1),
            log.replace("LowArc", "LowArc()"),
        ):
            with self.assertRaises(ValueError):
                unit_rules.decode(bad)

    def test_weapon_slot_counts_order_and_missing_values(self):
        row = "lua: VALUES alpha 0 " + " ".join(["-"] * len(unit_rules.UNIT))
        weapon = "lua: VALUES alpha 1 " + " ".join(["0"] * len(unit_rules.WEAPON))
        log = f"lua: SLOTS alpha 1\n{row}\n{weapon}"
        slots, rows = unit_rules.decode(log)
        self.assertEqual(slots, {"alpha": 1})
        self.assertEqual(rows["alpha", 0]["Defense.MaxHealth"], "-")
        self.assertEqual(rows["alpha", 1]["Damage"], "0")
        for bad in (
            log + "\n" + row,
            log.replace(weapon, ""),
            log.replace("alpha 1 ", "alpha 2 "),
            log.replace("0 0", "nan 0", 1),
            log.replace("- -", "-", 1),
        ):
            with self.assertRaises(ValueError):
                unit_rules.decode(bad)
