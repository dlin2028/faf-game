import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { checkFrames, controlFrames } from '../generators/model/frames.mjs'
import { writeSCM, writeSCA } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import rigs from '../spec/inventory/experimental-frames.json' with { type:'json' }
import { assaultWalk } from '../generators/model/assault-walk.mjs'
import { dot, length, sub } from '../generators/model/joints.mjs'
import { between, decoded, playback, skinFloor } from './model-pose.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
function selected(edition) {
  const files = new Map()
  for (const entry of designs(reference,edition))
    if (rigs[entry.path.split('/')[2]]) files.set(entry.path,entry)
  return files
}

const referenceTravel = {
  ual0401: [
    [5,[-0.03721,6.3585,0.65011],[0.2153,0.20581,0.045697]],
    [15,[0.9087,5.9391,0.46276],[0.21173,0.20962,0.021701]],
    [16,[-0.98509,5.9244,0.51226],[0.21129,0.20243,0.055776]],
    [17,[-0.045764,4.8134,-0.12497],[0.20276,0.2068,0.013209]],
    [18,[-0.03721,6.3585,0.65011],[0.2153,0.20581,0.045697]],
    [20,[1.7678,4.078,2.4046],[0.20816,0.24401,0.047073]],
    [21,[1.7679,4.0779,2.4046],[0.20816,0.24401,0.047076]],
    [22,[-1.7615,4.0425,2.2878],[0.21673,0.23181,0.050093]],
    [23,[-1.8144,4.0339,2.2831],[0.21658,0.23162,0.0519]],
  ],
  url0402: [
    [10,[0.023816,2.9236,0.061402],[0.025444,0.0066697,0.048532]],
    [19,[0.028545,3.5828,1.8128],[0.03109,0.01697,0.050349]],
    [26,[0.88887,2.8825,-0.26854],[0.025175,0.01765,0.048464]],
    [27,[0.88793,2.9535,-0.43656],[0.025617,0.018299,0.048658]],
    [28,[-0.84046,2.8959,-0.26534],[0.025256,0.010204,0.048409]],
    [29,[-0.8356,2.9731,-0.43442],[0.025738,0.0096714,0.048621]],
    [31,[0.027011,3.2958,-1.8426],[0.027735,0.017095,0.049546]],
    [33,[0.015728,1.8879,-1.6733],[0.020299,0.015965,0.047269]],
    [35,[0.029903,3.5726,4.0504],[0.031156,0.031919,0.05033]],
    [36,[-0.57982,2.1935,1.7448],[0.020914,0.020713,0.047066]],
    [37,[0.60302,2.1843,1.745],[0.020858,0.012579,0.04707]],
  ],
}

const current = selected('sim-53')
const fallBuild = selected('sim-68')
const absent = { ual0401:'Right_Arm_Muzzle', url0402:'Exhaust04' }

for (const [id,spec] of Object.entries(rigs)) {
  const { scale, slots, walk, intervals, legs, bindings } = spec
  const prefix = '/units/'+id+'/'+id+'_'
  const {design,lod,count} = current.get(prefix+'lod0.scm')
  const {bones} = design
  const path = prefix+walk+'.sca'
  const {motion,frames,duration} = current.get(path)
  const joints = bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
  const parts = []
  const surfaceData = surface(design,lod,count,p => parts.push(p))
  const vertices = surfaceData.vertices.map(Math.fround)
  const mesh = { path:design.path, scale:design.dims, detail:lod, joints, parts }
  const tracks = motion.map(({name,sample}) =>
    [name,Array.from({length:frames},(_,t) => sample(t/intervals))])
  const clip = { frames,duration,tracks }
  const poses = decoded(clip)
  const rest = new Map()
  const at = (slot,t) => playback(joints,t < 0 ? rest : poses,slot,scale,t)

  test(id+' retains the four previous beam frames and installs the new controls', () => {
    assert.equal(count,slots)
    assert.deepEqual(design.dims,Array(3).fill(1/scale))
    assert.equal(new Set(bones.map(b => b.name)).size,count)
    assert.ok(!bones.some(b => b.name === absent[id]))
    const before = controlFrames(id,'sim-52')
    const after = controlFrames(id,'sim-53')
    assert.equal(before.size,4)
    for (const [slot,control] of before) assert.deepEqual(after.get(slot),control)
    assert.equal(after.size,spec.frames.length+4)
    for (const [i,parent,name,xyz,q] of spec.frames) {
      assert.deepEqual([bones[i].name,bones[i].parent],[name,parent])
      assert.deepEqual(bones[i].local,xyz.map(x => Math.fround(x/scale)))
      assert.deepEqual(bones[i].rotation,q.map(Math.fround))
    }
  })

  test(id+' keeps the actuator off the exit and attaches each arm to the correct side', () => {
    const skin = new Set(vertices.filter((_,i) => i%17 === 16))
    for (const [side,[yaw,pitch,tip]] of spec.arms.entries()) {
      assert.equal(bones[yaw].parent,spec.torso)
      assert.equal(bones[pitch].parent,yaw)
      assert.equal(bones[tip].parent,pitch)
      assert.equal(Math.sign(at(tip,-1)[0]),side ? 1 : -1)
      assert.ok(skin.has(yaw) && skin.has(pitch))
    }
    if (id === 'ual0401') {
      for (const [i,slot] of [23,21].entries()) {
        assert.equal(bones[slot].parent,spec.arms[i][1])
        assert.equal(bones[slot].name,(i ? 'Left' : 'Right')+'_Arm_Muzzle02')
        assert.ok(skin.has(slot))
        assert.ok(!poses.has(bones[slot].name))
      }
      assert.deepEqual([15,16,17].map(i => bones[i].parent),[2,2,2])
    } else {
      assert.equal(bones[19].name,'Center_Turret_Barrel')
      assert.ok(skin.has(19))
      assert.deepEqual([19,35].map(i => bones[i].parent),[10,10])
      assert.deepEqual([27,26,29,28].map(i => bones[i].parent),[0,0,0,0])
    }
  })

  test(id+' matches both writers, preserves the clock and binds only the declared channels', () => {
    assert.equal(frames,intervals+1)
    assert.equal(duration,Math.fround(intervals/30))
    assert.deepEqual([...poses.keys()],bindings.map(i => bones[i].name))
    for (const samples of poses.values()) assert.deepEqual(samples.at(-1),samples[0])
    assert.ok(encodeMesh(mesh).equals(writeSCM(design,surfaceData,count)))
    assert.ok(encodeClip(clip).equals(writeSCA(frames,duration,motion)))
  })

  test(id+' activates every contact while keeping a supporting foot on each step', () => {
    const support = Array(intervals).fill(0)
    for (const path of legs) {
      const foot = path.at(-2), marker = path.at(-1)
      const y = support.map((_,i) => at(marker,i)[1])
      assert.equal(y.filter((v,i) => v < .1 && y.at(i-1) >= .1).length,1)
      assert.equal(y.filter((v,i) => v >= .1 && y.at(i-1) < .1).length,1)
      for (const [i,height] of y.entries()) {
        if (height < .1) support[i]++
        assert.ok(skinFloor(vertices,foot,at(foot,-1),at(foot,i),scale) > 0)
      }
    }
    assert.ok(Math.min(...support) >= legs.length/2)
  })

  for (const [edition,action] of [['sim-53',current],['sim-68',fallBuild]]) {
    test(edition+' '+id+' falls once on the active controls without moving joints away from their parents', () => {
      const model = action.get(design.path)
      if (model.design !== design) {
        const other = surface(model.design,model.lod,model.count)
        assert.ok(writeSCM(model.design,other,model.count).equals(writeSCM(design,surfaceData,count)))
      }
      const {frames,duration,motion} = action.get(prefix+spec.fall+'.sca')
      const n = spec.fallIntervals
      assert.equal(frames,n+1)
      assert.equal(duration,Math.fround(n/30))
      assert.deepEqual(motion.map(row => row.name),bindings.map(i => bones[i].name))
      const tracks = motion.map(({name,sample}) =>
        [name,Array.from({length:frames},(_,i) => sample(i/n))])
      const poses = decoded({frames,duration,tracks})
      assert.ok(encodeClip({frames,duration,tracks}).equals(writeSCA(frames,duration,motion)))
      const root = poses.get(bones[0].name)
      assert.ok(Math.abs(root[0][1]-bones[0].local[1])*scale < .05)
      assert.ok(root.at(-1)[1] < root[0][1]-.5/scale)
      const skid = edition === 'sim-68' && id === 'url0402'
      if (skid) {
        const [x,y,z] = [0,1,2].map(i => root.map(row => (row[i]-bones[0].local[i])*scale))
        const mean = values => values.reduce((a,b) => a+b,0)/values.length
        assert.ok(Math.abs(mean(x)-.096612) < .01)
        assert.ok(Math.abs(mean(y)+.480707) < .02)
        assert.ok(Math.abs(mean(z)-1.652771) < .02)
        assert.ok(Math.max(...y) > .33 && Math.min(...y) < -.76)
        assert.ok(Math.max(...z)-Math.min(...z) > 2.54)
        assert.ok(!poses.has(bones[29].name))
        for (const i of [7,9,4,29]) assert.equal(bones[i].parent,0)
      }
      const skin = new Map()
      for (let i=0;i<vertices.length;i+=17) {
        const slot = vertices[i+16]
        if (!skin.has(slot)) skin.set(slot,[])
        skin.get(slot).push(...vertices.slice(i,i+17))
      }
      const steps = skid ? 4 : 1
      for (let k=0;k<=n*steps;k++) {
        const t = k/steps
        const sample = k%steps ? between(poses,t) : poses
        for (const [slot,points] of skin) {
          const pose = playback(joints,sample,slot,scale,k%steps ? 0 : t)
          assert.ok(skinFloor(points,slot,at(slot,-1),pose,scale) > (skid ? .01 : 0),'ground '+slot+' at '+t)
        }
      }
      for (const leg of legs) {
        for (const slot of leg.slice(0,3)) {
          const bone = bones[slot]
          for (const key of poses.get(bone.name))
            assert.deepEqual(key.slice(0,3),bone.local)
        }
        if (id === 'url0402') assert.ok(!poses.has(bones[leg.at(-1)].name))
      }
    })
  }

  if (id === 'ual0401') test('the independent Aeon channels retain both active names', () => {
    for (const slot of [7,8]) {
      const name = 'Lug'+slot
      assert.equal(bones[slot].name,name)
      assert.ok(poses.has(name))
      const renamed = structuredClone(bones)
      renamed[slot].name = 'AnotherControl'
      assert.throws(() => checkFrames({...design,bones:renamed},count),/selector/)
      const rows = structuredClone(joints)
      rows[slot][0] = 'AnotherControl'
      assert.throws(() => encodeMesh({...mesh,joints:rows}),/selector/)
    }
  })

  test(id+' rejects a distorted model, occupied outlet or changed timing', () => {
    assert.throws(() => checkFrames(design,count-1),/layout/)
    const wrong = design.dims.slice()
    wrong[1] *= 1.01
    assert.throws(() => checkFrames({...design,dims:wrong},count),/walker scale/)
    assert.throws(() => encodeMesh({...mesh,scale:wrong}),/walker scale/)
    const actuator = id === 'ual0401' ? 21 : 19
    for (const [field,value] of [['name',absent[id]],['parent',0],['name','Spare']]) {
      const altered = structuredClone(bones)
      altered[actuator][field] = value
      assert.throws(() => checkFrames({...design,bones:altered},count),/selector|attachment/)
      const rows = structuredClone(joints)
      rows[actuator][field === 'name' ? 0 : 1] = value
      assert.throws(() => encodeMesh({...mesh,joints:rows}),/selector|parent/)
    }
    assert.throws(() => assaultWalk(design,path,frames-1,duration),/walk/)
    assert.throws(() => assaultWalk(design,path,frames,duration*2),/walk/)
    assert.throws(() => assaultWalk(design,path+'x',frames,duration),/walk/)
  })

  test(id+' stays within the measured displacement and travel bounds', () => {
    for (const [i,mean,amplitude] of referenceTravel[id]) {
      const p = Array.from({length:intervals},(_,t) => at(i,t))
      const xyz = [0,1,2].map(k => p.map(row => row[k]))
      const center = xyz.map(values => values.reduce((s,v) => s+v,0)/intervals)
      const span = xyz.map(values => (Math.max(...values)-Math.min(...values))/2)
      assert.ok(length(sub(center,mean)) < .009,'mean '+i)
      assert.ok(length(sub(span,amplitude)) < .035,'travel '+i)
    }
  })

  test(id+' holds link lengths and keeps feet above the ground between keys', () => {
    for (const leg of legs) {
      for (const slot of leg.slice(1)) {
        const bone = bones[slot]
        for (const key of poses.get(bone.name) ?? [])
          assert.deepEqual(key.slice(0,3),bone.local)
      }
    }
    for (const samples of poses.values()) {
      for (const [t,key] of samples.entries()) {
        const q = key.slice(3)
        assert.ok(Math.abs(length(q)-1) < 1e-6)
        assert.ok(Math.abs(dot(q,samples.at(t-1).slice(3))) > .999)
      }
    }
    const feet = legs.map(leg => leg.at(-2))
    for (let n=0;n<4*intervals;n++) {
      if (n%4 === 0) continue
      const interpolation = between(poses,n/4)
      for (const slot of feet) {
        const pose = playback(joints,interpolation,slot,scale,0)
        assert.ok(skinFloor(vertices,slot,at(slot,-1),pose,scale) > 0,'ground '+slot)
      }
    }
  })

  test(id+' returns each grounded marker at the nominal travel speed', () => {
    const speed = (id === 'ual0401' ? 4 : 3)/intervals
    for (const leg of legs) {
      const marker = leg.at(-1)
      const points = Array.from({length:frames},(_,t) => at(marker,t))
      const low = Math.min(...points.map(p => p[1]))
      let planted = 0
      for (let i=1;i<frames;i++) {
        const a = points[i-1], b = points[i]
        if (Math.max(a[1],b[1]) > low+.00001) continue
        planted++
        assert.ok(Math.abs(a[0]-b[0]) < .00003,'lateral slide on '+marker)
        assert.ok(Math.abs(a[2]-b[2]-speed) < .00003,'stride speed on '+marker)
      }
      assert.ok(planted >= intervals/2-2)
    }
  })
}
