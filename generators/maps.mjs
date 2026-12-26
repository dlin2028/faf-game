import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atlas, world } from './map/atlas.mjs'
import { paint } from './map/paint.mjs'
import { terrain } from './map/scmap.mjs'
import { layouts, skirmish } from './map/layouts.mjs'

function entry(id, title, slots, release = 1) {
    const base = `/maps/${id}.v${String(release).padStart(4, '0')}/${id}`
    return { id, title, slots, scenarioFile: base + '_scenario.lua' }
}

export const relayScenarios = [
    entry('relay_plain', 'Relay Plain', 2),
    ...layouts.map(({ id, title, slots }) => entry(id, title, slots)),
]

const definitions = new Map([...layouts,...atlas].map(item=>[item.id,item]))
export const scenarios = [...relayScenarios,...atlas.map(({id,title,slots})=>entry(id,title,slots))]

function quote(s) {
    return "'" + s.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('\n', '\\n') + "'"
}

function scenario(map, base) {
    return `version = 3
ScenarioInfo = {
    name = ${quote(map.title)},
    description = ${quote(map.description)},
    preview = '',
    map_version = ${map.release},
    type = 'skirmish',
    starts = true,
    size = { ${map.cells.join(', ')} },
    map = '${base}.scmap',
    save = '${base}_save.lua',
    script = '${base}_script.lua',
    reclaim = { 0, 0 },
    norushradius = ${map.noRushRadius},
    Configurations = {
        standard = {
            teams = { { name = 'FFA', armies = { ${map.starts.map(([id]) => quote(id)).join(', ')} } } },
            customprops = {},
        },
    },
}
`
}

function army([id]) {
    return `        [${quote(id)}] = {
            personality = '',
            plans = '',
            color = 0,
            faction = 0,
            Economy = { mass = 0, energy = 0 },
            Alliances = {},
            Units = GROUP {
                orders = '',
                platoon = '',
                Units = {
                    ['INITIAL'] = GROUP { orders = '', platoon = '', Units = {} },
                },
            },
            PlatoonBuilders = { next_platoon_builder_id = '0', Builders = {} },
        },`
}

function marker([name, x, y, z], type, fields = '') {
    return `        [${quote(name)}] = {
            type = STRING(${quote(type)}),
            position = VECTOR3(${x}, ${y}, ${z}),
            orientation = VECTOR3(0, 0, 0),${fields && '\n            ' + fields}
        },`
}

function save(map) {
    const markers = [
        ...map.starts.map(row => marker(row, 'Blank Marker')),
        ...map.mass.map(row => marker(row, 'Mass', 'resource = BOOLEAN(true), size = FLOAT(1), amount = FLOAT(100),')),
        ...map.hydrocarbon.map(row => marker(row, 'Hydrocarbon', 'resource = BOOLEAN(true), size = FLOAT(3), amount = FLOAT(100),')),
        ...(map.hints ?? []).map(({ row, type, graph, links }) => {
            let fields = 'hint = BOOLEAN(true),'
            if (graph) fields += ` graph = STRING(${quote(graph)}), adjacentTo = STRING(${quote([...links].join(' '))}),`
            return marker(row, type, fields)
        }),
    ]
    return `Scenario = {
    MasterChain = { _MASTERCHAIN_ = { Markers = {
${markers.join('\n')}
    } } },
    Armies = {
${map.starts.map(army).join('\n')}
    },
    Areas = {},
    Chains = {},
    Props = {},
    Orders = {},
    Platoons = {},
    next_area_id = '1',
    next_queue_id = '1',
    next_platoon_id = '1',
    next_army_id = '${map.starts.length + 1}',
    next_group_id = '0',
    next_unit_id = '0',
}
`
}

const script = `local setup = import('/lua/sim/ScenarioUtilities.lua')

function OnPopulate()
    setup.InitializeArmies()
end

function OnStart(self)
end
`

function duel(reference) {
    const source = JSON.parse(readFileSync(join(reference, 'scenario-duel.json'), 'utf8'))
    const [w, h] = source.cells
    return {
        ...source, seed: 811, landmarks: [{ name: 'inlay', x: 128, y: 16, z: 128, size: 28 }],
        floor: new Uint16Array((w + 1) * (h + 1)).fill(source.rawHeight),
    }
}

export function describeField(map) {
    const {id,title,description,cells:[side,height]}=map
    if (side!==height || ![256,512,1024,2048,4096].includes(side)) throw Error('Invalid field size '+id)
    const position = ([,x,,z]) => {
        if (![x,z].every(v => Number.isFinite(v) && v>0 && v<side)) throw Error('Invalid site '+id)
        return [x,z]
    }
    const slots=map.starts.length
    const used=new Set()
    const starts=map.starts.map(row=>{
        const army=Number(/^ARMY_([1-8])$/.exec(row[0])?.[1])
        if (!army || army>slots || used.has(army)) throw Error('Invalid army '+id)
        used.add(army)
        return [army,...position(row)]
    })
    const wet=map.water && map.floor.some(v=>v*map.heightScale<map.sea)
    return {id,title,description,side,wet,slots,series:map.atlas?'Atlas':'Relay',
        starts,mass:map.mass.map(position),hydro:map.hydrocarbon.map(position)}
}

export function fieldDirectory(selection, fields) {
    if (!fields.length || fields.length!==selection.length) throw Error('Invalid field count')
    for (const [i,scenario] of selection.entries()) {
        if (['id','title','slots'].some(k=>fields[i][k]!==scenario[k])) throw Error('Field and scenario differ '+scenario.id)
    }
    return Buffer.from(JSON.stringify({format:1,fields})+'\n')
}

export function* maps(reference, selection = scenarios, describe) {
    for (const item of selection) {
        const plan = definitions.get(item.id)
        const map = item.id === 'relay_plain' ? duel(reference) : plan?.case ? world(plan) : skirmish(plan)
        const file = item.scenarioFile
        if (entry(map.id, map.title, map.starts.length, map.release).scenarioFile !== file ||
            map.title !== item.title || map.starts.length !== item.slots) {
            throw new Error('Map inputs differ from the launcher catalogue for ' + item.id)
        }
        const base = file.slice(0, -'_scenario.lua'.length)
        const folder = base.slice(0, -map.id.length)
        if (describe) describe(describeField(map))
        const artwork = paint(map)
        yield [file, Buffer.from(scenario(map, base))]
        yield [base + '_save.lua', Buffer.from(save(map))]
        yield [base + '_script.lua', Buffer.from(script)]
        yield [base + '.scmap', terrain(map, folder, artwork)]
        for (const [name, data] of Object.entries(artwork.images)) yield [folder + name + '.dds', data]
    }
}
