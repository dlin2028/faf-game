import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCM } from '../generators/model/format.mjs'
import { treeCreation } from '../generators/model/tree-creation.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { inv, join } from '../spec/v2/evaluate.mjs'

const base = new URL('../spec/reference/', import.meta.url)
const f = Math.fround
const table = name => {
  const [head,...lines] = readFileSync(new URL(name+'.tsv',base),'utf8').trimEnd().split(/\r?\n/)
  const labels = head.split('\t')
  return lines.map(row=>Object.fromEntries(row.split('\t').map((s,i)=>[labels[i],s])))
}
const events = table('../v2/data/tree-creation')
const children = table('fixtures/T08/children')
const hosts = table('fixtures/T220/hosts')
const outcomes = table('fixtures/T220/aligned')
const access = table('fixtures/T220/access')
const paths = new Set(access.map(r=>r.vpath))
const files = edition => new Map(Array.from(designs(fileURLToPath(base),edition))
  .filter(r=>paths.has(r.path)).map(r=>[r.path,r]))
const before = files('sim-77')
const after = files('sim-78')
const binary = ({ design,lod,count }) => writeSCM(design,surface(design,lod,count),count)
const forms = new Map(edition('sim-78').meshes.trimEnd().split('\n').filter(row=>row.includes('/env/evergreen/')).map(line=>[JSON.parse(line).path,line]))
const form = ({ path }) => JSON.parse(forms.get(path))
const models = new Map(Array.from(after,([path,row])=>[path,binary(row)]))
const pose = (r,prefix='') => ['x','y','z','qw','qx','qy','qz'].map(k=>+r[prefix+k])
const pathFor = bp => bp.replace('_prop.bp','_lod0.scm')

function readSlot(path,index,scale) {
  const b = models.get(path)
  const offset = b.readUInt32LE(8) + index*108
  const cell = (i,j) => b.readFloatLE(offset+4*(j*4+i))
  const diag = [0,1,2].map(i=>cell(i,i))
  const trace = f(f(diag[0]+diag[1])+diag[2])
  const k = diag.indexOf(Math.max(...diag)), i = (k+1)%3, j = (k+2)%3
  const d = trace > 0 ? trace : f(f(diag[k]-diag[i])-diag[j])
  const h = f(Math.sqrt(f(1+d)))
  const term = (i,j,op) => f(f(cell(i,j)+op*cell(j,i))*f(.5/h))
  const q = [h/2,term(2,1,-1),term(0,2,-1),term(1,0,-1)]
  if (trace <= 0) {
    q[0] = term(j,i,-1)
    q[k+1] = h/2
    q[i+1] = term(k,i,1)
    q[j+1] = term(k,j,1)
  }
  const result = inv([cell(0,3),cell(1,3),cell(2,3),...q])
  return result.map((v,i)=>i < 3 ? f(scale*v) : v)
}

test('T220 limits changes to loaded models and uses both encoders', () => {
  assert.equal(access.length,30)
  assert.equal(after.size,30)
  for (const {vpath,loaded,provider} of access) {
    assert.equal(loaded,'yes')
    assert.equal(provider,'env.scd')
    const record = form(after.get(vpath))
    assert.deepEqual(models.get(vpath),encodeMesh(record))
    const { design,lod,count } = before.get(vpath)
    const old = { parts:[] }
    surface(design,lod,count,part=>old.parts.push(part))
    const geometry = parts => parts.map(([type,a,b,c,d,,...args]) => [type,a,b,c,d,...args])
    assert.deepEqual(geometry(record.parts),geometry(old.parts))
    assert(record.parts.every(part=>part[0] === 'round' && part[5] === 0))
  }
})

test('T220 recovers every callback pose before child-root alignment', () => {
  assert.equal(events.length,146)
  for (const e of events) {
    const registered = readSlot(pathFor(e.group),+e.ordinal,+e.parent_scale)
    assert.deepEqual(registered.map(v=>v || 0),pose(e,'registered_'))
    const child = readSlot(pathFor(e.child),0,+e.child_scale)
    const aligned = join(inv(child),registered)
    assert.deepEqual(aligned.map(v=>v || 0),pose(e,'aligned_'))
  }
})

test('T220 composes each owner before applying the inverse child root', () => {
  const grouped = Map.groupBy(events,e=>e.group)
  const predictions = new Map()
  for (const host of hosts) {
    if (host.case === 'zero') continue
    for (const e of grouped.get(host.group)) {
      const registration = join(readSlot(pathFor(e.group),+e.ordinal,+host.scale),pose(host))
      const child = readSlot(pathFor(e.child),0,+e.child_scale)
      const stem = e.group.split('/').at(-1).replace('_prop.bp','')
      predictions.set([host.case,stem,e.ordinal].join(),join(inv(child),registration))
    }
  }
  assert.equal(predictions.size,438)
  for (const row of outcomes) {
    const key = [row.case,row.group,row.ordinal].join()
    assert.deepEqual(predictions.get(key)?.map(v=>v || 0),pose(row),key)
    predictions.delete(key)
  }
  assert.equal(predictions.size,0)
})

test('a skipped or misnamed child, wrong scale and invalid rotation fail closed', () => {
  assert.throws(()=>treeCreation(events.slice(1),children), /Incomplete/)
  for (const [key,x] of Object.entries({
    ordinal:'2', child:events.at(-1).child, registered_y:'NaN',
    child_scale:'1', registered_qw:'1', registered_qx:'', registered_z:'0.92'
  })) {
    const copy = structuredClone(events)
    copy[0][key] = x
    assert.throws(()=>treeCreation(copy,children),/tree|Tree|evergreen/)
  }
})

test('socket frames are reserved for unweighted controls on the loaded groups', () => {
  const sample = after.get(pathFor(events[0].group))
  const record = form(sample)
  record.joints[1][3][0] = 10
  assert.throws(()=>encodeMesh(record),/tree rest/)
  assert.throws(()=>encodeMesh({...form(sample),path:'/env/fake_lod0.scm'}),/tree frame/)
  const {design,count,lod} = sample
  const skin = surface(design,lod,count)
  skin.vertices[16] = 1
  assert.throws(()=>writeSCM(design,skin,count),/Weighted|index|bone/)
  const changed = { ...design, bones:structuredClone(design.bones) }
  changed.bones[1].restRotation[0] = 10
  assert.throws(()=>writeSCM(changed,surface(design,lod,count),count),/frame/)
})
