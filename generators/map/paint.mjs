import { byte, dds, pixelate, plane } from './dds.mjs'

const clamp = x => Math.min(1, Math.max(0, x))
const curve = x => x * x * (3 - 2 * x)
const blend = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => curve(clamp((x - a) / (b - a)))
const mix = (a, b, t) => a.map((v, i) => blend(v, b[i], t))

function hash(x, z, seed) {
    let n = Math.imul(x, 0x9267891d) ^ Math.imul(z, 0x127412bd) ^ seed
    n = Math.imul(n ^ (n >>> 15), 0x85ebca6b)
    n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function noise(x, z, seed, period = 65536) {
    const i = Math.floor(x)
    const j = Math.floor(z)
    const u = curve(x - i)
    const v = curve(z - j)
    const m = period - 1
    return blend(
        blend(hash(i & m, j & m, seed), hash((i + 1) & m, j & m, seed), u),
        blend(hash(i & m, (j + 1) & m, seed), hash((i + 1) & m, (j + 1) & m, seed), u),
        v)
}

function grain(u, v, seed) {
    return noise(4*u, 4*v, seed, 4) * .36 + noise(8*u, 8*v, seed, 8) * .24
        + noise(16*u, 16*v, seed, 16) * .18 + noise(32*u, 32*v, seed, 32) * .13
        + noise(128*u, 128*v, seed, 128) * .09
}

function normalTile(seed, waves) {
    function height(u, v) {
        const warp = grain(u, v, seed)
        const ripples = Math.cos(2 * Math.PI * (5*u + 14*v + warp * 2))
        return warp + ripples * (waves ? .12 : .012)
    }
    return pixelate(128, (u, v) => {
        const nx = 128 + 185 * (height(u - 1/128, v) - height(u + 1/128, v))
        const nz = 128 + 185 * (height(u, v - 1/128) - height(u, v + 1/128))
        return [nx, nz, 252, nx]
    })
}

function skyCube(u, v, face) {
    const x = 2*u - 1
    const y = 2*v - 1
    const up = (face === 2 ? 1 : face === 3 ? -1 : -y) / Math.sqrt(x*x + y*y + 1)
    const horizon = [196, 183, 150]
    return mix(horizon, up > 0 ? [39, 85, 127] : [32, 52, 49], smooth(0, .8, Math.abs(up)) ** .45)
}

function inlay(u, v) {
    const x = u - .5
    const y = v - .5
    const r = Math.hypot(x, y)
    const theta = Math.atan2(y, x)
    const dash = Math.abs(Math.sin(theta * 6))
    const band = (radius, width) => smooth(width + .005, width, Math.abs(r - radius))
    const patina = grain(u, v, 310)
    const amber = band(.375, .008) * smooth(.52, .62, dash)
    const ring = band(.364, .035) + band(.438, .005) * smooth(.03, .11, dash)
    const mark = band(.265, .007) * smooth(.98, 1, Math.abs(Math.cos(theta * 4)))
    const pigment = mix([41, 47, 40], [238, 173, 77], Math.max(amber, mark))
    return [...pigment, (ring + mark) * smooth(.17, .49, patina) * 169]
}

function station(u, v) {
    const x = Math.abs(u - .5)
    const z = Math.abs(v - .5)
    const rim = Math.max(x, z, (x + z) * .715)
    const groove = Math.abs(rim - .345)
    const nick = Math.min(x, z)
    const a = smooth(.11, .035, groove) * smooth(.42, .73, grain(u, v, 38))
    const rail = smooth(.013, .005, groove)
    const paint = smooth(.075, .039, nick) * smooth(.031, .014, groove)
    return [...mix([32, 45, 44], [212, 172, 104], paint), Math.max(a * 92, rail * 82, paint * 171)]
}

function materials(map) {
    const rock = map.rock ?? [65, 72, 68]
    const clay = map.clay ?? [151, 125, 90]
    const moss = map.moss ?? [80, 105, 80]
    const tile = (base, contrast, seed) => pixelate(128, (u, v) => {
        const g = grain(u, v, seed)
        const n = 1 + contrast * (g + .15 * noise(u*128, v*128, seed, 128) - .575)
        return [...base.map(c => n * c), 255]
    })
    return {
        horizon: pixelate(64, skyCube, true),
        depth: pixelate(128, u => [...mix([73, 165, 151], [13, 52, 85], smooth(0, .78, u)), 110 + u * 144]),
        swell: normalTile(919, true),
        grit: normalTile(634, false),
        night: pixelate(256, (u, v) => {
            const cloud = grain(u, v, 430)
            const stars = hash(Math.floor(u*256), Math.floor(v*256), 495) > .9991 ? 53 : 0
            return [5 + 11*cloud + stars, 12 + 19*cloud + stars, 22 + 25*cloud + stars]
        }),
        mist: pixelate(128, (u, v) => {
            const c = grain(u, v, 801)
            return [181 + c*65, 190 + c*59, 196 + c*58, 142 * smooth(.36, .8, c)]
        }),
        vein: tile(clay, .92, 173),
        shale: tile(rock, 1.4, 216),
        lichen: tile(moss, 1.2, 601),
        grain: tile([129, 128, 126], .46, 511),
        inlay: pixelate(128, inlay),
        station: pixelate(256, station),
    }
}

function waterPlanes(map) {
    const [w, h] = map.cells
    const count = w * h / 4
    const foam = Buffer.alloc(count)
    const flatness = Buffer.alloc(count, 255)
    const bias = Buffer.alloc(count, 127)
    const ocean = plane(w / 2, h / 2)
    const sheet = ocean.subarray(128)
    for (let i = 0; i < count; i++) {
        const x = 2 * (i % (w / 2))
        const z = 2 * Math.floor(i / (w / 2))
        const at = z * (w + 1) + x
        const down = at + 2 * (w + 1)
        const floor = map.floor
        const depth = map.water ? map.sea - floor[at] * map.heightScale : 0
        const dry = !map.water || Math.max(floor[at], floor[at+2], floor[down], floor[down+2]) * map.heightScale > map.sea
        if (map.water && depth > 0) {
            foam[i] = byte(164 * smooth(3, 0, depth) * (.4 + .6 * noise(x / 5, z / 5, map.seed)))
            flatness[i] = byte(242 - 82 * smooth(0, 9, depth))
        }
        sheet[4*i] = dry ? 255 : 0
        sheet[4*i+1] = byte(depth * 17)
        sheet[4*i+2] = flatness[i]
        sheet[4*i+3] = foam[i]
    }
    return { ocean, foam, flatness, bias }
}

function decals(map) {
    return [
        ...map.mass.map(([,x,y,z]) => ({ name: 'inlay', x,y,z, size: 5.4 })),
        ...map.hydrocarbon.map(([,x,y,z]) => ({ name: 'inlay', x,y,z, size: 8.6, angle: Math.PI / 4 })),
        ...map.starts.map(([,x,y,z]) => ({ name: 'station', x,y,z, size: 20 })),
        ...map.landmarks,
    ]
}

export function paint(map) {
    const [w] = map.cells
    const images = materials(map)
    const field = map.atlas === true ? atlasLandscape(map) : landscape(map)
    images.ground = field.ground
    const layers = [
        ['ground', w],
        ['vein', 18], ['shale', 9], ['lichen', 12], ['shale', 43],
        ['shale', 27], ['vein', 11], ['lichen', 59], ['vein', 34],
        ['grain', 91],
    ]
    layers.push(...layers.slice(0, 9).map(([,size], i) => ['grit', i === 0 ? 5.5 : size]))
    return { ...field, images, layers, decals: decals(map), ...waterPlanes(map) }
}

function atlasHeights({ floor, cells: [n], heightScale }, side) {
    const field = new Float32Array(side * side)
    let low = Infinity
    let high = -Infinity
    for (let row = 0; row < side; row++) {
        const z = (row + .5) * n / side
        const j = Math.floor(z)
        for (let col = 0; col < side; col++) {
            const x = (col + .5) * n / side
            const i = Math.floor(x)
            const k = j * (n + 1) + i
            const y = heightScale * blend(blend(floor[k], floor[k+1], x-i),
                blend(floor[k+n+1], floor[k+n+2], x-i), z-j)
            field[row * side + col] = y
            low = Math.min(low, y)
            high = Math.max(high, y)
        }
    }
    return { field, low, high }
}

function atlasMasks({ cells: [n], floor, seed, heightScale, water, sea }, sediment, side, beachWidth) {
    const maskA = plane(n, n)
    const maskB = plane(n, n)
    const a = maskA.subarray(128)
    const b = maskB.subarray(128)
    for (let z = 0; z < n; z++) {
        const v = Math.max(0, Math.min(side-1, (z + .5) * side/n - .5))
        const j = Math.min(side-2, Math.floor(v))
        for (let x = 0; x < n; x++) {
            const u = Math.max(0, Math.min(side-1, (x + .5) * side/n - .5))
            const i = Math.min(side-2, Math.floor(u))
            const k = j * side + i
            const earth = blend(blend(sediment[k], sediment[k+1], u-i),
                blend(sediment[k+side], sediment[k+side+1], u-i), v-j)
            const p = z * (n + 1) + x
            const nw = floor[p], ne = floor[p+1], sw = floor[p+n+1], se = floor[p+n+2]
            const relief = (Math.max(nw, ne, sw, se) - Math.min(nw, ne, sw, se)) * heightScale
            const shore = water ? smooth(beachWidth, 0, Math.abs((nw+ne+sw+se)*heightScale/4 - sea)) : 0
            const grit = hash(x, z, seed + 71)
            const stone = smooth(.1, .64, relief) * (.73 + .27 * grit)
            const cover = (1 - stone) * (1 - earth)
            const soil = (1 - stone) * earth
            const m = 4 * (z * n + x)
            a[m] = 3 + 61 * cover
            a[m+1] = 76 * stone
            a[m+2] = 57 * soil
            a[m+3] = 37 * (stone + (1-stone) * grit * .18)
            b[m] = 28 * cover * (1-grit)
            b[m+1] = 2 + 24 * soil * grit
            b[m+2] = 38 * stone * (1-grit)
            b[m+3] = 39 * shore + 26 * earth * cover
        }
    }
    return { maskA, maskB }
}

function tone(value) {
    const excess = Math.max(0, value - 205)
    return byte(value - excess * excess / (50 + excess))
}

function atlasLandscape(map) {
    const { cells: [n], seed, water, sea, rock, moss, clay } = map
    const side = Math.min(2*n, 1024)
    const step = n / side
    const tile = side / 256
    const { field, low, high } = atlasHeights(map, side)
    const base = water ? Math.max(sea, low) : low
    const rise = Math.max(.01, high - base)
    const beachWidth = Math.min(3.2, .24 * rise)
    const depth = water ? Math.max(.5, sea - low, Math.min(sea - map.waterLevels[2], 1.7*(sea-low))) : 1
    const blue = hash(2, 0, seed) - .5
    const pale = smooth(167, 220, .21*clay[0] + .72*clay[1] + .07*clay[2])
    const angle = hash(0, 1, seed) * Math.PI
    const scale = 7 + 6 * hash(1, 0, seed)
    const cos = Math.cos(angle) * scale / side
    const sin = Math.sin(angle) * scale / side
    const sediment = new Float32Array(side * side)
    const albedo = Buffer.alloc(side * side * 4)
    const sum = new Float32Array(256 * 256 * 3)
    for (let z = 0; z < side; z++) {
        const north = Math.max(0, z-tile) * side
        const south = Math.min(side-1, z+tile) * side
        for (let x = 0; x < side; x++) {
            const i = z * side + x
            const y = field[i]
            const height = clamp((y - base) / rise)
            const dx = field[i + (x < side-1 ? 1 : 0)] - field[i - (x > 0 ? 1 : 0)]
            const dz = field[i + (z < side-1 ? side : 0)] - field[i - (z > 0 ? side : 0)]
            const cliff = smooth(.08, .48, Math.sqrt(dx*dx + dz*dz) / (2*step))

            const u = cos*x + sin*z
            const v = cos*z - sin*x
            const grit = hash(x, z, seed) - .5
            const fleck = noise(u*19, v*19, seed + 41) - .5
            const fold = noise(u*3, v*5, seed + 11) - .5
            const bend = noise(u*.8, v*1.2, seed + 23) - .5
            const q = v + .86*bend + .22*fold + .056*fleck
            const outcrop = noise(u*.73 + fold*.16, q*1.4, seed + 28)
            const seam = Math.abs(noise(u*2, q*9, seed + 61) * 2 - 1)
            const mineral = .67*outcrop + .33*seam + .29*fold + .13*fleck
            const beach = water ? smooth(beachWidth, 0, y - sea) : 0
            const soil = sediment[i] = blend(smooth(.08, .77, mineral), .94, beach)
            const stone = clamp(.83*cliff + .76*smooth(.5, .96, height + .22*fold)) * (.8 + .2*seam)
            const crest = smooth(.84, .99, height + .18*fleck) * (1 - .65*cliff) * smooth(1, 8, rise)
            const band = smooth(.04, .01, Math.abs(mineral-.46))
            const shade = .98 + .16*grit + .26*fleck + .25*fold + .14*bend + .09*band
                + .16*Math.tanh((dx*.8 + dz*.6) / step) + .17*(seam-.46) + .15*beach
            for (let c = 0; c < 3; c++) {
                const loam = blend(moss[c], clay[c], soil)
                const face = blend(loam, rock[c], stone)
                albedo[4*i+2-c] = tone(shade * blend(face, 205 + .16*clay[c], crest*.52))
            }
            albedo[4*i+3] = 255

            const j = 3 * (Math.floor(z/tile) * 256 + Math.floor(x/tile))
            const slope = field[south + Math.min(side-1, x+tile)] - field[north + Math.max(0, x-tile)]
            const light = Math.tanh(slope * 1.7 / Math.sqrt(step * tile))
            if (water && y < sea) {
                const d = (sea - y) / depth
                const shelf = smooth(0, .42, d)
                const abyss = smooth(.18, 1, d)
                const ripple = 16*fold + 7*fleck + 10*bend + 8*grit + 13*light
                sum[j] += 184 - 38*shelf - 69*abyss + ripple + 16*blue
                sum[j+1] += 199 - 95*shelf - 68*abyss + ripple - 30*blue
                sum[j+2] += 96 - 75*shelf - 13*abyss + ripple*.65 + 29*smooth(.06, 0, d)
            } else {
                const sun = 1.1 + .39*light - pale*(.17 + .12*light)
                for (let c = 0; c < 3; c++) sum[j+c] += sun * albedo[4*i+c]
            }
        }
    }
    const preview = plane(256, 256)
    for (let i = 0; i < 256*256; i++) {
        for (let c = 0; c < 3; c++) preview[128 + 4*i+c] = tone(sum[3*i+c] / (tile*tile))
        preview[128 + 4*i+3] = 255
    }
    return {
        ground: dds(side, side, albedo, { mips: true }), preview,
        ...atlasMasks(map, sediment, side, beachWidth),
    }
}

function landscape(map) {
    const [w, h] = map.cells
    const { seed, heightScale, floor } = map
    const side = 1024
    const albedo = Buffer.alloc(side * side * 4)
    const proxy = new Float32Array(side * side)
    const height = new Float32Array(side * side)
    const mask0 = Buffer.alloc(w * h * 4)
    const mask1 = Buffer.alloc(w * h * 4)
    const rock = map.rock ?? [65, 72, 68]
    const clay = map.clay ?? [151, 125, 90]
    const moss = map.moss ?? [80, 105, 80]
    for (let row = 0; row < side; row++) {
        const z = (row + .5) * h / side
        const j = Math.floor(z)
        for (let col = 0; col < side; col++) {
            const x = (col + .5) * w / side
            const i = Math.floor(x)
            const p = row * side + col
            const k = j * (w + 1) + i
            const y = height[p] = heightScale * blend(
                blend(floor[k], floor[k+1], x-i),
                blend(floor[k+w+1], floor[k+w+2], x-i), z-j)
            const flex = noise(x / 24, z / 24, seed) - .5
            const fleck = noise(x * .69, z * .69, seed) - .5
            const furrow = noise(x * .19, z * .19, seed + 8) - .5
            const ax = x + 13 * flex + 3 * furrow + 1.1 * fleck
            const az = z + 17 * (noise(x/42, z/42, seed + 2) - .5) + 6 * furrow + fleck
            const fold = noise(ax / 67, az / 50, seed + 9)
            const ridge = Math.abs(2*noise((ax + az*.36)/28, (az - ax*.36)/14, seed + 27)-1)
            const mass = .64 * fold + .28 * ridge + .16 * furrow + .075 * fleck
            const crossing = Math.abs(az - h/2 + 6*Math.sin(ax / 37))
            const front = smooth(9, 57, crossing)
            let exposed = smooth(.33, .68, mass)
            let trail = .0
            if (map.rawHeight) {
                const banks = Math.min(ax, w-ax, az, h-az)
                exposed = clamp((exposed + .66*smooth(52, 2, banks)) * front)
                trail = smooth(25, 1, crossing)
            } else {
                exposed = clamp(.36 * exposed + smooth(26, 37, y))
                trail = smooth(27, 22, y)
            }
            const wet = map.water ? smooth(map.sea + 6, map.sea - 1, y) : 0
            const cinder = smooth(.11, .84, .62*fold + .48*ridge + .28*flex)
            const path = clamp(.2 + .42*trail + .32*cinder + .24*furrow + .19*fleck + .19*wet)
            const lichen = smooth(.7, .35, fold + .39*flex + .15*furrow + .07*fleck) * (1 - .45*trail)
            const cut = smooth(.08, .015, Math.abs(.48 - mass))
            const grain = hash(col, row, seed)
            proxy[p] = exposed * (2*mass + .12*cut + .13*furrow + .03*fleck) + .065*furrow + .036*fleck
            const shade = .92 + .18*flex + .19*furrow + .13*fleck + .135*grain + .092*cut
            for (let b = 0; b < 3; b++) {
                const pasture = blend(moss[b], clay[b], path)
                const upland = blend(pasture, rock[b], exposed)
                const loam = blend(upland, moss[b], lichen*.55)
                albedo[4*p+2-b] = byte(shade * blend(loam, clay[b] * 1.18, wet * .9))
            }
            albedo[4*p+3] = 255
            const m = 4 * (j*w + i)
            mask0[m] = byte(64 * lichen)
            mask0[m+1] = byte(48 * exposed)
            mask0[m+2] = byte(56 * path * (1 - exposed))
            mask0[m+3] = byte(48 * exposed * cinder)
            mask1[m] = byte(24 * lichen * (1 - path))
            mask1[m+1] = byte(28 * path * path)
            mask1[m+2] = byte(41 * exposed * ridge)
            mask1[m+3] = byte(35 * (wet + cut * (1-exposed)))
        }
    }

    const preview = Buffer.alloc(256 * 256 * 4)
    for (let i = 0; i < height.length; i++) {
        const x = i % side
        const z = Math.floor(i / side)
        const lo = x > 0 && z > 0 ? i - side - 1 : i
        const hi = x < side-1 && z < side-1 ? i + side + 1 : i
        const lit = 1 + Math.tanh((proxy[hi] - proxy[lo]) * 4) * .52
        const hill = 1 + .54 * Math.tanh((height[hi] - height[lo]) * 1.55)
        for (let c = 0; c < 3; c++) albedo[i*4+c] = byte(albedo[i*4+c] * lit)
        if (x % 4 !== 2 || z % 4 !== 2) continue
        const j = 4 * (Math.floor(z / 4) * 256 + Math.floor(x / 4))
        if (map.water && height[i] < map.sea) {
            const d = smooth(0, 11, map.sea - height[i])
            const waviness = grain(x / side, z / side, seed) * 27 + hash(x,z,seed) * 5
            preview[j] = byte(157 - d*89 + waviness)
            preview[j+1] = byte(156 - d*116 + waviness)
            preview[j+2] = byte(59 - d*54 + waviness*.8)
        } else {
            for (let c = 0; c < 3; c++) preview[j+c] = byte(albedo[i*4+c] * hill * 1.13)
        }
        preview[j+3] = 255
    }
    return {
        ground: dds(side, side, albedo, { mips: true }),
        maskA: dds(w, h, mask0), maskB: dds(w, h, mask1),
        preview: dds(256, 256, preview),
    }
}
