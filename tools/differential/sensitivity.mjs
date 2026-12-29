import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkedFile, freshDirectory, hashFile, sha256 } from '../files.mjs'
import { model } from '../../spec/v2/evaluate.mjs'

const fixtures = new Map([
  ['uas0305',new Map([[16,'Muzzle_01']])],
  ['ura0302',new Map([[0,'URA0302']])],
  ['uel0208',new Map([[5,'Turret_Barrel'],[13,'Turret_Muzzle_01']])],
  ['ual0301',new Map([[9,'Leg_Left_B03'],[19,'Arm_Left_Muzzle']])],
  ['uel0106',new Map([[17,'Arm_Right_Muzzle'],[18,'Arm_Left_Muzzle']])],
])

// Only generated test copies are eligible. Changing the local, leaving the
// inverse bind alone, also checks which data the simulation actually reads.
export function perturb(bytes, slot, actor='ual0301') {
  const points=fixtures.get(actor)
  assert(points?.has(slot),'unsupported mutation')
  const changed = Buffer.from(bytes)
  const joints = model(changed)
  assert.equal(joints[slot]?.name,points.get(slot))
  const offset = changed.readUInt32LE(8) + slot*108 + 68
  const value = joints[slot].rest[1]
  const replacement = Math.fround(value + 0.125)
  assert(Number.isFinite(replacement) && replacement!==value)
  changed.writeFloatLE(replacement,offset)
  joints[slot].rest[1] = replacement
  assert.deepEqual(model(changed),joints)
  return { changed, value, replacement }
}

export function mutation({ kit, pin, base, slot, path, actor='ual0301' }) {
  assert(fixtures.get(actor)?.has(slot),'unsupported mutation')
  const unit='/units/'+actor+'/'+actor+'_lod0.scm'
  const manifest = readFileSync(checkedFile(kit,'manifest.json'))
  assert.equal(sha256(manifest),pin)
  const installed = JSON.parse(manifest).files.find(f=>f.path==='content'+unit)
  assert(installed?.source==='models','mutation requires a generated model')
  const dir = freshDirectory(path,[kit,...(base ? [base.path] : [])])
  const names = new Set()
  const rows = []
  let before, after
  let inventory = [[unit,installed.bytes,installed.sha256]]
  if (base) {
    const list = readFileSync(base.path+'.json')
    assert.equal(sha256(list),base.digest)
    inventory = JSON.parse(list)
  }
  for (const [name,bytes,digest] of inventory) {
    assert.match(name,/^\/units\/[a-z0-9_]+\/[a-z0-9_]+\.sc[am]$/)
    assert(!names.has(name))
    names.add(name)
    const rel = name.slice(1)
    const source = checkedFile(base?.path ?? join(kit,'content'),rel)
    let data = readFileSync(source)
    assert.equal(data.length,bytes)
    assert.equal(sha256(data),digest)
    if (name===unit) {
      const change = perturb(data,slot,actor)
      data = change.changed
      before = change.value
      after = change.replacement
    }
    mkdirSync(join(dir,rel,'..'),{recursive:true})
    writeFileSync(join(dir,rel),data,{flag:'wx'})
    assert.equal(hashFile(source).sha256,digest)
    rows.push([name,data.length,sha256(data)])
  }
  assert(names.has(unit))
  const text = JSON.stringify(rows)+'\n'
  writeFileSync(dir+'.json',text,{flag:'wx'})
  return { path:dir, digest:sha256(text), control:base?.digest ?? null, unit, slot, before, after }
}

export function sensitivity(control, variant, change) {
  assert.equal(control.overlay,change.control)
  assert.equal(variant.overlay,change.digest)
  assert.equal(variant.candidate,control.candidate)
  assert.equal(variant.manifest,control.manifest)
  assert.equal(variant.replay,control.replay)
  assert.deepEqual(variant.job,control.job)
  const active = variant.reads.candidate.some(r=>r.path===change.unit && r.provider==='diagnostic')
  const observed = variant.streams.state.live.different || variant.streams.checks.live.different ||
    variant.events.different || variant.streams.entries.live.different || variant.streams.views.live.different
  const state = !active ? 'unobserved' : !control.live || control.events.different ? 'control-failed' :
    observed ? 'detected' : 'survived'
  const actor=change.unit.split('/')[2]
  const point = variant.events.points?.[actor+'/'+change.slot]
  const targets=variant.events.fire?.find(r=>r.id===actor)
  const selections=targets?.mounts.flatMap(m=>m.selectors.map(s=>({
    index:m.index,selector:s.selector,slot:s.route.at(-1),calls:s.calls,
    births:s.births,changed:s.events?.birth?.different,first:s.events?.birth?.first
  })))
  const births = variant.job.kind==='arms' && change.slot===19 ? variant.events.byStage.birth : undefined
  return { case:control.job.id, state, unit:change.unit, slot:change.slot,
    before:change.before, after:change.after, first:variant.events.first ?? variant.first,
    firstLive:variant.first ?? null, slotSamples:point ?? null, births:births ?? null,
    ...(selections ? {selections} : {}) }
}
