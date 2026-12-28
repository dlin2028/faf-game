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

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const read = path => readFileSync(new URL('../spec/'+path,import.meta.url),'utf8')
const changes = read('reproduction/sim-74-changes.tsv').trimEnd().split(/\r?\n/).slice(1)
  .map(line => line.split('\t'))
const routes = [
  ['ual0106'], ['uel0106-right','uel0106-left'], ['url0106'],
  ['url0107-12','url0107-13'], ['xsl0101'],
  ['ual0001'], ['uel0001'], ['url0001','url0001-gun'], ['xsl0001'],
  ['ual0301'], ['uel0301','uel0301-gun'], ['url0301'], ['xsl0301'],
].map(group => group.map(name => JSON.parse(read('v2/actions/'+name+'.json'))))
const model = id => '/units/'+id+'/'+id+'_lod0.scm'
const files = new Set(routes.flatMap(([a]) => [model(a.unit),a.clip]))

function subset(edition) {
  const found = new Map()
  for (const entry of designs(reference,edition))
    if (files.has(entry.path)) found.set(entry.path,entry)
  assert.equal(found.size,26)
  return found
}
const before = subset('sim-73'), after = subset('sim-74')
const mesh = ({design,lod,count}) => writeSCM(design,surface(design,lod,count),count)
const binary = ({frames,duration,motion}) => writeSCA(frames,duration,motion)

test('sim-74 replaces only the thirteen observed actions', () => {
  assert.deepEqual(changes.map(row => row[0]),routes.map(([a]) => 'content'+a.clip).sort())
})

for (const branches of routes) {
  const [{unit,clip,scale}] = branches
  const action = after.get(clip)
  const {motion,frames,duration} = action
  const shape = after.get(model(unit))
  const {design} = shape
  const controls = branches.flatMap(b => b.controls)

  test(unit+' keeps the model and makes the same walk with both writers', () => {
    assert.ok(mesh(shape).equals(mesh(before.get(model(unit)))))
    const generated = binary(action)
    assert.ok(!generated.equals(binary(before.get(clip))))
    assert.ok(generated.equals(encodeClip(clipRecord(clip,frames,duration,motion))))
    const [,size,digest] = changes.find(([p]) => p === 'content'+clip)
    assert.equal(generated.length,+size)
    assert.equal(hash('sha256',generated),digest)
    assert.equal(new Set(motion.map(t => t.name)).size,motion.length)
    for (const part of branches) {
      assert.equal(part.unit,unit)
      assert.equal(part.clip,clip)
      assert.equal(part.frames,frames)
      assert.equal(Math.fround(part.duration),duration)
      assert.equal(Math.fround(part.scale),Math.fround(scale))
    }
  })

  test(unit+' honors every signed sample, inherited exit and shared parent', () => {
    const tracks = new Map(motion.map(t => [t.name,t]))
    const seen = new Set([-1])
    for (const {name,slot,parent,rest,channels} of controls) {
      assert.ok(seen.has(parent) && !seen.has(slot))
      seen.add(slot)
      const bone = design.bones[slot]
      assert.equal(bone.name,name)
      assert.equal(bone.parent,parent)
      assert.deepEqual([...bone.local,...bone.rotation].map(Math.fround),rest.map(Math.fround))
      assert.equal(tracks.has(name),channels !== null,name)
      if (channels === null) continue
      for (let i=0; i<frames; i++) {
        const expected = channels.map(c => Math.fround(Array.isArray(c) ? c[i] : c))
        assert.deepEqual(tracks.get(name).sample(i/(frames-1)).map(Math.fround),expected,name+' '+i)
      }
    }
  })

  test(unit+' rejects a moved outlet or a changed contributor', () => {
    const check = bones => walkControls({...design,bones},clip,frames,duration,scale)
    const changed = (index,values) => {
      const bones = design.bones.slice()
      bones[index] = {...bones[index],...values}
      return bones
    }
    for (const {slot} of branches)
      assert.throws(() => check(changed(slot,{parent:-1})),/attachment/)
    const joint = controls.find(c => c.channels !== null)
    const local = design.bones[joint.slot].local.slice()
    local[2] += .01
    assert.throws(() => check(changed(joint.slot,{local})),/attachment/)
  })
}
