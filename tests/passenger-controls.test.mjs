import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { passengerControls } from '../generators/model/passenger-controls.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { assetText, clipRecord } from '../tools/forms.mjs'
import { encodeClip } from '../spec/forms/reproduction/reproduce.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const pickups = ['ual0001','ual0301','uel0001','uel0106']
const passengers = [...pickups,'uel0303','drl0204','url0001','xsl0001','xsl0202','xsl0301','xsl0304']
const releases = ['drl0204','url0001','xsl0001','xsl0301']
const actions = passengers.flatMap(id => {
  const names = releases.includes(id) ? ['afold','aunfold'] : ['afold']
  return names.map(name => JSON.parse(readFileSync(
    new URL('../spec/v2/actions/'+id+'-'+name+'.json',import.meta.url))))
})
const models = new Set(actions.map(r => r.model))
function selected(edition) {
  const entries = new Map()
  for (const e of designs(reference,edition)) {
    const id = e.path.split('/')[2]
    if (models.has(e.path) || (passengers.includes(id) && /_a(un)?fold\.sca$/.test(e.path)))
      entries.set(e.path,e)
  }
  return entries
}
const before = selected('sim-75'), after = selected('sim-76')
const bytes = ({motion,frames,duration}) => writeSCA(frames,duration,motion)
const single = track => writeSCA(track.frames,track.duration,[track.channel])

test('only the eleven folds and four selected releases change on these passengers', () => {
  assert.deepEqual([...after.keys()],[...before.keys()])
  const changed = []
  for (const [path,action] of after)
    if (action.motion && !bytes(action).equals(bytes(before.get(path)))) changed.push(path)
  assert.deepEqual(changed.sort(),actions.map(r => r.clip).sort())
})

for (const record of actions) {
  const {clip,model,unit,scale,slot} = record
  const entry = after.get(clip)
  const {motion,frames,duration} = entry
  const {design} = after.get(model)
  const {bones} = design
  const previous = before.get(clip).motion

  test(clip+' keeps signed rest, active constants, passive slots and both endpoints', () => {
    const data = bytes(entry)
    const form = JSON.parse(assetText(clipRecord(clip,frames,duration,motion)))
    assert.ok(data.equals(encodeClip(form)))
    assert.equal(frames,record.frames)
    assert.equal(duration,record.duration)
    assert.equal(bones[slot].name,'AttachPoint')
    const labels = motion.map(m => m.name)
    assert.equal(new Set(labels).size,labels.length)
    const seen = new Set([-1])
    for (const {slot,parent,name,rest,channels} of record.controls) {
      assert.ok(seen.has(parent) && !seen.has(slot))
      seen.add(slot)
      const bone = bones[slot]
      assert.equal(bone.name,name)
      assert.equal(bone.parent,parent)
      assert.deepEqual([...bone.local,...bone.rotation].map(Math.fround),rest.map(Math.fround))
      const index = labels.indexOf(name)
      assert.equal(index >= 0,channels !== null,name)
      if (channels === null) continue
      for (let i=0;i<frames;i++) {
        const offset = data.readUInt32LE(28)+36+28*index+i*(8+28*motion.length)
        const values = Array.from({length:7},(_,j) => data.readFloatLE(offset+4*j))
        const expected = channels.map(c => Math.fround(Array.isArray(c) ? c[i] : c))
        assert.deepEqual(values,expected,name+' '+i)
      }
    }
  })

  test(clip+' preserves independent supports and unresolved selectors', () => {
    const prior = previous.map(t => t.name)
    if (unit === 'url0001') prior.push('Torso','Center_Turret')
    assert.deepEqual(motion.map(t => t.name),prior)
    const affected = new Set(record.controls.filter(c => c.channels !== null).map(c => c.name))
    for (const [i,channel] of previous.entries()) {
      if (affected.has(channel.name)) continue
      assert.ok(single({frames,duration,channel}).equals(single({frames,duration,channel:motion[i]})))
    }
    if (!pickups.includes(unit)) return
    const changes = []
    for (let i=0;i<frames;i++) {
      const t = i/(frames-1)
      const a = previous[0].sample(t), b = motion[0].sample(t)
      if (a.some((v,j) => !Object.is(Math.fround(v),Math.fround(b[j])))) changes.push(i)
    }
    assert.deepEqual(changes,Array.from({length:15},(_,i) => i+1))
  })

  test(clip+' rejects the wrong clock, scale, selector and signed bind', () => {
    const run = (bones,seconds=duration,size=scale) =>
      passengerControls({...design,bones},clip,frames,seconds,{attachment:slot,scale:size},previous)
    assert.throws(() => run(bones,duration+.01),/input/)
    assert.throws(() => run(bones,duration,scale*2),/input/)
    assert.throws(() => run(bones.with(slot,{...bones[slot],name:'Attachpoint'})),/branch/)
    const local = bones[0].local.slice()
    local[0] = local[0] === 0 ? -local[0] : local[0]+.001
    assert.throws(() => run(bones.with(0,{...bones[0],local})),/branch/)
  })
}
