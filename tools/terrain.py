"""Build a v56 SCMAP entirely from an analytic elevation function."""
from math import sin, cos
from pathlib import Path
from struct import pack


def basin(x, z):
    return 12 + 0.6 * cos(x/11) * sin(z/15)


def delta(x, z):
    return 12


def terrain(size, height):
    # File format 2, empty v2 preview, terrain format 56, heights in 1/128 world units.
    header = pack('<4sIIIffHII', b'Map\x1a', 2, 0xbeeffeed, 2, size, size, 0, 0, 0)
    grid = pack('<IIIf', 56, size, size, 1/128)
    for z in range(size+1):
        grid += pack(f'<{size+1}H', *(round(height(x, z)*128) for x in range(size+1)))
    sky = bytes(8) + pack('<23f', 1, .5, .8, .2, .3, .3, .3, 1, 1, 1, .2, .2, .2,
                         .4, .4, .4, 1, .1, .5, .6, .7, 150, 600)
    water = bytes(1+12+80+2+16+4*9+4)
    layers = bytes(24) + pack('<Bf', 0, 8) * 19
    # Decals, groups, auxiliary textures, two stratum masks, water sheets.
    sheets = bytes(4 * (4+3+2+1))
    return header + grid + sky + water + layers + sheets + bytes(3*(size//2)**2 + size*size + 4)


if __name__ == '__main__':
    directory = Path(__file__).resolve().parents[1] / 'maps'
    (directory / 'basin/basin.scmap').write_bytes(terrain(128, basin))
    (directory / 'delta/delta.scmap').write_bytes(terrain(256, delta))
