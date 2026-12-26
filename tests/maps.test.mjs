import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { maps, relayScenarios as scenarios } from '../generators/maps.mjs'

const reference = process.env.FAF_REFERENCE ?? resolve(import.meta.dirname, '../spec/reference')
const duel = JSON.parse(readFileSync(join(reference, 'scenario-duel.json')))
const files = new Map()
for (const [path, bytes] of maps(reference,scenarios)) {
    assert.ok(Buffer.isBuffer(bytes))
    assert.ok(!files.has(path), 'duplicate ' + path)
    files.set(path, bytes)
}

function checkDDS(bytes, size, cube = false) {
    assert.ok(bytes)
    const field = offset => bytes.readUInt32LE(offset)
    assert.equal(bytes.toString('ascii', 0, 4), 'DDS ')
    assert.equal(field(4), 124)
    assert.equal(field(76), 32)
    assert.equal(field(80), 65)
    assert.equal(field(88), 32)
    assert.deepEqual([92, 96, 100, 104].map(field), [0xff0000, 0xff00, 0xff, 0xff000000])
    assert.equal(field(112), cube ? 0xfe00 : 0)
    const width = field(16), height = field(12), mips = field(28)
    if (size) assert.deepEqual([width, height], size)
    assert.equal(field(20), width * 4)
    assert.ok(mips >= 1 && mips <= Math.log2(Math.max(width, height)) + 1)
    let length = 128
    for (let level = 0; level < mips; level++) {
        length += (cube ? 6 : 1) * 4 * Math.max(1, width >> level) * Math.max(1, height >> level)
    }
    assert.equal(bytes.length, length)
    return bytes.subarray(128, 128 + 4 * width * height)
}

function readMap(data, item) {
    let cursor = 0
    const take = n => {
        const result = data.subarray(cursor, cursor + n)
        assert.equal(result.length, n)
        cursor += n
        return result
    }
    const int = () => take(4).readUInt32LE()
    const ints = count => Array.from({ length: count }, int)
    const real = () => {
        const n = take(4).readFloatLE()
        assert.ok(Number.isFinite(n))
        return n
    }
    const floats = count => Array.from({ length: count }, real)
    const blob = () => take(int())
    const text = () => {
        const end = data.indexOf(0, cursor)
        assert.ok(end >= cursor)
        return take(end - cursor + 1).subarray(0, -1).toString()
    }
    const used = new Set()
    const folder = item.scenarioFile.slice(0, item.scenarioFile.lastIndexOf('/') + 1)
    function image(cube = false, name = text()) {
        assert.ok(name.startsWith(folder) && name.endsWith('.dds'), name)
        assert.ok(files.has(name), name)
        checkDDS(files.get(name), null, cube)
        used.add(name)
    }

    assert.deepEqual(ints(4), [0x1a70614d, 2, 0xbeeffeed, 2])
    const dimensions = floats(2)
    let title = ''
    for (let c; (c = take(2).readUInt16LE());) title += String.fromCharCode(c)
    assert.equal(title, item.title)
    assert.equal(int(), 0)
    const preview = checkDDS(blob(), [256, 256])
    assert.ok(new Set(preview).size > 80)
    assert.equal(int(), 60)
    const [w, h] = ints(2)
    assert.deepEqual([w, h], dimensions)
    assert.equal(real(), 1/128)
    const ground = take((w+1) * (h+1) * 2)
    const vertex = (x, z) => ground.readUInt16LE(2 * (z * (w + 1) + x)) / 128
    assert.equal(take(1)[0], 0)
    assert.equal(text(), 'TTerrain')
    image()
    image(true)
    assert.equal(int(), 1)
    assert.equal(text(), '<default>')
    image(true)
    const lighting = floats(23)
    assert.ok(lighting[0] > 0 && lighting[2] > 0)
    const water = take(1)[0]
    const [sea, deep, abyss] = floats(3)
    if (water) assert.ok(sea > deep && deep > abyss)
    else assert.equal(sea, -10000)
    floats(20)
    image(true)
    image()
    floats(4)
    for (let i = 0; i < 4; i++) { floats(2); image() }
    assert.equal(int(), 0)
    ints(6)
    real()
    for (let i = 0; i < 19; i++) { image(); assert.ok(real() > 0) }
    const [decals, groups, count] = ints(3)
    assert.equal(decals, count)
    assert.equal(groups, 0)
    assert.ok(count > 0)
    for (let i = 0; i < count; i++) {
        assert.deepEqual(ints(3), [i, 1, 2])
        image(false, blob().toString())
        assert.equal(blob().length, 0)
        const [sx, sy, sz, x, , z] = floats(11)
        assert.ok(sx > 0 && sy > 0 && sz > 0 && x >= 0 && x < w && z >= 0 && z < h)
        assert.equal(int(), 0xffffffff)
    }
    assert.equal(int(), 0)
    ints(2)
    for (let n = int(); n > 0; n--) blob()
    for (let i = 0; i < 2; i++) {
        const mask = checkDDS(blob(), [w, h])
        assert.ok(new Set(mask).size > 8)
    }
    assert.equal(int(), 1)
    const surface = checkDDS(blob(), [w/2, h/2])
    const foam = take(w*h/4), flat = take(w*h/4), bias = take(w*h/4)
    for (let i = 0; i < w*h/4; i++) {
        const x = 2*(i % (w/2)), z = 2*Math.floor(i/(w/2))
        const dry = Math.max(vertex(x,z),vertex(x+2,z),vertex(x,z+2),vertex(x+2,z+2)) > sea
        assert.equal(surface[4*i], dry ? 255 : 0)
        assert.equal(surface[4*i+1], Math.min(255, Math.max(0, Math.round((sea - vertex(x,z)) * 17))))
        assert.equal(surface[4*i+2], flat[i])
        assert.equal(surface[4*i+3], foam[i])
        assert.equal(bias[i], 127)
    }
    if (water) assert.ok(foam.some(v => v > 0))
    assert.ok(take(w*h).every(v => v === 1))
    floats(6)
    assert.ok(ints(2).every(n => n > 1))
    floats(8)
    image()
    image()
    take(int() * 40)
    image()
    image()
    image()
    floats(4)
    image()
    assert.equal(int(), 4)
    floats(20)
    assert.equal(int(), 0)
    assert.equal(int(), 0)
    assert.equal(cursor, data.length, 'trailing map data')
    for (const path of files.keys()) {
        if (path.startsWith(folder) && path.endsWith('.dds')) assert.ok(used.has(path), 'unreferenced ' + path)
    }
    return { w, h, sea, water, vertex, ground }
}

function markersIn(save) {
    const markers = new Map()
    for (const [,name, type, coords, detail] of save.matchAll(
        /\['([^']+)'\]\s*=\s*\{\s*type\s*=\s*STRING\('([^']+)'\),\s*position\s*=\s*VECTOR3\(([^)]+)\),\s*orientation\s*=\s*VECTOR3\(0, 0, 0\),([^}]*)\}/g)) {
        const [x, y, z] = coords.split(',').map(Number)
        assert.ok([x, y, z].every(Number.isFinite), name)
        assert.ok(!markers.has(name), name)
        markers.set(name, { name, type, x, y, z, detail })
    }
    assert.equal(markers.size, (save.match(/type\s*=\s*STRING\(/g) ?? []).length)
    return markers
}

function checkSites(terrain, markers, slots) {
    const { w, h, sea, vertex } = terrain
    const starts = [], sites = []
    for (const m of markers.values()) {
        const { name, type, x, y, z, detail } = m
        const start = type === 'Blank Marker'
        const size = type === 'Mass' ? 1 : type === 'Hydrocarbon' ? 3 : 0
        assert.ok(x > 0 && x < w && z > 0 && z < h, name)
        if (start) starts.push(name)
        if (!size && !start) {
            assert.match(detail, /hint = BOOLEAN\(true\)/)
            continue
        }
        if (size) {
            assert.equal(x % 1, .5)
            assert.equal(z % 1, .5)
            assert.equal(detail.trim(), `resource = BOOLEAN(true), size = FLOAT(${size}), amount = FLOAT(100),`)
        } else assert.equal(detail.trim(), '')
        const half = start ? 19 : size/2 + 2
        assert.ok(y > sea)
        for (let j = Math.floor(z - half); j <= z + half; j++) {
            for (let i = Math.floor(x - half); i <= x + half; i++) {
                assert.equal(vertex(i,j), y, `${name} slope at ${i},${j}`)
            }
        }
        for (const other of sites) {
            assert.ok(Math.max(Math.abs(other.x - x), Math.abs(other.z - z)) >= 5,
                `${other.name} too close to ${name}`)
        }
        sites.push(m)
    }
    assert.deepEqual(starts, Array.from({length:slots}, (_,i) => 'ARMY_' + (i+1)))
}

test('the catalogue resolves unique companion sets and regenerates byte for byte', () => {
    assert.equal(scenarios[0].scenarioFile, duel.expected.scenarioFile)
    assert.equal(new Set(scenarios.map(s => s.id)).size, scenarios.length)
    const remaining = new Set(files.keys())
    for (const [path, bytes] of maps(reference,scenarios)) {
        assert.ok(remaining.delete(path), path)
        assert.ok(files.get(path).equals(bytes), path)
    }
    assert.equal(remaining.size, 0)
})

for (const item of scenarios) {
    test(item.title + ' loads all graphics, terrain records, markers and army declarations', () => {
        const { id, title, slots, scenarioFile } = item
        assert.match(id, /^[a-z][a-z0-9_]*$/)
        assert.equal(scenarioFile, `/maps/${id}.v0001/${id}_scenario.lua`)
        const base = scenarioFile.slice(0, -'_scenario.lua'.length)
        const descriptor = files.get(scenarioFile).toString()
        const save = files.get(base + '_save.lua').toString()
        const script = files.get(base + '_script.lua').toString()
        const terrain = readMap(files.get(base + '.scmap'), item)
        const { w, h, water, ground } = terrain
        const markerSet = markersIn(save)
        checkSites(terrain, markerSet, slots)
        checkRoutes(terrain, markerSet, slots)
        checkReachability(terrain, markerSet, id === 'relay_selenic_reaches')

        assert.match(descriptor, /^version = 3\s+ScenarioInfo = \{/)
        assert.ok(descriptor.includes(`name = '${title}'`))
        assert.ok(descriptor.includes(`size = { ${w}, ${h} }`))
        assert.match(descriptor, /type = 'skirmish',\s+starts = true/)
        assert.match(descriptor, /map_version = 1,/)
        assert.doesNotMatch(descriptor, /ArmySetup|Options|PlayerName|AIPersonality|RandomSeed/)
        for (const [key, suffix] of [['map','.scmap'],['script','_script.lua'],['save','_save.lua']]) {
            assert.ok(descriptor.includes(`${key} = '${base}${suffix}'`))
        }
        const armies = Array.from({ length: slots }, (_,i) => `'ARMY_${i+1}'`)
        assert.ok(descriptor.includes(`name = 'FFA', armies = { ${armies.join(', ')} }`))
        assert.equal((save.match(/\['INITIAL'\]\s*=\s*GROUP/g) ?? []).length, slots)
        assert.equal((save.match(/\['ARMY_\d+'\] = \{\s*personality = ''/g) ?? []).length, slots)
        assert.ok(save.includes(`next_army_id = '${slots+1}'`))
        assert.match(script, /^local (\w+) = import\('\/lua\/sim\/ScenarioUtilities\.lua'\)\s*function OnPopulate\(\)\s*\1\.InitializeArmies\(\)\s*end\s*function OnStart\(self\)\s*end\s*$/)
        if (id === duel.id) {
            assert.deepEqual([w,h], duel.cells)
            assert.equal(water, Number(duel.water))
            for (let i = 0; i < ground.length; i += 2) assert.equal(ground.readUInt16LE(i), duel.rawHeight)
            assert.equal(markerSet.size, duel.expected.markerCount)
            for (const [type, input] of [['Mass',duel.mass],['Blank Marker',duel.starts],['Hydrocarbon',duel.hydrocarbon]]) {
                assert.deepEqual(Array.from(markerSet.values()).filter(m => m.type === type)
                    .map(m => [m.name, m.x, m.y, m.z]), input)
            }
            for (const [id, expected] of Object.entries(duel.expected.depositRectangles)) {
                const { x, z, type } = markerSet.get(id)
                const r = type === 'Mass' ? .5 : 1.5
                assert.deepEqual([x-r,z-r,x+r,z+r],expected)
            }
        }
    })
}

test('a corrupt layer mask or missing start fails validation', () => {
    const item = scenarios[0]
    const data = Buffer.from(files.get(duel.expected.mapName))
    const first = data.indexOf('DDS ')
    const mask = data.indexOf('DDS ', first + 4)
    assert.ok(mask > first)
    data.writeUInt32LE(0, mask + 92)
    assert.throws(() => readMap(data, item), assert.AssertionError)
    const terrain = readMap(files.get(duel.expected.mapName), item)
    const markers = markersIn(files.get(duel.expected.mapName.replace('.scmap', '_save.lua')).toString())
    assert.ok(markers.delete('ARMY_2'))
    assert.throws(() => checkSites(terrain, markers, 2), assert.AssertionError)
})

// Geometric checks for authored routes. Unit-specific movement and path selection
// still belong to the engine, including obstruction by constructed buildings.
function checkRoutes({ w, h, water, sea, vertex }, markers, slots) {
    const pathTypes = new Map([
        ['Land Path Node','DefaultLand'], ['Air Path Node','DefaultAir'],
        ['Amphibious Path Node','DefaultAmphibious'], ['Water Path Node','DefaultWater2'],
    ])
    const nodes = new Map()
    for (const m of markers.values()) {
        const { type, name, detail, x, y, z } = m
        if (type === 'Naval Area') {
            for (let i = x-8; i <= x+8; i++) {
                for (let j = z-8; j <= z+8; j++) assert.ok(sea - vertex(i,j) >= 4, name)
            }
        }
        if (!detail.includes('hint =')) continue
        assert.equal(y, Math.max(sea,vertex(x,z)), name)
        if (!pathTypes.has(type)) continue
        assert.doesNotMatch(name, /\s/)
        const [,graph, adjacent] = detail.match(/graph = STRING\('([^']+)'\), adjacentTo = STRING\('([^']+)'\)/)
        assert.equal(graph, pathTypes.get(type))
        const links = adjacent.split(' ')
        assert.equal(links.length, new Set(links).size)
        assert.ok(!links.includes(name))
        nodes.set(name, {...m,links})
    }
    const count = type => Array.from(markers.values()).filter(m => m.type === type).length
    if (slots > 2) {
        assert.equal(count('Naval Area'), water ? slots : 0)
        assert.equal(count('Expansion Area'), slots)
        assert.equal(count('Hydrocarbon'), slots)
        assert.equal(count('Mass'), (water ? 11 : 13)*slots)
        for (const type of pathTypes.keys()) {
            if (water || type !== 'Water Path Node') assert.ok(count(type) >= slots)
        }
    }
    for (const a of nodes.values()) {
        for (const name of a.links) {
            const b = nodes.get(name)
            assert.equal(b?.type, a.type, name)
            assert.ok(b.links.includes(a.name), name)
            if (a.name > b.name || a.type === 'Air Path Node') continue
            const steps = Math.ceil(Math.hypot(a.x-b.x, a.z-b.z) * 2)
            for (let s = 0; s <= steps; s++) {
                const x = Math.round(a.x + (b.x-a.x) * s/steps)
                const z = Math.round(a.z + (b.z-a.z) * s/steps)
                assert.ok(x >= 2 && x < w-2 && z >= 2 && z < h-2)
                for (let i = x-2; i <= x+2; i++) {
                    for (let j = z-2; j <= z+2; j++) {
                        const y = vertex(i,j)
                        if (a.type === 'Water Path Node') {
                            assert.ok(sea-y >= 4, a.name)
                        } else {
                            if (a.type === 'Land Path Node') assert.ok(y > sea, a.name)
                            assert.ok(Math.abs(vertex(i+1,j)-y) <= .4, a.name)
                            assert.ok(Math.abs(vertex(i,j+1)-y) <= .4, a.name)
                        }
                    }
                }
            }
        }
    }
}

function checkReachability({w,h,sea,vertex}, markers, islands) {
    const n = (w+1)*(h+1)
    const elevation = Float32Array.from({length:n}, (_,i) => vertex(i%(w+1), Math.floor(i/(w+1))))
    const starts = Array.from(markers.values()).filter(m => m.type === 'Blank Marker')
    const sites = Array.from(markers.values()).filter(m => m.type === 'Mass' || m.type === 'Hydrocarbon')
    for (const includeSea of islands ? [false,true] : [false]) {
        const reached = new Uint8Array(n)
        const queue = new Uint32Array(n)
        const index = m => Math.floor(m.z)*(w+1) + Math.floor(m.x)
        let groups = 0
        for (const start of starts) {
            if (reached[index(start)]) continue
            groups++
            let head = 0, end = 1
            reached[index(start)] = groups
            queue[0] = index(start)
            while (head < end) {
                const i = queue[head++]
                const x = i%(w+1)
                for (const j of [x ? i-1 : -1, x < w ? i+1 : -1, i-w-1, i+w+1]) {
                    if (j < 0 || j >= n || reached[j] || (!includeSea && elevation[j] <= sea)) continue
                    if (Math.abs(elevation[i] - elevation[j]) > .4) continue
                    reached[j] = groups
                    queue[end++] = j
                }
            }
        }
        assert.equal(groups, islands && !includeSea ? starts.length : 1)
        const unreachable = sites.filter(m => !reached[index(m)])
        assert.equal(unreachable.length, islands && !includeSea ? starts.length * 2 : 0)
    }
}
