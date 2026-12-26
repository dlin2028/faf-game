import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { paint } from '../generators/map/paint.mjs'
import { terrain } from '../generators/map/scmap.mjs'

test('each atlas palette resolves to one set of RGB colors', () => {
    const rows = file => readFileSync(new URL('../spec/atlas/' + file, import.meta.url), 'utf8')
        .trim().split(/\r?\n/).map(line => line.split('\t'))
    const [names, ...maps] = rows('catalog.tsv')
    const [fields, ...palettes] = rows('palettes.tsv')
    assert.deepEqual(fields, ['palette', 'rock', 'clay', 'moss'])
    const needed = new Set(maps.map(row => row[names.indexOf('palette')]))
    assert.deepEqual(palettes.map(row => row[0]).sort(), [...needed].sort())
    for (const [, ...colors] of palettes) {
        assert.equal(colors.length, 3)
        for (const color of colors) assert.match(color, /^[0-9a-f]{6}$/)
    }
})

function coast(n, water = true) {
    const floor = new Uint16Array((n + 1) ** 2)
    for (let z = 0; z <= n; z++) {
        const bend = Math.round(n * .04 * Math.sin(17 * z / n))
        for (let x = 0; x <= n; x++) {
            const u = (x + bend) / n
            const ridge = Math.max(0, 15 - Math.abs(x + bend - .77 * n) * .7)
            const y = Math.min(28, Math.max(5, 20 + 80 * (u - .41))) + ridge
            floor[z * (n + 1) + x] = Math.round(128 * y)
        }
    }
    return {
        atlas: true, title: 'Coast', seed: 501, cells: [n, n], floor, heightScale: 1/128,
        water, sea: 20, waterLevels: water ? [20, 16.75, 7.25] : undefined,
        rock: [81, 75, 62], clay: [198, 154, 91], moss: [80, 113, 56],
        landmarks: [], starts: [['ARMY_1', n - 25, 28, 25]],
        mass: [['Mass', n - 15.5, 28, 25.5]], hydrocarbon: [['Oil', n - 15.5, 28, 35.5]],
    }
}

function digest(map) {
    const art = paint(map)
    const hash = createHash('sha256').update(terrain(map, '/maps/coast/', art))
    for (const [name, dds] of Object.entries(art.images)) hash.update(name).update(dds)
    return hash.digest('hex')
}

test('non-atlas terrain and textures retain their original bytes', () => {
    assert.equal(digest({ ...coast(256), atlas: false }),
        '93e5e81f74c4bdf5d12fa51db14b87446a1803ca0bf41a8547f8192f714e782d')
    assert.equal(digest({ ...coast(256, false), atlas: false }),
        'b58cdb3b3686cd0a94a7a439f655c0555983e72555e8133fe45f71c6a56654cc')
})

function pixels(dds, side, mips = 1) {
    assert.equal(dds.toString('ascii', 0, 4), 'DDS ')
    assert.equal(dds.readUInt32LE(12), side)
    assert.equal(dds.readUInt32LE(16), side)
    assert.equal(dds.readUInt32LE(20), side*4)
    assert.equal(dds.readUInt32LE(28), mips)
    assert.deepEqual([92, 96, 100, 104].map(off => dds.readUInt32LE(off)),
        [0xff0000, 0xff00, 0xff, 0xff000000])
    let length = 128
    for (let i = 0; i < mips; i++) length += 4 * (side >> i) ** 2
    assert.equal(dds.length, length)
    return dds.subarray(128, 128 + 4 * side * side)
}

function checkMask(dds, n) {
    const data = pixels(dds, n)
    const variation = [0, 0, 0, 0]
    for (let i = 0; i < data.length; i += 4) {
        if (!(data[i] | data[i+1] | data[i+2] | data[i+3])) {
            assert.fail('Empty mask at cell ' + i/4)
        }
        for (let c = 0; c < 4; c++) variation[c] |= data[i+c] ^ data[c]
    }
    assert.ok(variation.every(v => v !== 0))
    return data
}

function checkStream(map, art) {
    const data = terrain(map, '/maps/coast/', art)
    let pos = 24 + 2*(map.title.length+1) + 4
    function blob(expected) {
        assert.equal(data.readUInt32LE(pos), expected.length)
        assert.ok(data.subarray(pos+4, pos+4+expected.length).equals(expected))
        pos += 4 + expected.length
    }
    blob(art.preview)
    const [n] = map.cells
    assert.equal(data.readUInt32LE(pos), 60)
    assert.equal(data.readUInt32LE(pos+4), n)
    assert.equal(data.readUInt32LE(pos+8), n)
    assert.equal(data.readFloatLE(pos+12), 1/128)
    pos += 16
    for (const [x,z] of [[0,0], [n,0], [0,n], [n,n], [n/2,3*n/4]]) {
        const k = z*(n+1)+x
        assert.equal(data.readUInt16LE(pos+2*k), map.floor[k])
    }
    pos += 2 * (n+1)**2 + 1
    const string = () => { pos = data.indexOf(0, pos) + 1 }
    string()
    string()
    string()
    pos += 4
    string()
    string()
    pos += 23*4
    assert.equal(data[pos++], Number(map.water))
    assert.deepEqual([0, 4, 8].map(off => data.readFloatLE(pos+off)),
        map.waterLevels ?? [-10000, -10000, -10000])
    pos = data.indexOf('DDS ', pos) - 4
    blob(art.maskA)
    blob(art.maskB)
    assert.equal(data.readUInt32LE(pos), 1)
    pos += 4
    blob(art.ocean)
}

for (const n of [256, 512, 1024, 2048, 4096]) {
    test('atlas art covers all ' + n + ' × ' + n + ' cells and survives serialization', () => {
        const map = coast(n)
        const spike = n - 4
        map.floor[spike * (n + 1) + spike] += 256
        const art = paint(map)
        const side = Math.min(2*n, 1024)
        const ground = pixels(art.images.ground, side, 1 + Math.log2(side))
        const preview = pixels(art.preview, 256)
        for (const image of [preview, ground]) {
            for (let i = 3; i < image.length; i += 4) if (image[i] !== 255) assert.fail('Alpha at ' + i)
        }
        const west = 4*(128*256+12)
        const east = 4*(128*256+240)
        assert.ok(preview[west] > preview[west+2]+40)
        assert.ok(preview[east] < preview[east+2])
        const a = checkMask(art.maskA, n)
        checkMask(art.maskB, n)
        const row = a.subarray(4*n*(n/2), 4*n*(n/2+1))
        assert.ok(row.some((v, i) => i%4 === 1 && v > 40), 'cliff has shale')
        for (let z = spike-2; z <= spike+1; z++) {
            for (let x = spike-2; x <= spike+1; x++) {
                const touches = x >= spike-1 && x <= spike && z >= spike-1 && z <= spike
                assert.equal(a[4*(z*n+x)+1] > 40, touches, 'isolated peak at cell ' + [x,z])
            }
        }
        const ocean = pixels(art.ocean, n/2)
        assert.equal(ocean[0], 0)
        assert.equal(ocean[4*(n/2-1)], 255)
        assert.ok(art.foam.some(v => v !== 0))
        checkStream(map, art)
    })
}

test('dry floors remain dry even below the nominal sea level', () => {
    const map = coast(256, false)
    const art = paint(map)
    const preview = pixels(art.preview, 256)
    assert.ok(preview[0] < preview[2])
    const ocean = pixels(art.ocean, 128)
    for (let i = 0; i < ocean.length; i += 4) assert.equal(ocean.readUInt32LE(i), 0x00ff00ff)
    checkStream(map, art)
    checkStream({ ...map, waterLevels: [0, -2, -4] }, art)
})

test('water can be enabled with the whole floor above the waterline', () => {
    const map = { ...coast(256), sea: 0, waterLevels: [0, 0, 0] }
    const art = paint(map)
    assert.ok(art.foam.every(v => v === 0))
    assert.equal(pixels(art.ocean, 128)[0], 255)
    checkStream(map, art)
})

test('a seed reproduces the complete map and changes both ground and preview', () => {
    const map = coast(256)
    assert.equal(digest(map), digest(coast(256)))
    const a = paint(map)
    const b = paint({ ...map, seed: map.seed+1 })
    assert.ok(!a.preview.equals(b.preview))
    assert.ok(!a.ground.equals(b.ground))
})
