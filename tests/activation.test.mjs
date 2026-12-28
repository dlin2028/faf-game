import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { activationMotion } from '../generators/model/activation.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import { chain, clip, compose, interpolate, inv, join, model, rotate } from '../spec/v2/evaluate.mjs'
import { clipRecord } from '../tools/forms.mjs'

const root = new URL('../spec/reference/',import.meta.url)
const reference = fileURLToPath(root)
const f = Math.fround
const edition = 'sim-77'
const read = name => readFileSync(new URL(name,root),'utf8')
const table = name => read(name+'.tsv').trimEnd().split(/\r?\n/).slice(1).map(l => l.split('\t'))
const loads = ['T217','T218'].flatMap(k => table('fixtures/'+k+'/access'))
const records = [...loads.filter(([,p])=>p.endsWith('.sca')).map(([,p])=>p),
  '/units/uab2305/uab2305_aopen.sca'].map(path =>
    JSON.parse(read('../v2/actions/'+path.split('/').at(-1).replace('_','-').replace('.sca','.json'))))
const paths = new Set(records.flatMap(a => [a.model,a.clip]))
const files = new Map(), actions = new Map(), meshes = new Map()
for (const e of designs(reference,edition)) {
  if (!paths.has(e.path)) continue
  files.set(e.path,e)
  if (e.motion) actions.set(e.path,clip(writeSCA(e.frames,e.duration,e.motion)))
  else meshes.set(e.path,model(writeSCM(e.design,surface(e.design,e.lod,e.count),e.count)))
}

test('seven new actions and four projectile reads need exactly seven additional resources', () => {
  const inventory = name => new Map(compile(reference,name).files.map(f => [f.vpath,f]))
  const before = inventory('sim-76'), after = inventory(edition)
  const expected = new Set(loads.map(([,path])=>path))
  assert.equal(after.size,before.size+7)
  for (const [path,resource] of after) {
    if (!expected.delete(path)) {
      assert.deepEqual(resource,before.get(path))
      continue
    }
    assert.equal(resource.role,'load')
    if (path.endsWith('.sca')) assert.ok(!before.has(path))
    else {
      assert.equal(before.get(path).role,'stat')
      assert.equal(resource.bone_count,before.get(path).bone_count)
      assert.equal(resource.promotion,'T217')
    }
  }
  assert.equal(expected.size,0)
  assert.ok(!after.has('/units/xsl0401/xsl0401_activate.sca'))
  const source = readReference(reference)
  for (const fixture of ['T217','T218']) {
    const change = p => p === 'fixtures/'+fixture+'/access.tsv' ? source(p).replace('yes','no') : source(p)
    assert.throws(() => fromTables(change,edition),/unreviewed/)
  }
})

for (const record of records) {
  const {unit,model:path,clip:action,controls,frames,duration} = record
  const {motion} = files.get(action)
  const actual = actions.get(action)

  test(action+' keeps every signed contribution and inactive channel', () => {
    const bytes = writeSCA(frames,duration,motion)
    assert.ok(bytes.equals(encodeClip(clipRecord(action,frames,duration,motion))))
    assert.equal(actual.frames,frames)
    assert.equal(actual.seconds,duration)
    for (const {slot,name,parent,rest,channels} of controls) {
      if (meshes.has(path)) assert.deepEqual(meshes.get(path)[slot],{i:slot,name,parent,rest})
      const index = actual.tracks.indexOf(name)
      if (channels === null) {
        assert.equal(index,-1)
        continue
      }
      assert.ok(index>=0,name)
      for (let i=0;i<frames;i++)
        assert.deepEqual(actual.key(index,i),channels.map(c => Array.isArray(c) ? c[i] : c))
    }
    if (unit === 'xrl0403') assert.deepEqual(new Set(actual.tracks),
      new Set(controls.filter(r=>r.channels).map(r=>r.name)))
  })

  if (!unit.endsWith('b2305') || action.endsWith('uab2305_aopen.sca')) continue
  const {design,count,lod} = files.get(path)
  const {bones} = design
  test(unit+' verifies its launch route and keeps the outlet free of skin weights', () => {
    const parts = []
    const geometry = surface(design,lod,count,p=>parts.push(p))
    const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
    const mesh = {path,scale:design.dims,detail:lod,joints,parts}
    assert.ok(writeSCM(design,geometry,count).equals(encodeMesh(mesh)))
    const slot = record.slot
    const weights = new Set(geometry.vertices.filter((_,i)=>i%17===16))
    assert.ok(!weights.has(slot))
    const painted = {...geometry,vertices:geometry.vertices.with(16,slot),skin:count}
    assert.throws(() => writeSCM(design,painted,count),/Weighted/)
    const bad = parts.find(p=>p[0] === 'round').with(5,slot)
    assert.throws(() => encodeMesh({...mesh,parts:[...parts,bad]}),/Weighted/)
    assert.throws(() => activationMotion(design,action,frames-1,duration))
    assert.throws(() => activationMotion(design,action,frames,duration+.001))
    const renamed = bones.with(slot,{...bones[slot],name:'NotTheOutlet'})
    assert.throws(() => activationMotion({...design,bones:renamed},action,frames,duration))
    const panels = actual.tracks.filter(n=>n.startsWith('Lug'))
    assert.ok(panels.length>0)
    for (const name of panels) {
      const i = actual.tracks.indexOf(name)
      const joint = bones.find(b=>b.name===name)
      assert.ok(weights.has(joint.i))
      assert.notDeepEqual(actual.key(i,0),actual.key(i,frames-1))
    }
  })
}

function apply(local,rest,scale,action,name,time) {
  const track = action.tracks.indexOf(name)
  assert.ok(track>=0,name)
  const phase = f(f((action.frames-1)/action.seconds)*time)
  const sample = interpolate(action,track,phase)
  return join(scale(join(sample,inv(rest))),local)
}

function point(record,time,pitch) {
  const {unit,scale,slot} = record
  const firing = unit.endsWith('b2305')
  let world = firing ? [112,16,48,1,0,0,0] : [111.5,16,79.5,1,0,0,0]
  const bones = meshes.get(record.model)
  const scaled = a => a.map((v,i)=>i<3 ? f(v*f(scale)) : v)
  for (const i of chain(bones,slot)) {
    const {rest,name} = bones[i]
    let local = scaled(rest)
    if (unit === 'uab2305') {
      const opening = actions.get('/units/uab2305/uab2305_aopen.sca')
      local = apply(local,rest,scaled,opening,name,opening.seconds)
    }
    if (time !== '-') local = apply(local,rest,scaled,actions.get(record.clip),name,+time)
    if (unit === 'url0402' && i === 10) {
      const h = f(-pitch/2)
      const q = [f(Math.cos(h)),f(Math.sin(h)),0,0]
      local = [...local.slice(0,3),...compose(q,local.slice(3))]
    }
    world = join(local,world)
  }
  return [...world.slice(0,3),...rotate([0,0,1],world.slice(3))]
}

test('146 firing and construction probes recover the live positions and signed directions', () => {
  const samples = table('../v2/data/deployment')
  assert.equal(samples.length,146)
  for (const [unit,tick,slot,time,rate,prior,pitch,words] of samples) {
    const record = records.find(a => a.unit === unit)
    assert.equal(+slot,record.slot)
    if (unit === 'ual0401') {
      const t = f(5*f(Math.max(0,+prior-f(.8))))
      assert.equal(f(f(f(t*t)*t)*record.duration),+time)
    }
    const observed = words.split(' ').map(w => Buffer.from(w,'hex').readFloatBE())
    assert.deepEqual(point(record,time,+pitch),observed,unit+' tick '+tick+' at rate '+rate)
  }
})
