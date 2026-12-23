"""Bake seamless material layers, slopes, roadways and the flooded canyon. Requires NumPy."""

from pathlib import Path

import numpy as np
from materials import dds

ART = Path(__file__).resolve().parents[1] / "art" / "basin"


def grid(n):
    z, x = np.indices((n, n), dtype=np.float32)
    return (x + 0.5) / n, (z + 0.5) / n


def noise(x, z, r, seed):
    """Cubic interpolation on a torus lets both texture axes repeat."""
    rng = np.random.default_rng(seed)
    v = rng.uniform(-1, 1, (r, r)).astype(np.float32)
    i, j = np.floor(x * r), np.floor(z * r)
    a, b = x * r - i, z * r - j
    a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    i, j = i.astype(np.int32) % r, j.astype(np.int32) % r
    k, l = (i + 1) % r, (j + 1) % r
    return (v[j, i] * (1 - a) + v[j, k] * a) * (1 - b) + (
        v[l, i] * (1 - a) + v[l, k] * a
    ) * b


def unit(v):
    return np.clip(v, 0, 1)


def smooth(v):
    v = unit(v)
    return v * v * (3 - 2 * v)


def save(name, *channels):
    rgba = np.stack(np.broadcast_arrays(*channels), axis=-1)
    h, w = rgba.shape[:2]
    data = dds(w, h, np.clip(rgba + 0.5, 0, 255).astype(np.uint8).tobytes())
    (ART / (name + ".dds")).write_bytes(data)


def normals(name, elevation, amplitude, alpha=255):
    dx, dz = [
        (np.roll(elevation, 1, axis) - np.roll(elevation, -1, axis)) * amplitude
        for axis in (1, 0)
    ]
    f = 127.5 / np.sqrt(dx * dx + dz * dz + 1)
    save(name, 127.5 + dx * f, 127.5 + dz * f, 127.5 + f, alpha)


def strata():
    x, z = grid(512)
    n = lambda r, seed: noise(x, z, r, seed)
    fine = n(236, 27)
    dust = np.random.default_rng(3).standard_normal(x.shape).astype(np.float32)
    silt = n(65, 17)
    grain = n(113, 38)
    moss = n(9, 42) + 0.51 * n(30, 41) + 0.46 * silt + 0.23 * grain
    clump = smooth((moss + 0.55) * 0.97)
    light = 6 * grain + 5 * dust + 8 * silt + 5 * fine + 7 * n(6, 19)
    seed = unit((fine + grain - 1) * 3)
    save(
        "heath",
        41 + 23 * clump + light + 19 * seed,
        56 + 27 * clump + light + 25 * seed,
        52 + 7 * clump + light + 12 * seed,
        14,
    )
    normals("grit", 0.28 * clump + 0.12 * silt + 0.12 * fine + 0.05 * dust, 0.56)
    veins = n(12, 45) + 0.43 * n(26, 14) + 0.28 * silt
    seams = np.exp(-36 * np.abs(veins))
    light = 7 * silt + 3 * dust + 6 * fine + 11 * n(10, 53) + 12 * veins - 22 * seams
    save("dust", 115 + light, 79 + light * 0.83, 54 + light * 0.73, 11)
    normals(
        "sand",
        0.19 * veins - 0.23 * seams + 0.09 * silt + 0.06 * fine + 0.016 * dust,
        0.48,
    )

    # Layered basalt breaks along shear lines. Each shelf has a lit lip
    # and a shadow underneath, with finer fracture channels across it.
    a = x + 0.037 * n(3, 4) + 0.013 * n(9, 5) + 0.005 * silt
    b = z + 0.058 * n(3, 6) + 0.021 * n(7, 7) + 0.008 * n(18, 8) + 0.0015 * fine
    edge = (b * 9 - a * 3 + 0.06 * grain) % 1
    fracture = np.abs(noise(a, b, 12, 733) + 0.21 * n(37, 23))
    cracks = np.exp(-22 * fracture)
    strata = np.exp(-11 * edge)
    lip = np.exp(-13 * (1 - edge))
    high = 12 * n(5, 82) + 7 * noise(a, b, 23, 9) + 7 * silt + 4 * dust + 6 * grain
    h = high - 24 * cracks - 27 * strata + 21 * lip
    save("slate", 66 + h, 69 + h, 74 + h, 27)
    normals("fault", 0.35 * edge - 0.3 * cracks - 0.22 * strata + high / 95, 0.84)

    # Interlocking steel and concrete plates around the factory apron.
    u, v = x * 8 % 1, z * 8 % 1
    border = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
    joint = unit((0.03 - border) * 45)
    bevel = unit((0.022 - np.abs(border - 0.052)) * 48)
    notch = (np.abs(u - 0.5) > 0.398) & (np.abs(v - 0.5) > 0.398)
    variation = np.random.default_rng(39).uniform(-5, 5, (8, 8))[
        (z * 8).astype(int), (x * 8).astype(int)
    ]
    h = (
        variation
        + 3 * silt
        + 2 * dust
        + 3 * grain
        - 27 * joint
        + 10 * bevel
        - 15 * notch
    )
    edge = (np.abs((z * 2 + 0.5) % 1 - 0.5) < 0.037) & (
        np.abs((x * 4 + 0.5) % 1 - 0.5) > 0.12
    )
    paint = edge * unit(0.63 + 0.5 * silt + 0.34 * fine + 0.3 * dust)
    save("apron", 65 + h + 91 * paint, 68 + h + 51 * paint, 69 + h - 9 * paint, 37)
    normals("panel", -0.3 * joint + 0.08 * bevel + 0.025 * grain - 0.15 * notch, 0.6)

    # Wind ripples travel across the lake in four directions.
    h = n(14, 74) + 0.54 * n(29, 15) + 0.17 * n(53, 28) + 0.11 * n(94, 73)
    swell = np.sin(2 * np.pi * (z * 39 + x * 8 + 0.65 * n(9, 9)))
    normals("wind", h + 0.42 * swell, 0.68, 62 + 28 * h + 15 * swell)
    t = np.linspace(0, 1, 256)[None, :]
    save("lake", 38 - 30 * t, 118 - 87 * t, 125 - 75 * t, 205 * unit(t * 4))


def canyon(x, z):
    """A traversable, level central strip, enclosed by two glacial cirques."""
    u, v = x / 256, z / 256
    bank = np.abs(z - 128)
    folded = noise(u, v, 5, 85)
    small = (
        noise(u, v, 13, 87) + 0.32 * noise(u, v, 37, 86) + 0.16 * noise(u, v, 68, 81)
    )
    rim = bank + folded * 11 + small * 5
    ridge = unit(1 - np.abs(rim - 84) / 27)
    rise = 10 + ridge**1.7 * (9 + 8 * np.abs(folded) + 3 * small)
    pools = smooth((rim - 88) / 23) * smooth((np.abs(x - 128) + folded * 28 - 24) / 38)
    wall = rise * (1 - pools) + (3 + small + folded * 2) * pools
    return 10 + (wall - 10) * smooth((bank - 53) / 12)


def paint(big):
    x, z = grid(1024)
    n = 4096 if big else 256
    a, b = x * n, z * n
    lane = (b % 512 - 256) if big else b - 128
    mult = 8 if big else 1
    coarse = noise(x, z, 7 * mult, 25)
    detail = (
        noise(x, z, 19 * mult, 23)
        + 0.46 * noise(x, z, 41 * mult, 84)
        + 0.23 * noise(x, z, 146 * mult, 16)
    )
    speckle = noise(x, z, 350, 18)
    fault = coarse + 0.5 * detail + 0.17 * speckle
    scale = 8 if big else 1
    route = np.abs(lane / scale + np.sin(a / (13 * scale)) * 1.12 + fault * 0.4)
    track = smooth(1.34 - route * 0.37 + 0.54 * detail)
    apron = np.minimum(np.abs(a - 48), np.abs(a - 208))
    pad = np.maximum(apron, np.abs(lane)) + 0.12 * (apron + np.abs(lane))
    field = unit((16 - pad) * 0.36 + 0.23 * speckle) if not big else 0
    rust = unit(0.16 + 0.77 * fault + 0.31 * detail)
    soil = unit(rust + track * 0.68 + field * 0.65)
    if big:
        slope = unit((np.abs(lane) - 119) / 52 + 0.45 * fault)
        deep = 0
    else:
        h = canyon(a, b)
        deep = unit((8.5 - h) * (0.13 + 0.032 * detail + 0.013 * speckle))
        slope = unit(
            (h - 10) * 0.19 + smooth((10 - h) / 3) + 0.13 * speckle + 0.1 * detail
        )
        save("water", 230 + 21 * fault, 255 * deep, 0, 95 * deep)
    talus = unit(0.91 - 1.9 * np.abs(coarse - 0.39) + 0.41 * detail + 0.21 * speckle)
    rocks = unit(slope + talus * 0.77 * (1 - track) * (1 - field))
    metal = unit(field * (0.97 + 0.06 * detail + 0.05 * speckle))
    prefix = "valley" if big else "canyon"
    # Break up the repeat of the valley floor using a second layer in
    # world space at a different frequency, preserving pavement and scarps.
    lichen = unit(
        0.55 + 0.49 * noise(x, z, 17 * mult, 489) + 0.25 * detail + 0.22 * speckle
    )
    lichen *= unit(1 - rocks - soil - metal)
    save(
        prefix,
        127 + 128 * soil,
        127 + 128 * rocks,
        127 + 128 * metal,
        127 + 128 * lichen,
    )

    def preview(a, b, c, d, e):
        tint = a + (b - a) * soil
        tint = tint * (1 - rocks) + c * rocks
        tint = tint * (1 - metal) + d * metal
        color = tint * (1 - deep) + deep * e + 5 * detail
        return color.reshape(256, 4, 256, 4).mean((1, 3))

    save(
        prefix + "-preview",
        preview(55, 133, 77, 84, 19),
        preview(86, 90, 79, 88, 78),
        preview(74, 69, 86, 92, 98),
        255,
    )


if __name__ == "__main__":
    ART.mkdir(parents=True, exist_ok=True)
    strata()
    x, z = np.meshgrid(np.arange(257), np.arange(257))
    heights = np.round(canyon(x, z) * 128).astype("<u2")
    assert np.all(heights[75:182] == 1280)
    (ART / "elevation.raw").write_bytes(heights.tobytes())
    paint(False)
    paint(True)
