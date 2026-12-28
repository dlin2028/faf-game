import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { sub, dot, unit } from '../generators/model/joints.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { transportMotion } from '../generators/model/transport-motion.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import { compile, fromTables, readReference } from '../spec/inventory/catalog.mjs'
import passengers from '../spec/inventory/transport-motion.json' with { type:'json' }
import { between, decoded, playback, skinFloor } from './model-pose.mjs'

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const files = new Map()
for (const entry of designs(source,'sim-56')) {
  const id = entry.path.split('/')[2]
  if (passengers[id]) files.set(entry.path,entry)
}

test('only passenger folds and releases enter the inventory', () => {
  const before = compile(source,'sim-55')
  const after = compile(source,'sim-56')
  const additions = after.files.filter(r => /^fixtures\/T(?:169|170)\//.test(r.source))
  assert.equal(additions.length,17)
  assert.deepEqual(after.files.filter(r => !additions.includes(r)),before.files)
  assert.deepEqual(after.retained,before.retained)
  const read = readReference(source)
  for (const stage of ['T169','T170']) {
    for (const table of ['access','animation-timing']) {
      const target = 'fixtures/'+stage+'/'+table+'.tsv'
      const altered = name => name === target ? read(name).replace('afold','afold02') : read(name)
      assert.throws(() => fromTables(altered,'sim-56'),new RegExp('unreviewed '+stage))
    }
  }
  for (const row of additions) {
    const id = row.vpath.split('/')[2]
    assert.equal(row.version,5)
    const stage = id.endsWith('0001') ? 'T170' : 'T169'
    assert.deepEqual(row.loads,[stage+'/ride'+id])
    assert.equal(row.role,'load')
    const action = row.vpath.endsWith('_aunfold.sca') ? passengers[id].release : passengers[id].fold
    assert.equal(row.frame_count,action.frames)
    assert.equal(Number(row.duration_seconds),action.duration)
  }
})

const legs = {
  drl0204:[[2,6,10],[3,8,11],[4,12,14],[5,9,15]],
  ual0001:[[3,9,13,21],[2,8,12,20]],
  ual0301:[[1,4,9],[2,5,10]],
  uel0001:[[3,9,14,24],[2,8,13,23]],
  uel0301:[[1,4,11],[2,5,12]],
  uel0303:[[1,4,10,14],[2,6,11,16]],
  url0001:[[1,4,13,20],[3,12,16,23]],
  xsl0001:[[2,5,10,14,22],[4,9,13,17,24]],
  xsl0301:[[3,8,10],[4,9,11]],
  xsl0304:[[2,7],[3,8],[5,10],[6,11]],
}

function checkBend(bind,tucked,[hip,knee,foot]) {
  const [x,,z] = sub(bind[knee],bind[hip])
  const axis = unit([x,0,z])
  const angle = (pose,a,b) => {
    const arm = sub(pose[b],pose[a]).slice(0,3)
    return Math.atan2(dot(arm,axis),-arm[1])
  }
  assert.ok(angle(tucked,hip,knee) > angle(bind,hip,knee))
  if (foot !== undefined) assert.ok(angle(tucked,knee,foot) < angle(bind,knee,foot))
}

const lifted = new Map()
for (const entry of designs(source,'sim-67')) {
  const id = entry.path.split('/')[2]
  if (passengers[id]?.lift) lifted.set(entry.path,entry)
}

const variants = Object.entries(passengers).flatMap(([id,spec]) => {
  const versions = [{ id,spec,files,label:id }]
  if (spec.lift) versions.push({ id,spec,files:lifted,label:id+' sim-67',limits:spec.lift })
  return versions
})

for (const { id,spec,files:models,label:unitLabel,limits } of variants) {
  const { attachment,point,scale,slots,fold,release } = spec
  const prefix = '/units/'+id+'/'+id+'_'
  const { design,lod,count } = models.get(prefix+'lod0.scm')
  const { bones } = design
  const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
  const parts = []
  const geometry = surface(design,lod,count,p => parts.push(p))
  const mesh = { path:design.path,scale:design.dims,detail:lod,joints,parts }
  const skin = Array.from({ length:count },() => [])
  const vertices = geometry.vertices.map(Math.fround)
  for (let j=0;j<vertices.length;j+=17)
    skin[vertices[j+16]].push(...vertices.slice(j,j+17))

  test(unitLabel+' keeps its transport socket separate from the visible mesh', () => {
    assert.equal(count,slots)
    assert.equal(bones.findIndex(b => b.name === 'AttachPoint'),attachment)
    assert.equal(skin[attachment].length,0)
    if (point) {
      const [i,parent,name,local,rotation] = point
      assert.equal(i,attachment)
      assert.equal(bones[i].name,name)
      assert.equal(bones[i].parent,parent)
      assert.deepEqual(bones[i].local,local.map(v => Math.fround(v/scale)))
      assert.deepEqual(bones[i].rotation,rotation.map(Math.fround))
    }
    assert.ok(encodeMesh(mesh).equals(writeSCM(design,geometry,count)))
    const invalid = structuredClone(joints)
    invalid[attachment][0] = 'Attachpoint'
    assert.throws(() => encodeMesh({ ...mesh,joints:invalid }),/selector/)
  })

  const bind = joints.map((_,i) => playback(joints,new Map(),i,scale,0))
  const raised = []
  for (const [action,specification] of [['afold',fold],['aunfold',release]]) {
    const path = prefix+action+'.sca'
    assert.equal(models.has(path),!!specification)
    if (!specification) continue
    const { frames,duration,motion } = models.get(path)
    const tracks = motion.map(({ name,sample }) => [name,
      Array.from({ length:frames },(_,i) => sample(i/(frames-1)))])
    const clip = { path,frames,duration,tracks }
    const poses = decoded(clip)
    const { controls,updates,misses = [] } = specification
    const label = unitLabel+' '+action
    const tuck = action === 'afold' ? frames-1 : 0
    raised.push(poses)

    test(label+' uses the specified clock and bindings', () => {
      assert.ok(encodeClip(clip).equals(writeSCA(frames,duration,motion)))
      assert.throws(() => transportMotion(design,path,frames+1,duration),/Invalid transport/)
      assert.throws(() => transportMotion(design,path,frames,duration+.01),/Invalid transport/)
      let time = 0
      for (let n=0;n<updates;n++) {
        assert.ok(time < duration)
        time = Math.fround(time+Math.fround(.1))
      }
      assert.ok(time >= duration)
      assert.deepEqual([...poses.keys()].filter(n => !bones.some(b => b.name === n)),misses)
      const bound = []
      for (let i=attachment;i>=0;i=bones[i].parent) {
        const { name,local,rotation } = bones[i]
        if (!poses.has(name)) continue
        bound.unshift(i)
        const rest = [...local,...rotation]
        const delta = controls[i].correction
        if (!delta) continue
        for (const [k,offset] of delta.entries()) {
          if (offset === null) continue
          const target = offset === 0 ? rest[k] : Math.fround(rest[k]+offset)
          for (const pose of poses.get(name)) assert.equal(pose[k],target)
        }
      }
      assert.deepEqual(bound,Object.keys(controls).map(Number))
    })

    if (limits) test(label+' respects the passenger travel limits and the common fold duration', () => {
      const root = poses.get(bones[0].name)
      const ascending = action === 'afold'
      const [bottom,top] = limits.height
      const low = ascending ? bottom : limits.lower
      assert.ok(low < top)
      assert.equal(root[0][1],ascending ? low : top)
      assert.equal(root.at(-1)[1],ascending ? top : low)
      for (const [k,point] of root.entries()) {
        if (k === 0) continue
        if (!ascending) assert.ok(point[1] < root[k-1][1])
        else if (5*k < frames-1) assert.ok(point[1] > root[k-1][1])
        else assert.equal(point[1],top)
        if (!limits.depth) continue
        const [out,inside] = !ascending && limits.returnDepth ? limits.returnDepth : limits.depth
        assert.ok(point[2] >= Math.min(out,inside) && point[2] <= Math.max(out,inside))
        const error = (point[2]-out)/(inside-out)-(point[1]-low)/(top-low)
        assert.ok(Math.abs(error) < 1e-6)
      }
    })

    test(label+' bends the knees back and clears level ground', () => {
      for (let step=0;step<=2*(frames-1);step++) {
        const samples = step%2 ? between(poses,step/2) : poses
        const key = step%2 ? 0 : step/2
        const current = joints.map((_,i) => playback(joints,samples,i,scale,key))
        for (const [i,vertices] of skin.entries()) {
          if (vertices.length) assert.ok(skinFloor(vertices,i,bind[i],current[i],scale) > 0,id+' skin '+i)
        }
        for (const chain of legs[id]) {
          if (step === 2*tuck) checkBend(bind,current,chain)
          if (step%2) continue
          for (const i of chain.slice(Math.min(2,chain.length-1))) {
            const agreement = Math.abs(dot(bind[i].slice(3),current[i].slice(3)))
            assert.ok(Math.abs(1-agreement) < 1e-5)
          }
        }
      }
    })
  }

  const lift = { drl0204:1,ual0001:0,ual0301:0,uel0001:0,url0001:0,xsl0301:1 }[id]
  if (lift !== undefined) test(unitLabel+' uses a common carrying height for shared lifts', () => {
    const { name,local } = bones[lift]
    const height = raised[0].get(name).at(-1)[1]
    assert.equal(height,raised[1].get(name)[0][1])
    assert.ok(height > local[1])
    if (limits) {
      assert.equal(height,limits.height[1])
      if (limits.returnDepth) {
        assert.equal(raised[0].get(name).at(-1)[2],limits.depth[1])
        assert.equal(raised[1].get(name)[0][2],limits.returnDepth[1])
      } else assert.deepEqual(raised[0].get(name).at(-1),raised[1].get(name)[0])
      return
    }
    for (const action of [fold,release]) {
      const [mean,span] = action.controls[lift].translation
      assert.ok(height <= Math.fround(local[1]+mean[1]+span[1]))
    }
  })
}
