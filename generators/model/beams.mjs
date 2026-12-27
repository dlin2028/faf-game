import { surface } from './surface.mjs'

export const beamShip = '/units/xes0307/xes0307_lod0.scm'

const pairs = [
  {
    barrel: 4,
    supportRotation: [0.9999999403953552, -0.00011861324310302734, -3.000100079475487e-8, -3.5424663202832107e-10],
    tipRotation: [1, 0.0001186728841275908, 3.000127790642182e-8, 5.751177659107931e-11],
    sockets: [
      [8, 14, [-0.4585864245891571, 0.7822155356407166, 53.711158752441406],
        [-0.7168927788734436, 3.57401442527771, -52.343971252441406]],
      [9, 15, [-10.109498977661133, 0.4645133912563324, 2.020038604736328],
        [11.345258712768555, 3.879455804824829, -0.6527705788612366]],
    ],
  },
  {
    barrel: 6,
    supportRotation: [1, 0.00012777745723724365, 0, 0],
    tipRotation: [0.9999999403953552, -0.00012728467117995024, 2.17361351140255e-10, -1.9470705581170478e-7],
    sockets: [
      [10, 17, [8.600715637207031, 5.896498680114746, -19.340225219726562],
        [-7.3282928466796875, -0.44635647535324097, 33.265804290771484]],
      [16, 18, [0.29050034284591675, 4.033168792724609, -49.47886276245117],
        [-1.4562677145004272, 1.4246704578399658, 63.403953552246094]],
    ],
  },
]

const center = [0.0533721037209034, 2.7198381423950195, 6.9627604484558105]
const crossbar = [
  [10, 17, center, [1.2190535068511963, 2.723586320877075, 6.96213960647583]],
  [16, 18, center, [-1.2191436290740967, 2.7235751152038574, 6.962134838104248]],
]

function product([a,b,c,d], [e,x,y,z]) {
  return [a*e-b*x-c*y-d*z, a*x+b*e+c*z-d*y, a*y-b*z+c*e+d*x, a*z+b*y-c*x+d*e]
}

function turn(rotation, vector) {
  const norm = Math.hypot(...rotation)
  const [w,x,y,z] = rotation.map(v => v / norm)
  return product(product([w,x,y,z], [0,...vector]), [w,-x,-y,-z]).slice(1)
}

const steady = [
  crossbar[0],
  [16, 18, center, [-1.2191475629806519, 2.7235751152038574, 6.96213436126709]],
]

const aft = [0, 0, -1, 0]
const add = (a, b) => a.map((v, i) => v + b[i])

export function beamControls(design, entry, tracks, edition = 'sim-35') {
  if (!['sim-35', 'sim-36', 'sim-37'].includes(edition)) throw Error('Unexpected beam edition')
  const { path, bones } = design
  if (path !== beamShip || entry.vpath !== path || bones.length !== 19 || +entry.bone_count !== 19)
    throw Error('Unexpected beam model')
  const { vertices } = surface(design, 0, bones.length)
  const used = new Set(bones.map(b => b.parent))
  for (let i = 16; i < vertices.length; i += 17) used.add(vertices[i])
  const reserved = new Set([...entry.numeric.map(Number), ...entry.names.map(b => +b.index)])
  const result = bones.slice()
  const turret = bones[3], rear = bones[6]
  if (turret.name !== 'Back_Turret' || turret.parent !== 0 || turret.pitch || turret.rotation ||
      turret.restRotation || rear.name !== 'Back_Turret_Barrel' || rear.parent !== 3 ||
      bones.some(b => (b.parent === 3 && b.i !== 6) || (b.parent === 6 && b.i !== 17 && b.i !== 18)))
    throw Error('Unexpected rear assembly')
  result[3] = { ...turret, aft: true, rotation: aft.slice() }
  const shared = edition !== 'sim-35'
  const rearMounts = edition === 'sim-37' ? steady : crossbar
  const local = rear.local.slice()
  if (shared) local[2] = 1.9057565927505493
  result[6] = { ...rear, local, aft: true, rest: add(turret.rest, turn(aft, local)) }
  for (const { barrel, supportRotation: a, tipRotation: b, sockets } of pairs) {
    const pivot = bones[barrel]
    if (pivot.i !== barrel || pivot.role !== 'barrel' || pivot.pitch || pivot.restRotation || pivot.rotation)
      throw Error('Unexpected beam barrel ' + barrel)
    const mounts = shared && barrel === 6 ? rearMounts : sockets
    for (const [support, tip, u, v] of mounts) {
      const lug = bones[support], muzzle = bones[tip]
      if (lug.i !== support || lug.parent !== 0 || lug.name !== 'Lug' + support || lug.external ||
          lug.role !== 'panel' || !design.panels.includes(support) || reserved.has(support) ||
          design.hooks.some(h => h.i === support) || used.has(support) || used.has(tip) ||
          tracks.some(t => t.name === lug.name || t.name === muzzle.name))
        throw Error('Occupied beam control ' + support)
      if (muzzle.i !== tip || muzzle.parent !== barrel || muzzle.role !== 'tip' ||
          !entry.names.some(r => +r.index === tip && r.name === muzzle.name))
        throw Error('Unexpected beam terminal ' + tip)
      const parent = result[barrel]
      const rest = add(parent.rest, parent.aft ? turn(aft, u) : u)
      const orientation = parent.aft ? product(aft, a) : a.slice()
      result[support] = { ...lug, parent: barrel, local: u.slice(), rotation: a.slice(),
        rest, restRotation: orientation }
      result[tip] = { ...muzzle, parent: support, local: v.slice(), rotation: b.slice(),
        rest: add(rest, turn(orientation, v)), restRotation: product(orientation, b) }
    }
  }
  return { ...design, bones: result }
}
