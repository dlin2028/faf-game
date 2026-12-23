#!/usr/bin/env python3
"""Bake the original relief map used behind the front end. Requires NumPy."""

from pathlib import Path

import numpy as np
from materials import dds

W, H = 1536, 960


def relief():
    rng = np.random.default_rng(41707)
    y, x = np.indices((H, W), dtype=np.float32)
    u = x / H
    v = y / H

    def noise(x, y, f):
        a = rng.standard_normal((256, 256)).astype(np.float32)
        i, j = np.floor(x * f), np.floor(y * f)
        s, t = x * f - i, y * f - j
        s, t = s * s * (3 - 2 * s), t * t * (3 - 2 * t)
        i, j = i.astype(np.int32) % 255, j.astype(np.int32) % 255
        return ((1 - s) * a[j, i] + s * a[j, i + 1]) * (1 - t) + (
            (1 - s) * a[j + 1, i] + s * a[j + 1, i + 1]
        ) * t

    # Fold the ridge lines around the basin. Steep slopes carry sharp scree
    # facets, and displacement diminishes as the valley floor levels out.
    a = u + 0.045 * noise(u, v, 4) + 0.01 * noise(u, v, 17)
    b = v + 0.054 * noise(u, v, 3) + 0.014 * noise(u, v, 13)
    channel = (a - 0.99) * 0.58 + b - 0.49 + 0.10 * np.cos(6 * a)
    ridge = 1 - np.minimum(1, np.abs(noise(a, b, 5.2)) * 0.56)
    for scale, amount in [
        (12, 0.35),
        (30, 0.21),
        (70, 0.12),
        (148, 0.06),
        (313, 0.026),
    ]:
        ridge -= amount * np.abs(noise(a, b, scale))
    elevation = 5 + np.clip(np.abs(channel) * 5 - 0.34, 0, 1) * (0.33 + ridge) * 84
    elevation += 0.8 * noise(u, v, 70) + 3 * noise(u, v, 9)
    elevation = np.maximum(0.12, elevation)
    dz, dx = np.gradient(elevation)
    normal = np.sqrt(dx * dx + dz * dz + 1)
    sun = np.clip((0.7 * dx + 0.39 * dz + 0.56) / normal, 0, 1)
    shade = np.ones_like(u)
    for d in (4, 11, 23, 41, 69, 112):
        sample = np.roll(elevation, (int(d * 0.56), d), (0, 1))
        shade = np.minimum(
            shade, np.clip(1 - (sample - elevation - d * 0.47) * 0.115, 0.12, 1)
        )
    light = sun * shade
    height = np.clip(elevation / 94, 0, 1)
    warm = np.clip((a - b - 0.37) * 2.3, 0, 1)
    edge = np.clip(
        1 - np.abs((elevation + 5) % 10 - 5) / np.minimum(2.4, 0.46 * normal), 0, 1
    )
    lines = ((x % 80 == 0) | (y % 80 == 0)).astype(np.float32)
    ticks = (
        ((x % 80 == 0) & (np.abs((y + 4) % 80 - 4) < 4))
        | ((y % 80 == 0) & (np.abs((x + 4) % 80 - 4) < 4))
    ).astype(np.float32)
    density = np.clip(0.32 + 0.93 * u - 0.58 * (v - 0.42) ** 2, 0.42, 1)
    rgba = []
    for lo, hi, fill, base, ink in [
        (47, 225, 21, 5, 26),
        (148, 156, 46, 16, 50),
        (164, 70, 57, 24, 51),
    ]:
        value = (
            base
            + height * fill
            + light * (lo * (1 - warm) + hi * warm) * (0.17 + 0.83 * height)
            + edge * ink * (0.17 + 0.5 * height)
            + lines * 8
            + ticks * 67
        ) * density
        rgba.append(np.clip(value, 0, 255).astype(np.uint8))
    rgba.append(np.full_like(rgba[0], 255))
    return np.stack(rgba, axis=-1).tobytes()


if __name__ == "__main__":
    path = Path(__file__).resolve().parents[1] / "art" / "relief.dds"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(dds(W, H, relief()))
