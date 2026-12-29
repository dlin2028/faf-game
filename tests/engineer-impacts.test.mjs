import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inv, join, rotate } from '../spec/v2/evaluate.mjs'
import { decode, table, weaponModels } from './helpers/weapon-models.mjs'

const f = Math.fround
const units = {
  uaa0101:.1, uaa0103:.125, uea0101:.08, uea0103:.125, ura0101:.07,
  xsa0101:.023, xsa0102:.05, xsa0103:.12, ual0105:.08, url0105:.09, xsl0105:.067,
}
const { meshes, clips, position } = weaponModels('sim-86',Object.keys(units))

test('Water effects and engineers use the measured numeric slots and signed local frames', () => {
  const seen = new Set()
  for (const [file,count] of [['impacts',30],['engineers',11]]) {
    const data = readFileSync(new URL('../spec/v2/'+file+'.tsv',import.meta.url),'utf8')
    const rows = data.trimEnd().split(/\r?\n/).slice(1)
    assert.equal(rows.length,count)
    for (const row of rows) {
      const [path,slot,parent,name,scale,bits,world,local] = row.split('\t')
      const unit = path.split('/')[2]
      const bone = meshes.get(unit)[+slot]
      assert.equal(bone.parent,+parent)
      assert.equal(bone.name,name)
      assert.equal(bone.i,+slot)
      assert.equal(+scale,f(units[unit]))
      assert.equal(decode(bits)[0],+scale)
      assert.deepEqual(bone.rest.slice(0,3),decode(local))
      assert.deepEqual(bone.rest.map((x,i)=>i<3 ? f(x*scale) : x),decode(world))
      seen.add(path+'#'+slot)
    }
  }
  assert.equal(seen.size,41)
})

test('T248 aircraft crossing the water preserve impact depth and signed orientation', () => {
  const samples = table('T248/impacts')
  assert.equal(samples.length,48)
  for (const r of samples) {
    const result = position(r.unit,+r.slot,units[r.unit],decode(r.bodyXYZ_WXYZ),{})
    assert.deepEqual(result.xyz,decode(r.xyz))
    assert.deepEqual(result.forward,decode(r.forward))
    assert.deepEqual(result.rotation,decode(r.derivedWXYZ))
  }
  const depth = (tick,slot) => {
    const r = samples.find(r=>r.case==='A01' && +r.tick===tick && +r.slot===slot)
    return f(decode(r.surface)[0]-decode(r.xyz)[1])
  }
  assert.equal(depth(3566,0),0)
  assert.equal(depth(3570,2),0.12088584899902344)
})

test('T249 both arm axes and the child muzzle follow the full construction turn', () => {
  const samples = table('T249/turn')
  assert.equal(samples.length,180)
  for (const [i,r] of samples.entries()) {
    assert.equal(+r.tick,2584+Math.floor(i/4))
    assert.equal(+r.slot,[0,1,2,4][i%4])
    const axes = {yaw:1,elevation:2,heading:decode(r.heading)[0],pitch:decode(r.pitch)[0]}
    const result = position('xsl0105',+r.slot,units.xsl0105,decode(r.bodyXYZ_WXYZ),axes)
    assert.deepEqual(result.xyz,decode(r.xyz))
    assert.deepEqual(result.forward,decode(r.forward))
  }
})

test('T250 the held opening affects both the transport socket and the numeric wake', () => {
  const bones = meshes.get('ual0105'), action = clips.get('ual0105')
  const track = action.tracks.indexOf(bones[0].name)
  assert.ok(track>=0)
  assert.equal(action.frames,51)
  assert.equal(action.seconds,f(5/3))
  assert.ok(!action.tracks.includes(bones[6].name) && !action.tracks.includes(bones[8].name))
  const root = bones[0].rest
  for (let i=0;i<action.frames;i++) assert.deepEqual(action.key(track,i),root)
  const active = join(join(action.key(track,0),inv(root)),root)
  assert.deepEqual(active.slice(3),decode('3f7ffffd 33b504f2 00000000 00000000'))
  const samples = table('T250/passenger')
  assert.equal(samples.length,35)
  for (const r of samples) {
    const origin = join(active,decode(r.bodyXYZ_WXYZ))
    const local = bones[+r.slot].rest.map((x,i)=>i<3 ? f(x*f(units.ual0105)) : x)
    const world = +r.slot ? join(local,origin) : origin
    assert.deepEqual(world.slice(0,3),decode(r.xyz))
    assert.deepEqual(world.slice(3),decode(r.derivedWXYZ))
    assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(r.forward))
  }
  const wake = samples.find(r=>r.case==='A08' && r.slot==='8')
  assert.equal(f(17.5-decode(wake.xyz)[1]),0.14586830139160156)
})
