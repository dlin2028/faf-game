"""Procedural RGBA material maps for the basin, steel, enamel and lights."""

import math
import struct
from functools import lru_cache


def dds(w, h, pixels):
    if len(pixels) != w * h * 4:
        raise ValueError("wrong surface dimensions")
    levels = [pixels]
    a, b = w, h
    while a > 1 or b > 1:
        level = bytearray()
        for y in range(0, max(1, b - 1), 2):
            for x in range(0, max(1, a - 1), 2):
                row = 4 * (y * a + x)
                col = row + 4 if a > 1 else row
                dy = 4 * a if b > 1 else 0
                for i in range(4):
                    level.append(
                        (
                            pixels[row + i]
                            + pixels[col + i]
                            + pixels[row + dy + i]
                            + pixels[col + dy + i]
                            + 2
                        )
                        // 4
                    )
        pixels = level
        levels.append(level)
        a, b = max(1, a // 2), max(1, b // 2)
    return struct.pack(
        "<4s31I",
        b"DDS ",
        124,
        0x2100F,
        h,
        w,
        w * 4,
        0,
        len(levels),
        *([0] * 11),
        32,
        0x41,
        0,
        32,
        255,
        65280,
        16711680,
        4278190080,
        0x401008,
        0,
        0,
        0,
        0,
    ) + b"".join(levels)


def grain(x, y):
    v = (x * 374761393 + y * 668265263) & 0xFFFFFFFF
    v = ((v ^ (v >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((v ^ (v >> 16)) & 65535) / 32768 - 1


def cloud(x, y, n):
    a, b = x * n, y * n
    i, j = math.floor(a), math.floor(b)
    a -= i
    b -= j
    a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    left, right, up, down = i % n, (i + 1) % n, j % n, (j + 1) % n
    return (1 - b) * ((1 - a) * grain(left, up) + a * grain(right, up)) + b * (
        (1 - a) * grain(left, down) + a * grain(right, down)
    )


def byte(x):
    return min(255, max(0, round(x)))


@lru_cache(maxsize=1)
def art():
    assets = {}
    texels = bytearray()
    surface = bytearray()
    relief = bytearray()
    # Each row of the atlas has four square 32-pixel panels.
    palette = (
        (44, 59, 70),
        (141, 163, 176),
        (194, 211, 210),
        (161, 190, 197),
        (227, 147, 55),
        (25, 33, 43),
        (74, 177, 234),
        (214, 190, 138),
    )
    for y in range(64):
        for x in range(128):
            i = 4 * (y // 32) + x // 32
            a, b = x % 32, y % 32
            edge = min(a, b, 31 - a, 31 - b)
            light = 1.0
            if edge <= 1:
                light = 0.28
            elif edge == 2:
                light = 1.2 if min(a, b) == 2 else 0.56
            elif min(abs(a - 4), abs(a - 27)) == 0 and b in (4, 27):
                light = 0.32
            elif i == 5 and b % 5 < 2:
                light = 0.35
            elif i == 7 and (a + b) % 16 < 8:
                light = 0.18
            texels.extend(
                [byte(v * light + grain(x, y) * 7) for v in palette[i]] + [255]
            )
            surface.extend(
                (44, 63, 26 if i == 6 else 0, 225 if i == 3 and edge > 1 else 0)
            )
            relief.extend((128, 128, 255, 128))
    for name, pix in [("albedo", texels), ("specteam", surface), ("normalsts", relief)]:
        assets["units/plating_" + name + ".dds"] = dds(128, 64, pix)
    sky = bytes(
        c for y in range(64) for x in range(64) for c in (165 - y, 198 - y, 206, 255)
    )
    assets["textures/environment/horizonlookup.dds"] = dds(64, 64, sky)
    assets["textures/environment/cirrus000.dds"] = dds(
        64,
        64,
        bytes(
            c
            for y in range(64)
            for x in range(64)
            for c in (240, 232, 200, byte(cloud(x / 64, y / 64, 6) * 80))
        ),
    )
    return assets


def icon(kind, state):
    n = 24 if kind == "forge" else 18
    data = bytearray()
    for y in range(n):
        for x in range(n):
            a = abs(x - (n - 1) / 2)
            b = abs(y - (n - 1) / 2)
            r = n // 2 - 1
            d = max(a, b)
            if kind in ("forge", "mill"):
                d = (a + b) * 0.86
            elif kind in ("works", "tower"):
                d = math.hypot(a, b)
            elif kind in ("courier", "ranger", "kite", "rook", "anvil", "cairn"):
                d = max(a, b, (a + b) * 0.70)
            mark = {
                "forge": a < 1.2 or b < 1.2,
                "works": a < 3 and b < 3,
                "tower": a + b < 3,
                "mill": a < 1.1 or b < 1.1,
                "cell": b < 1.1,
                "courier": a < 1.1 or b < 1.1,
                "kite": abs(a + b - 3.4) < 1,
                "rook": a < 1 and b < 3.1,
                "anvil": b < 2.1 and a < 4.1,
                "cairn": abs(a - b) < 1 and y < n * 0.55,
                "ranger": abs(b - 0.55 * a) < 1.2 and y < n * 0.6,
                "dynamo": abs(x + y - n + 1) < 1.4,
            }[kind]
            color = 0 if d > r or (mark and d < r - 2) else 139
            if "selected" in state and d > r - 1.5:
                color = 255
            if "over" in state and mark:
                color = 150
            data.extend((color, color, color, 0 if d > r + 1 else 255))
    return dds(n, n, data)


def symbols():
    return {
        "textures/ui/common/game/strategicicons/kiln_"
        + kind
        + "_"
        + state
        + ".dds": icon(kind, state)
        for kind in [
            "forge",
            "works",
            "tower",
            "mill",
            "cell",
            "courier",
            "ranger",
            "kite",
            "rook",
            "anvil",
            "cairn",
            "dynamo",
        ]
        for state in ["rest", "over", "selected", "selectedover"]
    }


@lru_cache(maxsize=1)
def ordnance():
    """Soft plasma sprites, cooling curve and two layers of residue."""
    flare, pit, ash, ramp = (bytearray() for _ in range(4))
    for y in range(128):
        for x in range(128):
            u, v = (x - 63.5) / 64, (y - 63.5) / 64
            r = math.hypot(u, v)
            theta = math.atan2(v, u)
            rays = math.cos(6 * theta) ** 18 * math.exp(-5 * r)
            light = (
                1.7 * math.exp(-42 * r * r) + 0.7 * math.exp(-5 * r * r) + 0.55 * rays
            )
            a = byte(255 * light * max(0, 1 - r))
            flare.extend((a, a, a, a))
            grit = grain(x, y)
            billow = cloud(u, v, 3) + 0.42 * cloud(u, v, 12)
            radius = r + 0.08 * billow + 0.04 * grit
            rim = math.exp(-90 * (radius - 0.47) ** 2)
            carbon = byte(25 + 35 * rim + 14 * grit + 10 * billow)
            pit.extend(
                (
                    carbon,
                    byte(carbon * 0.79),
                    byte(carbon * 0.65),
                    byte(300 * (0.9 - radius)),
                )
            )
            ash.extend((59, 48, 39, byte((1 - r) * max(0, 1 + billow + grit) * 74)))
    weld = bytearray()
    for _ in range(4):
        for x in range(128):
            t = x / 127
            weld.extend(
                (
                    byte(255 * (1 - t) ** 4),
                    byte(300 * (1 - t) ** 1.6),
                    byte(450 * (1 - t) ** 1.2),
                    byte(255 * (1 - t) ** 1.4),
                )
            )
            ramp.extend(
                (
                    byte(490 * (1 - t) ** 1.8),
                    byte(283 * (1 - t) ** 4),
                    byte(255 * (1 - t) ** 9),
                    byte(255 * (1 - t) ** 1.6),
                )
            )
    return {
        "textures/particles/arc_flare.dds": dds(128, 128, flare),
        "textures/particles/arc_heat.dds": dds(128, 4, ramp),
        "textures/particles/arc_weld.dds": dds(128, 4, weld),
        "env/common/decals/cinders/pit.dds": dds(128, 128, pit),
        "env/common/decals/cinders/ash.dds": dds(128, 128, ash),
    }
