export const base = ['T01', 'T02', 'T03', 'D01', 'T06', 'T06-actions', 'T04', 'D03']
export const desktop = [
  ['D04', 4, 304, 434],
  ['D05', 1, 14, 3],
  ['D06', 4, 80, 8],
  ['D07', 4, 56, 36],
  ['D08', 2, 19, 0],
  ['D09', 2, 10, 0],
  ['D10', 8, 6, 1],
]
export const measurements = [
  ['model-limits.tsv', 'base', 523],
  ['model-presence.tsv', 'base', 899],
  ['animation-timing.tsv', 'base', 109],
  ['animation-presence.tsv', 'base', 144],
  ['fixtures/D07/models-extra.tsv', 'D07', 3],
  ['fixtures/D07/move-extra.tsv', 'D04', 1],
  ['fixtures/T23/models-extra.tsv', 'T23', 3],
  ['fixtures/T23/animation-timing.tsv', 'T23', 13],
  ['fixtures/T40/models-extra.tsv', 'T40', 5],
  ['fixtures/T47/models-extra.tsv', 'T47', 2],
]
export const trials = { T01: 129, T02: 905, T03: 709, T04: 286, T06: 3623, T14: 26,
  T15: 584, T16: 1365, T23: 9, T26: 1, T32: 1 }
export const atlas = [
  ['A02', '', 1],
  ['A06', 'a06-', 1],
  ['A09', 'a09-', 1],
  ['A10', 'a10-', 1],
  ['A11', 'a11-', 4],
  ['A14', 'a14-', 6],
]
export const followups = [
  ['A02', '', 1],
  ['A06', 'a06-', 1],
  ['A09', 'a09-', 1],
  ['A10', 'a10-', 2],
]
export const continuation = [
  ['A11', 'a11-', 1],
  ['B11', 'b11-', 2],
  ['C11', 'c11-', 2],
]
export const sleeves = [
  ['A09', 'a09-', 1],
  ['B09', 'b09-', 1],
]
export const expected = {
  files: 5238, retained: 656,
  dds: { load: 1680, stat: 1855 },
  scm: { load: 549, stat: 887 },
  sca: { load: 123, stat: 143 },
  bp: { load: 1, stat: 0 },
  generatedQueries: 5477, retainedQueries: 2241, corroboratingQueries: 351,
  generatedModelsQueried: 428, retainedModelsQueried: 118,
  names: 1476, misses: 155, childSlots: 655, childModels: 40, childTargets: 61,
}
export const sha256 = '5e2172357edac306554596a2991525fdedc6428fdcc7b1b371c06d3769422802'
