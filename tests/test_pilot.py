import copy
import unittest

from tools.pilot import Pilot


class PilotTests(unittest.TestCase):
    def setUp(self):
        self.frame = {
            "tick": 60,
            "own": [[0, "uel0001", 24.5, 12, 64.5, 12000]],
            "contacts": [],
            "eco": {"stored": [650, 4000]},
        }

    def test_wait_for_arrival_and_funds(self):
        bot = Pilot(0, "builder")
        self.frame["tick"] = 50
        self.assertIsNone(bot.decide(self.frame))
        self.frame["tick"] = 60
        self.assertEqual(bot.decide(self.frame)["action"], "build")
        self.frame["tick"] = 200
        self.assertIsNone(bot.decide(self.frame))
        self.frame["tick"] = 230
        self.assertEqual(bot.decide(self.frame)["action"], "move")
        self.frame["eco"]["stored"] = [70, 800]
        self.assertEqual(Pilot(0, "builder").decide(self.frame)["action"], "move")

    def test_ignores_allied_commanders(self):
        for seat in (0, 1):
            solo = Pilot(seat, "charge").decide(self.frame)
            self.frame["contacts"] = [
                [15, "uel0001", "", "land", 24.5, 12, 40.5, 287, 12000, 12000, seat+2]
            ]
            self.assertEqual(Pilot(seat, "charge").decide(self.frame), solo)
            self.frame["contacts"] = []

    def test_react_to_contact_and_hold_fire_position(self):
        contact = [15, "ual0001", "", "land", 24.5, 12, 40.5, 28, 11000, 11000, 1]
        self.frame["contacts"] = [contact]
        bot = Pilot(0, "charge")
        original = copy.deepcopy(self.frame)
        order = bot.decide(self.frame)
        self.assertEqual(order["reason"], "pursue")
        self.assertEqual(order["data"]["z"], 52.5)
        self.assertEqual(original, self.frame)
        contact[6] = 48
        self.frame["tick"] = 120
        self.assertIsNone(bot.decide(self.frame))
        self.frame["contacts"] = []
        self.frame["tick"] = 130
        self.assertIsNone(bot.decide(self.frame))

    def test_miner_waits_for_construction(self):
        pilot = Pilot(0, "mining")
        self.frame["own"][0][2:5] = [76.5, 12, 23.5]
        order = pilot.decide(self.frame)
        self.assertEqual(order["data"], dict(unit=0, x=68.5, z=16.5))
        self.frame["tick"] = 150
        self.frame["own"].append([1, "ueb1103", 68.5, 12, 16.5, 450, 600, .75])
        self.assertIsNone(pilot.decide(self.frame))
        self.frame["own"][-1][7] = 1
        self.assertEqual(pilot.decide(self.frame)["data"], dict(unit=0, x=68.5, z=30.5))

    def test_armor_deploys_only_completed_tanks(self):
        pilot = Pilot(0, "armor")
        def decide(tick):
            self.frame["tick"] = tick
            return pilot.decide(self.frame)

        self.assertEqual(decide(60)["action"], "foundry")
        yard = [1, "ueb0101", 30.5, 12, 64.5, 2500, 5000, .5]
        self.frame["own"].append(yard)
        self.assertIsNone(decide(100))
        yard[7] = 1
        self.frame["eco"]["stored"] = [55, 500]
        self.assertIsNone(decide(370))
        self.frame["eco"]["stored"] = [200, 2000]
        self.assertEqual(decide(380)["data"]["unit"], 1)
        self.assertEqual(decide(420)["action"], "lance")
        tank = [2, "uel0201", 30.5, 12, 64.5, 150, 300, .5]
        self.frame["own"].append(tank)
        self.assertIsNone(decide(460))
        tank[7] = 1
        self.assertEqual(decide(520)["action"], "engage")
        self.assertIsNone(decide(560))
        self.frame["own"].append([3, *tank[1:]])
        self.assertEqual(decide(700)["data"]["unit"], 3)
        self.assertEqual(decide(740)["reason"], "advance")

    def test_delta_dispatches_replacements_with_recycled_ids(self):
        pilot = Pilot(0, "delta")
        for tick, action, building in [
            (60,"pump",[1,"ueb1103",68.5,12,106.5,600,600,1]),
            (140,"pump",[2,"ueb1103",68.5,12,120.5,600,600,1]),
            (210,"build",[3,"ueb1101",76.5,12,116.5,600,600,1]),
            (350,"foundry",[4,"ueb0101",82.5,12,114.5,4800,4800,1]),
        ]:
            self.frame["tick"] = tick
            self.assertEqual(pilot.decide(self.frame)["action"], action)
            self.frame["own"].append(building)
        for n in range(6):
            self.frame["tick"] = 660+40*n
            self.assertEqual(pilot.decide(self.frame)["action"], "lance")
        for n in range(6):
            self.frame["tick"] = 920+160*n
            tank = [5,"uel0201",82.5,12,114.5,150,300,.5]
            self.frame["own"].append(tank)
            self.assertIsNone(pilot.decide(self.frame))
            self.frame["tick"] += 80
            tank[7] = 1
            self.assertEqual(pilot.decide(self.frame)["action"], "engage")
            self.frame["own"].pop()
        self.frame["tick"] += 40
        self.assertEqual(pilot.decide(self.frame)["reason"], "advance")

    def test_armor_recovers_from_factory_loss(self):
        pilot = Pilot(0, "armor")
        self.assertEqual(pilot.decide(self.frame)["action"], "foundry")
        self.frame["tick"] += 40
        self.assertEqual(pilot.decide(self.frame)["reason"], "advance")

    def test_no_commander(self):
        self.frame["own"] = [[1, "ueb1101", 20, 12, 64, 600]]
        self.assertIsNone(Pilot(0, "charge").decide(self.frame))

    def test_search_if_base_is_empty(self):
        bot = Pilot(0, "charge")
        for n in range(3):
            self.frame["tick"] += 50
            order = bot.decide(self.frame)
            self.frame["own"][0][2] = order["data"]["x"]
        self.assertEqual(order["reason"], "search")
