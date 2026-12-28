import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { hash } from 'node:crypto'
import { designs } from '../generators/models.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { walkControls } from '../generators/model/walk-controls.mjs'
import { clipRecord } from '../tools/forms.mjs'
import { encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { points, interpolate, verifyMotion } from '../spec/v2/evaluate.mjs'
import pod from '../spec/v2/actions/uel0301.json' with { type:'json' }

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const changes = readFileSync(new URL('../spec/reproduction/sim-72-changes.tsv',import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(line => line.split('\t'))
const selected = new Set(points.flatMap(p => [p.model,p.clip]))
function files(edition) {
  const set = new Map()
  for (const row of designs(reference,edition))
    if (selected.has(row.path)) set.set(row.path,row)
  assert.equal(set.size,8)
  return set
}
const previous = files('sim-71'), current = files('sim-72')
const mesh = ({design,lod,count}) => writeSCM(design,surface(design,lod,count),count)
const clip = ({frames,duration,motion}) => writeSCA(frames,duration,motion)

const checks = {
  uel0301:{active:39,aimed:0,rows:156},
  ual0401:{active:41,aimed:52,rows:156},
  url0001:{active:46,aimed:0,rows:156},
  url0402:{active:47,aimed:52,rows:208},
}

test('the sim-72 ledger replaces only the four observed walks', () => {
  assert.deepEqual(changes.map(row => row[0]),points.map(p => 'content'+p.clip).sort())
})

for (const point of points) {
  const {unit,model,clip:path} = point
  const {frames,duration,motion} = current.get(path)
  const design = current.get(model).design
  const walk = clip(current.get(path))
  const shape = mesh(current.get(model))

  test(unit+' retains the model and bindings and both writers reproduce the new walk', () => {
    assert.ok(shape.equals(mesh(previous.get(model))))
    const prior = previous.get(path)
    assert.deepEqual(motion.map(t=>t.name),prior.motion.map(t=>t.name))
    assert.ok(!walk.equals(clip(prior)))
    const [,bytes,sha] = changes.find(row => row[0] === 'content'+path)
    assert.equal(walk.length,+bytes)
    assert.equal(hash('sha256',walk),sha)
    assert.ok(walk.equals(encodeClip(clipRecord(path,frames,duration,motion))))
  })

  test(unit+' reproduces all measured positions and directions at the script clock', () => {
    assert.deepEqual(verifyMotion(point,shape,walk),checks[unit])
  })

  test(unit+' uses exact writer phases and rejects a wrong binding or timing', () => {
    const scale = +point.scale
    const sample = walkControls(design,path,frames,duration,scale)
    assert.equal(walkControls({...design,edition:'sim-71'},path,frames,duration,scale),undefined)
    assert.throws(() => walkControls(design,path+'x',frames,duration,scale),/parameters/)
    assert.throws(() => walkControls(design,path,frames+1,duration,scale),/parameters/)
    assert.throws(() => walkControls(design,path,frames,duration*2,scale),/parameters/)
    assert.throws(() => walkControls(design,path,frames,duration,scale*2),/parameters/)
    assert.throws(() => sample(.5/(frames-1)),/integral/)
    const bones = design.bones.slice()
    bones[point.slot] = {...bones[point.slot],parent:-1}
    assert.throws(() => walkControls({...design,bones},path,frames,duration,scale),/attachment/)
    const tracks = new Map(motion.map(t=>[t.name,t]))
    if (unit === 'uel0301') assert.ok(!tracks.has(point.selector))
    for (let i=0; i<frames; i++) {
      const t = i/(frames-1)
      for (const [slot,values] of sample(t)) {
        const track = tracks.get(design.bones[slot].name)
        assert.deepEqual(track.sample(t).map(Math.fround),values)
      }
    }
    for (const [slot,start] of sample(0)) {
      const end = sample(1).get(slot)
      if (unit === 'url0402') assert.notDeepEqual(start,end)
      else assert.deepEqual(start,end)
    }
  })
}

test('the pod inherits motion and its root and torso require numeric tracks', () => {
  const design = current.get(points.find(p=>p.unit==='uel0301').model).design
  const validate = () => walkControls(design,pod.clip,pod.frames,pod.duration,pod.scale)
  const intact = pod.controls
  try {
    pod.controls = structuredClone(intact)
    pod.controls[0].channels = null
    assert.throws(validate,/binding/)
    pod.controls = structuredClone(intact)
    pod.controls[2].channels = pod.controls[0].channels
    assert.throws(validate,/binding/)
    pod.controls = structuredClone(intact)
    pod.controls[0].channels[0] = null
    assert.throws(validate,/sample count/)
  } finally {
    pod.controls = intact
  }
})

test('fractional playback uses endpoint tolerances, the short arc and the terminal sample', () => {
  const a = [1,0,0,1,0,0,0], b = [3,2,0,-1,0,0,0]
  const action = {frames:2,key:(_,index) => [a,b][index]}
  assert.deepEqual(interpolate(action,0,.0009),a)
  assert.deepEqual(interpolate(action,0,.9991),b)
  assert.deepEqual(interpolate(action,0,1),b)
  assert.deepEqual(interpolate(action,0,.5),[2,1,0,1,0,0,0])
  b[3] = 1
  b[4] = 1e-7
  assert.deepEqual(interpolate(action,0,.5).slice(3),a.slice(3))
})
