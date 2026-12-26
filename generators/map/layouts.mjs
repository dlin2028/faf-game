const tau = 2 * Math.PI
const size = 512
const center = size / 2
const ground = 24
const sea = 18
const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x-a)/(b-a)))
    return t*t*(3-2*t)
}
const band = (x, mid, width, edge) => smooth(width+edge, width, Math.abs(x-mid))
const shore = d => 5 + 19 * smooth(-29, 9, d)

function spurs(r, d, f, ripple) {
    const head = 73 - Math.abs(r-159) * .43
    const coast = Math.max(62-r, Math.min(207-r + ripple, head - Math.abs(d) + ripple))
    const cliff = band(r, 142 + f*64, 34, 31) * band(Math.abs(d) + ripple, 45, 5, 18)
    return shore(coast) + 16 * cliff
}

function terraces(r, d, f, ripple) {
    const gate = band(r + ripple, 138, 9, 22)
    const spur = band(Math.abs(f) + ripple*.004, .5, .073, .113)
    const step = band(r + ripple, 113, 15, 26) * band(Math.abs(d), 58, 10, 21)
    const rim = smooth(208, 246, r + ripple)
    const plateau = Math.max(step, (1-gate) * spur * smooth(36, 80, r), rim)
    return ground + 9*smooth(0,.55,plateau) + 14*smooth(.58,1,plateau)
}

function caldera(r, d, f, ripple) {
    const breaches = smooth(13, 38, Math.abs(d))
    const rim = band(r + ripple, 79, 7, 27) * breaches
    const crags = band(Math.abs(f), .45, .028, .16) * band(r + ripple, 178, 17, 25)
    return ground + rim*(15 + 3*Math.cos(21*f)) + crags*13 + 11*smooth(215,263,r+ripple)
}

function sound(r, d, f, ripple) {
    const finger = 46 + 7*Math.sin((r - 130) / 16) - Math.abs(d + 11*Math.sin(r/31)) + ripple
    const coast = Math.max(90-r + ripple, Math.min(208-r + ripple - Math.abs(d)*.25, finger))
    const mesa = band(r + ripple, 69, 2, 20) * smooth(.18,.39,Math.abs(f))
    const reef = band(r+ripple, 168, 1, 24) * smooth(.29,.48,Math.abs(f))
    return shore(coast) + 15*mesa + 4*reef
}

function deltas(r, d, f, ripple) {
    const branch = 50 - Math.abs(d + .24*(r-154)) + ripple
    const coast = Math.min(r-75+ripple, Math.max(143-r+ripple, Math.min(branch, 208-r+ripple-.19*d)))
    const levee = band(r+ripple*.57, 95, 4, 12) * smooth(.16,.4,Math.abs(f))
    return shore(coast) + 13*levee
}

function reaches(r, d, f, ripple) {
    const island = 41 - Math.hypot(d + ripple * .48, (r-160) * .81) + ripple * .66
    const coast = Math.max(island, 54 - r + .4*ripple)
    const core = 18*smooth(27,9,r)
    const cliffs = band(Math.abs(d), 32, 1, 9) * band(r + ripple, 136, 4, 20)
    return shore(coast) + core + 9*cliffs
}

export const layouts = [
    {
        id: 'relay_tufa_spurs', title: 'Tufa Spurs', slots: 3, seed: 539, radius: 166,
        description: 'Three limestone spurs meet at a dry pass. Sail around the headlands to reach the exposed flanks.',
        rock: [82, 82, 64], clay: [186, 153, 111], moss: [112, 130, 89],
        surface: spurs, water: true, ring: 45, expansion: 105,
    },
    {
        id: 'relay_ember_terraces', title: 'Ember Terraces', slots: 4, seed: 911, radius: 184,
        description: 'Cross the red basin or take the high terraces. Gaps in the rock lead to deposits between neighboring bases.',
        rock: [101, 65, 52], clay: [191, 124, 77], moss: [113, 104, 72],
        surface: terraces, water: false, ring: 46, expansion: 117,
    },
    {
        id: 'relay_violet_caldera', title: 'Violet Caldera', slots: 5, seed: 411, radius: 178,
        description: 'Five passes cut through the caldera wall. Hold the inner basin or use the outer ring to raid across the ash flats.',
        rock: [73, 59, 83], clay: [158, 123, 116], moss: [111, 93, 119],
        surface: caldera, water: false, ring: 38, expansion: 115,
    },
    {
        id: 'relay_verdigris_sound', title: 'Verdigris Sound', slots: 6, seed: 347, radius: 169,
        description: 'Six tidal channels divide the coast. The center offers a land crossing while ships can shell the narrow approaches.',
        rock: [46, 68, 74], clay: [164, 153, 113], moss: [59, 111, 94],
        surface: sound, water: true, ring: 45, expansion: 108,
    },
    {
        id: 'relay_copper_deltas', title: 'Copper Deltas', slots: 7, seed: 221, radius: 169,
        description: 'An inland sea splits the delta. Push around its banks for the rich inner sites and defend your outer harbor.',
        rock: [82, 76, 57], clay: [175, 109, 69], moss: [95, 112, 74],
        surface: deltas, water: true, ring: 132, expansion: 103,
    },
    {
        id: 'relay_selenic_reaches', title: 'Selenic Reaches', slots: 8, seed: 139, radius: 167,
        description: 'Eight islands surround a mountain of pale ore. Use ships, transports or amphibious units to claim the central shore.',
        rock: [61, 72, 94], clay: [175, 159, 138], moss: [95, 124, 122],
        surface: reaches, water: true, ring: 39, expansion: 127, islands: true,
    },
]

function relief(layout) {
    const floor = new Uint16Array((size+1)**2)
    const step = tau / layout.slots
    for (let z = 0; z <= size; z++) {
        for (let x = 0; x <= size; x++) {
            const angle = (Math.atan2(z-center, x-center) - layout.phase) / step
            const f = angle - Math.round(angle)
            const r = Math.hypot(z-center, x-center)
            const d = r * Math.sin(f * step)
            const ripple = (4.1*Math.sin(tau*f + .062*r) + 2.3*Math.cos(2*tau*f - .093*r)
                + 1.6*Math.sin(.27*r + tau*5*f) + .58*Math.sin(.56*r + tau*11*f)) * smooth(14, 126, r)
            let height = layout.surface(r, d, f, ripple)
            if (layout.water && height < sea) {
                const along = Math.cos(f * step) * r
                const across = Math.abs(d)
                const banks = Math.sin(along*.057 + Math.sin(across*.055)) * Math.cos(across*.067 - along*.014)
                    + .44*Math.sin(across*.17 + along*.115) + .27*Math.cos(along*.28 - across*.22)
                height += (1.1 + banks*2.45) * smooth(15, 5, height)
            }
            floor[z*(size+1) + x] = Math.round(128 * height)
        }
    }
    return floor
}

function flatten(floor, x, z, inner, outer, target = ground) {
    for (let j = Math.max(0, Math.floor(z-outer)); j <= Math.min(size, z+outer); j++) {
        for (let i = Math.max(0, Math.floor(x-outer)); i <= Math.min(size, x+outer); i++) {
            const at = j*(size+1) + i
            const t = smooth(inner, outer, Math.hypot(i-x, j-z))
            floor[at] = Math.round(target * 128 + (floor[at] - target * 128) * t)
        }
    }
}

function shoal(floor, angle) {
    const dx = Math.cos(angle)
    const dz = Math.sin(angle)
    for (let z = -130; z <= 130; z++) {
        for (let x = -130; x <= 130; x++) {
            const along = x*dx + z*dz
            const width = Math.abs(x*dz - z*dx)
            if (along < 31 || along > 129 || width > 16) continue
            const t = band(width, 0, 7, 9) * band(along, 80, 41, 8)
            const height = ground - Math.max(0, Math.min(along-49, 110-along, 30)) * .39
            const at = (z+center)*(size+1) + x+center
            floor[at] = Math.round(height * 128 * t + (1-t) * floor[at])
        }
    }
}

function world(angle, r, side = 0) {
    const dx = Math.cos(angle)
    const dz = Math.sin(angle)
    return [center + dx*r - dz*side, center + dz*r + dx*side]
}

function number(prefix, i) {
    return prefix + String(i).padStart(2, '0')
}

function hints(map) {
    const markers = []
    const hint = (kind, position, y = ground) => {
        const [x,z] = position.map(Math.round)
        const name = number(kind + ' ', markers.length)
        markers.push({ type: kind, row: [name,x,y,z] })
    }
    const node = (layer, pos) => {
        const name = number(layer[0], markers.length)
        const [x,z] = pos.map(Math.round)
        const y = layer === 'Water' ? sea : ground
        const links = new Set()
        const graph = layer === 'Water' ? 'DefaultWater2' : 'Default' + layer
        markers.push({ type: layer + ' Path Node', row: [name,x,y,z], graph, links })
        return { name, links }
    }
    const link = (a, b) => {
        a.links.add(b.name)
        b.links.add(a.name)
    }
    const loop = list => list.forEach((a,i) => link(a,list[(i+1)%list.length]))
    const { angles, water, radius, expansion, ring, islands } = map
    for (const angle of angles) {
        hint('Rally Point', world(angle, radius - 18))
        hint('Defensive Point', world(angle, radius - 29))
        hint('Expansion Area', world(angle, expansion))
        if (water) {
            hint('Naval Area', world(angle, 241), sea)
            hint('Naval Rally Point', world(angle + .09, 243), sea)
        }
    }
    for (const layer of ['Land', 'Air', 'Amphibious']) {
        const hub = []
        for (const angle of angles) {
            const a = node(layer, world(angle, radius))
            const b = node(layer, world(angle, expansion))
            const c = node(layer, world(angle, ring))
            link(a,b)
            if (layer !== 'Land' || !islands) link(b,c)
            hub.push(c)
        }
        loop(hub)
    }
    if (water) {
        const route = []
        for (let i = 0; i < map.slots * 8; i++) {
            route.push(node('Water', world(map.phase + i*tau/(map.slots*8), 240)))
        }
        loop(route)
        const lagoon = []
        for (const [i, angle] of angles.entries()) {
            const midway = angle + Math.PI/map.slots
            const channel = node('Water', world(midway, 179))
            link(route[i*8+4], channel)
            if (islands) {
                const inner = node('Water', world(midway, 86))
                link(channel, inner)
                lagoon.push(inner)
            }
        }
        if (islands) loop(lagoon)
    }
    return markers
}

export function skirmish(layout) {
    const phase = -Math.PI/2 - (layout.slots % 2 === 0 ? Math.PI/layout.slots : 0)
    const angles = Array.from({ length:layout.slots }, (_,i) => phase + i*tau/layout.slots)
    const map = {
        ...layout, phase, angles, sea, cells: [size, size], release: 1, heightScale: 1/128, noRushRadius: 40,
        starts: [], mass: [], hydrocarbon: [], landmarks: [],
    }
    map.floor = relief(map)
    const { expansion, radius, ring, floor } = map
    for (const angle of angles) {
        const [x,z] = world(angle, radius).map(Math.round)
        flatten(floor, x,z, 36, 52)

        map.starts.push(['ARMY_' + (map.starts.length+1), x,ground,z])
        const resource = (r, side, hydro = false) => {
            const [x,z] = world(angle, r, side).map(n => Math.floor(n) + .5)
            const list = hydro ? map.hydrocarbon : map.mass
            const name = number(hydro ? 'Hydrocarbon ' : 'Mass ', list.length)
            list.push([name, x,ground,z])
            flatten(floor, x,z, 7, 17)
        }
        for (const side of [-1,1]) {
            resource(radius - 9, 9*side)
            resource(radius + 9, 8*side)
            resource(radius + 19, 26*side)
            resource(expansion, 10*side)
            resource(ring, 7*side)
        }
        resource(radius + 23, -4, true)
        resource(expansion - 9, 0)
        if (layout.islands) shoal(floor, angle)
        if (!map.water) {
            const [x,z] = world(angle + Math.PI/map.slots, 139)
            flatten(floor, x,z, 16, 31)
            for (const side of [-6,6]) {
                const [a,b] = world(angle + Math.PI/map.slots,139,side).map(n => Math.floor(n)+.5)
                map.mass.push([number('Mass ', map.mass.length),a,ground,b])
            }
        }
    }
    map.hints = hints(map)
    return map
}
