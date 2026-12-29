import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkedFile, freshDirectory, hashFile, sha256 } from '../files.mjs'
import { model } from '../../spec/v2/evaluate.mjs'

const unit = '/units/ual0301/ual0301_lod0.scm'
const points = new Map([[9,'Leg_Left_B03'],[19,'Arm_Left_Muzzle']])

// Only generated test copies are eligible. Changing the local, leaving the
// inverse bind alone, also checks which data the simulation actually reads.
export function perturb(bytes, slot) {
  assert(points.has(slot))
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

export function mutation({ kit, pin, base, slot, path }) {
  const manifest = readFileSync(checkedFile(kit,'manifest.json'))
  assert.equal(sha256(manifest),pin)
  const installed = JSON.parse(manifest).files.find(f=>f.path==='content'+unit)
  assert(installed)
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
      const change = perturb(data,slot)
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
  const point = variant.events.points?.['ual0301/'+change.slot]
  const births = variant.job.kind==='arms' && change.slot===19 ? variant.events.byStage.birth : undefined
  return { case:control.job.id, state, unit:change.unit, slot:change.slot,
    before:change.before, after:change.after, first:variant.events.first ?? variant.first,
    firstLive:variant.first ?? null, slotSamples:point ?? null, births:births ?? null }
}
