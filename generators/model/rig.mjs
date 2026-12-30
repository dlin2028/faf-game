import { prepareBay } from './transport-bay.mjs'
import { cargoClamps, cargoPoints } from './cargo.mjs'
import { shuttlePoints } from './shuttle.mjs'
import { lightCarrierHooks } from './light-carrier.mjs'

const legs = {
  ual0001: [[3,9,21,13],[2,8,20,12]],
  uel0001: [[2,8,23,13],[3,9,24,14]],
  url0001: [[1,4,20,13],[3,12,23,16]],
  xsl0001: [[2,5,22],[4,9,24]],
  ual0301: [[1,4,9],[2,5,10]],
  uel0301: [[1,4,11],[2,5,12]],
  url0301: [[1,4,22],[2,5,20]],
  xsl0301: [[3,8,10],[4,9,11]],
  ual0401: [[1,4,19],[3,10,24]],
  xsl0401: [[4,10,28],[3,9,27]],
  xsl0202: [[3,10,15],[4,11,16]],
  uel0106: [[3,5,12],[2,4,11]],
  uel0303: [[1,4,12],[2,5,11]],
  ual0106: [[1,4,7],[3,5,9]],
  ual0303: [[2,4,7],[3,5,8]],
  url0106: [[1,8],[2,7]],
  url0107: [[1,3,6],[2,4,7]],
  url0303: [[2,4,7],[3,5,8]],
  xsl0101: [[1,3,6],[2,5,9]],
  xsl0304: [[1,3,6],[2,5,7]],
  xal0305: [[1,4,8],[3,5,9]],
  xel0305: [[2,5,8],[3,6,9]],
  xrl0305: [[1,4,8],[3,5,9]],
  drl0204: [[1,5,9],[2,6,10],[3,8,11],[4,12,14]],
  xrl0302: [[1,5],[2,6],[3,7],[4,8]],
  url0101: [[1,5,9],[2,6,10],[3,7,11],[4,8,12]],
  xrl0404: [[7,8,9],[1,2,3],[10,11,12],[4,5,6]],
  url0402: [[15,22,40],[16,23,41],[14,21,39],[17,24,42],[13,20,38],[18,25,43]]
}

const arms = {
  ual0001: [[15,23,6],[14,22,5]],
  uel0001: [[15,25],[16,26]],
  url0001: [[14,21,6],[15,22,10]],
  xsl0001: [[12,21,8],[11,20,7]],
  ual0301: [[14,19],[13,18]],
  uel0301: [[15,24],[16,23]],
  url0301: [[23,39],[28]],
  xsl0301: [[5,13],[6,14]],
  ual0401: [[12,20,6],[13,22,9]],
  xsl0401: [[15,25,11],[17,26,12]],
  uel0106: [[10,18],[9,17]],
  uel0303: [[18,25],[19,26]],
  xsl0202: [[5,13],[6,14]],
  url0303: [[15,23],[14,22]]
}

const sideOf = s => /left|(?:^|_)l(?:_|[0-9]|$)|arml/i.test(s) ? -1 :
  /right|(?:^|_)r(?:_|[0-9]|$)|armr/i.test(s) ? 1 : 0
const along = s => /front/i.test(s) ? 1 : /back|rear/i.test(s) ? -1 : 0
const serial = s => +(s.match(/\d+/)?.[0] ?? 1)

function kindOf(path, id, motion, builder) {
  if (path.startsWith('/effects/')) return 'effect'
  if (path.includes('/projectiles/')) return 'projectile'
  if (!path.startsWith('/units/')) return 'prop'
  if (arms[id]) return 'mech'
  if (legs[id]) return 'walker'
  if (id[2] === 'a' || motion===2) return 'air'
  if (id[2] === 's' || motion===5) return 'ship'
  if (id[2] === 'l' && motion!==0) return builder ? 'builder' : 'armor'
  if (id[2] === 'c') return 'civic'
  if (/^...0[123]0[1234]$/.test(id)) return 'factory'
  if (/^...1[123]0[1-6]$/.test(id)) return /1103|1202|1302/.test(id) ? 'extractor' : 'reactor'
  if (/^...3/.test(id)) return 'radar'
  if (/^...5/.test(id)) return 'wall'
  if (/^...2|4201/.test(id)) return 'defense'
  return 'field'
}

function supports(r, articulated, layout) {
  const { id, bones, set } = r
  const chains = layout?.legs ?? legs[id] ?? []
  if (layout?.support) r.support = layout.support
  for (let i = 0; i < chains.length; ++i) {
    const [hip, knee, contact, shoe = contact] = chains[i]
    const foot = r.support?.feet[i]
    const sign = foot ? Math.sign(foot[0]) : i % 2 ? 1 : -1
    const row = Math.floor(i / 2)
    const wide = chains.length > 2
    const z = wide ? .55 * (.5 - row / (chains.length / 2 - 1)) : -.035
    const phase = (row + i) % 2
    const lower = [sign * (wide ? .405 : .187), .003, z]
    const upper = [sign * .16, wide ? .52 : .445, z]
    const joint = [sign * (wide ? .35 : .19), wide ? .39 : .227, z + (wide ? .057 : .128)]
    set(hip, 'hip', upper)
    set(knee, 'knee', joint, hip)
    if (foot) {
      const point = foot.slice(0,3).map((v,k) => v / r.support.scale / r.dims[k])
      const rise = Math.max(0,foot[1]-foot[3]) / r.support.scale / r.dims[1]
      const sole = [point[0],lower[1]+rise,point[2]]
      const ankle = contact === shoe ? point : [sole[0],sole[1]+.075,sole[2]]
      set(shoe,'shoe',ankle,knee)
      if (contact !== shoe) set(contact,'contact',point,shoe)
      r.legs.push({hip,knee,shoe,contact,phase,lower:sole,rise})
    } else {
      if (shoe) set(shoe, 'shoe', lower, knee)
      if (contact !== shoe) set(contact, 'contact', lower, shoe)
      r.legs.push({ hip, knee, shoe, phase, lower })
    }
  }
  const pivot = bones.findIndex(b => b.name === 'Torso')
  r.torso = pivot > 0 ? pivot : 0
  if (pivot > 0) set(pivot, 'torso', [0,.53,0])
  for (const [i, [elbow, tip, shoulder]] of (layout?.arms ?? arms[id] ?? []).entries()) {
    const side = i === 0 ? -1 : 1
    const builder = r.build.has(elbow)
    const end = id === 'ual0001' && builder ? [.3275,.598,.4185] :
      [side * .383,.598, builder ? .40 : .475]
    if (shoulder) set(shoulder, 'shoulder', [end[0],.766,-.02], r.torso)
    set(elbow, 'elbow', [end[0],end[1],.04], shoulder ?? r.torso)
    const sleeve = id === 'uel0303' && side < 0 ? 20 : undefined
    if (sleeve) set(sleeve, 'barrel', [end[0],end[1],.04+.6*(end[2]-.04)], elbow)
    if (tip) set(tip, 'tip', end, sleeve ?? elbow)
    r.arms.push({ side, elbow, shoulder, builder, end, sleeve })
  }
  if (id === 'xsl0001') {
    set(15, 'upgrade', [.354,.76,-.147], 7)
    set(16, 'upgrade', [-.354,.76,-.147], 8)
  }
  if (id === 'ual0001') {
    set(4, 'head', [0,.881,.057], r.torso)
    set(16, 'upgrade', [.2985,.76,-.147], 5)
    set(17, 'barrel', [-.383,.598,.274], 15)
    set(18, 'upgrade', [-.354,.76,-.147], 6)
  }
  if (id === 'url0301') {
    set(29, 'barrel', [-.114,.821,.142], r.torso)
    set(41, 'tip', [-.114,.821,.357], 29)
    r.tips.push(bones[41])
  }
  if (id === 'urs0201') {
    const legs = articulated
      ? [[4,16,35],[10,21,42],[3,15,34],[8,20,41],[2,14,33],[6,18,40]]
      : [[2,14,35],[3,15,42],[4,16,34],[6,18,41],[7,19,33],[8,20,40]]
    for (const [j,[hip,knee,foot]] of legs.entries()) {
      const side = j%2 ? 1 : -1
      const z = .231*(1-Math.floor(j/2))
      set(hip,'strut',[side*.319,.081,z])
      set(knee,'hinge',[side*.426,-.063,z],hip)
      set(foot,'contact',[side*.462,-.217,z],knee)
      r.struts.push({hip,knee,foot,side})
    }
  }
}

function nearest(token, choices, index) {
  const cost = b => (sideOf(token) !== sideOf(b.name) ? 12 : 0) +
    (along(token) !== along(b.name) ? 12 : 0) +
    (/down/i.test(token) !== /down/i.test(b.name) ? 8 : 0) +
    (/aa/i.test(token) !== /aa/i.test(b.name) ? 6 : 0) +
    (serial(token) === serial(b.name) ? 0 : 2) + .001 * (index - b.i)
  return choices.filter(b => b.i < index).sort((a,b) => cost(a) - cost(b))[0]
}

const panelEffects = {
  uaa0203: { 8: [0, .188, .152, 4], 9: [0, .188, .152, 4], 10: [0, .188, .152, 4] },
  uaa0303: { 4: [-.48, 0, -.28], 5: [.48, 0, -.28] },
  uaa0304: { 1: [0, -.09, .46], 3: [.48, 0, -.28], 4: [-.48, 0, -.28] },
  uas0202: { 13: [.066, .338, .469, 5], 14: [-.066, .338, .469, 5] },
  uas0304: { 7: [0, .25, .46] },
  uea0104: { 67: [0, .188, -.048, 31], 72: [0, .188, .482, 39] },
  uea0302: { 1: [.48, 0, -.28], 2: [-.48, 0, -.28] },
  uea0304: { 7: [0, -.09, .46], 9: [.48, 0, -.28] },
  uea0305: { 4: [0, -.17, -.065], 19: [0, .188, .152, 8], 20: [0, .188, .152, 8] },
  ues0202: { 24: [0, .31, -.04, 5] },
  ues0302: {
    45: [.297, .338, .333, 20],
    47: [-.297, .338, .333, 21],
    49: [-.297, .338, -.007, 25],
    51: [.297, .338, -.007, 26]
  },
  ura0104: { 29: [-.31, -.16, .28] },
  ura0203: { 1: [0, .005, -.41], 4: [.31, .005, -.41] },
  ura0204: { 5: [-.48, 0, -.28], 7: [.48, 0, -.28] },
  ura0302: { 3: [.48, 0, -.28], 4: [-.48, 0, -.28] },
  ura0304: { 5: [0, -.09, .46], 10: [.297, .188, .152, 3], 11: [.297, .188, .152, 3] },
  url0208: { 6: [-.31, .002, .32], 7: [.31, .002, .32] },
  url0309: { 3: [.23, .59, .38], 4: [-.23, .59, .38], 5: [0, .59, .38], 7: [-.31, .002, .32], 8: [.31, .002, .32] },
  urs0201: { 37: [0, .338, -.062, 5], 39: [0, .338, -.062, 5] },
  xaa0305: { 10: [0, .188, .152, 4] },
  xaa0306: { 2: [-.48, 0, -.28], 3: [.48, 0, -.28] },
  xea0002: { 6: [0, .16, .15] },
  xra0305: { 7: [0, .005, -.41], 8: [0, .005, -.41], 9: [0, .188, .152, 4], 10: [0, .188, .152, 4] },
  xsa0104: {
    36: [0, .005, -.41],
    38: [-.297, .188, .152, 5],
    40: [.297, .188, .152, 6]
  },
  xsa0202: { 1: [0, -.09, .46] },
  xsa0203: {
    8: [-.297, .188, .152, 5],
    10: [.297, .188, .152, 6]
  },
  xsa0204: { 2: [.48, 0, -.28] },
  xsa0302: { 2: [-.31, .005, -.41], 3: [.31, .005, -.41] },
  xsa0303: { 2: [.48, 0, -.28], 3: [-.48, 0, -.28] },
  xsa0304: { 1: [-.31, .005, -.41], 5: [.31, .005, -.41] },
  xsb2101: { 4: [0, .768, .482, 3] },
  xsl0303: { 10: [0, .49, -.41], 11: [0, .16, .44] },
  xsl0309: { 6: [0, .748, .457, 4] },
}

const effects = {
  ura0104: { 4: [0, -.175, .149], 5: [.234, -.175, .149], 6: [-.234, -.175, -.149] },
  dra0202: { 2: [0, 0, -.41], 4: [0, 0, -.41] },
  drl0204: { 20: [0, .808, .457, 13], 21: [0, .808, .457, 13] },
  xsa0203: { 1: [.181, .024, -.456] },
  url0202: { 6: [0, .678, .457, 2] },
  xss0202: {
    7: [0, .203, -.34],
    10: [-.297, .338, .333, 4],
    12: [.297, .338, .333, 5],
  },
  uel0205: { 9: [0, .678, .457, 3] },
  ues0202: { 26: [0, .31, -.04, 5] },
  ueb2304: { 4: [0, .768, .48, 3], 5: [0, .768, .48, 3], 6: [0, .768, .48, 3], 7: [0, .768, .48, 3], 8: [0, .768, .48, 3], 9: [0, .768, .48, 3] },
  xsb2104: { 4: [0, .768, .482, 3], 5: [0, .768, .482, 3] },
}

function effectAt(id, index) {
  return panelEffects[id]?.[index] ?? effects[id]?.[index]
}

const recoilLinks = {
  uas0302: [[7,4,14], [8,5,15], [9,6,16]],
  xsl0303: [[7,2,15]]
}

function weapons(r) {
  const { kind, bones, set, yaw, pitch, tip } = r
  const naval = kind === 'ship'
  const air = kind === 'air'
  const turretY = { ship: .31, air: .16, mech: .82, defense: .74, walker: .78, builder: .72, armor: .65 }
  const sleeves = recoilLinks[r.id] ?? []
  for (const [slot] of sleeves) bones[slot].role = 'sleeve'
  const mounts = []
  const barrels = bones.filter(b => b.role === 'barrel')
  for (const b of bones.slice(1)) {
    if (b.role) continue
    const { name, i } = b
    const side = sideOf(name)
    const front = along(name)
    const num = serial(name) - 1
    const muzzle = /muzzle|wepfocus|projectile|_aiming|_aim_bone|missile/i.test(name)
    const movesMount = yaw.has(i) && (!muzzle || /aim/i.test(name))
    const mountedBarrel = /barrel/i.test(name) && mounts.length && !naval
    const emitter = effectAt(r.id, i)
    if (emitter) {
      const [x, y, z, parent] = emitter
      set(i, 'emitter', [x,y,z], parent)
    } else if (r.id==='ueb2204' && r.sliders.has(i) && name.startsWith('Turret_Recoil_')) {
      const pivot = bones[3]
      const [x,y,z] = pivot.p
      set(i, 'barrel', [x+side*.084,y,z+.068], pivot.i)
      barrels.push(b)
    } else if (movesMount && !mountedBarrel) {
      const x = side * (air || naval ? .297 : .22)
      const y = name === 'Head' ? .89 : air && /down/i.test(name) ? -.17 : (turretY[kind] ?? .68)
      const z = naval ? front ? front * (.316 - .141 * num) : side ? .18 - .17*num : -.08 :
        front ? front * .265 : kind === 'mech' ? .123 : kind === 'defense' ? -.04 : -.065
      set(i, 'turret', [x,y,z], r.torso)
      mounts.push(b)
    } else if (!muzzle && (pitch.has(i) || /barrel/i.test(name))) {
      const parent = nearest(name, mounts, i)
      const [x,y,z] = parent?.p ?? [side * .24, turretY[kind] ?? .65, -.05]
      set(i, 'barrel', [x,y + .028,z + (naval ? .018 : .082)], parent?.i ?? r.torso)
      barrels.push(b)
    } else if (muzzle || tip.has(i)) {
      const barrel = nearest(name, barrels, i)
      const mount = nearest(name, mounts, i)
      const recoil = r.id==='ueb2204' && barrel?.parent===3
      const parent = barrel && (!mount || barrel.parent === mount.i || recoil) ? barrel : mount
      const [x,y,z] = parent?.p ?? [side * .26, air ? -.09 : naval ? .25 : .7, -.01]
      const length = air || naval ? .135 : kind === 'mech' ? .22 : .44
      const distance = parent ? (parent.role === 'turret' && !naval ? .08 : 0) + length : .47
      const twin = bones.filter(t => /muzzle/i.test(t.name) && !effectAt(r.id, t.i)).length === 2 && mounts.length <= 1
      const lateral = twin && !air && !recoil ? (side || (num % 2 ? 1 : -1)) * .066 : 0
      set(i, 'tip', [x+lateral,y,Math.min(.53,z+distance)], parent?.i)
      r.tips.push(b)
    }
  }
  for (const [slot,pivot,tip] of sleeves) {
    const [x,y,z] = bones[pivot].p
    const end = bones[tip].p[2]
    set(slot, 'sleeve', [x,y,z+.58*(end-z)], pivot)
    bones[pivot].sleeve = slot
  }
  if (r.id === 'uel0205') {
    set(3, 'sleeve', [0,.678,.2722], 2)
    set(4, 'sleeve', [0,.678,.2722], 2)
    bones[2].sleeve = 3
    bones[8].parent = 3
  }
  r.mounts = mounts
  r.barrels = barrels
}

function compareHooks(a, b) {
  return (a.hookOrder ?? a.i) - (b.hookOrder ?? b.i)
}

function carriage(r, articulated) {
  const { bones, id } = r
  if (!/a010[47]$|xea0306/.test(id)) return
  if (articulated && prepareBay(bones)) {
    r.clamps = cargoClamps(id.endsWith('0107'))
    return
  }
  if (articulated && id === 'uea0107') {
    shuttlePoints((slot, _parent, name) => {
      const b = bones[slot]
      if (b.role || (b.name !== name && b.name !== 'Lug'+slot))
        throw Error('Occupied shuttle hook '+slot)
      b.name = name
    })
    return
  }
  if (articulated && (id === 'xea0306' || id === 'ura0104')) {
    const points = id === 'xea0306' ? cargoPoints : lightCarrierHooks
    points((slot, _parent, name) => {
      const b = bones[slot]
      if (b?.external || b?.role || b?.name !== 'Lug'+slot)
        throw Error('Occupied cargo position '+slot)
      b.name = name
    })
    r.clamps = cargoClamps()
    return
  }
  const small = id.endsWith('0107')
  const free = bones.slice(1).filter(b => !b.external && !b.role)
  if (id === 'ura0104') {
    for (const [slot, order] of [[25,4], [22,5], [23,6]]) {
      if (!free.includes(bones[slot]) || bones[order]?.role !== 'emitter') throw Error('Invalid transport hook '+slot)
      bones[slot].hookOrder = order
    }
    free.sort(compareHooks)
  }
  for (const [type, n] of [['Attachpoint_Lrg', small ? 0 : 2], ['Attachpoint_Med', small ? 2 : 4],
    ['Attachpoint', small ? 6 : 12]]) {
    const known = bones.filter(b => type === 'Attachpoint' ? /Attachpoint(?!_Med|_Lrg)/.test(b.name) : b.name.includes(type))
    for (let i = known.length; i < n && free.length; ++i) free.shift().name = type + '_Clamp' + i
  }
}

function anchors(r) {
  const { kind, bones, set, seed } = r
  const air = kind === 'air'
  const hookSize = b => /_Lrg/.test(b.name) ? 1 : /_Med/.test(b.name) ? 2 : 3
  const hooks = Map.groupBy(bones.filter(b => b.name.includes('Attachpoint')).sort(compareHooks), hookSize)
  const panels = r.panels = []
  const rotors = bones.filter(b => !b.role && (r.rotators.has(b.i) || /Spin|dish|array|turbine|orb|sphere|blade|shaft/i.test(b.name)))
  for (const b of bones.slice(1)) {
    if (b.hookOrder || panelEffects[r.id]?.[b.i] || (b.role === 'sleeve' && recoilLinks[r.id])) panels.push(0)
    if (b.role) continue
    const { name, i } = b
    const side = sideOf(name)
    const fore = along(name)
    const angle = i * 2.39996323 + seed % 11
    const x = Math.sin(angle), z = Math.cos(angle)
    const rear = [side * .31, air ? .005 : .36, fore > 0 ? .113 : -.41]
    if (/Attachpoint/.test(name)) {
      const group = hookSize(b)
      const sameSize = hooks.get(group)
      const n = sameSize.indexOf(b)
      const rows = Math.ceil(sameSize.length / group)
      set(i, 'hook', air ? [((n%group) - (group-1)/2)*.24,-.31, ((Math.floor(n/group)+.5)/rows-.5)*.72] : [0,.04,0])
    } else if (/AttachSpecial/.test(name)) {
      set(i, 'hook', [serial(name)%2 ? -.29 : .29, .72, -.26])
    } else if (/AttachPoint/.test(name)) {
      set(i, 'hook', [0,.87,0])
    } else if (/wake/i.test(name)) {
      set(i, 'wake', [side*.31,.002,fore>0 ? .32 : -.465])
    } else if (/Exhaust|contrail|smoke/i.test(name)) {
      const engine = nearest(name, bones.filter(t => t.role === 'engine'), i)
      const tail = /contrail/i.test(name) ? [side*.48,0,-.28] :
        r.kind === 'reactor' || r.kind === 'civic' ? [.24*x,.96,.24*z] : rear
      set(i, 'exhaust', tail, engine?.i)
    } else if (/Engine|^Jet_/i.test(name)) {
      set(i, 'engine', [side*.31,0,fore*.238])
    } else if (/Upgrade|Power_Pack|Jetpack/.test(name)) {
      const prior = name==='Back_Upgrade_B02' ? bones.find(b=>b.name==='Back_Upgrade_B01') : null
      set(i, 'upgrade', [side*.354,.76,side ? -.147 : -.284], prior?.i ?? r.torso)
    } else if (/light|beam|_fx/i.test(name)) {
      set(i, 'light', [.31*x,.795,.31*z])
    } else if (/Floatation/.test(name)) {
      set(i, 'pontoon', [0,0,0])
    } else if (rotors.includes(b)) {
      const rank = rotors.indexOf(b)
      const station = rank===0 ? [0,.744,0] : [0,.684-rank*.124,0]
      if (kind==='ship') set(i,'rotor',rank===0 ? [0,.625,-.145] : [0,.362,-.17+rank*.163])
      else if (air) set(i,'rotor',[rank ? .214 : -.214,.133,-.184])
      else if (kind==='armor' || kind==='builder') set(i,'rotor',[0,.817,-.084])
      else set(i,'rotor',station)
    } else if (/Char0[1234]/.test(name)) {
      set(i,'door',[(i%2 ? 1 : -1)*.234,-.175,i>2 ? .149 : -.149])
    } else if (name==='Nuke') {
      set(i,'silo',[0,.704,0])
    } else if (kind === 'prop' && r.id.includes('group')) {
      const radius = .84 * Math.sqrt(i)
      set(i, 'plant', [x*radius,0,z*radius])
    } else {
      const sign = panels.length % 2 ? 1 : -1
      panels.push(i)
      const center = kind==='builder' ? [sign*.23,.403,-.18] :
        air ? [sign*.088,.02,-.065] :
        kind==='extractor' || kind==='reactor' ? [0,.739,0] : [.22*x,.51+.097*(i%4),.22*z]
      set(i,'panel',center)
    }
  }
}

function beamBearing({ bones }) {
  const collar = bones[5], lens = bones[7]
  if (bones[2].name !== 'Torso' || collar.name !== 'Head' || lens.name !== 'Center_Turret' ||
      bones.some(b => b.parent === 5 || b.parent === 7)) throw Error('Invalid beam mount')
  const base = Math.fround(1.32288 / .16)
  const seat = Math.fround(-.0000036 / .16)
  bones[0].local[1] = bones[0].rest[1] = base
  for (const b of bones.slice(1)) {
    b.rest[1] += seat
    if (b.parent === 0) {
      b.local[1] = Math.fround(b.rest[1] - base)
      b.rest[1] = base + b.local[1]
    }
  }
  const root = bones[0], torso = bones[2], trim = 2 ** -25
  const local = (...coords) => coords.map(n => Math.fround(n / .16))
  root.rotation = [1,-5*trim,0,0]
  root.pitch = 2 * Math.atan(root.rotation[1])
  torso.gaitLocal = torso.local
  torso.local = local(-.0000004,-.15688346,-.05862635)
  torso.rotation = [1,8*trim,0,0]
  collar.role = 'collar'
  collar.parent = torso.i
  collar.local = local(-.00329401,.48700339,.08614575)
  lens.collar = collar.i
  lens.parent = collar.i
  lens.local = local(0,.091053434,0)
  for (const b of bones.slice(1)) {
    const parent = bones[b.parent]
    const c = Math.cos(parent.pitch), s = Math.sin(parent.pitch)
    if (parent === torso && b !== collar) {
      const [x,y,z] = b.rest.map((v,k) => v - parent.rest[k])
      b.local = [x,c*y+s*z,c*z-s*y].map(Math.fround)
    }
    const [x,y,z] = b.local
    b.rest = [parent.rest[0]+x,parent.rest[1]+c*y-s*z,parent.rest[2]+s*y+c*z]
    b.pitch = parent.pitch + 2 * Math.atan(b.rotation?.[1] ?? 0)
  }
}

// The off-axis cannon is braced from the torso. Keep individual translations
// in model units so native pose evaluation can round each joint separately.
function gunBracket({ bones, dims, arms, set }) {
  if (bones[6].name!=='Right_Arm_B01' || bones[5].name!=='Left_Arm_B01' || bones[4].name!=='Head' ||
      bones[1].name!=='Torso' || bones[16].name!=='Right_Arm_Barrel' ||
      bones[26].name!=='Right_Arm_Muzzle') throw Error('Invalid gun bracket')
  function link(index, parent, role, offset) {
    const d = offset.map(x=>Math.fround(x/.105))
    set(index, role, d.map((v,k)=>bones[parent].p[k]+v/dims[k]), parent)
    bones[index].offset = d
  }
  const seat = [.0000102,0,.00000618].map(x=>Math.fround(x/.105))
  bones[0].offset = seat
  bones[0].p = seat.map((x,i)=>x/dims[i])
  link(1, 0, 'torso', [.00154114,1.3102512,.00865429])
  link(2, 0, 'hip', [-.22849703,1.170588,.07413597])
  link(3, 0, 'hip', [.23095131,1.170593,.07413597])
  link(4, 1, 'head', [0,.5857773,.12657471])
  link(5, 1, 'shoulder', [.386,.355,.05231])
  link(6, 1, 'shoulder', [-.486080796,.35500063,.042160578])
  link(16, 6, 'elbow', [-.177845731,-.3870182,-.04858331])
  link(26, 16, 'tip', [.00119392,-.0004118,.91231346])
  const [tool,gun] = arms
  gun.end = bones[26].p
  gun.side = -1
  gun.shoulder = 6
  tool.shoulder = 5
  bones[15].parent = 5
  tool.side = 1
  tool.end[0] = bones[15].p[0] = .323
  bones[17].p[0] = .323
  bones[18].p[0] = -.391
}

// Give the yaw bearing a fixed forward cant. Its orientation is applied
// before native aiming. Carry that rotation through the inverse bind poses.
function cantBearing({ bones }) {
  const half = Math.fround(2e-7)
  const torso = bones[1]
  torso.rest = torso.local.map((v,k)=>v+bones[0].local[k])
  torso.rotation = [1,half,0,0]
  torso.pitch = 2 * Math.atan(half)
  const c = Math.cos(torso.pitch), s = Math.sin(torso.pitch)
  for (const b of bones) {
    const parent = bones[b.parent]
    if (!parent?.pitch) continue
    const [x,y,z] = b.local
    b.pitch = parent.pitch
    b.rest = [parent.rest[0]+x,parent.rest[1]+c*y-s*z,parent.rest[2]+s*y+c*z]
  }
}

function keelEmitter({ bones, tips, set }) {
  const emitter = bones[13]
  const end = tips.indexOf(emitter)
  if (emitter.name !== 'Center_Muzzle' || end < 0 || bones.some(b => b.parent === emitter.i))
    throw Error('Invalid keel emitter')
  const { i, p, parent } = emitter
  tips[end] = { i, p, parent }
  set(i, 'tip', [0,-.27,0])
  const q = Math.fround(Math.SQRT1_2)
  emitter.rotation = [q,q,0,0]
  emitter.pitch = Math.PI / 2
}

function forwardCradle({ bones }) {
  const support = bones[4], cradle = bones[14]
  if (support.external || cradle.name!=='Attachpoint02' || bones.some(b=>b.parent===4 || b.parent===14))
    throw Error('Invalid forward berth')
  const d = 2**-24
  support.role = 'support'
  support.local = support.rest = [0,0,0]
  support.rotation = [1-d,Math.fround(Math.SQRT2*d),0,0]
  support.pitch = 2*Math.atan2(support.rotation[1],support.rotation[0])
  cradle.parent = support.i
  cradle.local = [0,0.20521321,9.228095].map(x=>Math.fround(x/.04))
  cradle.rotation = [0.999048233,0.0436193757,-1.80818042e-16,-2.436913e-16].map(Math.fround)
  cradle.pitch = support.pitch + 2*Math.atan2(cradle.rotation[1],cradle.rotation[0])
  const [x,y,z] = cradle.local
  const c = Math.cos(support.pitch), s = Math.sin(support.pitch)
  cradle.rest = [x,c*y-s*z,s*y+c*z]
}

export function civicMount({ id, bones }) {
  const root = bones[0]
  if (bones.length !== 1 || root.name !== id.toUpperCase()) throw Error('Invalid civilian mount '+id)
  const d = 2 ** -24
  const [w,x] = (id === 'uac1901' ? [Math.SQRT1_2, -Math.SQRT1_2] : [1-d, Math.SQRT2*d]).map(Math.fround)
  root.rotation = [w,x,0,0]
  root.pitch = 2 * Math.atan2(x,w)
  if (id === 'urc1401') root.local[2] = root.rest[2] = Math.fround(3.172)
}

export function rig(path, id, count, scale, obs, builder, articulated = false, layout) {
  const motion = scale?.motion
  const kind = kindOf(path, id, motion, builder)
  let seed = 17
  for (const c of path) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0
  const dims = scale?.dims ?? (kind === 'civic' ? [6,5,6] :
    kind === 'air' ? [7,3,9] : kind === 'wall' ? [7,4,7] : [1,1,1])
  const bones = Array.from({ length: count }, (_,i) => ({
    i, name: obs?.names.get(i) ?? (i ? 'Lug' + i : id.toUpperCase()),
    external: obs?.names.has(i) ?? false
  }))
  const set = (i, role, p, parent = 0) => {
    const b = bones[i]
    if (!b) throw Error('Missing joint ' + id + ' ' + i)
    b.role = role
    b.parent = parent < i ? parent : 0
    b.p = p
  }
  const queries = obs?.queries ?? []
  const slots = (api, arg) => queries.filter(q => q.api.includes(api) && +q.arg === arg &&
    q.status === 'hit' && q.kind === 'string').map(q => +q.index)
  const controls = n => new Set([...slots('AimController', n), ...slots('BuilderArm', n-1)])
  const result = { path, id, dims, seed, kind, motion, set, bones, arms: [], legs: [], struts: [], tips: [], yaw: controls(3),
    rotators:new Set(slots('CreateRotator',2)), sliders:new Set(slots('CreateSlider',2)),
    pitch: controls(4), tip: controls(5), build: new Set(slots('BuilderArm', 3)) }
  set(0, 'base', [0,0,0], -1)
  supports(result, articulated, layout)
  weapons(result)
  carriage(result, articulated)
  anchors(result)
  result.hooks = bones.filter(b => b.role === 'hook').sort(compareHooks)
  if (id === 'uel0001') gunBracket(result)
  if (id === 'uaa0310') keelEmitter(result)
  for (const b of bones) {
    if (obs?.missing.has(b.name)) throw Error('Selector must be absent ' + b.name)
    b.rest = b.p.map((v,k) => Math.fround(v*dims[k]))
    b.local = b.offset ?? b.rest.map((v,k) => Math.fround(v - (bones[b.parent]?.rest[k] ?? 0)))
  }
  for (const [slot,pivot,tip] of recoilLinks[id] ?? []) {
    const end = bones[tip]
    if (end.parent !== pivot) throw Error('Unexpected muzzle parent on ' + id)
    end.local = end.local.map((v,k) => Math.fround(v - bones[slot].local[k]))
    end.parent = slot
  }
  if (kind === 'civic' && ['uec1401','urc1401','uac1401','uac1901'].includes(id)) civicMount(result)
  if (path === '/meshes/game/ferry_lod0.scm') {
    const [root] = bones
    if (id !== 'ferry' || kind !== 'prop' || count !== 1 || root.parent !== -1 ||
        root.local.some(v => v !== 0)) throw Error('Unexpected ferry marker')
    root.name = 'Ferry'
    root.rotation = [1 - 2**-24, 2**-24, 0, 0]
    root.pitch = 2 * Math.atan2(root.rotation[1],root.rotation[0])
  }
  if (id === 'url0001') beamBearing(result)
  if (id === 'uel0001') cantBearing(result)
  if (id === 'uaa0310') forwardCradle(result)
  return result
}
