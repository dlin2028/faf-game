import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { designs } from '../../generators/models.mjs'
import { writeSCA } from '../../generators/model/format.mjs'
import { edition } from '../../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../../spec/forms/reproduction/reproduce.mjs'
import { clip, model } from '../../spec/v2/evaluate.mjs'
import { ref, table } from './weapon-models.mjs'

function sampleHash(action, name) {
  const track = action.tracks.indexOf(name)
  if (track < 0) return '-'
  assert.equal(action.tracks.lastIndexOf(name), track)
  const bytes = Buffer.alloc(28 * action.frames)
  for (let i = 0; i < action.frames; i++) {
    action.key(track, i).forEach((x,j) => bytes.writeFloatLE(x, i * 28 + j * 4))
  }
  return hash('sha256', bytes)
}

function words(values) {
  const buf = Buffer.alloc(4)
  return values.map(v => { buf.writeFloatBE(v); return buf.toString('hex') }).join(' ')
}

function compareChannels(prior, current, mesh, rows) {
  const removed = new Set(), appended = [], edited = new Set()
  for (const r of rows) {
    const { name, parent, rest } = mesh[+r.slot]
    assert.equal(+r.frames, current.frames)
    assert.equal(r.secondsBits, words([current.seconds]))
    assert.deepEqual([name,parent,words(rest)], [r.selector,+r.parent,r.restXYZ_WXYZ])
    assert(!edited.has(name))
    edited.add(name)
    assert.equal(prior.tracks.indexOf(name), +r.previous)
    assert.equal(sampleHash(prior, name), r.priorSha256)
    assert.equal(sampleHash(current, name), r.refSha256)
    if (r.op === 'omit') removed.add(name)
    else if (r.op === 'append') appended.push(name)
    else assert.equal(r.op, 'replace')
  }
  assert.deepEqual(current.tracks, [...prior.tracks.filter(n => !removed.has(n)), ...appended])
  for (const name of prior.tracks) {
    if (!edited.has(name)) assert.equal(sampleHash(current, name), sampleHash(prior, name))
  }
}

export function checkChanges(revision, controls) {
  const name = 'sim-' + revision
  const before = edition('sim-' + (revision - 1)), now = edition(name)
  assert(before.meshes === now.meshes)
  const rows = Map.groupBy(controls, r => r.clip)
  const listed = table('../../reproduction/' + name + '-changes')
  assert.deepEqual(listed.map(r => r.path), [...rows.keys()].map(p => 'content' + p).sort())
  const changes = new Map(), prior = before.clips.trimEnd().split('\n')
  const after = now.clips.trimEnd().split('\n')
  assert.equal(after.length, prior.length)
  for (const [i,line] of after.entries()) {
    if (line === prior[i]) continue
    const old = JSON.parse(prior[i]), next = JSON.parse(line)
    assert.deepEqual({...next, tracks:old.tracks}, old)
    assert(!changes.has(next.path))
    changes.set(next.path, {old,next})
  }
  assert.deepEqual(new Set(changes.keys()), new Set(rows.keys()))
  const outputs = new Map()
  const meshes = now.meshes.split('\n')
  for (const generated of designs(ref, name)) {
    const { path, frames, duration, motion } = generated
    if (!changes.has(path)) continue
    const { old, next } = changes.get(path)
    const bytes = writeSCA(frames, duration, motion)
    assert(bytes.equals(encodeClip(next)))
    const match = listed.find(r => r.path === 'content' + path)
    assert.deepEqual([bytes.length, hash('sha256',bytes)], [+match.bytes, match.sha256])
    const input = rows.get(path)
    const mesh = model(encodeMesh(JSON.parse(meshes.find(s => s.includes(input[0].model)))))
    const current = clip(bytes)
    compareChannels(clip(encodeClip(old)), current, mesh, input)
    outputs.set(input[0].group, current)
    changes.delete(path)
  }
  assert.equal(changes.size, 0)
  return outputs
}
