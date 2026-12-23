"""Test the mission's Lua decisions and orders with a synthetic engine."""

from pathlib import Path
import runpy
import unittest

try:
    from lupa.lua51 import LuaRuntime
except ImportError:
    LuaRuntime = None


ROOT = Path(__file__).resolve().parents[1]


def start(mode='duel', seed=436):
    generator = runpy.run_path(str(ROOT / 'tools/highplain.py'))
    scripts = {'/maps/highplain/' + path.name: path.read_text(encoding='utf-8')
               for path in (ROOT / 'warfare/mission').glob('highplain_*.lua')}
    scripts['/maps/highplain/highplain_data.lua'] = 'HighPlain = ' + generator['lua'](generator['layout']())
    lua = LuaRuntime()
    game = lua.globals()
    game.mode, game.seed, game.scripts = mode, seed, lua.table_from(scripts)
    lua.execute(Path(__file__).with_name('mission_double.lua').read_text(encoding='utf-8'))
    return game


def unit(army, role):
    return next(u for u in army.units.values() if u.role == role)


@unittest.skipUnless(LuaRuntime, 'requires test-only lupa.lua51')
class HighPlainMission(unittest.TestCase):
    def test_all_generals_expand_train_and_deploy(self):
        game = start(mode='bots', seed=437)
        self.assertEqual((game.world.tick, game.world.seed), (5, 437))
        self.assertEqual(len(game.world.armies), 16)
        game.advance(495)
        ids = set()
        for army in game.world.armies.values():
            with self.subTest(army=army.id):
                self.assertTrue(army.auto and army.alive)
                self.assertGreaterEqual(len(army.units), 25)
                self.assertGreaterEqual(army.built, 12)
                self.assertGreaterEqual(army.tier, 2)
                self.assertGreater(army.incomeMass, 20)
                self.assertGreater(army.incomeEnergy, 160)
                units = list(army.units.values())
                self.assertGreaterEqual(sum(u.role == 12 for u in units), 2)
                self.assertTrue(any(u.role == 13 for u in units))
                self.assertTrue(any(8 <= u.role <= 11 and abs(u.x - army.x) > 80 for u in units))
                ids.update(u.id for u in units)
        self.assertEqual(len(ids), len(game.world.units))
        self.assertIn(0, ids)

    def test_foreign_or_duplicate_selection_rejects_whole_order(self):
        game = start()
        west, east = game.world.armies[1], game.world.armies[2]
        factory = unit(west, 12)
        for seat, selected in [(2, [factory.unit]), (3, [factory.unit]),
                               (1, [factory.unit, east.commander.unit]),
                               (1, [factory.unit, factory.unit])]:
            game.order(seat, 5, 4, 0, 0, -1, *selected)
            self.assertEqual(len(factory.queue), 0)
        game.order(1, 5, 4, 0, 0, -1, factory.unit)
        self.assertEqual(game.latest, 'HP O 5 1 5 4 1 -1 0 0')
        self.assertEqual(factory.queue[1].role, 4)

    def test_factory_waits_for_funds_then_charges_once_and_rallies(self):
        game = start()
        army = game.world.armies[1]
        factory = unit(army, 12).unit
        army.brain.MASS = 0
        game.order(1, 6, 0, 732, 196, -1, factory)
        game.order(1, 5, 4, 0, 0, -1, factory)
        game.advance(25)
        self.assertEqual((army.spentMass, army.spentEnergy, army.built), (0, 0, 0))
        game.advance(5)
        self.assertEqual((army.spentMass, army.spentEnergy), (54, 230))
        self.assertEqual((army.brain.MASS, army.brain.ENERGY), (6, 3770))
        game.advance(40)
        self.assertEqual(army.built, 0)
        game.advance(5)
        self.assertEqual((army.spentMass, army.spentEnergy, army.built), (54, 230, 1))
        destinations = [u.unit.moves[1] for u in army.units.values() if u.role == 4 and u.unit.moves[1]]
        self.assertEqual([(p[1], p[3]) for p in destinations], [(732, 196)])

    def test_research_unlocks_heavy_units_and_charges_both_resources(self):
        game = start()
        army = game.world.armies[1]
        land, air = unit(army, 12), unit(army, 13)
        game.order(1, 5, 5, 0, 0, -1, land.unit)
        game.order(1, 5, 11, 0, 0, -1, air.unit)
        self.assertEqual((len(land.queue), len(air.queue)), (0, 0))
        for option in (18, 17, 17):
            game.order(1, 5, option, 0, 0, -1, army.commander.unit)
        self.assertEqual((army.tier, army.spentMass, army.spentEnergy), (2, 180, 1200))
        game.order(1, 5, 5, 0, 0, -1, land.unit)
        game.order(1, 5, 11, 0, 0, -1, air.unit)
        game.advance(75)
        self.assertEqual((army.built, army.spentMass, army.spentEnergy), (2, 388, 2320))
        self.assertTrue({5, 11}.issubset(u.role for u in army.units.values()))

    def test_orders_require_visibility_and_allow_zero_as_a_guard_target(self):
        game = start()
        west, east = game.world.armies[1], game.world.armies[2]
        self.assertFalse(west.auto or east.auto)
        self.assertTrue(game.world.armies[3].auto)
        scout = unit(west, 3).unit
        game.order(1, 3, 0, 700, 200, 1 << 20, scout)
        self.assertEqual(len(scout.moves), 0)
        game.order(1, 3, 0, 700, 200, -1, scout)
        self.assertEqual(scout.moves[1][1], 700)
        game.order(1, 8, 0, 0, 0, 0, scout)
        self.assertEqual(game.latest, 'HP O 5 1 8 0 1 0 0 0')
        self.assertEqual(scout.moves[1][1], west.x)
        east.commander.unit.x = 700
        game.advance(5)
        game.order(1, 3, 0, 700, 200, 1 << 20, scout)
        self.assertEqual(unit(west, 3).target, 1 << 20)
        for option in (1, 0):
            game.order(1, 7, option, 0, 0, -1)
            self.assertEqual(west.auto, bool(option))
            self.assertFalse(east.auto)

    def test_last_army_target_resolves_then_leaves_the_index_on_death(self):
        game = start()
        west = game.world.armies[1]
        enemy = game.world.armies[16].commander
        target = 15 << 20
        self.assertEqual(enemy.unit.GetEntityId(enemy.unit), str(target))
        self.assertEqual(game.world.byId[target].army, 16)
        enemy.unit.x, enemy.unit.z = 700, west.z
        game.advance(5)
        scout = unit(west, 3)
        game.order(1, 3, 0, 700, 128, target, scout.unit)
        self.assertEqual(scout.target, target)
        self.assertEqual(game.latest, 'HP O 10 1 3 0 1 15728640 700 128')
        enemy.unit.x = 640
        game.world.armies[2].commander.unit.x = 610
        game.advance(5)
        shots = [event[3] for event in game.world.shots.values() if event[2] == scout.id]
        self.assertEqual(shots, [target])
        game.world.kill(enemy, west.commander)
        self.assertIsNone(game.world.byId[target])

    def test_two_builders_pay_for_only_one_battery_at_a_site(self):
        game = start()
        army = game.world.armies[1]
        builder = unit(army, 2).unit
        game.order(1, 4, 16, 623.75, 130.1, -1, builder, army.commander.unit)
        self.assertEqual(game.latest, 'HP O 5 1 4 16 2 -1 624 130')
        game.order(1, 4, 16, 623.75, 130.1, -1, army.commander.unit)
        game.advance(220)
        self.assertEqual((army.built, army.spentMass, army.spentEnergy), (1, 110, 570))
        battery = unit(army, 16)
        self.assertEqual((battery.x, battery.z), (623.75, 130.1))

    def test_extractor_requires_a_free_deposit(self):
        game = start()
        west, east = game.world.armies[1], game.world.armies[2]
        site = unit(west, 15).site
        builder = unit(east, 2)
        game.order(2, 4, 15, site.x, site.z, -1, builder.unit)
        self.assertEqual(len(builder.queue), 0)
        game.world.kill(west.commander, east.commander)
        game.advance(5)
        builder.unit.x, builder.unit.z = site.x, site.z
        game.order(2, 4, 15, site.x, site.z, -1, builder.unit)
        game.advance(50)
        self.assertEqual((site.owner.army, site.owner.role), (2, 15))
        self.assertEqual((east.built, east.spentMass, east.spentEnergy), (1, 45, 210))

    def test_losses_change_the_route_to_a_distant_base(self):
        game = start(mode='bots')
        army, target = game.world.armies[1], game.world.armies[16]
        for enemy in range(2, 16, 2):
            game.world.kill(game.world.armies[enemy].commander, army.commander)
        army.tier = 3
        scout = unit(army, 3).unit
        game.advance(100)
        army.lost = game.world.limit - 1
        game.advance(150)
        self.assertEqual(len(scout.moves), 1)
        army.lost += 1
        game.advance(150)
        self.assertEqual(len(scout.moves), 2)
        self.assertGreater(scout.moves[1][1], target.x)
        self.assertLess(abs(scout.moves[2][3] - target.z), 40)

    def test_last_commander_decides_victory_after_the_final_frame(self):
        for draw in (False, True):
            with self.subTest(draw=draw):
                game = start(mode='solo')
                armies = game.world.armies
                self.assertFalse(armies[1].auto)
                self.assertTrue(armies[2].auto)
                for enemy in range(2, 16, 2):
                    game.world.kill(armies[enemy].commander, armies[1].commander)
                game.advance(5)
                self.assertFalse(game.ended)
                self.assertEqual(len(armies[2].units), 0)
                if draw:
                    for ally in range(1, 17, 2):
                        game.world.kill(armies[ally].commander, armies[16].commander)
                game.world.kill(armies[16].commander, armies[1].commander)
                game.advance(5)
                self.assertTrue(game.ended and game.Sync.GameEnded)
                self.assertEqual(armies[1].kills, 8)
                self.assertTrue(game.previous.startswith('HP Z 15 '))
                self.assertEqual(game.latest, 'HP END 15 ' + ('0' if draw else '2'))


if __name__ == '__main__':
    unittest.main()
