import { createHash } from 'node:crypto'
import { requireFact } from './tables.mjs'

const tables = [
  'access-differences', 'access', 'actors', 'commands', 'controls', 'counts', 'coverage', 'error-order',
  'logged', 'lookups', 'model-queries', 'observed', 'order', 'outcomes', 'playback', 'prior', 'reads',
  'reports', 'requests', 'runs', 'samples', 'statuses', 'targets', 'trial', 'warnings',
]

const additional = {
  T57: [],
  T63: ['control-details', 'control-reads', 'history-differences', 'history-events',
    'history-models', 'history', 'receipt', 'streams'],
  T59: ['receipts', 'sequence', 'stack'],
}

const reviewed = {
  'T57/a30': '1669c5090fb10ebcd1bed2dd512a8c02770d9b3ea19895c2db0207a1477e80b4',
  'T57/a14': '76a60c7ce5943f0ca2b2c07eb809cce9ff1238031b34887fe1072d42794a5785',
  'T63/a30': '9617d6cf1e8a1d8d06ec8bf82c192a2dff490cfca494a47f5f09aaaf8650c306',
  'T59/a29': '99efb3c4c10ef6c0e91af35ec4c80e42603dd366a222444abb839f45594d304b',
  'T59/a52': '04464d5a9d25169d216740cc70f605ab2c7ea07943a08d7dca8d9e517d1be450',
  'T59/a07': 'b329092c541231024dbd40a19ef745978037cf1d1bc72ef551ae9d1649914511',
  'T59/a28': 'a51cca46d3dcc94816cd8e4e43955d8e3b9539acd5f32e068cd2eba23e2f3564',
}

export function reviewedTrails(read) {
  const checked = new Map()
  for (const [prefix, pin] of Object.entries(reviewed)) {
    const [series, field] = prefix.split('/')
    const files = [...tables, ...additional[series]].map(name => name + '.tsv').sort()
    const evidence = files.map(suffix => {
      const file = 'fixtures/' + prefix + '-' + suffix
      const value = read(file).replaceAll('\r\n', '\n')
      checked.set(file, value)
      return [suffix.slice(0, -4), value]
    })
    const actual = createHash('sha256').update(JSON.stringify(evidence)).digest('hex')
    requireFact(actual === pin, `unreviewed ${series} evidence for ${field}`)
  }
  return source => checked.get(source) ?? read(source)
}
