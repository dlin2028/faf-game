import {phases} from './generate.mjs'
import {diagnostics} from './diagnostics.mjs'
import {schedule} from './clock.mjs'

// Columns are U,H,A,M. The checker never computes controller transforms.
const relative = [[6,6], [4,4], [5,6], [6,6]]
const replacement = [[6,6], [0,0], [1,2], [6,6]]
const taps = {
  basic: relative,
  overwrite: replacement,
  slider: [[4,4], [4,4], [5,6], [4,4]],
  rest: [[2,2], [0,0], [1,2], [2,2]],
  neutral: [[0,0], [0,0], [1,2], [0,0]],
  late: relative,
  disable: [[6,6], [0,6], [1,6], [6,6]],
  cargo: replacement,
  reserve: [[-1,-1], [-3,-3], [-2,-1], [-1,-1]],
}

function number(s) {
  if (!/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(s)) return NaN
  const n = Number(s)
  return Number.isFinite(n) ? n : NaN
}

function readLog(text, control) {
  const records = []
  const diagnostic = diagnostics(text,control)
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    const at = line.indexOf('D2V2|')
    if (/D2V(?!2\|)\d+\|/.test(line)) throw Error('Mixed diagnostic revisions at line ' + (i+1))
    if (at !== -1) {
      const [event, tick, label, ...fields] = line.slice(at + 5).trimEnd().split('|')
      records.push({line:i+1, event, tick:number(tick), label, fields})
    }
  }
  return {records, diagnostic}
}

export function checkLog(text, phase, variant, {control = null, clock = null} = {}) {
  if (!Object.hasOwn(phases, phase) || !['U','H','A','M'].includes(variant) ||
      phase === 'attach' && variant !== 'H' || phase === 'clock' && variant !== 'U') throw Error('Unknown trial')
  const {records, diagnostic} = readLog(text,control)
  if (phase === 'clock') return {...schedule(records), ...diagnostic}
  if (!clock) throw Error('A controller needs a raw clock log')
  const timing = checkLog(clock, 'clock', 'U', {control})
  const cases = phases[phase]
  const masked = variant === 'M'
  const birth = 5
  const setup = birth + 3
  const ids = new Set(), wakes = new Map(), children = [], samples = []
  let index = 0, lastTick = -1
  function fail(record, expected) {
    const detail = record ? [record.event,record.tick,record.label,...record.fields].join('|') : 'end of log'
    throw Error('First discrepancy at ' + (record ? 'line ' + record.line : 'EOF') +
      '. Expected ' + expected + '. Observed ' + detail)
  }
  function take() {
    const row = records[index++]
    if (row) {
      if (!Number.isInteger(row.tick) || row.tick < lastTick || row.tick > 32) fail(row, 'ordered tick 0..32')
      lastTick = row.tick
    }
    return row
  }
  function expect(event, tick, label, ...fields) {
    let row = take()
    while (row?.event === 'wake') {
      if (row.tick !== setup + 2 || row.fields.length || wakes.has(row.label) ||
          !cases.some(c => c.name === row.label)) fail(row, 'one wake per owner at tick ' + (setup + 2))
      wakes.set(row.label, row.tick)
      row = take()
    }
    if (tick > setup + 2 && wakes.size !== cases.length) {
      fail(row, 'wake at tick ' + (setup + 2) + ' for ' + cases.filter(c => !wakes.has(c.name)).map(c => c.name))
    }
    const matches = row && row.event === event && row.tick === tick && row.label === label &&
      row.fields.length === fields.length && fields.every((value, i) => {
        const raw = row.fields[i]
        if (value === 'coord') return Number.isFinite(number(raw))
        if (value === 'identity') return Math.abs(number(raw)) === 1
        if (value === 'entity') return Number.isSafeInteger(number(raw)) && number(raw) >= 0 && !ids.has(number(raw))
        return typeof value === 'number' ? number(raw) === value : raw === String(value)
      })
    if (!matches) fail(row, [event,tick,label,...fields].join('|'))
    return row.fields
  }

  function spawn(name, id, x, z) {
    expect('spawn', birth, name, id, x, z)
    const fields = expect('born', birth, name, id, 'entity', 1, x, 16, z)
    ids.add(number(fields[1]))
  }
  function pose(c, age, x, cue) {
    const fields = expect(age ? 'pose' : 'rest', setup + age, c.name, 64,16,c.z, 0,0,0,'identity',
      64+x,16,c.z, 64+cue,16,c.z)
    return [number(fields[7])-64, number(fields[10])-64]
  }

  expect('begin', birth, phase, masked)
  for (const c of cases) spawn(c.name, c.unit, 64, c.z)
  if (phase === 'attach') {
    spawn('follow', 'zbv9000', 80, 32)
    spawn('free', 'zbv9000', 96, 32)
  }
  for (const c of cases) {
    pose(c, 0, c.unit === 'zbv9002' ? 2 : 0, 0)
    expect('armed', setup, c.name, c.slide, c.order, c.overwrite, c.disable, masked)
  }

  const last = phase === 'attach' ? 6 : 4
  for (let age = 1; age <= last; age++) {
    const tick = setup + age
    for (const c of cases) {
      const time = age === 1 ? .5 : 1
      expect('clock', tick, c.name, age, time, time, 1)
      const tap = age > 4 ? 6 : taps[c.name]['UHAM'.indexOf(variant)][age === 1 ? 0 : 1]
      const cue = age === 1 ? 4 : c.disable ? 0 : 8
      const [tapX, cueX] = pose(c, age, tap, cue)
      samples.push([tick, c.name, tapX, cueX])
      if (phase !== 'attach') continue
      for (const label of ['follow','free']) {
        const parent = age > 4 && label === 'free' ? 'self' : 'owner'
        const x = age === 6 && label === 'follow' ? 70 : 64
        const position = age === 4 || age === 6 ? [x,16,32] : ['coord','coord','coord']
        const result = expect('child', tick, label, parent, ...position)
        children.push([tick, label, result[0], ...result.slice(1).map(number)])
      }
      if (age === 4) expect('release', tick, c.name, true)
    }
  }
  expect('end', setup + last, phase)
  if (index !== records.length) fail(records[index], 'no further records')
  return {observations:'as-predicted', birth, setup, wakes:Object.fromEntries(wakes), samples, children,
    rows:index, ...diagnostic, timing}
}
