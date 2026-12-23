"""Check a complete 8v8 Rush game with Aeon on the left and UEF on the right."""

from march_battle import require, run_battle, sample_frames

# Stock server, original game catalog, engine revision 3b137b2cb.
LAST = 2877
GAMEPLAY = "908106ae2146f8063827932355ad4ada7d100bcc08ae7ab6bbaf2221dc6d48b0"


def units(frame, blueprint):
    return [(u[2], u[4], u[5]) for u in frame["own"] if u[1] == blueprint]


def check(peer):
    left = sample_frames(peer, 1, (1475, 1480, 1584, 1750, 1751, 2209, 2875, 2876))
    require([left[t]["eco"]["reclaimed"][0] for t in (1475, 1480)] == [52.1, 84.2],
            "commander interrupted the salvage operation")
    require((41.5, 64.9, 1) in units(left[1584], "ual0105"), "wrong land factory order")
    require(units(left[1750], "ual0105") == [(46.2, 64.5, 120)] and
            not units(left[1751], "ual0105"), "generator explosion missed the engineer")
    require(units(left[2209], "ual0201") == [(45.3, 64.4, 140)], "missing base defense")
    require(units(left[2875], "ual0001") == [(46.5, 68.2, 36)] and
            not units(left[2876], "ual0001"), "wrong Aeon commander loss")

    right = sample_frames(peer, 2, (1395, 1519, 1650, 2002, LAST))
    require((75.5, 56.5, 1) in units(right[1395], "ueb0101"), "wrong factory site")
    require(units(right[1519], "ueb0102") == [(85.5, 70.5, 401)], "wrong air yard")
    for tick, x, z, hp in [(1519, 81.5, 68.2, 12000), (1650, 69.6, 58.8, 12000),
                           (2002, 65.9, 58.5, 12000), (LAST, 65.9, 58.5, 9293)]:
        require(units(right[tick], "uel0001") == [(x, z, hp)], f"wrong UEF advance at {tick}")


if __name__ == "__main__":
    run_battle(__doc__, "rush", 311, LAST, GAMEPLAY, check, factions=(2, 1))
