import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { checkFrames, controlFrames } from '../generators/model/frames.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { commanderWalk } from '../generators/model/commander-walk.mjs'
import { surface } from '../generators/model/surface.mjs'
import { add, sub, mul, length, rotate, inverse } from '../generators/model/joints.mjs'
import rigs from '../spec/inventory/commander-movement.json' with { type:'json' }
import { between, decoded, playback, skinFloor } from './model-pose.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
function hulls(release) {
  const files = new Map()
  for (const entry of designs(reference,release)) {
    const id = entry.path.split('/')[2]
    if (rigs[id]) files.set(entry.path,entry)
  }
  return files
}

const targets = {
  url0001: [
    [7,[0.0079018,1.3654,0.17134],[0.066573,0.045778,0.029051]],
    [21,[0.51509,0.98852,0.86876],[0.045006,0.088675,0.054472]],
    [22,[-0.46935,1.0326,0.80016],[0.04653,0.091024,0.051932]],
  ],
  ual0001: [
    [22,[0.36252,1.2582,0.47265],[0.032148,0.020843,0.051992]],
    [23,[-0.30683,1.2219,0.87688],[0.024913,0.038598,0.039172]],
  ],
  uel0001: [
    [20,[0.3298,1.873,0.042066],[0.043662,0.048012,0.009709]],
    [21,[-0.32167,1.8655,0.067814],[0.043789,0.050506,0.01175]],
    [25,[0.61796,1.2556,1.0083],[0.061003,0.044552,0.020374]],
    [26,[-0.69592,1.261,0.85821],[0.056634,0.0502,0.022384]],
  ],
  xsl0001: [
    [20,[0.52293,1.7329,0.59689],[0.017779,0.032586,0.011575]],
    [21,[-0.50853,1.639,0.94159],[0.022786,0.029285,0.010877]],
  ],
}

const heights = {
  url0001:[-.0164,.1731,.178],
  ual0001:[.0038,.4343,.4343],
  uel0001:[0,.3307,.4146],
  xsl0001:[0,.4017,.402],
}

function mean(values) {
  return values.reduce((a,b) => a+b,0)/values.length
}

function extent(values) {
  return (Math.max(...values)-Math.min(...values))/2
}

function forwardCap(vertices,slot,scale) {
  const points = []
  for (let i=0;i<vertices.length;i+=17) {
    if (vertices[i+16] === slot) points.push(mul(vertices.slice(i,i+3),scale))
  }
  const front = Math.max(...points.map(p => p[2]))
  const rim = points.filter(p => p[2] === front)
  assert.ok(rim.length >= 3)
  return mul(rim.reduce(add),1/rim.length)
}

const previous = hulls('sim-52')
for (const id of Object.keys(rigs)) checkHull(id,previous,'sim-52')
const current = hulls('sim-63')
checkHull('url0001',current,'sim-63')

test('URL0001 keeps the old load transfer through sim-62', () => {
  const path = '/units/url0001/url0001_'+rigs.url0001.walk+'.sca'
  const samples = files => {
    const {frames,motion} = files.get(path)
    return motion.map(track => Array.from({length:frames},(_,i) => track.sample(i/(frames-1))))
  }
  const old = samples(previous)
  assert.deepEqual(samples(hulls('sim-62')),old)
  assert.notDeepEqual(samples(current)[0],old[0])
})

function checkHull(id,files,release) {
  const label = release+' '+id
  const {scale,legs,arms,walk,intervals} = rigs[id]
  const base = '/units/'+id+'/'+id+'_'
  const {design,lod,count} = files.get(base+'lod0.scm')
  const {motion,frames,duration} = files.get(base+walk+'.sca')
  const vertices = surface(design,lod,count).vertices.map(Math.fround)
  const skin = new Set(vertices.filter((_,i) => i%17 === 16))
  const joints = design.bones.map(b => [b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
  const tracks = motion.map(({name,sample}) =>
    [name,Array.from({length:frames},(_,t) => sample(t/intervals))])
  const poses = decoded({frames,duration,tracks})
  const rest = new Map()
  const at = (slot,t) => playback(joints,t < 0 ? rest : poses,slot,scale,t)

  test(label+' carries the reviewed controls on their intended branches', () => {
    const spec = rigs[id]
    assert.equal(count,spec.slots)
    const old = controlFrames(id,'sim-51')
    for (const [i,parent,name,point,q] of spec.frames) {
      const bone = design.bones[i]
      assert.deepEqual([bone.name,bone.parent],[name,parent])
      assert.deepEqual(bone.local,point.map(v => Math.fround(v/scale)))
      assert.deepEqual(bone.rotation,q.map(Math.fround))
      old.delete(i)
    }
    for (const [index,{name,parent,local,rotation}] of old) {
      const b = design.bones[index]
      assert.deepEqual([b.name,b.parent,b.local,b.rotation],[name,parent,local,rotation])
    }
    if (id === 'xsl0001') assert.ok(!joints.some(([name]) => name === 'Head'))
    const copy = { ...design, bones:structuredClone(design.bones) }
    copy.bones[arms[0].at(-1)].parent = 0
    assert.throws(() => checkFrames(copy,count),/Invalid attachment/)
  })

  test(label+' rejects distorted scale and unapproved selectors in both writers', () => {
    const parts = []
    surface(design,lod,count,p => parts.push(p))
    const mesh = {path:design.path,scale:design.dims,detail:lod,joints,parts}
    const dims = design.dims.slice()
    dims[0] *= 1.01
    assert.throws(() => checkFrames({...design,dims},count),/commander scale/)
    assert.throws(() => encodeMesh({...mesh,scale:dims}),/commander scale/)
    const altered = structuredClone(joints)
    altered[rigs[id].frames[0][0]][0] = 'Other'
    assert.throws(() => encodeMesh({...mesh,joints:altered}),/selector/)
    if (id === 'xsl0001') {
      const bones = structuredClone(design.bones)
      bones[23].name = 'Head'
      assert.throws(() => checkFrames({...design,bones},count),/commander head/)
      const extra = structuredClone(joints)
      extra[23][0] = 'Head'
      assert.throws(() => encodeMesh({...mesh,joints:extra}),/commander head/)
    }
  })

  test(label+' closes one cycle on the declared clock and channels', () => {
    const {hz, bindings} = rigs[id]
    assert.equal(frames,intervals+1)
    assert.equal(duration,Math.fround(intervals/hz))
    assert.deepEqual([...poses.keys()],bindings.map(i => joints[i][0]))
    for (const samples of poses.values()) {
      assert.deepEqual(samples[0],samples.at(-1))
      for (const key of samples) assert.ok(Math.abs(length(key.slice(3))-1) < 1e-6)
    }
    const path = base+walk+'.sca'
    assert.throws(() => commanderWalk(design,path,frames-1,duration),/Invalid commander walk/)
    assert.throws(() => commanderWalk(design,path,frames,duration*2),/Invalid commander walk/)
  })

  test(label+' transfers support and re-arms each foot detector once', () => {
    const [low,...high] = heights[id]
    const sides = legs.map((leg,i) => {
      const y = Array.from({length:intervals},(_,t) => at(leg.at(-1),t)[1])
      assert.ok(Math.abs(Math.min(...y)-low) < .012)
      assert.ok(Math.abs(Math.max(...y)-high[i]) < .012)
      const planted = y.map(v => v < .1)
      assert.ok(planted[0])
      assert.equal(planted.filter((down,t) => down && !planted.at(t-1)).length,1)
      return planted
    })
    assert.ok(sides[0].every((left,t) => left || sides[1][t]))
  })

  test(label+' keeps weapon and builder travel within the whole-cycle bounds', () => {
    for (const [slot,center,radius] of targets[id]) {
      const positions = Array.from({length:intervals},(_,t) => at(slot,t))
      const axes = [0,1,2].map(i => positions.map(p => p[i]))
      const turned = release === 'sim-63'
      const average = axes.map(mean)
      assert.ok(length(sub(average,center)) < (turned ? .0008 : .006),'center '+slot)
      assert.ok(length(sub(axes.map(extent),radius)) < (turned ? .01 : .022),'excursion '+slot)
      if (turned && slot === 7) {
        const deviation = axes.map((axis,k) => Math.sqrt(mean(axis.map(x => (x-average[k])**2))))
        assert.ok(length(sub(deviation,[.04914973,.03073989,.01965015])) < .0016)
      }
    }
  })

  test(label+' supports each moving link and keeps its soles clear', () => {
    for (const chain of [...legs,...arms])
      for (const slot of chain.slice(0,-1)) assert.ok(skin.has(slot),'missing support '+slot)
    if (id === 'uel0001') assert.ok(skin.has(12) && !skin.has(22))
    if (id === 'xsl0001') assert.ok(skin.has(6) && !skin.has(19))
    for (const chain of legs) {
      const ankle = chain.at(-2), bind = at(ankle,-1)
      assert.ok(!skin.has(chain.at(-1)))
      for (let t=-1;t<intervals;t++)
        assert.ok(skinFloor(vertices,ankle,bind,at(ankle,t),scale) > 0,'ankle '+ankle)
    }
  })

  test(label+' clears the ground between poses', () => {
    const ankles = legs.map(path => path.at(-2))
    const samples = Array.from({length:intervals},(_,i) => i+.5)
    if (id === 'url0001') {
      for (let tick=0;tick<100;tick++) samples.push((tick*1.45)%intervals)
    }
    for (const t of samples) {
      const interpolated = between(poses,t)
      for (const ankle of ankles) {
        const pose = playback(joints,interpolated,ankle,scale,0)
        const floor = skinFloor(vertices,ankle,at(ankle,-1),pose,scale)
        assert.ok(floor > 0,ankle+' at '+t+' cleared '+floor)
      }
    }
  })

  test(label+' keeps the builder and gun centered on their visible outlets', () => {
    for (const chain of arms) {
      const tip = chain.at(-1)
      const slot = skin.has(tip) ? tip : chain.at(-2)
      const center = forwardCap(vertices,slot,scale)
      const bind = at(slot,-1)
      const offset = rotate(inverse(bind.slice(3)),sub(center,bind.slice(0,3)))
      for (let t=-1;t<intervals;t++) {
        const pose = at(slot,t)
        const face = add(pose.slice(0,3),rotate(pose.slice(3),offset))
        assert.ok(length(sub(face,at(tip,t).slice(0,3))) < 1e-5,'outlet '+tip)
      }
    }
  })
}
