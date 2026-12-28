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
const additional = table('../v2/data/tree-extensions')
const children = table('fixtures/T08/children')

function verifyEdition(label,build,events,counts) {
  const hosts = table('fixtures/'+label+'/hosts')
  const outcomes = table('fixtures/'+label+'/aligned')
  const access = table('fixtures/'+label+'/access')
  const paths = new Set(access.map(r=>r.vpath))
  const files = edition => new Map(Array.from(designs(fileURLToPath(base),edition))
    .filter(r=>paths.has(r.path)).map(r=>[r.path,r]))
  const before = files('sim-'+(build-1))
  const after = files('sim-'+build)
  const binary = ({ design,lod,count }) => writeSCM(design,surface(design,lod,count),count)
  const forms = new Map(edition('sim-'+build).meshes.trimEnd().split('\n').filter(row=>row.includes('/props/trees/')).map(line=>[JSON.parse(line).path,line]))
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

  test(label+' limits changes to loaded models and uses both encoders', () => {
    assert.equal(access.length,counts[0])
    assert.equal(after.size,counts[0])
    for (const {vpath,loaded,provider} of access) {
      assert.equal(loaded,'yes')
      assert.equal(provider,'env.scd')
      const record = form(after.get(vpath))
      assert.deepEqual(models.get(vpath),encodeMesh(record))
      const { design,lod,count } = before.get(vpath)
      const old = { parts:[] }
      surface(design,lod,count,part=>old.parts.push(part))
      for (const part of old.parts) {
        assert(['round','beam'].includes(part[0]))
        part[part[0] === 'round' ? 5 : 6] = 0
      }
      assert.deepEqual(record.parts,old.parts)
    }
  })

  test(label+' recovers every callback pose before child-root alignment', () => {
    assert.equal(events.length,counts[1])
    for (const e of events) {
      const registered = join(readSlot(pathFor(e.group),+e.ordinal,+e.parent_scale),[0,0,0,1,0,0,0])
      assert.deepEqual(registered,pose(e,'registered_'))
      const child = readSlot(pathFor(e.child),0,+e.child_scale)
      const aligned = join(inv(child),registered)
      assert.deepEqual(aligned,pose(e,'aligned_'))
    }
  })

  test(label+' composes each owner before applying the inverse child root', () => {
    const grouped = Map.groupBy(events,e=>e.group)
    const predictions = new Map()
    for (const host of hosts) {
      if (host.case.endsWith('zero')) continue
      for (const e of grouped.get(host.group)) {
        const registration = join(readSlot(pathFor(e.group),+e.ordinal,+host.scale),pose(host))
        const child = readSlot(pathFor(e.child),0,+e.child_scale)
        const stem = e.group.split('/').at(-1).replace('_prop.bp','')
        predictions.set([host.case,stem,e.ordinal].join(),join(inv(child),registration))
      }
    }
    assert.equal(predictions.size,counts[2])
    for (const row of outcomes) {
      const key = [row.case,row.group,row.ordinal].join()
      assert.deepEqual(predictions.get(key),pose(row),key)
      predictions.delete(key)
    }
    assert.equal(predictions.size,0)
  })

  if (label === 'T222') test('child roots retain their measured local controls and scaled compensation', () => {
    const roots = table('fixtures/T222/child-roots')
    assert.equal(roots.length,42)
    for (const row of roots) {
      const path = pathFor(row.child)
      const b = models.get(path)
      const start = b.readUInt32LE(8) + 64
      const stored = Array.from({length:7}, (_,i) => b.readFloatLE(start+4*i))
      assert.deepEqual(stored,pose(row,'local_'))
      const correction = inv(readSlot(path,0,+row.child_scale))
      const expected = pose(row,'child_compensation_')
      assert(correction.every((v,i) => v === expected[i]),path)
    }
  })

  test(label+' socket frames are reserved for unweighted controls on the loaded groups', () => {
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
}

verifyEdition('T220',78,events,[30,146,438])
verifyEdition('T222',79,additional,[73,509,1018])

test('all T08 creations resolve once in ordinal order', () => {
  assert.equal(children.length,655)
  assert.equal(new Set(children.map(c=>c.model)).size,40)
  assert.equal(new Set(children.map(c=>c.spawned_blueprint)).size,61)
  treeCreation(events,children,additional)
  assert.throws(()=>treeCreation(events,children,additional.slice(1)),/Incomplete/)
  const copy = structuredClone(additional)
  copy[0].child = events.at(-1).child
  assert.throws(()=>treeCreation(events,children,copy),/tree|Tree/)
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
