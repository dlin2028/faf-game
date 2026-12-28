import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCM } from '../generators/model/format.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { join, compose, rotate } from '../spec/v2/evaluate.mjs'
import layout from '../spec/inventory/vehicle-controls.json' with { type:'json' }

const samples = readFileSync(new URL('../spec/v2/data/vehicle-launches.tsv',import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(line => line.split('\t'))
const decode = value => value.split(' ').map(word => Buffer.from(word,'hex').readFloatBE())
const f = Math.fround

function pose(bones,scale,heading,pitch,slider,owner) {
  const yaw = f(heading/2), tilt = f(-pitch/2)
  const aboutY = [f(Math.cos(yaw)),0,f(Math.sin(yaw)),0]
  const aboutX = [f(Math.cos(tilt)),f(Math.sin(tilt)),0,0]
  let world = owner
  for (const i of [0,1,2,bones.length-1]) {
    const bone = bones[i]
    let q = bone.rotation
    if (i === 1) q = compose(aboutY,q)
    if (i === 2) q = compose(aboutX,q)
    let p = bone.local.map(v => f(v*scale))
    if (i === 2 && slider) {
      const offset = rotate([0,0,f(slider*scale)],q)
      p = p.map((v,k) => f(v+offset[k]))
    }
    world = join([...p,...q],world)
  }
  return world
}

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const paths = new Set(Object.keys(layout).flatMap(id => [0,1].map(n => '/units/'+id+'/'+id+'_lod'+n+'.scm')))
function models(edition) {
  const found = new Map()
  for (const row of designs(reference,edition)) {
    if (!paths.has(row.path)) continue
    const {design,lod,count,path} = row
    const parts = []
    const geometry = surface(design,lod,count,p => parts.push(p))
    const bytes = writeSCM(design,geometry,count)
    found.set(path,{design,geometry,parts,bytes,count})
  }
  assert.equal(found.size,4)
  return found
}
const earlier = models('sim-72'), current = models('sim-73')
const controls = readFileSync(new URL('../spec/v2/data/local-controls.tsv',import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(line => line.split('\t'))

for (const [id,rows] of Object.entries(layout)) {
  const path = '/units/'+id+'/'+id+'_lod0.scm'
  const far = path.replace('lod0','lod1')
  const {design,geometry,parts,bytes,count} = current.get(path)
  const {bones} = design
  const scale = f(id === 'uel0101' ? .08 : .07)
  const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
  const mesh = {path,scale:design.dims,detail:0,joints,parts}

  test(id+' preserves the distant model and supplies signed vehicle controls in both writers', () => {
    assert.ok(current.get(far).bytes.equals(earlier.get(far).bytes))
    assert.ok(!bytes.equals(earlier.get(path).bytes))
    assert.ok(encodeMesh(mesh).equals(bytes))
    assert.equal(rows.length,count)
    for (const [slot,parent,name,local,rotation] of rows) {
      assert.equal(bones[slot].name,name)
      assert.equal(bones[slot].parent,parent)
      const start = bytes.readUInt32LE(8)+108*slot+64
      const recorded = Array.from({length:7},(_,i)=>bytes.readFloatLE(start+4*i))
      assert.deepEqual(recorded,[...local,...rotation])
    }
    const scaled = controls.filter(r => r[0] === path)
    assert.equal(scaled.length,5)
    for (const r of scaled) {
      const b = bones[+r[3]]
      assert.deepEqual([...b.local.map(v=>f(v*scale)),...b.rotation],decode(r[13]))
    }
  })

  test(id+' reserves the exit, attachment point and exhausts for simulation', () => {
    const {vertices} = geometry
    const weights = new Set(vertices.filter((v,i) => i%17 === 16))
    assert.deepEqual(weights,new Set([0,1,2]))
    const part = parts.find(p=>p[0]==='round')
    for (let slot=3;slot<count;slot++) {
      const invalid = {...geometry,vertices:vertices.with(16,slot),skin:slot+1}
      assert.throws(() => writeSCM(design,invalid,count),/Weighted vehicle selector/)
      assert.throws(() => encodeMesh({...mesh,parts:[...parts,part.with(5,slot)]}),/Weighted gun selector/)
    }
    const exit = bones.at(-1)
    const broken = bones.with(count-1,{...exit,parent:1})
    assert.throws(() => writeSCM({...design,bones:broken},geometry,count),/Invalid attachment/)
    assert.throws(() => encodeMesh({...mesh,joints:joints.with(count-1,joints.at(-1).with(1,1))}),/Invalid linked parent/)
    const rest = exit.rest
    const radius = Math.min(...Array.from({length:vertices.length/17},(_,i) => {
      if (vertices[i*17+16] !== 2) return Infinity
      return Math.hypot(...rest.map((x,j)=>x-vertices[i*17+j]))
    }))
    assert.ok(radius < .23)
  })

  test(id+' launches from the measured slot and carries recoil in the aimed frame', () => {
    const shots = samples.filter(r => r[1] === id)
    assert.equal(shots.length,id === 'uel0101' ? 5 : 10)
    let launches = 0
    for (const [field,,tick,body,yaw,pitch,slide,origin,direction,rotation,initial,velocity] of shots) {
      const world = pose(bones,scale,+yaw,+pitch,+slide,decode(body))
      const key = field+' at '+tick
      assert.deepEqual(world.slice(0,3),decode(origin),key)
      assert.deepEqual(world.slice(3),decode(rotation),key)
      assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(direction),key)
      if (initial === '-') continue
      const travel = decode(velocity)
      assert.deepEqual(decode(initial).map((v,i)=>f(v-travel[i])),decode(origin),key)
      launches++
    }
    assert.equal(launches,id === 'uel0101' ? 5 : 2)
  })
}
