import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { contactMotion } from '../generators/model/contact-actions.mjs'
import { navalInputs } from '../generators/model/naval-controls.mjs'
import { writeSCA } from '../generators/model/format.mjs'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { clip } from '../spec/v2/evaluate.mjs'
import { inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const previous = simulationFrames('sim-92')
const current = simulationFrames('sim-93')
const load = (name,root)=>root ? table(name) : inventory(name)
const plans = navalInputs(load)
const groups = new Map(inventory('actions').map(r=>[r.group,r]))
const controls = Object.groupBy(inventory('controls'),r=>r.key)

function signed(c,name) {
  const track = c.tracks.indexOf(name)
  assert(track>=0,name)
  const bytes = Buffer.alloc(c.frames*28)
  for (let i=0;i<c.frames;i++)
    c.key(track,i).forEach((v,k)=>bytes.writeFloatLE(v,i*28+k*4))
  return hash('sha256',bytes)
}

test('T375 limits additions to six measured loads with exact clocks and owners',()=>{
  assert.equal(plans.additions.size,6)
  const loads = table('T375/loads')
  const timing = table('T375/animation-timing')
  assert.deepEqual(new Set(timing.map(row=>row.vpath)),plans.additions)
  for (const row of timing) {
    const {vpath:path,read_in} = row
    const action = groups.get(plans.sources.get(path))
    const receipts = loads.filter(r=>r.vpath===path)
    assert.deepEqual(receipts.map(r=>r.stage+'-'+r.job),read_in.split(','))
    for (const r of receipts) {
      assert.equal(r.group,action.group)
      assert.equal(r.provider,action.provider)
      const evidence = table(r.stage+'/'+(r.stage==='T360'?'actions':'loads'))
      assert(evidence.some(e=>(e.case??e.job)===r.job && (e.clip??e.path)===path &&
        (e.eligibleGroup??e.group)===r.group && (e.reads??e.count)===r.reads &&
        (e.nativeSHA256??e.recordingSHA256)===r.recordingSHA256 && e.accessSHA256===r.accessSHA256))
    }
    assert.equal(previous.bytes(path),null)
    const n = +row.frame_count, duration = +row.duration_seconds
    assert.equal(n,+action.frames)
    assert.equal(duration,decode(action.secondsBits)[0])
    const motion = contactMotion(path,n,duration,'sim-93')
    assert(writeSCA(n,duration,motion).equals(current.bytes(path)))
    assert.throws(()=>contactMotion(path,n-1,duration,'sim-93'),/clock/)
    assert.throws(()=>contactMotion(path,n,duration/2,'sim-93'),/clock/)
  }
  const shared = groups.get('389').clip
  assert.equal(groups.get('67').clip,shared)
  assert.equal(plans.sources.get(shared),'67')
  const other = current.rig('xsb3202')
  assert.deepEqual(other,previous.rig('xsb3202'))
  assert.equal(clip(current.bytes(shared)).tracks.filter(name=>other.some(p=>p.name===name)).length,0)
})

test('T375 checks signed local frames and retains every unrelated binding',()=>{
  const models = Map.groupBy(plans.anchors,r=>r.id)
  assert.equal(models.size,15)
  assert.equal(plans.anchors.length,153)
  for (const [id,anchors] of models) {
    const rig = current.rig(id), old = previous.rig(id)
    const edited = new Map(anchors.map(r=>[+r.slot,r]))
    assert.equal(rig.length,old.length)
    for (const [i,point] of rig.entries()) {
      if (!edited.has(i)) {
        assert.deepEqual(point,old[i],id+' '+i)
        continue
      }
      const r = edited.get(i), source = controls[id][i]
      assert.equal(point.name,r.name)
      assert.equal(point.parent,+source.parent)
      assert.deepEqual(point.rest,decode(source.XYZ_WXYZ))
    }
  }
  const mixed = ['T368/all-mixed','T368/active-mixed','T371/mixed','T373/mixed'].flatMap(table)
  const retained = new Set(inventory('roster').filter(r=>r.provider.endsWith('.nx2')).map(r=>r.id))
  let undisclosed = 0
  const actions = Map.groupBy(plans.bindings,r=>r.clip)
  assert.equal(actions.size,45)
  assert.equal(plans.bindings.length,575)
  for (const [path,bindings] of actions) {
    const changed = clip(current.bytes(path))
    const group = groups.get(plans.sources.get(path))
    const rig = current.rig(group.id)
    const old = plans.additions.has(path) ? undefined : clip(previous.bytes(path))
    const names = new Set(old?.tracks)
    const edited = new Set()
    for (const {slot,name,sha256} of bindings) {
      if (rig[+slot].name==='-') {
        // Retained models can omit a selector from the public roster.
        // Require a paired numeric binding with this exact generated clip.
        assert(retained.has(group.id))
        const pin = hash('sha256',current.bytes(path))
        assert(mixed.some(r=>r.group===group.group && r.slot===slot &&
          r.pin===pin && r.comparison==='exact'),path+' '+slot)
        undisclosed++
      } else assert.equal(rig[+slot].name,name,path+' '+slot)
      assert.equal(signed(changed,name),sha256,path+' '+name)
      assert(!edited.has(name))
      edited.add(name)
      names.add(name)
    }
    assert.deepEqual(changed.tracks,[...names],path)
    for (const name of old?.tracks??[])
      if (!edited.has(name)) assert.equal(signed(changed,name),signed(old,name),path+' '+name)
  }
  assert.equal(undisclosed,21)
})

test('T375 rejects an incorrect parent, missing read and a re-signed sample',()=>{
  const altered = (key,replace)=>()=>navalInputs((name,root)=>{
    const result = load(name,root)
    return name===key ? replace(result) : result
  })
  assert.throws(altered('T366/orb-anchors',rows=>{
    rows[2].parent='1'
    return rows
  }),/local frame/)
  assert.throws(altered('T375/loads',rows=>{
    rows[0].reads='0'
    return rows
  }),/Unobserved/)
  const vpath = groups.get('15').clip
  const buffer = Buffer.from(current.bytes(vpath))
  const parsed = clip(buffer)
  const entry = {vpath,version:5,frame_count:parsed.frames,duration_seconds:parsed.seconds}
  checkSca(entry,buffer,'sim-93')
  const i = parsed.tracks.indexOf('Lug4')
  assert(i>=0)
  const cursor = buffer.readUInt32LE(28)+36+28*i
  for (let j=12;j<28;j+=4) buffer[cursor+j+3]^=128
  assert.throws(()=>checkSca(entry,buffer,'sim-93'),/signed rotation channel mismatch/)
})

test('T365 reproduces both held controllers before the S53 water decision',()=>{
  const id = 'ura0104'
  const stages = table('T365/ura0104-stages')
  assert.equal(stages.length,16)
  for (const r of stages) {
    const kit = r.variant==='reference' ? current : previous
    const body = decode(r.bodyXYZ_WXYZ), slot = +r.slot
    const open = [kit.action(id,'aopen'),60]
    const land = [kit.action(id,'aland'),0]
    const evaluate = layers=>kit.evaluate(id,slot,body,layers)
    assert.deepEqual(scaled(id,kit.rig(id)[slot].rest),decode(r.scaledRestXYZ_WXYZ))
    assert.deepEqual(evaluate([open]).local,decode(r.afterOpenXYZ_WXYZ))
    const result = evaluate([open,land])
    assert.deepEqual(result.local,decode(r.afterLandXYZ_WXYZ))
    assert.deepEqual(result.local,decode(r.savedLocalXYZ_WXYZ))
    assert.deepEqual(result.world,decode(r.composedXYZ_WXYZ))
    if (slot===18 && kit===current) assert.notDeepEqual(result.local,evaluate([land,open]).local)
    if (slot===26) {
      const reference = kit===current
      assert.equal(result.world[1]<30,reference)
      if (reference) {
        // Changing one action retains the other controller's sim-92 tracks.
        const landingOnly = evaluate([[previous.action(id,'aopen'),60],land])
        const openingOnly = evaluate([open,[previous.action(id,'aland'),0]])
        assert.equal(landingOnly.world[1],result.world[1])
        assert.notDeepEqual(landingOnly.local,result.local)
        assert.equal(openingOnly.world[1],30.148595809936523)
      }
    }
  }
})
