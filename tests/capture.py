"""Verify a full 16-bot March Front battle, including cross-faction captures."""
import json

from march_battle import require, run_battle

# Measured on the unmodified server at revision 3b137b2cb with the original game.
LAST = 3405
GAMEPLAY = "2f0df51402b9231722e0091956e4d4375481cf271687d317a275ae1a41a0d12d"


def check_captures(peer):
    # Native entity IDs change on capture and can be recycled. Trace
    # each structure by blueprint and site across both owners instead.
    expected = {
        ("ueb1101", 46.5, 63.5): (1, 12, 1145),
        ("ueb1101", 46.5, 65.5): (1, 12, 1183),
        ("uab1101", 81.5, 63.5): (2, 7, 1196),
        ("uab1101", 81.5, 65.5): (2, 5, 1264),
        ("ueb0101", 41.5, 64.5): (1, 12, 1290),
        ("ueb1101", 48.5, 63.5): (1, 12, 1312),
        ("uab0101", 76.5, 64.5): (2, 11, 1376),
        ("uab1101", 83.5, 63.5): (2, 11, 1399),
        ("uab1101", 83.5, 65.5): (2, 11, 1421),
    }
    neighbor = ("uab1101", 83.5, 63.5)
    removed = {
        ("uab1101", 81.5, 63.5): 1436,
        ("uab1101", 81.5, 65.5): 1645,
        ("uab1101", 83.5, 65.5): 1719,
        ("uab0101", 76.5, 64.5): 1837,
        neighbor: 1856,
        ("ueb1101", 48.5, 63.5): LAST,  # destroyed in the commander's blast
    }
    health = {}
    radar = {}
    # The two factories are working on different hulls when taken.
    bays = {
        ("uel0105", 41.5, 64.8): (1, 1289),
        ("ual0201", 76.5, 64.9): (2, 1375),
    }
    ownership = {}
    unfinished = []
    for army in range(1, 17):
        with (peer / f"army{army - 1}" / "view.jsonl").open() as stream:
            next(stream)
            foreign = "uab" if army % 2 else "ueb"
            for tick in range(LAST + 1):
                frame = json.loads(next(stream))
                require(frame["beat"] == tick, "view jumped over a simulation tick")
                if army == 1 and tick >= LAST - 2:
                    hp = [u[5] for u in frame["own"] if u[1] == "uel0001"]
                    require(hp == ([63] if tick == LAST - 2 else []), "wrong commander loss")
                if army == 2 and tick >= LAST - 1:
                    hp = [u[5] for u in frame["own"] if u[1] == "ual0001"]
                    require(hp == ([11000] if tick < LAST else [8501]), "wrong blast damage")
                if army == 16 and tick == LAST:
                    armor = sorted((u[2], u[4]) for u in frame["own"] if u[1] == "ual0201" and u[7] == 1)
                    require(armor == [(110.2, 100.5), (110.4, 106.8), (113.4, 112.1)], "guard formation drift")
                    require(any(u[1] == "ual0106" and u[7] == .78 for u in frame["own"]),
                            "missing assault bot under construction")
                if army == 8 and tick in (2406, 2407):
                    leader, = (u for u in frame["contacts"] if u[1] == "uel0001" and u[-1] == 0)
                    radar[tick] = len(frame["contacts"]), leader[7]
                    require(any(u[1] == "uab3101" and u[7] == 1 for u in frame["own"]),
                            "expected the radar station at the eighth base")
                if army == 16 and tick == 2448:
                    ready = [u[1] for u in frame["own"] if u[7] == 1]
                    require(ready.count("ual0201") == 3 and ready.count("ual0101") == 3,
                            "expected three tanks and three scouts in army 16")
                    require(any(u[1] == "ual0101" and (u[2], u[4]) == (15.7, 17.5) for u in frame["own"]),
                            "the first scout did not reach the far corner")
                for u in frame["own"]:
                    site = (u[1], u[2], u[4])
                    if site == neighbor and army == 11 and 1718 <= tick <= 1722:
                        health[tick] = u[5]
                    if site in bays and tick >= bays[site][1]:
                        require(0 < u[7] < 1, "expected a partially built unit")
                        unfinished.append((site, army, tick))
                    if u[1].startswith(foreign):
                        require(site in expected, f"unexpected transfer at {site}")
                    if site in expected and tick >= expected[site][2] - 1:
                        require(u[7] == 1, "incomplete captured site")
                        ownership.setdefault((site, tick), []).append(army)
    for site, (old, new, tick) in expected.items():
        require(ownership.get((site, tick - 1)) == [old], f"original owner missing at {site}")
        for t in range(tick, LAST + 1):
            owners = [new] if t < removed.get(site, LAST + 1) else []
            require(ownership.get((site, t), []) == owners, f"incorrect owner at {site} on tick {t}")
    require(radar == {2406: (124, 28), 2407: (145, 29)},
            "radar should reveal 21 more contacts and reacquire the opposing commander")
    require(health == {1718: 356, 1719: 356, 1720: 356, 1721: 106, 1722: 106},
            "blast must damage the neighboring generator two ticks after the first loss")
    require(sorted(unfinished) == sorted((site, *state) for site, state in bays.items()),
            "factory capture failed to cancel the unfinished engineer or tank")


if __name__ == "__main__":
    run_battle(__doc__, "rush", 127, LAST, GAMEPLAY, check_captures)
