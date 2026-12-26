import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const read = relative => readFileSync(new URL(relative, import.meta.url), 'utf8')

function table(relative) {
    const [first, ...rows] = read(relative).trimEnd().split(/\r?\n/)
    const keys = first.split('\t')
    assert.equal(new Set(keys).size, keys.length, relative)
    return rows.map(line => {
        const values = line.split('\t')
        assert.equal(values.length, keys.length, relative)
        return Object.fromEntries(keys.map((key, i) => [key, values[i]]))
    })
}

export function specification() {
    return {
        terrain: JSON.parse(read('terrain.json')),
        duel: JSON.parse(read('../../reference/scenario-duel.json')),
        fields: table('../fields.tsv'),
        materials: table('materials.tsv'),
        atlas: table('../catalog.tsv'),
        palettes: table('../palettes.tsv'),
        relay: table('relay.tsv'),
    }
}

function checkTerrain(t) {
    for (const [key, count] of Object.entries({
        lighting: 23, waterAppearance: 20, waterScales: 4, skyColor: 8, skyLight: 4,
    })) {
        assert.equal(t[key].length, count, key)
        assert.ok(t[key].every(Number.isFinite), key)
    }
    assert.deepEqual(t.lighting.slice(1, 4), t.waterAppearance.slice(12, 15), 'sun direction')
    assert.equal(t.waterScroll.length, 4)
    assert.ok(t.waterScroll.every(pair => pair.length === 2 && pair.every(Number.isFinite)))
    assert.equal(t.palette.length, 5)
    assert.ok(t.palette.every(color => /^[0-9a-f]{8}$/.test(color)))
    assert.equal(t.layers.length, 19)
    assert.deepEqual(t.layers[0], ['ground', 'N'])
    for (const [name, size] of t.layers.slice(1)) {
        assert.ok(Object.hasOwn(t.textures, name), 'missing texture ' + name)
        assert.ok(Number.isFinite(size) && size > 0, 'layer scale')
    }
    assert.deepEqual(t.layers.slice(11), t.layers.slice(1, 9).map(([, scale]) => ['grit', scale]), 'normal layers')
    assert.equal(Object.keys(t.textures).length, 13)
    assert.equal(digest(JSON.stringify(t)), '1dede455b11607e9d180e3eda592e45792efe5de0667b758bcc800853fb8d346', 'terrain constants')
}

export function validate({ terrain, duel, fields, atlas, palettes, relay, materials }) {
    checkTerrain(terrain)
    assert.equal(relay.length, 7, 'Relay layout count')
    assert.equal(atlas.length, 54)
    assert.equal(fields.length, 61)
    assert.equal(new Set(fields.map(f => f.id)).size, 61, 'unique fields')
    const colors = new Map(palettes.map(p => [p.palette, p]))
    assert.equal(colors.size, palettes.length)
    const stems = Object.keys(terrain.textures).sort()
    assert.equal(materials.length, fields.length * stems.length, 'material count')
    const result = []
    for (const [i, row] of [...relay, ...atlas].entries()) {
        const f = fields[i]
        const isRelay = i < relay.length
        const id = row.id
        assert.match(id, /^[a-z]+(?:_[a-z]+)*$/)
        assert.equal(f.index, String(i + 1))
        assert.equal(f.series, isRelay ? 'Relay' : 'Atlas')
        assert.equal(f.scenario, '/maps/' + id + '.v0001/' + id + '_scenario.lua', 'scenario order')
        for (const key of ['id', 'title', 'slots', 'order', 'mass', 'hydro']) assert.equal(f[key], row[key], id + ' ' + key)
        assert.equal(f.cells, row.side, id)
        assert.equal(f.dds_count, String(Object.keys(terrain.textures).length))
        const palette = isRelay ? row : colors.get(row.palette)
        assert.ok(palette, id + ' palette')
        for (const key of ['rock', 'clay', 'moss']) assert.match(palette[key], /^[0-9a-f]{6}$/)
        const n = Number(row.side)
        const slots = Number(row.slots)
        const order = row.order.split(',').map(Number)
        assert.ok([256, 512, 1024, 2048, 4096].includes(n))
        const numbers = Array.from({ length: slots }, (_, k) => k + 1)
        assert.deepEqual(order, row.case === 'A51' ? numbers.reverse() : numbers, id + ' armies')
        assert.ok(['on', 'off'].includes(row.water))
        const enabled = row.water === 'on'
        const levels = isRelay ? (enabled ? [18, 12, 3] : [-10000, -10000, -10000]) : row.water_y.split(',').map(Number)
        assert.ok(levels.length === 3 && levels.every(Number.isFinite))
        const low = isRelay ? Number(row.raw_min) : row.low * 128
        const high = isRelay ? Number(row.raw_max) : row.high * 128
        assert.ok(Number.isInteger(low) && Number.isInteger(high) && 0 <= low && low <= high && high <= 65535)
        assert.equal(f.flooded, String(enabled && low < levels[0] * 128), id + ' flooded')
        if (isRelay) {
            assert.equal(slots, i + 2)
            assert.equal(n, i ? 512 : 256)
            assert.equal(Number(row.mass), i ? slots * (enabled ? 11 : 13) : duel.mass.length)
            assert.equal(Number(row.hydro), slots)
            const perSeat = enabled ? (slots === 8 ? 24 : 23) : 12
            assert.equal(Number(row.hints), i ? perSeat * slots : 0, id + ' hints')
            assert.equal(Number(row.rush), i ? 40 : duel.noRushRadius)
            if (!i) {
                assert.equal(id, duel.id)
                assert.equal(low, duel.rawHeight)
                assert.equal(high, duel.rawHeight)
                assert.equal(row.description, duel.description)
            }
        }
        const textures = new Map()
        for (const [j, stem] of stems.entries()) {
            const image = materials[i * stems.length + j]
            assert.deepEqual([image.index, image.id, image.name], [f.index, id, stem + '.dds'], 'material order')
            const size = terrain.textures[stem]
            const side = size === 'G' ? isRelay ? 1024 : Math.min(2*n, 1024) : size
            const pixels = (4*side*side-1)/3
            assert.equal(image.bytes, String(128 + 4*pixels*(stem === 'horizon' ? 6 : 1)), 'material length')
            textures.set(stem, {side, sha256: image.sha256})
        }
        result.push({ ...row, pins: f, textures, n, slots, enabled, levels, low, high })
    }
    assert.equal(digest(JSON.stringify(fields)), 'c399d0c7cbc98f2db324e62095e4537cc8a5b1b6026eee864cec927a467d15e8', 'field identities')
    assert.equal(digest(JSON.stringify(materials)), '08926dd0101ddb77e109430827d313cf98f9a60e81bf082ccb599abb5d48588e', 'material identities')
    assert.equal(digest(JSON.stringify(relay)), '3d5e6adf4b5d30931a0511758bd45b4e051135a3bfc2934cd06fcf8085e4ee74', 'Relay release inputs')
    return result
}

export function inspectDDS(data, side, kind = 'embedded') {
    const cube = kind === 'horizon'
    const local = kind !== 'embedded'
    const count = local ? Math.log2(side) + 1 : 1
    const pixels = local ? (4 * side * side - 1) / 3 : side * side
    assert.equal(data.length, 128 + 4 * pixels * (cube ? 6 : 1), kind + ' length')
    const header = Array.from({ length: 32 }, (_, i) => data.readUInt32LE(4 * i))
    assert.deepEqual(header, [
        0x20534444, 124, local ? 0x2100f : 0x100f, side, side, 4 * side, 0, count,
        ...Array(11).fill(0), 32, 0x41, 0, 32, 0xff0000, 0xff00, 0xff, 0xff000000,
        local ? 0x401008 : 0x1000, cube ? 0xfe00 : 0, 0, 0, 0,
    ], kind + ' DDS header')
}

export function inspectStream(data, field, terrain) {
    const { n, id, title, enabled, levels, low, high, slots } = field
    const folder = '/maps/' + id + '.v0001/'
    let offset = 0
    function take(size) {
        assert.ok(size <= data.length - offset, id + ' truncated at ' + offset)
        offset += size
        return data.subarray(offset - size, offset)
    }
    function words(...values) {
        for (const value of values) assert.equal(take(4).readUInt32LE(), value, id + ' word ending at ' + offset)
    }
    function floats(...values) {
        for (const value of values) assert.equal(take(4).readFloatLE(), Math.fround(value), id + ' float ending at ' + offset)
    }
    const text = value => assert.equal(take(value.length + 1).toString(), value + '\0', id + ' string')
    const image = name => text(folder + name + '.dds')
    const blob = () => take(take(4).readUInt32LE())

    words(0x1a70614d, 2, 0xbeeffeed, 2)
    floats(n, n)
    assert.equal(take(2 * (title.length + 1)).toString('utf16le'), title + '\0', id + ' preview title')
    words(0)
    inspectDDS(blob(), 256)
    words(60, n, n)
    floats(1 / 128)
    const ground = take(2 * (n + 1) ** 2)
    let minimum = 65535
    let maximum = 0
    for (let k = 0; k < ground.length; k += 2) {
        const height = ground.readUInt16LE(k)
        minimum = Math.min(minimum, height)
        maximum = Math.max(maximum, height)
    }
    assert.deepEqual([minimum, maximum], [low, high], id + ' raw range')
    assert.equal(take(1)[0], 0)
    text('TTerrain')
    image('night')
    image('horizon')
    words(1)
    text('<default>')
    image('horizon')
    floats(...terrain.lighting)
    assert.equal(take(1)[0], Number(enabled), id + ' water')
    floats(...levels, ...terrain.waterAppearance)
    image('horizon')
    image('depth')
    floats(...terrain.waterScales)
    for (const pair of terrain.waterScroll) {
        floats(...pair)
        image('swell')
    }
    words(0, 18, ...terrain.palette.map(code => parseInt(code, 16)))
    floats(0)
    for (const [name, scale] of terrain.layers) {
        image(name)
        floats(scale === 'N' ? n : scale)
    }
    const mass = Number(field.mass)
    const sites = mass + Number(field.hydro)
    const decals = sites + slots + Number(id === 'relay_plain')
    words(decals, 0, decals)
    for (let i = 0; i < decals; i++) {
        const home = i >= sites && i < sites + slots
        const size = i < mass ? 5.4 : i < sites ? 8.6 : home ? 20 : 28
        words(i, 1, 2)
        assert.equal(blob().toString(), folder + (home ? 'station.dds' : 'inlay.dds'))
        words(0)
        floats(size, size, size)
        for (let axis = 0; axis < 3; axis++) assert.ok(Number.isFinite(take(4).readFloatLE()))
        floats(0, size === 8.6 ? Math.PI / 4 : 0, 0, 420, 0)
        words(0xffffffff)
    }
    words(0, n, n, 0)
    inspectDDS(blob(), n)
    inspectDDS(blob(), n)
    words(1)
    const ocean = blob()
    inspectDDS(ocean, n / 2)
    const pixels = n * n / 4
    const foam = take(pixels)
    const flat = take(pixels)
    const bias = take(pixels)
    for (let i = 0; i < pixels; i++) {
        if (foam[i] !== ocean[131 + 4 * i] || flat[i] !== ocean[130 + 4 * i] || bias[i] !== 127) {
            assert.fail(id + ' water mask at ' + i)
        }
    }
    assert.ok(take(n * n).every(value => value === 1), id + ' terrain types')
    floats(n / 2, 16, n / 2, 14, n * 2, 1.246)
    words(32, 12)
    floats(...terrain.skyColor)
    image('mist')
    image('mist')
    words(0)
    image('mist')
    image('mist')
    image('mist')
    floats(...terrain.skyLight)
    image('mist')
    words(4)
    for (const i of [1, 2, 3, 4]) floats(.08 * i, .0032 / i, -.001 / i, .28 / i, .07 * i)
    words(0, 0)
    assert.equal(offset, data.length, id + ' trailing data')
    assert.equal(digest(data), field.pins.terrain_sha256, id + ' terrain digest')
}

function inspectFolder(root, field, terrain) {
    const folder = join(root, field.id + '.v0001')
    const names = Object.keys(terrain.textures).map(name => name + '.dds')
    const files = readdirSync(folder)
    assert.deepEqual(files.filter(file => /\.dds$/i.test(file)).sort(), names.sort(), field.id + ' textures')
    for (const [stem, pin] of field.textures) {
        const data = readFileSync(join(folder, stem + '.dds'))
        inspectDDS(data, pin.side, stem)
        assert.equal(digest(data), pin.sha256, field.id + ' ' + stem + ' DDS')
    }
    for (const part of ['scenario', 'save', 'script']) {
        const name = field.id + '_' + part + '.lua'
        const data = readFileSync(join(folder, name))
        assert.equal(digest(data), field.pins[part + '_sha256'], name)
        if (part === 'save' && field.hints !== undefined) {
            assert.equal(data.toString().split('hint = BOOLEAN(true)').length - 1, Number(field.hints), name)
        }
    }
    inspectStream(readFileSync(join(folder, field.id + '.scmap')), field, terrain)
}

if (import.meta.main) {
    assert.ok(process.argv.length <= 3, 'usage: node inspect.mjs [MAP_ROOT]')
    const spec = specification()
    const fields = validate(spec)
    console.log('Verified ' + fields.length + ' field declarations and the desktop format tables.')
    if (process.argv.length === 3) {
        assert.ok(process.argv[2].length, 'empty MAP_ROOT')
        for (const field of fields) inspectFolder(process.argv[2], field, spec.terrain)
        console.log('Verified ' + fields.length + ' terrain streams, companion hashes and local DDS headers and hashes.')
    }
}
