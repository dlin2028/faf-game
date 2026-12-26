import { createHash } from 'node:crypto'
import { requireFact } from './tables.mjs'

const tables = [
  'access-differences', 'access', 'actors', 'commands', 'controls', 'counts', 'coverage', 'error-order',
  'logged', 'lookups', 'model-queries', 'observed', 'order', 'outcomes', 'playback', 'prior', 'reads',
  'reports', 'requests', 'runs', 'samples', 'statuses', 'targets', 'trial', 'warnings',
]

const reviewed = {
  a30: '1669c5090fb10ebcd1bed2dd512a8c02770d9b3ea19895c2db0207a1477e80b4',
  a14: '76a60c7ce5943f0ca2b2c07eb809cce9ff1238031b34887fe1072d42794a5785',
}

export function reviewedTrails(read) {
  const checked = new Map()
  for (const [field, pin] of Object.entries(reviewed)) {
    const evidence = tables.map(name => {
      const file = 'fixtures/T57/' + field + '-' + name + '.tsv'
      const value = read(file).replaceAll('\r\n', '\n')
      checked.set(file, value)
      return [name, value]
    })
    const actual = createHash('sha256').update(JSON.stringify(evidence)).digest('hex')
    requireFact(actual === pin, 'unreviewed T57 evidence for ' + field)
  }
  return source => checked.get(source) ?? read(source)
}
