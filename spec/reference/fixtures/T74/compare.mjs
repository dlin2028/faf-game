import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const reference = '77d6252ddb25095887996c2323eb82fcd9c467390093a3d663a36e8d480ef194'
const lanes = 'cuendx'
const beats = Array.from({length:61}, (_, i) => i)
const scheduled = [0,50]

function requireInput(valid, message) {
  if (!valid) throw new Error(message)
}

function parse(arm, files) {
  const rows = name => files[name].replace(/\r?\n$/, '').split(/\r?\n/)
  const states = rows('states'), checks = rows('checks'), views = rows('views')
  const entries = rows('entries')
  requireInput(states.length === beats.length && checks.length === 2 && views.length === beats.length, arm + ' incomplete or extra rows')
  let cursor = 0
  const result = beats.map(beat => {
    const [s,state] = states[beat].split(' ')
    requireInput(s === String(beat) && /^[0-9a-f]{16}$/.test(state) && states[beat] === s+' '+state, arm+' state '+beat)
    let check = '-'
    if (scheduled.includes(beat)) {
      const line = checks[scheduled.indexOf(beat)]
      check = line.split(' ')[1]
      requireInput(/^[0-9a-f]{32}$/.test(check) && line === beat+' '+check, arm+' check '+beat)
    }
    const view = views[beat].split(' ')
    requireInput(view.length === 14 && view[0] === String(beat) &&
      view.slice(1,7).every(v => /^(0|[1-9]\d*)$/.test(v)) &&
      view.slice(7).every(v => /^[0-9a-f]{16}$/.test(v)), arm+' view '+beat)
    const records = new Map()
    for (const [i,lane] of [...lanes].entries()) {
      let previous = ''
      for (let n = Number(view[i+1]); n > 0; n--) {
        const row = entries[cursor++]
        requireInput(row && /^\d+ [cuendx] [0-9a-f]{8} [0-9a-f]{16}$/.test(row), arm+' missing or malformed entry '+cursor)
        const [b,l,id,value] = row.split(' ')
        requireInput(b === String(beat) && l === lane && id > previous, arm+' unexpected entry '+cursor)
        records.set(lane+' '+id, value)
        previous = id
      }
    }
    return {state, check, view:views[beat], army:view[13], records}
  })
  requireInput(cursor === entries.length, arm+' extra entries')
  return result
}

function differences(left, right) {
  const out = {state:[], check:[], view:[], army:[], entries:{}}
  for (const beat of beats) {
    const a = left[beat], b = right[beat]
    for (const key of ['state','check','view','army']) if (a[key] !== b[key]) out[key].push(beat)
    for (const key of new Set([...a.records.keys(), ...b.records.keys()])) {
      const x = a.records.get(key), y = b.records.get(key)
      if (x === y) continue
      const lane = key[0]
      const group = out.entries[lane] ??= {first:beat, changed:0, absentLeft:0, absentRight:0, firstIds:[]}
      group[x === undefined ? 'absentLeft' : y === undefined ? 'absentRight' : 'changed']++
      if (beat === group.first) group.firstIds.push(key.slice(2))
    }
  }
  return out
}

function pattern(r, a, b, f) {
  if (r === f) return r === a && b === f ? 'equal' : 'intermediate-change'
  if (a === f && b === r) return 'reproduced-and-removed'
  if (a === r && b === f) return 'unchanged-by-X'
  return 'mixed'
}

export function compare(inputs) {
  const runs = Object.fromEntries([...'RABF'].map(id => [id,parse(id,inputs[id])]))
  const {R,F} = runs
  const text = R.map(({check,state},beat) => ['final4',beat,check,state].join('\t')+'\n').join('')
  requireInput(createHash('sha256').update(text).digest('hex') === reference, 'R does not match T06 final4')
  const RF = differences(R,F)
  requireInput(RF.state.length === 56 && RF.state[0] === 5 && RF.check.join() === '50', 'F does not reproduce T71')
  const pairs = {RF}
  for (const pair of ['RA','RB','AF','BF','AB']) pairs[pair] = differences(runs[pair[0]], runs[pair[1]])
  for (const arm of ['A','B']) {
    const delta = pairs['R'+arm]
    requireInput(!delta.state.some(beat=>beat<5) && !delta.check.includes(0), arm+' changed before the wave')
  }
  const values = pick => pattern(...['R','A','B','F'].map(id => pick(runs[id])))
  const endpoint = (name, beat) => values(run => run[beat][name])
  const entries = {}
  for (const beat of [5,50]) {
    entries[beat] = {}
    for (const key of new Set([...R[beat].records.keys(), ...F[beat].records.keys()])) {
      if (R[beat].records.get(key) !== F[beat].records.get(key))
        entries[beat][key] = values(run => run[beat].records.get(key))
    }
  }
  return {
    state5:endpoint('state',5), check50:endpoint('check',50),
    states:values(run => run.map(row => row.state).join()),
    entries, pairs
  }
}

if (import.meta.main) {
  requireInput(process.argv.length === 3, 'Usage: node compare.mjs <prefix-directory>')
  const input = {}
  for (const arm of 'RABF') {
    input[arm] = {}
    for (const name of ['states','checks','views','entries'])
      input[arm][name] = readFileSync(join(process.argv[2],arm,name+'.txt'), 'utf8')
  }
  console.log(JSON.stringify(compare(input), null, 2))
}
