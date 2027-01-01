import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { table } from '../../tools/differential/tables.mjs'

const read = n => name => table(new URL('../../spec/reference/fixtures/T' + n + '/' + name + '.tsv', import.meta.url))
const words = values => values.map(v => {
  const bytes = Buffer.alloc(4)
  assert(Object.is(+v, Math.fround(+v)))
  bytes.writeFloatBE(+v)
  return bytes.toString('hex')
}).join(' ')

function index(rows, name) {
  const records = rows(name).map(({key, ...data}, i) => {
    assert.equal(+key, i + 1)
    return data
  })
  assert.equal(new Set(records.map(t => JSON.stringify(t))).size, records.length)
  return key => records[+key - 1]
}

export function readRelease(n) {
  const rows = read(n)
  const chain = n===699 ?
    [[0,-1],[1,0],[2,1],[3,1],[4,1],[5,2],[8,3],[9,4],[10,8],[11,9],[13,5],[16,8],[17,9]] :
    [[0,-1],[3,0],[6,3],[11,6],[13,11],[18,13]]
  const tables = { work: [], bank: [], timeline: [], points: [], stages: [] }
  const data = { work: index(rows, 'work'), bank: index(rows, 'bank') }
  const timelines = index(rows, 'timeline'), local = index(rows, 'local'), world = index(rows, 'world')
  const traces = new Map(rows('reference').map(r => [r.id, []]))
  function add(id, event, tick, ...parts) {
    const entries = traces.get(id)
    assert.equal(entries[event-1], undefined)
    entries[event-1] = { tick, marker: parts.join('|') }
  }
  for (const {id, event, tick, operation, arguments: args} of rows('operations')) {
    add(id, event, tick, operation, ...(args === '-' ? [] : [args]))
  }
  for (const {id, event, tick, kind, key} of rows('polls')) {
    const row = data[kind](key)
    tables[kind].push({ id, event, tick, ...row })
    add(id, event, tick, kind, ...Object.values(row))
  }
  for (const {id,event,tick,sequence,phase,group,frame,time,status,route} of rows('stages')) {
    const {bodyXYZ_WXYZ, poseBodyXYZ_WXYZ, ...sample} = timelines(time)
    const {seconds,duration,fraction,rate,heading,pitch,x,y,z,qw,qx,qy,qz} = sample
    const pose = [x,y,z,qw,qx,qy,qz]
    assert.equal(words(pose), bodyXYZ_WXYZ)
    tables.timeline.push({ id,event,tick,sequence,phase,...sample })
    add(id, event, tick, 'pose', 2, sequence, phase, ...pose)
    add(id, +event+1, tick, 'clock', 2, sequence, seconds,duration,fraction,rate,heading,pitch)
    const path = route.split(',')
    assert.equal(path.length, chain.length)
    for (const [i, pair] of path.entries()) {
      const [a,b] = pair.split('/')
      const {slot,parent,...inputs} = local(a)
      const {worldWXYZ,...observed} = world(b)
      assert.deepEqual([+slot,+parent], chain[i])
      assert.equal(slot, observed.slot)
      const worldXYZ = words([observed.x,observed.y,observed.z])
      const forward = words([observed.forwardX,observed.forwardY,observed.forwardZ])
      tables.points.push({ id,sequence,tick,...observed })
      tables.stages.push({ id,tick,sequence,phase,group,frame,slot,parent,bodyXYZ_WXYZ,poseBodyXYZ_WXYZ,
        ...inputs,worldXYZ,worldWXYZ,forward,measuredXYZ:worldXYZ,measuredForward:forward,status })
      add(id, +event+2+i, tick, 'point', 2, sequence, ...Object.values(observed))
    }
  }
  for (const record of rows('measurements')) {
    const data = tables[record.table]
    assert.equal(data.length, +record.rows)
    const tsv = [Object.keys(data[0]), ...data.map(row => Object.values(row))].map(r => r.join('\t') + '\n').join('')
    assert.equal(hash('sha256', tsv), record.sha256, record.table)
  }
  return { traces, tables }
}
