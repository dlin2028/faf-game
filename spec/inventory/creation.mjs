import { hasWaterlineControls } from './edition.mjs'
import { requireFact } from './tables.mjs'

const slotsInObservationOrder = [
  ['ura0104', 26, 'Front_Right_Leg03_B02', 0, -1],
  ['urs0201', 32, 'CannonBarrel_L', 1, 0],
  ['urs0201', 38, 'AA_Barrel_L02', 5, 0],
  ['xea0306', 111, 'AA_Turret03_Muzzle01', 22, 17],
  ['xea0306', 112, 'AA_Turret04_Muzzle01', 23, 18],
  ['xea0306', 104, 'AA_Turret01_Muzzle01', 21, 13],
  ['xea0306', 94, 'AA_Turret02_Muzzle01', 20, 12],
].map(([unit, index, name, authoredParent, authoredAncestor]) => Object.freeze({
  unit, index, name, parent: authoredParent, ancestor: authoredAncestor,
  path: `/units/${unit}/${unit}_lod0.scm`,
}))

export function creationSlots(entry) {
  if (!entry.queries?.some(q => q.source === 'fixtures/T104/a29-model-queries.tsv')) return []
  return slotsInObservationOrder.filter(r => r.path === entry.vpath).sort((a, b) => a.index - b.index)
}

export function modelMarkers(entry, edition) {
  const markers = creationSlots(entry)
  if (!['sim-39', 'sim-40', 'sim-41', 'sim-42', 'sim-43', 'sim-44', 'sim-45', 'sim-46', 'sim-47', 'sim-48', 'sim-49', 'sim-50', 'sim-51', 'sim-52', 'sim-53', 'sim-54', 'sim-55', 'sim-56', 'sim-57', 'sim-58', 'sim-59', 'sim-60', 'sim-61', 'sim-62', 'sim-63', 'sim-64', 'sim-65', 'sim-66', 'sim-67', 'sim-68', 'sim-69', 'sim-70', 'sim-71', 'sim-72', 'sim-73', 'sim-74', 'sim-75', 'sim-76', 'sim-77', 'sim-78', 'sim-79', 'sim-80', 'sim-81', 'sim-82', 'sim-83', 'sim-84', 'sim-85', 'sim-86', 'sim-87', 'sim-88', 'sim-89', 'sim-90', 'sim-91', 'sim-92', 'sim-93', 'sim-94', 'sim-95', 'sim-96', 'sim-97', 'sim-98', 'sim-99', 'sim-100', 'sim-101', 'sim-102', 'sim-103', 'sim-104', 'sim-105', 'sim-106', 'sim-107', 'sim-108', 'sim-109', 'sim-110', 'sim-111', 'sim-112', 'sim-113', 'sim-114', 'sim-115', 'sim-116', 'sim-117', 'sim-118', 'sim-119', 'sim-120', 'sim-121', 'sim-122', 'sim-123', 'sim-124', 'sim-125', 'sim-126', 'sim-127', 'sim-128', 'sim-129', 'sim-130', 'sim-131', 'sim-132'].includes(edition)) return markers
  return markers.map(slot => {
    if (slot.unit === 'ura0104') {
      const link = hasWaterlineControls(edition) ? {child:33} : {}
      return { ...slot, parent: 18, ancestor: 6, ...link }
    }
    if (slot.unit === 'urs0201')
      return { ...slot, parent: slot.index === 32 ? 13 : 17, ancestor: slot.parent }
    return slot
  })
}

export function qualifyT104(table, actors, catalog, evidence, queries) {
  const results = table('fixtures/T104/results.tsv',
    'order test seq unit selector reference reference_index sim32 sim32_index', 7)
  for (const [i, { unit, path, index, name }] of slotsInObservationOrder.entries()) {
    const q = queries[i], result = results[i]
    const actor = actors.get(unit), model = catalog.get(path)
    const read = evidence.get(path)?.events.get('T06')
    const test = i < 3 ? 'final3' : 'final1'
    requireFact(actor?.model === path && actor.test === test && read?.data && read.cases === test &&
      model?.provider === 'units.scd' && model.bindings.get(name) === index &&
      q.model === path && q.selector === name && q.tests === test && q.index === String(index) &&
      q.kind === 'string' && q.rule === 'test' && q.arg === '2', `${q.at} unapproved T104 measurement`)
    requireFact(result.order === String(i + 1) && result.test === test && result.seq === actor.seq &&
      result.unit === unit && result.selector === name && result.reference === 'hit' &&
      result.reference_index === q.index && result.sim32 === 'miss' && result.sim32_index === '-',
      `${result.at} expected paired hit and miss`)
  }
}
