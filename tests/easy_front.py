"""Verify artillery, recovery and commander loss in a complete Easy 8v8 battle."""

import json

from march_battle import require, run_battle

# Measured on the unmodified server at revision 3b137b2cb with the original game.
LAST = 4089
GAMEPLAY = "59bd12f23859202a7fad028660bb25df01fcbae84a10a5b9d4ff5307a4923c4c"


def samples(peer, army, ticks):
    frames = {}
    with (peer / f"army{army - 1}/view.jsonl").open() as stream:
        next(stream)
        for tick in range(max(ticks) + 1):
            line = next(stream)
            if tick in ticks:
                frame = json.loads(line)
                require(frame["beat"] == tick, "wrong replay frame")
                frames[tick] = frame["own"]
    return frames


def check(peer):
    expected = {1885: 0, 1886: 1, 1957: 1, 2495: 4, 2502: 2, 2516: 1, 2531: 1, 2532: 0}
    for tick, units in samples(peer, 1, expected).items():
        bots = [u for u in units if u[1] == "uel0106"]
        require(len(bots) == expected[tick], f"wrong Skipper count at {tick}")
        if tick == 1957:
            require(bots[0][5:8] == [75, 75, 1], "first Skipper failed to complete")
        if tick == 2531:
            require(bots[0][2:5] == [55.7, 11.8, 60.5], "wrong firing position")

    crew = samples(peer, 2, (2805, 2844, 3443, 3444, 3882, 4051, 4089))
    for tick, count in [(2805, 1), (2844, 2), (3882, 5), (4051, 6)]:
        require(sum(u[1] == "ual0105" for u in crew[tick]) == count,
                f"wrong hangar production at {tick}")
    require(not any(u[1] == "uab0101" for u in crew[3443]), "premature factory rebuild")
    for tick, progress in [(3444, 0), (3882, .48), (4051, .76), (4089, .82)]:
        sites = [(u[2], u[4], u[7]) for u in crew[tick] if u[1] == "uab0101"]
        require(sites == [(88.5, 65.5, progress)], f"factory rebuild changed at {tick}")

    line = samples(peer, 10, (2890, 2891, 3267, 3268, 3278, 3626, 3800))
    for tick, count in [(2890, 0), (2891, 1), (3267, 1), (3268, 2), (3800, 2)]:
        require(sum(u[1] == "ual0103" for u in line[tick]) == count,
                f"wrong artillery production at {tick}")
    battery = [u for u in line[3278] if u[1] == "ual0103" and u[7] == 1]
    require(len(battery) == 1 and battery[0][2:6] == [111.9, 12.5, 64.6, 150],
            "first artillery rollout changed")
    require(any(u[1] == "ual0201" and u[7] == 0 for u in line[3626]), "missing tank order")
    require(any(u[1] == "ual0103" for u in samples(peer, 8, (3828,))[3828]),
            "second army failed to start artillery")
    hangar = samples(peer, 13, (3981,))[3981]
    require(any(u[1] == "uel0105" and u[2:6] == [22.5, 12.9, 98.5, 1] for u in hangar),
            "UEF hangar failed to start training")
    end = samples(peer, 1, (4087, 4088))
    require([u[5] for u in end[4087] if u[1] == "uel0001"] == [49], "wrong final hit points")
    require(not any(u[1] == "uel0001" for u in end[4088]), "commander survived")


if __name__ == "__main__":
    run_battle(__doc__, "easy", 841, LAST, GAMEPLAY, check)
