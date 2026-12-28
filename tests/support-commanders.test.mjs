import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { attachments, checkFrames, controlFrames, product } from '../generators/model/frames.mjs'
import { alignFall } from '../generators/model/motion.mjs'
import { supportSteps } from '../generators/model/contact.mjs'
import { walkingSupports } from '../generators/model/stride.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const arms = {
  ual0301:[0,3,6,7,12,13,14],
  uel0301:[0,3,6,7,9,13,14,15,16,17],
  url0301:[0,11,12,17,25,27,29],
  xsl0301:[1,2,5,6,7],
}

const mesh = id => '/units/'+id+'/'+id+'_lod0.scm'
const clip = (id,name) => '/units/'+id+'/'+id+'_'+name+'.sca'
const walk = id => clip(id,'awalk01')
const falls = ['uel0106','url0106'].flatMap(id => ['adeath01','adeath02'].map(name => clip(id,name)))
const paths = [...Object.keys(arms).flatMap(id => [mesh(id),walk(id)]),...falls]
const selected = name => new Map(Array.from(designs(reference,name))
  .filter(r => paths.includes(r.path)).map(r => [r.path,r]))
const current = selected('sim-48')
const prior = selected('sim-47')
const files = edition('sim-48')
const lookup = path => {
  const rows = path.endsWith('.scm') ? files.meshes : files.clips
  return JSON.parse(rows.split('\n').find(line => line.startsWith('{"path":"'+path+'"')))
}

test('four arm assemblies, four walks and four falls account for the whole release', () => {
  const before = new Map(catalog('sim-47').files.map(f => [f.path,f.sha256]))
  const changed = []
  for (const {path,sha256} of catalog('sim-48').files) {
    if (before.get(path) !== sha256) changed.push(path)
    assert.ok(before.delete(path))
  }
  assert.equal(before.size,0)
  assert.deepEqual(changed.sort(),paths.map(path => 'content'+path).sort())
  assert.equal(current.size,paths.length)
  for (const [path,{design,count,lod,frames,duration,motion}] of current) {
    if (motion) {
      assert.equal(frames,prior.get(path).frames)
      assert.equal(duration,prior.get(path).duration)
      assert.deepEqual(writeSCA(frames,duration,motion),encodeClip(lookup(path)),path)
    } else {
      assert.equal(count,prior.get(path).count)
      assert.deepEqual(writeSCM(design,surface(design,lod,count),count),encodeMesh(lookup(path)),path)
    }
  }
})

test('guns, builders, transport, recoil, pod and optional missile points retain distinct origins', () => {
  for (const [id,scale,slot,expected] of [
    ['ual0301',.13,18,[112.433243,17.1557236,74.4564056]],
    ['ual0301',.13,19,[111.581856,17.097826,74.9089966]],
    ['ual0301',.13,15,[112.000031,17.7463017,73.9801941]],
    ['uel0301',.17,17,[111.61425,17.0888481,74.3301697]],
    ['uel0301',.17,19,[112.265396,17.6375313,73.6807404]],
    ['uel0301',.17,23,[112.286461,17.0873642,74.2374039]],
    ['uel0301',.17,24,[111.620499,17.0872955,74.6117554]],
    ['url0301',.13,38,[112,18.2488346,73.7886353]],
    ['url0301',.13,39,[112,18.206213,73.8270798]],
    ['url0301',.13,40,[112.362076,17.1171608,74.5366211]],
    ['url0301',.13,41,[111.637955,17.1221828,74.5681686]],
    ['xsl0301',.05,13,[112.332184,17.4694805,74.6970444]],
    ['xsl0301',.05,14,[111.643822,17.5657024,75.0689087]],
    ['xsl0301',.05,15,[111.995499,17.6470585,73.8446503]],
  ]) {
    const chain = controls(encodeMesh(lookup(mesh(id))),slot)
    const pos = world(chain,[112,16,74,1,0,0,0],scale).slice(0,3)
    assert.deepEqual(pos,expected.map(Math.fround),id+' slot '+slot)
  }
})

test('walk branches close without an extra muzzle track or a change to the pod motion', () => {
  for (const [id,upper] of Object.entries(arms)) {
    const path = walk(id)
    const {frames,duration,motion} = current.get(path)
    const {bones} = current.get(mesh(id)).design
    assert.deepEqual(motion.slice(6).map(t => t.name),upper.map(slot => bones[slot].name))
    assert.equal(new Set(motion.map(t => t.name)).size,motion.length)
    for (const t of motion.slice(6)) assert.deepEqual(t.sample(0),t.sample(1))
    assert.notDeepEqual(motion[6].sample(0),motion[6].sample(.25))
    const original = prior.get(path).motion
    const replace = tracks => walkingSupports(path,frames,duration,tracks,'sim-48')
    const gait = [...original.slice(0,6),original.at(-1)]
    assert.throws(() => replace(gait.slice(1)),/leg tracks/)
    assert.throws(() => replace(gait.with(0,{...gait[0],name:'Wrong'})),/leg tracks/)
    assert.throws(() => replace([...gait.slice(1,6),motion[6],gait[6]]),/leg tracks/)
    if (id === 'uel0301') {
      for (const slot of [0,3,18,19]) assert.deepEqual(bones[slot],prior.get(mesh(id)).design.bones[slot])
      assert.deepEqual(original.slice(6).map(t => t.name),['UEL0301','Torso'])
      for (let i=0;i<frames;++i) for (const k of [6,7]) {
        const t = i/(frames-1)
        assert.deepEqual(motion[k].sample(t),original[k].sample(t))
      }
    }
  }
})

test('gun, tool and secondary barrels are carried by their own arms and reach their outlets', () => {
  for (const [id,arms] of [
    ['ual0301',[[14,19],[13,18]]],
    ['uel0301',[[17,24],[16,23]]],
    ['url0301',[[29,41],[28,40],[23,38],[24,39]]],
    ['xsl0301',[[6,14],[5,13]]],
  ]) {
    const {parts,joints,scale} = lookup(mesh(id))
    for (const [slot,exit] of arms) {
      const end = joints[exit][2]
      const reaches = point => point.every((x,i) => Math.abs(x*scale[i]-end[i]) < 1e-6)
      assert.ok(parts.some(([shape,,to,,,skin]) => shape === 'round' && skin === slot && reaches(to)),
        id+' barrel '+slot)
    }
    const [gun,tool] = arms.map(([,exit]) => joints[exit][2][0])
    assert.ok(gun < 0 && tool > 0)
  }
})

function decoded(clip) {
  const {frames,tracks} = clip
  const data = encodeClip(clip)
  const start = data.readUInt32LE(28)+28+8
  return new Map(tracks.map(([name],i) => [name,Array.from({length:frames},(_,frame) => {
    const offset = start + i*28 + frame*(8+28*tracks.length)
    return Array.from({length:7},(_,j) => data.readFloatLE(offset+4*j))
  })]))
}

function playback(joints,tracks,slot,scale,index) {
  const chain = []
  while (slot !== -1) {
    const [name,parent,,,local,rotation] = joints[slot]
    const sample = tracks.get(name)?.[index]
    chain.unshift(sample ? {local:sample.slice(0,3),rotation:sample.slice(3)} : {local,rotation})
    assert.ok(parent < slot)
    slot = parent
  }
  return world(chain,[0,0,0,1,0,0,0],scale)
}

function shinFloor(vertices,slot,bind,pose,scale) {
  const [w,x,y,z] = bind.slice(3)
  const spin = product(pose.slice(3),[w,-x,-y,-z])
  const inverse = [spin[0],-spin[1],-spin[2],-spin[3]]
  let floor = Infinity
  for (let j=0;j<vertices.length;j+=17) {
    if (vertices[j+16] !== slot) continue
    const point = vertices.slice(j,j+3).map((n,i) => n*scale-bind[i])
    const rotated = product(product(spin,[0,...point]),inverse)
    floor = Math.min(floor,pose[1]+rotated[2])
  }
  return floor
}

test('independent steps keep the sole clear, level and at the specified contact heights', () => {
  for (const id of Object.keys(arms)) {
    const {design,count,lod} = current.get(mesh(id))
    const {legs,support:{scale,feet}} = design
    const {vertices} = surface(design,lod,count)
    const {joints} = lookup(mesh(id))
    const clip = lookup(walk(id))
    const {frames} = clip
    const curves = decoded(clip)
    assert.equal(legs.length,2)
    for (const [side,{hip,knee,shoe,contact}] of legs.entries()) {
      const [x,y,z,low,high] = feet[side]
      const at = index => playback(joints,curves,contact,scale,index)
      const rest = at(-1)
      for (const [i,n] of [x,y,z].entries()) assert.ok(Math.abs(rest[i]-n) < 1e-6)
      const keys = Array.from({length:frames},(_,i) => at(i))
      assert.deepEqual(keys.at(-1),keys[0])
      const heights = keys.map(p => p[1])
      assert.ok(Math.abs(Math.min(...heights)-low) < 1e-6)
      assert.ok(Math.abs(Math.max(...heights)-high) < 1e-6)
      let sole = Infinity
      for (let j=0;j<vertices.length;j+=17) {
        if (vertices[j+16] === shoe) sole = Math.min(sole,vertices[j+1]*scale)
      }
      assert.ok(sole > 0 && sole < .015)
      for (const p of keys) {
        assert.ok(Math.abs(p[0]-x) < 1e-6)
        assert.ok(sole+p[1]-rest[1] > .003)
        assert.ok(Math.hypot(...p.slice(4)) < 1e-6)
      }
      const bind = playback(joints,curves,knee,scale,-1)
      for (let i=-1;i<frames;++i) {
        const pose = playback(joints,curves,knee,scale,i)
        const floor = shinFloor(vertices,knee,bind,pose,scale)
        assert.ok(Number.isFinite(floor) && floor > 0,id+' shin '+knee+' key '+i)
      }
      for (const slot of [hip,knee,shoe]) {
        const [name,,,,local] = joints[slot]
        for (const key of curves.get(name)) {
          const shift = Math.hypot(...local.map((n,i) => key[i]-n))*scale
          assert.ok(shift < (slot === hip ? .06 : 1e-6))
        }
      }
    }
  }
})

test('step solver rejects a missing track, a broken ankle or an unusable segment', () => {
  const {design} = current.get(mesh('url0301'))
  const {motion} = current.get(walk('url0301'))
  const {legs,bones} = design
  const {knee,contact} = legs[0]
  const replace = (slot,changes) => ({...design,bones:bones.with(slot,{...bones[slot],...changes})})
  assert.throws(() => supportSteps(design,motion.slice(1)),/leg binding/)
  assert.throws(() => supportSteps(design,motion.with(1,motion[0])),/leg binding/)
  assert.throws(() => supportSteps(replace(contact,{parent:knee}),motion),/Broken support leg/)
  assert.throws(() => supportSteps(replace(knee,{local:[0,0,0]}),motion)[0].sample(0),/leg lengths/)
})

test('reject occupied supports and rewired endpoints before encoding', () => {
  const raw = selected('sim-37')
  for (const [id,slot,outlet] of [
    ['ual0301',7,19],['uel0301',17,24],['uel0301',18,19],['url0301',38,39],['xsl0301',15,15],
  ]) {
    const design = raw.get(mesh(id)).design
    for (const patch of [{name:'Occupied'},{parent:slot},{i:0}]) {
      const bones = design.bones.with(slot,{...design.bones[slot],...patch})
      assert.throws(() => attachments({...design,bones},'sim-48'),/Invalid mount/)
    }
    const record = lookup(mesh(id))
    const {design:linked,count} = current.get(mesh(id))
    const bones = linked.bones.with(outlet,{...linked.bones[outlet],parent:0})
    assert.throws(() => checkFrames({...linked,bones},count),/Invalid mount/)
    record.joints[outlet][1] = 0
    assert.throws(() => encodeMesh(record),/Invalid linked parent/)
    record.joints[outlet][0] = 'Wrong'
    assert.throws(() => encodeMesh(record),/Invalid linked selector/)
  }
})

test('falls start at the new pivots and keep each independently authored displacement and turn', () => {
  for (const path of falls) {
    const {frames,duration,motion} = current.get(path)
    const original = prior.get(path).motion[0]
    const pivot = controlFrames(path.split('/')[2],'sim-48').get(0)
    assert.equal(motion.length,1)
    assert.equal(motion[0].name,pivot.name)
    assert.deepEqual(motion[0].sample(0),[...pivot.local,...pivot.rotation])
    for (let i=0;i<frames;++i) {
      const t = i/(frames-1)
      const step = original.sample(t)
      const pose = motion[0].sample(t)
      assert.deepEqual(pose.slice(0,3),pivot.local.map((v,j) => v+step[j]))
      assert.deepEqual(pose.slice(3),product(pivot.rotation,step.slice(3)))
    }
    const replace = tracks => alignFall(path,frames,duration,tracks,'sim-48')
    assert.throws(() => replace(motion),/Unexpected fall/)
    assert.throws(() => replace([]),/Unexpected fall/)
    assert.throws(() => replace([original,original]),/Unexpected fall/)
    assert.throws(() => replace([{...original,name:'Other'}]),/Unexpected fall/)
    assert.throws(() => alignFall(path,frames+1,duration,[original],'sim-48'),/Unexpected fall/)
    assert.throws(() => alignFall(path,frames,duration+.1,[original],'sim-48'),/Unexpected fall/)
    assert.equal(alignFall(path+'.other',frames,duration,motion,'sim-48'),motion)
  }
})
