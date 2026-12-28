import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { activationMotion } from '../generators/model/activation.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import { chain, clip, interpolate, inv, join, model, rotate } from '../spec/v2/evaluate.mjs'
import { clipRecord } from '../tools/forms.mjs'

const root = new URL('../spec/reference/',import.meta.url)
const reference = fileURLToPath(root)
const read = path => readFileSync(new URL(path,root),'utf8')
const rows = path => read('fixtures/T221/'+path+'.tsv').trimEnd().split(/\r?\n/).slice(1).map(l=>l.split('\t'))
const probes = rows('probes')
const units = new Set(probes.map(r=>r[1]))
const upgrade = new Map(rows('access').map(([,p])=>[p.split('/')[2],p]))
const recording = new Map()
for (const [trial,path,provider,pin] of rows('access')) {
  assert.equal(provider,'units.scd')
  assert.equal(rows('admission-'+trial)[0][1],pin)
  recording.set(trial,path)
}
const version = 'sim-80'
const meshes = new Map(), actions = new Map(), source = new Map()
for (const item of designs(reference,version)) {
  const {path,design,motion,frames,duration,lod,count} = item
  const unit = path.split('/')[2]
  if (!units.has(unit)) continue
  if (motion) {
    const buffer = writeSCA(frames,duration,motion)
    assert.deepEqual(buffer,encodeClip(clipRecord(path,frames,duration,motion)))
    actions.set(path,clip(buffer))
  } else if (lod === 0) {
    const parts = []
    const geometry = surface(design,lod,count,part=>parts.push(part))
    const joints = design.bones.map(b=>[b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
    const buffer = writeSCM(design,geometry,count)
    assert.deepEqual(buffer,encodeMesh({path,scale:design.dims,detail:lod,joints,parts}))
    meshes.set(unit,model(buffer))
    source.set(unit,design)
  }
}

test('six upgrades add exactly five loaded actions and preserve the terminal shield', () => {
  const before = compile(reference,'sim-79').files
  const after = compile(reference,version).files
  const additions = new Set(upgrade.values())
  assert.equal(recording.size,6)
  assert.equal(additions.size,5)
  assert.deepEqual(after.filter(v=>!additions.has(v.vpath)),before)
  for (const path of additions) assert.equal(after.find(v=>v.vpath===path)?.role,'load')
  assert.ok(!after.some(v=>v.vpath==='/units/urb4207/urb4207_aopen.sca'))
  const read = readReference(reference)
  const altered = path => path === 'fixtures/T221/access.tsv' ? read(path).replace('yes','no') : read(path)
  assert.throws(()=>fromTables(altered,version),/unreviewed T221/)
  assert.deepEqual(meshes.get('urb4207')[2],meshes.get('urb4206')[2])
})

for (const [unit,path] of upgrade) {
  test(unit+' retains the active constants and exact parent path through construction', () => {
    const data = JSON.parse(read('../v2/actions/'+path.split('/').at(-1).replace('_','-').replace('.sca','.json')))
    const mesh = meshes.get(unit)
    const action = actions.get(path)
    assert.equal(action.frames,data.frames)
    assert.equal(action.seconds,data.duration)
    assert.deepEqual(chain(mesh,data.slot),data.controls.map(v=>v.slot))
    assert.deepEqual(action.tracks,data.controls.filter(v=>v.channels).map(v=>v.name))
    for (const {slot,parent,name,rest,channels} of data.controls) {
      assert.deepEqual(mesh[slot],{i:slot,parent,name,rest})
      if (channels === null) continue
      const k = action.tracks.indexOf(name)
      for (let i=0;i<action.frames;i++)
        assert.deepEqual(action.key(k,i),channels.map(c=>Array.isArray(c) ? c[i] : c))
    }
    const design = source.get(unit)
    const broken = design.bones.with(data.slot,{...design.bones[data.slot],parent:-1})
    assert.throws(()=>activationMotion({...design,bones:broken},path,data.frames,data.duration),/attachment/)
    assert.throws(()=>activationMotion({...design,edition:'sim-79'},path,data.frames,data.duration),/activation/)
  })
}

const f = Math.fround
const decode = words => words.split(' ').map(word=>Buffer.from(word,'hex').readFloatBE())

function socket(unit,selector,elapsed,opening,spin) {
  const pod = unit.startsWith('xeb')
  const scale = f(pod ? .05 : .2)
  const scaled = pose => pose.map((v,i)=>i<3 ? f(v*scale) : v)
  const bones = meshes.get(unit)
  const slot = bones.findIndex(v=>v.name===selector)
  assert.ok(slot>0)
  let world = [112,16,pod ? 64 : 96,1,0,0,0]
  for (const i of chain(bones,slot)) {
    const {name,rest} = bones[i]
    let local = scaled(rest)
    if (!pod && i===2) {
      const half = f(+spin/2)
      local = join([0,0,0,f(Math.cos(half)),0,0,f(Math.sin(half))],local)
    }
    const apply = (path,seconds) => {
      const action = actions.get(path)
      const k = action.tracks.indexOf(name)
      if (k<0) return
      const phase = f(f((action.frames-1)/action.seconds)*seconds)
      const delta = join(interpolate(action,k,phase),inv(rest))
      local = join(scaled(delta),local)
    }
    if (pod && opening!=='-') apply('/units/'+unit+'/'+unit+'_aopen.sca',+opening)
    if (elapsed!=='-') apply(upgrade.get(unit),+elapsed)
    world = join(local,world)
  }
  return [...world.slice(0,3),...rotate([0,0,1],world.slice(3))]
}

test('upgrades compose after the rotor or opening and keep the outgoing target until transfer', () => {
  const outgoing = []
  assert.equal(probes.length,47)
  for (const [trial,unit,tick,name,time,opening,spin,observed,target,previous] of probes) {
    const label = trial+' '+unit+' '+tick+' '+name
    const xyz = socket(unit,name,time,opening,spin)
    assert.deepEqual(xyz,decode(observed),label)
    if (target==='-') continue
    if (previous!=='-') assert.deepEqual(decode(target),decode(previous),label)
    if (target!==observed.split(' ').slice(0,3).join(' ')) {
      assert.notEqual(previous,'-',label)
      outgoing.push([trial,+tick])
    }
  }
  assert.deepEqual(outgoing,[['urb4202late',449],['urb4204',1092]])
})
