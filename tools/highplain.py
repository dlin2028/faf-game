"""Build High Plain from scratch. All coordinates are in simulation units."""

import argparse
from array import array
from collections import deque
import json
from math import cos, hypot, sin, sqrt
from pathlib import Path
from random import Random
from struct import pack
from sys import byteorder
import zlib

SIZE = 2048
HALF = SIZE // 2
STEP = 4
ROOT = '/maps/highplain/'
DEFAULT = Path(__file__).resolve().parents[1] / '.local/maps/highplain'


def layout():
    starts, resources = [], []
    for i in range(8):
        front = i in (0, 2, 5, 7)
        x, z = (560 if front else 288), 128 + i * 256
        for side in (0, 1):
            starts.append(dict(army=i * 2 + side + 1, team=2 + side,
                               x=SIZE - x if side else x, y=64, z=z))

        def pair(dx, dz, kind='Mass'):
            for u in (dx, SIZE - dx):
                resources.append(dict(type=kind, x=u, z=z + dz))

        for dx, dz in ((-12, -10), (12, -10), (-12, 10), (12, 10),
                       (-38, 21), (38, 21), (-54, -32), (54, -32)):
            pair(x + dx, dz)
        pair(x - 34, -14, 'Hydrocarbon')
        pair(x + 42, 0, 'Hydrocarbon')
        # A supply camp opposite the start, two flanking outposts and a high pass.
        camp = 288 if front else 560
        for dx, dz in ((-14, -12), (16, -8), (0, 18)):
            pair(camp + dx, dz)
        pair(camp - 24, 15, 'Hydrocarbon')
        for u, v in ((117, -69), (152, -56), (400, 81), (430, 68),
                     (702, -56), (723, -34), (796, 48), (814, 30),
                     (934, -12), (968, 15)):
            pair(u, v)
        pair(758, 4, 'Hydrocarbon')
        resources.append(dict(type='Mass', x=HALF, z=z))
    return dict(size=SIZE, starts=starts, resources=resources)


def smooth(t):
    return 0 if t <= 0 else 1 if t >= 1 else t * t * (3 - 2 * t)


def noise(seed, scale, extent=SIZE):
    random = Random(seed)
    n = extent // scale
    grid = [[2 * random.random() - 1 for _ in range(n)] for _ in range(n)]

    def sample(x, z):
        u, du = divmod(x, scale)
        v, dv = divmod(z, scale)
        a, b = grid[v % n], grid[(v + 1) % n]
        i, j = u % n, (u + 1) % n
        dx, dz = smooth(du / scale), smooth(dv / scale)
        return (a[i] * (1 - dx) + a[j] * dx) * (1 - dz) + (b[i] * (1 - dx) + b[j] * dx) * dz

    return sample


def route(x, z):
    # The bends meet the centerline at the same height on both halves.
    return abs((z + 16 * sin(x / 100) + 6 * sin(x / 37)) % 256 - 128)


def relief(plan):
    broad, hills, detail = noise(81, 256), noise(23, 64), noise(28, 16)
    west = []
    for z in range(0, SIZE + 1, STEP):
        row = []
        for x in range(0, HALF + 1, STEP):
            plain = broad(x, z)
            folds = hills(x, z)
            grain = detail(x, z)
            kink = 30 * plain + 12 * folds + 2 * grain
            ridge = abs(x - 880 - 45 * sin(z / 107) + kink)
            gap = smooth((route(x, z) - 18) / 88)
            crest = smooth(1 - ridge / 143)
            bank = smooth((110 - x + kink) / 138)
            dune = smooth(1 - abs(x - 435 + kink) / 108)
            y = 62 + 4 * plain + 1.8 * folds + 0.42 * grain
            y += 21 * crest * gap + 14 * bank + 9 * dune * gap
            row.append(y)
        west.append(row)

    # Construction sites have flat cores. Smooth shoulders join them to the plain.
    for p in plan['starts'] + plan['resources']:
        if p['x'] > HALF:
            continue
        cx, cz = p['x'] / STEP, p['z'] / STEP
        base = 'army' in p
        level = 64 if base else west[round(cz)][round(cx)]
        core, radius = (72, 123) if base else (10, 24)
        r = radius // STEP + 1
        for j in range(max(0, int(cz) - r), min(len(west), int(cz) + r + 1)):
            for i in range(max(0, int(cx) - r), min(len(west[j]), int(cx) + r + 1)):
                weight = smooth((radius - STEP * hypot(i - cx, j - cz)) / (radius - core))
                west[j][i] += (level - west[j][i]) * weight

    # Limit the gradient before interpolation. A unit can reach the opposite
    # slopes of each crest even away from the main passes.
    for order in (range(len(west)), reversed(range(len(west)))):
        previous = None
        for j in order:
            row = west[j]
            if previous is not None:
                for i, h in enumerate(previous):
                    row[i] = min(h + 1, max(h - 1, row[i]))
            for idx in (range(1, len(row)), range(len(row) - 2, -1, -1)):
                direction = idx.step
                for i in idx:
                    h = row[i - direction]
                    row[i] = min(h + 1, max(h - 1, row[i]))
            previous = row

    strips = []
    for row in west:
        strip = [round(128 * (a + (b - a) * t / STEP))
                 for a, b in zip(row, row[1:]) for t in range(STEP)]
        strips.append(strip + [round(128 * row[-1])] + strip[::-1])
    heights = []
    for top, bottom in zip(strips, strips[1:]):
        heights.append(array('H', top))
        for t in range(1, STEP):
            heights.append(array('H', ((a * (STEP - t) + b * t + STEP // 2) // STEP
                                       for a, b in zip(top, bottom))))
    heights.append(array('H', strips[-1]))
    # Pin a level nine-by-nine footprint at every deposit. The bounds widen
    # by one quarter unit per tile, so the shoulder keeps the same slope cap.
    for p in plan['resources']:
        cx, cz = p['x'], p['z']
        ground = heights[cz][cx]
        frontier = deque()
        for z in range(cz - 4, cz + 5):
            for x in range(cx - 4, cx + 5):
                heights[z][x] = ground
                if abs(z - cz) == 4 or abs(x - cx) == 4:
                    frontier.append((x, z))
        while frontier:
            x, z = frontier.popleft()
            h = heights[z][x]
            for i, j in ((x + 1, z), (x - 1, z), (x, z + 1), (x, z - 1)):
                if 0 <= i <= SIZE and 0 <= j <= SIZE and abs(heights[j][i] - h) > 32:
                    heights[j][i] = h + (32 if heights[j][i] > h else -32)
                    frontier.append((i, j))
    for p in plan['resources']:
        p['y'] = heights[p['z']][p['x']] / 128
    return heights


def clamp(value):
    return min(255, max(0, int(value)))


def dds(n, pixels, cube=False):
    """Uncompressed, little-endian BGRA8 surface, or six consecutive cube faces."""
    if len(pixels) != n * n * (24 if cube else 4):
        raise ValueError('DDS dimensions do not match its pixels')
    header = pack('<7I44x', 124, 0x100f, n, n, n * 4, 0, 0)
    fmt = pack('<8I', 32, 0x41, 0, 32, 0xff0000, 0xff00, 0xff, 0xff000000)
    caps = pack('<II12x', 0x1008 if cube else 0x1000, 0xfe00 if cube else 0)
    return b'DDS ' + header + fmt + caps + pixels


def png(n, pixels):
    def chunk(tag, data):
        return pack('>I', len(data)) + tag + data + pack('>I', zlib.crc32(tag + data))

    rgb = bytearray(3 * n * n)
    for c in range(3):
        rgb[c::3] = pixels[2 - c::4]
    rows = b''.join(b'\0' + rgb[i:i + n * 3] for i in range(0, len(rgb), n * 3))
    header = pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header)
            + chunk(b'IDAT', zlib.compress(rows, 7)) + chunk(b'IEND', b''))


def paint(heights, plan):
    """Paint a full-field albedo, tangent normals, layer weights and shaded overview."""
    colors, normals, masks, preview = [bytearray() for _ in range(4)]
    rnd = Random(991)
    stone, grass, fleck = noise(114, 32), noise(17, 128), noise(201, 8)
    for z in range(1, SIZE, 2):
        row, above, below = heights[z], heights[z - 1], heights[z + 1]
        start = plan['starts'][(z // 256) * 2]
        for u in range(1, SIZE, 2):
            x = min(u, SIZE - u)
            h = row[u] / 128
            dx = (row[u + 1] - row[u - 1]) / 256
            dz = (below[u] - above[u]) / 256
            slope = hypot(dx, dz)
            speckle = fleck(x, z)
            patch = stone(x, z)
            shade = grass(x, z)
            grit = 9 * (rnd.random() - .5) + 4 * speckle
            # Eroded stripes cut obliquely through the slope.
            vein = sin((h + x * .014 + z * .011 + patch * .45 + speckle * .1) * 4)
            dry = smooth((h - 59 + 2.7 * patch + shade + .6 * speckle) / 10)
            rock = smooth((slope - .05 + patch * .05 + speckle * .025) / .15)
            chalk = smooth((h - 71 + patch * 3 + speckle * 1.4 + .72 * vein) / 9)
            r = 38 + dry * 102 + rock * 31 + chalk * 58
            g = 77 + dry * 36 + rock * 2 + chalk * 78
            b = 75 - dry * 5 + rock * 10 + chalk * 72
            track = min(route(x, z), abs(x - 668 + 16 * sin(z / 73)))
            road = smooth((8 - track + patch + speckle) / 5)
            ox, oz = abs(x - start['x']), abs(z - start['z'])
            octagon = max(ox, oz, .73 * (ox + oz))
            if octagon < 62:
                apron = smooth((62 - octagon) / 8)
                r += (98 - r) * apron
                g += (103 - g) * apron
                b += (99 - b) * apron
                if (46 < octagon < 49 and min(ox, oz) > 9) or (octagon < 32 and (ox < 2 or oz < 2)):
                    road = 1
                if octagon < 44:
                    grit += 5 if (ox // 8 + oz // 8) % 2 else -5
            r += (184 - r) * .65 * road
            g += (159 - g) * .65 * road
            b += (109 - b) * .65 * road
            grain = grit + 8 * patch + shade * 14 + vein * rock * 7
            rgb = (b + grain, g + grain, r + grain)
            colors.extend((clamp(rgb[0]), clamp(rgb[1]), clamp(rgb[2]), 255))
            inv = 128 / sqrt(1 + dx * dx + dz * dz)
            normals.extend((255, clamp(128 - dz * inv), 128, clamp(128 - dx * inv)))
            masks.extend((int(road * 95), int(rock * 131), int((1 - dry) * 86), 0))
            light = 1 + 1.16 * (dx + .7 * dz)
            # Long shadows in the lee of escarpments.
            upwind = heights[max(0, z - 14)][max(0, u - 20)] / 128
            light -= .24 * smooth((upwind - h - 2.2) / 3)
            preview.extend((clamp(rgb[0] * light), clamp(rgb[1] * light), clamp(rgb[2] * light), 255))
    return colors, normals, masks, preview


def lua(value):
    if isinstance(value, list):
        return '{\n' + ',\n'.join(lua(v) for v in value) + '\n}'
    if isinstance(value, dict):
        return '{' + ', '.join(k + '=' + lua(v) for k, v in value.items()) + '}'
    return repr(value)


def write_layout(out, plan, heights):
    def put(name, text):
        (out / ('highplain' + name)).write_bytes(text.encode('ascii'))

    put('.json', json.dumps(plan, separators=(',', ':')) + '\n')
    put('_data.lua', 'HighPlain = ' + lua(plan) + '\nreturn HighPlain\n')
    ids = ['ARMY_' + str(p['army']) for p in plan['starts']]
    info = dict(name='High Plain', type='skirmish', map_version=1,
                description='Two lines of eight commanders meet across the high passes.',
                size=[SIZE, SIZE], map=ROOT + 'highplain.scmap',
                script=ROOT + 'highplain_script.lua', save=ROOT + 'highplain_save.lua',
                Configurations=dict(standard=dict(teams=[dict(name='FFA', armies=ids)], customprops={})))
    put('_scenario.lua', 'version = 3\nScenarioInfo = ' + lua(info) + '\n')

    markers = []
    def mark(name, kind, x, z, extra=''):
        pos = lua([x, heights[z][x] / 128, z]).replace('\n', '')
        markers.append(f"['{name}'] = {{type='{kind}', position={pos}, orientation={{0,0,0}}{extra}}},\n")

    for name, p in zip(ids, plan['starts']):
        mark(name, 'Blank Marker', p['x'], p['z'])
    for i, p in enumerate(plan['resources']):
        size = 1 if p['type'] == 'Mass' else 3
        mark(f"{p['type']} {i:03d}", p['type'], p['x'], p['z'],
             f', resource=true, amount=100, size={size}')
    for p in plan['starts']:
        sign = 1 if p['team'] == 2 else -1
        mark('Camp' + str(p['army']), 'Expansion Area',
             (848 if sign > 0 else SIZE * 2 - 848) - p['x'], p['z'], ', hint=true')
        mark('Muster' + str(p['army']), 'Rally Point', p['x'] + 80 * sign, p['z'], ', hint=true')
        mark('Rampart' + str(p['army']), 'Defensive Point', HALF - sign * 218, p['z'], ', hint=true')

    for layer in ('Land', 'Amphibious', 'Air'):
        def node(i, j):
            return f'{layer}PN{i:02d}_{j:02d}'
        for j in range(16):
            for i in range(16):
                links = ' '.join(node(a, b) for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1))
                                 if 0 <= a < 16 and 0 <= b < 16)
                mark(node(i, j), layer + ' Path Node', i * 128 + 64, j * 128 + 64,
                     f", hint=true, graph='Default{layer}', adjacentTo='{links}'")

    army = """{personality='', plans='', color=0, faction=0, Alliances={},
    Economy={mass=0, energy=0}, PlatoonBuilders={Builders={}, next_platoon_builder_id='0'},
    Units=group{orders='', platoon='', Units={INITIAL=group{orders='', platoon='', Units={}}}}}"""
    armies = ',\n'.join(name + '=' + army for name in ids)
    put('_save.lua', 'local group = GROUP or function(t) return t end\n'
        'Scenario = {Props={}, Chains={}, Areas={}, Orders={}, Platoons={},\n'
        'MasterChain={_MASTERCHAIN_={Markers={\n' + ''.join(markers)
        + '}}},\nArmies={\n' + armies + '\n}}\n')


def materials(out):
    """Seamless windblown vegetation, broken rock, sand and macro texture."""
    for i, (name, r, g, b) in enumerate((('scrub', 55, 87, 80), ('shale', 149, 107, 79),
                                         ('silt', 191, 162, 114), ('grain', 128, 128, 128))):
        n = 128
        rng = Random(489 + i)
        low, high = noise(91 + i, 32, n), noise(71 + i, 8, n)
        pixels = bytearray()
        for z in range(n):
            for x in range(n):
                v = low(x, z)
                ripple = sin(.49 * z + .098 * x + v * 7)
                value = v * 17 + 11 * high(x, z) + 21 * (rng.random() - .5) + ripple * 6
                if i == 1:
                    value -= 25 if abs(ripple) < .11 else 0
                if i == 3:
                    value *= .33
                pixels.extend((clamp(b + value), clamp(g + value), clamp(r + value), 255))
        (out / (name + '.dds')).write_bytes(dds(n, pixels))
    (out / 'flat.dds').write_bytes(dds(4, bytes((255, 128, 128, 128)) * 16))
    face = b''.join(bytes((168 - z, 138 + z, 83 + z * 3, 255)) * 32 for z in range(32))
    sky = face * 2 + face[:128] * 32 + face[-128:] * 32 + face * 2
    (out / 'sky.dds').write_bytes(dds(32, sky, cube=True))


def write_map(out, heights, colors, normals, masks, preview):
    n = HALF
    (out / 'highplain.png').write_bytes(png(n, preview))
    (out / 'plain.dds').write_bytes(dds(n, colors))
    (out / 'slope.dds').write_bytes(dds(n, normals))

    def string(path):
        return path.encode('ascii') + b'\0'

    def block(payload):
        return pack('<I', len(payload)) + payload

    base = ROOT + 'plain.dds'
    sky = ROOT + 'sky.dds'
    small = bytearray()
    for z in range(0, n, 2):
        row = preview[z * n * 4:(z + 1) * n * 4]
        for x in range(0, n * 4, 8):
            small += row[x:x + 4]
    with (out / 'highplain.scmap').open('wb') as file:
        write = file.write
        write(pack('<4sIIIff', b'Map\x1a', 2, 0xbeeffeed, 2, SIZE, SIZE))
        write('High Plain\0'.encode('utf-16le') + pack('<I', 0))
        write(block(dds(n // 2, small)))
        write(pack('<IIIf', 56, SIZE, SIZE, 1 / 128))
        for row in heights:
            if byteorder != 'little':
                row = row[:]
                row.byteswap()
            write(row.tobytes())
        write(b'\x00TTerrain\0' + string(base) + string(sky))
        write(pack('<I', 1) + string('<default>') + string(sky))
        write(pack('<23f', 1.1, -.60, .69, -.40, .44, .48, .54, .89, .80, .68,
                   .12, .16, .21, .18, .15, .12, 1, .04, .36, .46, .52, 1800, 4096))
        write(pack('<Bfff', 0, -10000, -10000, -10000))
        write(bytes(20 * 4 + 2 + 4 * 4 + 4 * 9 + 4))
        write(pack('<6I', 16, 0xff123646, 0xff2c5554, 0xff82754e, 0xffc28a5d, 0xfff6e8cd))
        layers = [('plain', SIZE), ('scrub', 12), ('shale', 16), ('silt', 8)]
        layers += [('scrub', 12)] * 5 + [('grain', 92), ('slope', SIZE)] + [('flat', 8)] * 8
        for name, scale in layers:
            write(string(ROOT + name + '.dds') + pack('<f', scale))
        write(pack('<4I', 0, 0, 0, 0))
        write(pack('<3I', SIZE, SIZE, 1))
        write(block(dds(n, normals)))
        write(block(dds(n, masks)))
        write(block(dds(n, bytes(n * n * 4))))
        write(pack('<I', 1) + block(dds(n, bytes((0, 128, 0, 128)) * n * n)))
        write(bytes(3 * n * n))
        write(b'\x01' * SIZE * SIZE)
        write(pack('<I', 0))


def build(out, probe=False):
    out.mkdir(parents=True, exist_ok=True)
    plan = layout()
    heights = relief(plan)
    write_layout(out, plan, heights)
    materials(out)
    write_map(out, heights, *paint(heights, plan))
    script = out / 'highplain_script.lua'
    if probe and not script.exists():
        with script.open('x') as file:
            file.write('function OnPopulate() end\nfunction OnStart() end\n')
    print(f"High Plain, {len(plan['starts'])} starts and {len(plan['resources'])} deposits at {out}")
    if not script.exists():
        print('Supply highplain_script.lua to play.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=DEFAULT)
    parser.add_argument('--probe', action='store_true', help='If missing, install an inert script for load tests.')
    args = parser.parse_args()
    build(args.output, args.probe)
