import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCM } from '../generators/model/format.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { join, compose, rotate } from '../spec/v2/evaluate.mjs'
import air from '../spec/inventory/air-and-artillery.json' with { type:'json' }
import batteries from '../spec/inventory/uef-emplacements.json' with { type:'json' }
import heavyTank from '../spec/inventory/paired-tank.json' with { type:'json' }

const layout = {...air,...batteries,...heavyTank}
const launches = readFileSync(new URL('../spec/v2/data/weapon-launches.tsv',import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(line => line.split('\t'))
const decode = words => words.split(' ').map(s => Buffer.from(s,'hex').readFloatBE())
const f = Math.fround
const inputs = {
  uea0102:{scale:.075, yaw:5, pitch:5, weights:[0,5], exits:[5], shots:8},
  uel0103:{scale:.065, yaw:1, pitch:2, weights:[0,1,2,3], exits:[7], shots:3},
  uel0104:{scale:.065, yaw:1, pitch:2, weights:[0,1,2], exits:[6,7], shots:12},
  uel0202:{scale:.09, yaw:1, pitch:2, weights:[0,1,2], exits:[6,7], shots:2},
  ueb2101:{scale:.13, yaw:1, pitch:2, weights:[0,1,2], exits:[3], shots:11},
  ueb2104:{scale:.13, yaw:1, pitch:3, weights:[0,1,3], exits:[4,5], shots:4},
}

function exitPose(bones,control,slot,heading,pitch,body) {
  const y = f(heading/2), x = f(-pitch/2)
  const yaw = [f(Math.cos(y)),0,f(Math.sin(y)),0]
  const tilt = [f(Math.cos(x)),f(Math.sin(x)),0,0]
  const chain = []
  for (let i=slot; i>=0; i=bones[i].parent) chain.unshift(i)
  for (const i of chain) {
    let q = bones[i].rotation
    if (i === control.yaw) q = compose(yaw,q)
    if (i === control.pitch) q = compose(tilt,q)
    body = join([...bones[i].local.map(v => f(v*f(control.scale))),...q],body)
  }
  return body
}

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
function models(edition) {
  const result = new Map()
  for (const {path,design,lod,count} of designs(reference,edition)) {
    if (!design || !Object.hasOwn(inputs,design.id)) continue
    const parts = []
    const geometry = surface(design,lod,count,p => parts.push(p))
    const bytes = writeSCM(design,geometry,count)
    result.set(path,{design,parts,geometry,count,bytes})
  }
  return result
}
const before = models('sim-74')
const after = models('sim-75')

for (const [id,config] of Object.entries(inputs)) {
  const prefix = '/units/'+id+'/'+id+'_lod'
  const path = prefix+'0.scm'
  const {design,parts,geometry,count,bytes} = after.get(path)
  const {bones} = design
  const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
  const mesh = {path,scale:design.dims,detail:0,joints,parts}

  test(id+' reproduces the static frame and preserves lower details', () => {
    assert.ok(!before.get(path).bytes.equals(bytes))
    assert.ok(encodeMesh(mesh).equals(bytes))
    for (const [key,entry] of before)
      if (key.startsWith(prefix) && key !== path) assert.ok(after.get(key).bytes.equals(entry.bytes))
    assert.equal(count,layout[id].length)
    for (const [slot,parent,name,p,q] of layout[id]) {
      assert.equal(bones[slot].name,name)
      assert.equal(bones[slot].parent,parent)
      const start = bytes.readUInt32LE(8)+108*slot+64
      assert.deepEqual(Array.from({length:7},(_,i)=>bytes.readFloatLE(start+4*i)),[...p,...q])
    }
    if (id === 'uea0102') assert.ok(!bones.some(b => b.name === 'AttachPoint'))
  })

  test(id+' leaves sockets and effects out of the mesh weights', () => {
    const {vertices} = geometry
    assert.deepEqual(new Set(vertices.filter((v,i) => i%17 === 16)),new Set(config.weights))
    const part = parts.find(p => p[0] === 'round')
    for (let slot=0; slot<count; slot++) {
      if (config.weights.includes(slot)) continue
      const invalid = {...geometry,vertices:vertices.with(16,slot),skin:count}
      assert.throws(() => writeSCM(design,invalid,count),/Weighted/)
      assert.throws(() => encodeMesh({...mesh,parts:[...parts,part.with(5,slot)]}),/Weighted gun selector/)
    }
    const exit = config.exits[0]
    const invalid = bones.with(exit,{...bones[exit],parent:exit-1 === bones[exit].parent ? 0 : exit-1})
    assert.throws(() => writeSCM({...design,bones:invalid},geometry,count),/Invalid attachment/)
    assert.throws(() => encodeMesh({...mesh,joints:joints.with(exit,joints[exit].with(1,invalid[exit].parent))}),/Invalid linked parent/)
  })

  test(id+' launches at the measured outlet and aim', () => {
    const shots = launches.filter(row => row[1] === id)
    assert.equal(shots.length,config.shots)
    for (const [i,row] of shots.entries()) {
      const [field,,tick,slot,body,heading,pitch,origin,direction,rotation,initial,velocity] = row
      const label = field+' at '+tick+' slot '+slot
      assert.equal(+slot,config.exits[i%config.exits.length])
      const pose = exitPose(bones,config,+slot,+heading,+pitch,decode(body))
      assert.deepEqual(pose.slice(0,3),decode(origin),label)
      assert.deepEqual(pose.slice(3),decode(rotation),label)
      assert.deepEqual(rotate([0,0,1],pose.slice(3)),decode(direction),label)
      const travel = decode(velocity)
      assert.deepEqual(decode(initial).map((v,j) => f(v-travel[j])),decode(origin),label)
    }
  })
}
