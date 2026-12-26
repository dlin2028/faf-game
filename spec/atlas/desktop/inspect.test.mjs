import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspectDDS, inspectStream, specification, validate } from './inspect.mjs'

const spec = specification()

test('the desktop release preserves Relay order and the dry Atlas water settings', () => {
    const fields = validate(spec)
    assert.deepEqual(fields.slice(0, 7).map(f => f.title), [
        'Relay Plain', 'Tufa Spurs', 'Ember Terraces', 'Violet Caldera',
        'Verdigris Sound', 'Copper Deltas', 'Selenic Reaches',
    ])
    assert.deepEqual(fields.filter(f => f.enabled && f.pins.flooded === 'false').map(f => f.case), ['A46', 'A47'])
    assert.equal(fields.find(f => f.case === 'A51').order, '8,7,6,5,4,3,2,1')
})

for (const [name, change, message] of [
    ['wrong field identity', s => s.fields[0].save_sha256 = '0'.repeat(64), /field identities/],
    ['missing image', s => s.materials.pop(), /material count/],
    ['reordered images', s => s.materials.reverse(), /material order/],
    ['wrong image bytes', s => s.materials[0].bytes = '172', /material length/],
    ['wrong image identity', s => s.materials[7].sha256 = '0'.repeat(64), /material identities/],
    ['missing layout', s => s.relay.pop(), /Relay layout count/],
    ['reordered layouts', s => s.relay.reverse(), /scenario order/],
    ['redirected scenario', s => s.fields[0].scenario = '../another.lua', /scenario order/],
    ['reversed slot names', s => s.fields[1].order = '3,2,1', /order/],
    ['wrong resource count', s => s.relay[2].mass = '44', /mass/],
    ['wrong island hint count', s => s.relay[6].hints = '184', /hints/],
    ['changed spoke radius', s => s.relay[1].radius = '167', /Relay release inputs/],
    ['changed painting seed', s => s.relay[0].seed = '173', /Relay release inputs/],
    ['flooded dry field', s => s.fields.find(f => f.id === 'zephyr_shelf').flooded = 'true', /flooded/],
    ['absent palette', s => s.atlas[0].palette = 'missing', /palette/],
    ['missing light value', s => s.terrain.lighting.pop(), /lighting/],
    ['inconsistent sun', s => s.terrain.waterAppearance[12] *= -1, /sun direction/],
    ['wrong normal scale', s => s.terrain.layers[11][1] = 9, /normal layers/],
    ['unknown layer', s => s.terrain.layers[9][0] = 'other', /missing texture/],
    ['changed wave speed', s => s.terrain.waterScroll[3][0] = .008, /terrain constants/],
]) {
    test('reject ' + name, () => {
        const copy = structuredClone(spec)
        change(copy)
        assert.throws(() => validate(copy), message)
    })
}

test('a one-pixel BGRA image has a bounded payload and exact channel masks', () => {
    const data = Buffer.alloc(132)
    const words = {
        0: 0x20534444, 4: 124, 8: 0x100f, 12: 1, 16: 1, 20: 4, 28: 1, 76: 32, 80: 65,
        88: 32, 92: 0xff0000, 96: 0xff00, 100: 255, 104: 0xff000000, 108: 0x1000,
    }
    for (const [offset, value] of Object.entries(words)) data.writeUInt32LE(value, Number(offset))
    inspectDDS(data, 1)
    assert.throws(() => inspectDDS(data.subarray(0, 131), 1), /length/)
    assert.throws(() => inspectDDS(data, 1, 'horizon'), /length/)
    data.writeUInt32LE(255, 92)
    assert.throws(() => inspectDDS(data, 1), /DDS header/)
})

test('bounded preview parsing rejects a missing title terminator and oversized payload', () => {
    const prefix = Buffer.alloc(36)
    prefix.writeUInt32LE(0x1a70614d)
    prefix.writeUInt32LE(2, 4)
    prefix.writeUInt32LE(0xbeeffeed, 8)
    prefix.writeUInt32LE(2, 12)
    prefix.writeFloatLE(256, 16)
    prefix.writeFloatLE(256, 20)
    prefix.write('X', 24, 'utf16le')
    prefix.writeUInt32LE(0xffffffff, 32)
    const inspect = () => inspectStream(prefix, { id: 'test', title: 'X', n: 256 }, spec.terrain)
    assert.throws(inspect, /truncated at 36/)
    prefix.writeUInt16LE(65, 26)
    assert.throws(inspect, /preview title/)
})
