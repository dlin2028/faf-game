import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { edition } from '../spec/forms/editions.mjs'
import { chain, compose, interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const data = name => table('T540/' + name)
const files = data('files').filter(r => r.layer === 'w-all')
const actions = new Map(data('actions').map(a => [a.group,a]))
const before = simulationFrames('sim-112')
const after = simulationFrames('sim-113')
const sha = bytes => hash('sha256',bytes)
const action = (provider,group) => {
  const {id,clip} = actions.get(group)
  return provider.action(id,clip.split('/').at(-1).slice(id.length+1,-4))
}

function digest(a,name) {
  const track = a.tracks.indexOf(name)
  if (track < 0) return '-'
  const binary = Buffer.alloc(28*a.frames)
  for (let i=0;i<a.frames;i++) a.key(track,i).forEach((x,j) => binary.writeFloatLE(x,i*28+j*4))
  return sha(binary)
}

test('T542 preserves geometry and every unrelated record and authenticates all 69 changed bindings', () => {
  const prior = edition('sim-112'), current = edition('sim-113')
  assert.equal(files.length,8)
  assert.deepEqual(table('../../reproduction/sim-113-changes'),
    files.map(({path,bytes,sha256}) => ({ path:'content'+path,bytes,sha256 })))
  const other = source => source.trimEnd().split('\n').filter(line => !files.some(row => row.path === JSON.parse(line).path))
  for (const type of ['meshes','clips']) assert(other(prior[type]).join('\n') === other(current[type]).join('\n'))
  for (const file of files) {
    assert.equal(sha(after.bytes(file.path)),file.sha256)
    assert.notEqual(sha(before.bytes(file.path)),file.sha256)
  }
  const body = forms => JSON.parse(forms.meshes.split('\n').find(s => s.includes('/xrl0302/xrl0302_lod0.scm')))
  const oldBody = body(prior), newBody = body(current)
  assert.deepEqual(newBody.parts,oldBody.parts)
  const rest = data('hold')
  const a = after.rig('xrl0302'), b = before.rig('xrl0302')
  for (const [i,point] of a.entries()) {
    assert.equal(point.parent,b[i].parent)
    assert.equal(point.name,b[i].name)
    assert.deepEqual(point.rest,decode(rest[i].refRest))
    assert.deepEqual(b[i].rest,decode(rest[i].sim112Rest))
    if (i < 3 || i === 10) assert.deepEqual(newBody.joints[i],oldBody.joints[i])
    else {
      assert.notDeepEqual(point.rest.slice(0,3),b[i].rest.slice(0,3))
      if (i >= 6) assert.deepEqual(point.rest.slice(3),b[i].rest.slice(3))
    }
  }
  const measured = data('inputs')
  const changed = data('bindings').filter(r => r.changed === '1')
  assert.deepEqual([measured.length,changed.length,data('values').length],[69,69,68])
  assert.deepEqual(changed.map(r => [actions.get(r.group).clip,r.slot,r.refSha256]),
    measured.map(r => [r.clip,r.slot,r.refSha256]))
  for (const [group,rows] of Map.groupBy(data('bindings'),r => r.group)) {
    const original = action(before,group), updated = action(after,group)
    const { id,frames,secondsBits } = actions.get(group)
    assert.deepEqual([updated.frames,updated.seconds],[+frames,...decode(secondsBits)])
    assert.deepEqual([updated.frames,updated.seconds],[original.frames,original.seconds])
    const added = rows.filter(r => r.sim112Track === '-1' && r.changed === '1')
    assert.deepEqual(updated.tracks,[...original.tracks,...added.map(b => b.selector)])
    for (const r of rows) {
      const point = after.rig(id)[+r.slot]
      assert.deepEqual([point.name,point.parent],[r.selector,+r.parent])
      assert.equal(original.tracks.indexOf(point.name),+r.sim112Track)
      assert.equal(digest(original,point.name),r.sim112Sha256)
      assert.equal(digest(updated,point.name),r.refSha256)
    }
    for (const name of original.tracks) if (!rows.some(r => r.selector === name && r.changed === '1'))
      assert.equal(digest(updated,name),digest(original,name))
  }
})

const pitch = decode('3f800000 b80dc000 00000000 00000000')
const axis = { xsl0305:1, xrl0305:18, xsl0101:4 }
const f = Math.fround

function layer(row,which,provider) {
  const walk = which === 'action'
  const group = walk ? '336' : row[which+'Group']
  const word = walk ? row.phaseBits : row[which+'Phase']
  if (group === '-' || word === '-') return
  const a = action(provider,group)
  const [at] = decode(word)
  if (!walk) {
    const [time,,duration] = decode(row[which+'TimeRateDuration'])
    assert.equal(duration,a.seconds)
    assert.equal(f(time * f((a.frames-1)/duration)),at)
  }
  return { a,at }
}

function observe(row,oldWalk=false,omitPitch=false) {
  const check = !oldWalk && !omitPitch
  const walk = row.phaseBits !== undefined
  const id = walk ? 'xrl0302' : row.id.split('-')[2]
  const rig = after.rig(id)
  const layers = (walk ? ['action'] : ['fold','death']).map(kind =>
    [kind,layer(row,kind,oldWalk ? before : after)])
  let world = decode(row.bodyXYZ_WXYZ)
  for (const i of chain(rig,+row.slot)) {
    const {rest,name,parent} = rig[i]
    const inspect = check && i === +row.slot
    let local = scaled(id,rest)
    if (inspect) {
      assert.equal(parent,+row.parent)
      assert.deepEqual(world,decode(row.inputParentWorld))
      assert.deepEqual(local,decode(row.scaledRest))
    }
    for (const [kind,source] of layers) {
      const stage = kind[0].toUpperCase()+kind.slice(1)
      const channel = source ? source.a.tracks.indexOf(name) : -1
      if (channel >= 0) {
        const key = interpolate(source.a,channel,source.at)
        const delta = scaled(id,join(key,inv(rest)))
        if (inspect) {
          assert.deepEqual(key,decode(row[kind+'Key']))
          assert.deepEqual(delta,decode(row['scaled'+stage+'Delta']))
        }
        local = join(delta,local)
      } else if (inspect) {
        assert.equal(row[kind+'Key'],'-')
        assert.equal(row['scaled'+stage+'Delta'],'-')
      }
      if (inspect) assert.deepEqual(local,decode(row['after'+stage]))
    }
    if (!walk) {
      if (axis[id] === i) {
        if (inspect) assert.deepEqual(decode(row.pitchDelta),pitch)
        if (!omitPitch) local = [...local.slice(0,3),...compose(pitch,local.slice(3))]
      } else if (inspect) assert.equal(row.pitchDelta,'-')
      if (inspect) assert.deepEqual(local,decode(row.afterPitch))
    }
    world = join(local,world)
  }
  if (check) assert.deepEqual(world,decode(row.calculatedWorldXYZ_WXYZ))
  return [...world.slice(0,3),...rotate([0,0,1],world.slice(3))]
}

const expected = row => [...decode(row.measuredXYZ),...decode(row.measuredForward)]
test('T542 restores the walk interval with fixed rest and detects the previous motion at every affected slot', () => {
  const stages = data('walk-stages'), phases = data('walk-phases')
  assert.equal(stages.length,154)
  const changed = []
  for (const row of stages) {
    assert.equal(row.phaseBits,phases[+row.tick-15].phaseBits)
    const actual = observe(row), old = observe(row,true)
    assert.deepEqual(actual,expected(row))
    assert.deepEqual(old,[...decode(row.bothDiagnosticXYZ),...decode(row.bothDiagnosticForward)])
    if (old.some((n,i) => !Object.is(n,actual[i]))) changed.push([+row.tick,+row.slot])
  }
  assert.deepEqual(changed,Array.from({length:12},(_,i) => Array.from({length:9},(_,j) => [16+i,j+1])).flat())
  assert.equal(phases[1].status,'snapped-representative')
})

test('T542 checks the local stages, holds, pitch order and consumer readings on all four models', () => {
  const stages = data('stages')
  assert.equal(stages.length,400)
  assert.equal(stages.filter(row => row.role !== 'periodic').length,46)
  const sensitive = new Set()
  for (const row of stages) {
    const goal = expected(row)
    assert.deepEqual(observe(row),goal)
    if (observe(row,false,true).some((v,i) => !Object.is(v,goal[i]))) sensitive.add(row.id.split('-')[2])
  }
  assert.deepEqual([...sensitive].sort(),Object.keys(axis).sort())
  assert.deepEqual(data('hold-fit').map(r => [+r.exact,+r.total]),[[2222,2222],[2222,2222],[2,2222]])
})
