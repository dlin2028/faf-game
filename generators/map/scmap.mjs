import { endianness } from 'node:os'

function words(values, method) {
    const out = Buffer.alloc(4 * values.length)
    for (const [i, value] of values.entries()) out[method](value, i * 4)
    return out
}

const u32 = (...n) => words(n, 'writeUInt32LE')
const f32 = (...n) => words(n, 'writeFloatLE')
const str = s => Buffer.from(s + '\0')
const blob = data => [u32(data.length), data]

function water(map, texture, sun) {
    const scroll = [[.006, .014], [-.009, .012], [.014, -.007], [-.008, -.005]]
    const levels = map.atlas === true && map.waterLevels ? map.waterLevels
        : map.water ? [map.sea, map.sea - 6, map.sea - 15] : [-10000, -10000, -10000]
    return [
        Buffer.of(Number(map.water)), f32(...levels),
        f32(.065, .29, .39, .18, .84, .026, .14, 3.5, .36, .45, 78, .52,
            ...sun, 1, .89, .71, .35, .14),
        texture('horizon'), texture('depth'),
        f32(.036, .095, .18, .53),
        ...scroll.flatMap(v => [f32(...v), texture('swell')]),
        u32(0),
    ]
}

function decals(items, path) {
    const out = [u32(items.length, 0, items.length)]
    for (const [i, { name, x, y, z, size, angle = 0 }] of items.entries()) {
        // A decal rotates around its first corner. The layout supplies its center.
        const dx = size / 2 * Math.cos(angle)
        const dz = size / 2 * Math.sin(angle)
        out.push(u32(i, 1, 2), ...blob(Buffer.from(path(name))), u32(0),
            f32(size, size, size, x - dx + dz, y, z - dx - dz, 0, angle, 0, 420, 0),
            u32(0xffffffff))
    }
    out.push(u32(0))
    return out
}

function sky(w, h, texture) {
    return [
        f32(w / 2, 16, h / 2, 14, Math.max(w, h) * 2, 1.246), u32(32, 12),
        f32(34, .71, .79, .8, .12, .31, .49, .58),
        texture('mist'), texture('mist'), u32(0),
        texture('mist'), texture('mist'), texture('mist'),
        f32(.24, .92, .95, .96), texture('mist'), u32(4),
        ...[1, 2, 3, 4].map(i => f32(.08 * i, .0032 / i, -.001 / i, .28 / i, .07 * i)),
    ]
}

function elevationBytes(floor) {
    if (endianness() === 'LE' && floor instanceof Uint16Array) {
        return Buffer.from(floor.buffer, floor.byteOffset, floor.byteLength)
    }
    const bytes = Buffer.alloc(floor.length * 2)
    for (let i = 0; i < floor.length; i++) bytes.writeUInt16LE(floor[i], i * 2)
    return bytes
}

export function terrain(map, folder, art) {
    const [w, h] = map.cells
    const path = name => folder + name + '.dds'
    const texture = name => str(path(name))
    const sun = [-.5145, .782, -.352]

    return Buffer.concat([
        u32(0x1a70614d, 2, 0xbeeffeed, 2), f32(w, h),
        Buffer.from(map.title + '\0', 'utf16le'), u32(0), ...blob(art.preview),
        u32(60, w, h), f32(map.heightScale), elevationBytes(map.floor),
        Buffer.of(0), str('TTerrain'), texture('night'), texture('horizon'),
        u32(1), str('<default>'), texture('horizon'),
        f32(1.28, ...sun, .34, .39, .45, 1, .926, .812, .58, .64, .72,
            .35, .35, .32, .34, .054, 320, 1900, 0, .21, 1.3),
        ...water(map, texture, sun),
        u32(18, 0xff091d2a, 0xff1b5362, 0xff6f8576, 0xffbba578, 0xffeddfbe), f32(0),
        ...art.layers.flatMap(([name, scale]) => [texture(name), f32(scale)]),
        ...decals(art.decals, path),
        // The renderer rebuilds the legacy normal sheets directly from the height field.
        u32(w, h, 0), ...blob(art.maskA), ...blob(art.maskB), u32(1), ...blob(art.ocean),
        art.foam, art.flatness, art.bias, Buffer.alloc(w * h, 1),
        ...sky(w, h, texture), u32(0, 0),
    ])
}
