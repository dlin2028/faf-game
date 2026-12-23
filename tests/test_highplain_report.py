"""Synthetic feed checks. Lupa is needed only to execute this test."""

from pathlib import Path
import unittest

try:
    from lupa.lua51 import LuaRuntime
except ImportError:
    LuaRuntime = None


MISSION = Path(__file__).resolve().parents[1] / 'warfare/mission/highplain_report.lua'
FIXTURE = """
local w = {tick=5, seed=436, catalog={}, armies={}, units={}, shots={}, impacts={}}
for i=1,16 do
    w.catalog[i] = {mass=10*i, energy=20*i, ticks=30*i, tier=1}
    w.armies[i] = {id=i, team=2, alive=i~=16, auto=i>2, tier=1,
        mass=9.5, energy=500.25, incomeMass=2.25, incomeEnergy=7.125,
        spentMass=5.8, spentEnergy=17.4, built=11, lost=6, kills=8}
end
w.catalog[1] = {tier=1}
for i=1,18 do
    local u = {id=i-1, army=2, role=12, x=-3, z=18.5, hp=98.5, maxHp=100.25,
        queue={}, seen=0, dead=i==17}
    w.units[i]=u
end
w.units[2].queue = {{role=4, start=5, finish=19}, {role=2}}
w.units[2].target = 0
w.units[2].seen = 1
w.units[3].queue = {{role=7}}
w.units[18].id = 9999999
for i=1,15 do
    w.shots[i]={i, 0, 5, 7, 3, 4, 1000, 900, 20, 5, 3}
    if i < 9 then w.impacts[i]=w.shots[i] end
end
return w
"""


@unittest.skipUnless(LuaRuntime, 'requires test-only lupa.lua51')
class ReportTest(unittest.TestCase):
    def test_feed(self):
        runtime = LuaRuntime()
        lines = []
        runtime.globals().LOG = lines.append
        report = runtime.execute(MISSION.read_text())
        world = runtime.execute(FIXTURE)
        report.Frame(world)
        self.assertEqual(lines[0], 'HP R 1 0 0 0 1')
        self.assertEqual(lines[15:18], ['HP R 16 160 320 480 1', 'HP F 5 436',
                                         'HP A 1 2 1 0 1 10 500 23 71 6 17 11 6 8'])
        self.assertEqual(lines[32], 'HP A 16 2 0 1 1 10 500 23 71 6 17 11 6 8')
        self.assertEqual(lines[-1], 'HP Z 5 17 15 8')
        self.assertTrue(all(len(line) <= 900 and '  ' not in line for line in lines))
        self.assertEqual([line.split()[1] for line in lines[33:-1]], list('UUUSSSII'))

        def rows(tag, width, limit):
            records = []
            for line in lines:
                if line.startswith('HP ' + tag + ' '):
                    values = [int(v) for v in line.split()[2:]]
                    self.assertTrue(0 < len(values) <= width * limit)
                    self.assertEqual(len(values) % width, 0)
                    records.extend(values[n:n + width] for n in range(0, len(values), width))
            return records

        units = rows('U', 12, 8)
        self.assertEqual([u[0] for u in units], [*range(16), 9999999])
        self.assertEqual(units[0], [0, 2, 12, 0, 19, 99, 100, 0, -1, 0, 0, 0])
        self.assertEqual(units[1][-5:], [1, 0, 2, 4, 19])
        self.assertEqual(units[2][-3:], [1, 7, 0])
        events = [[i, 0, 5, 7, 3, 4, 1000, 900, 20, 5, 3] for i in range(1, 16)]
        self.assertEqual(rows('S', 11, 7), events)
        self.assertEqual(rows('I', 11, 7), events[:8])
        self.assertEqual((len(world.shots), len(world.impacts), len(world.units)), (0, 0, 18))

        lines.clear()
        report.Frame(world)
        self.assertFalse(lines)
        world.tick, world.units, world.winner = 9, runtime.table(), 0
        report.Frame(world)
        self.assertEqual([line.split()[1] for line in lines], ['F'] + ['A'] * 16 + ['Z'])
        self.assertEqual(lines[-1], 'HP Z 9 0 0 0')


if __name__ == '__main__':
    unittest.main()
