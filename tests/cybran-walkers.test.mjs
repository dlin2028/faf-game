import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { alignFall } from '../generators/model/motion.mjs'
import { checkFrames, product } from '../generators/model/frames.mjs'
import { rocketWalk, footfallWalk } from '../generators/model/cybran-walk.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { catalog } from '../spec/reproduction/desktop.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh, encodeClip } from '../spec/forms/reproduction/reproduce.mjs'
import rigs from '../spec/inventory/cybran-legs.json' with { type: 'json' }
import { decoded, playback, skinFloor } from './model-pose.mjs'

const source = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const pack = '/units/drl0204/drl0204_', large = '/units/xrl0403/xrl0403_'
const model = pack+'lod0.scm', stride = pack+'awalk.sca', cycle = large+'awalk01.sca'
const falls = ['adeath','adeath01','adeath02'].map(v => pack+v+'.sca').concat(large+'adeath.sca')
const paths = [model,stride,cycle,...falls]
const selected = name => new Map(Array.from(designs(source,name)).filter(r => paths.includes(r.path)).map(r => [r.path,r]))
const before = selected('sim-50'), current = selected('sim-51')
const { meshes,clips } = edition('sim-51')
const forms = new Map((meshes+clips).trimEnd().split('\n').filter(line => paths.some(path =>
  line.startsWith('{"path":"'+path+'"'))).map(text => {
    const row = JSON.parse(text)
    return [row.path,row]
  }))
const packJoints = forms.get(model).joints
const kept = rigs.xrl0403.frames.map(([i,parent,name,p,q]) =>
  [name,parent,null,null,p.map(x => Math.fround(x/rigs.xrl0403.scale)),q.map(Math.fround)])
const walk = decoded(forms.get(stride)), tread = decoded(forms.get(cycle))

test('only the launcher, both walks and four existing falls change', () => {
  const old = new Map(catalog('sim-50').files.map(r => [r.path,r.sha256]))
  const changed = []
  for (const {path,sha256} of catalog('sim-51').files) {
    if (old.get(path) !== sha256) changed.push(path)
    assert.ok(old.delete(path),path)
  }
  assert.equal(old.size,0)
  assert.deepEqual(changed,paths.map(p => 'content'+p).sort())
  const {design,lod,count} = current.get(model)
  assert.deepEqual(writeSCM(design,surface(design,lod,count),count),encodeMesh(forms.get(model)))
  for (const path of [stride,cycle,...falls]) {
    const {motion,frames,duration} = current.get(path)
    assert.deepEqual([frames,duration],[before.get(path).frames,before.get(path).duration])
    assert.deepEqual(writeSCA(frames,duration,motion),encodeClip(forms.get(path)))
  }
})

test('the attack chains and passenger keep separate bindings in the two models', () => {
  assert.equal(packJoints.length,23)
  for (const [i,parent,name,p,q] of rigs.drl0204.frames) {
    const [label,origin,,,delta,basis] = packJoints[i]
    assert.deepEqual([label,origin],[name,parent])
    assert.deepEqual(delta,p.map(x => Math.fround(x/.085)))
    assert.deepEqual(basis,q.map(Math.fround))
  }
  assert.deepEqual([...walk.keys()],packJoints.filter((_,i) => i !== 19).map(j => j[0]))
  assert.equal(packJoints[19][1],7)
  assert.equal(kept.length,43)
  assert.equal(kept[0][0],'XRL0403')
  assert.equal(kept[24][0],'Torpedo_Muzzle06')
  for (const name of ['Missile_Turret','Missile_Muzzle']) assert.ok(!kept.some(j => j[0] === name))
  const bound = [0,1,2,4,5,7,8,10,11,...Array.from({length:17},(_,i) => 25+i)]
  assert.deepEqual([...tread.keys()],bound.map(i => kept[i][0]))
})

test('walks close at their own clocks and keep each track on a continuous rotation branch', () => {
  for (const [tracks,n] of [[walk,46],[tread,351]]) {
    for (const [name,values] of tracks) {
      assert.equal(values.length,n)
      assert.deepEqual(values[0],values.at(-1),name)
      for (const [i,p] of values.entries()) {
        assert.ok(p.every(Number.isFinite))
        const q = p.slice(3)
        assert.ok(Math.abs(Math.hypot(...q)-1) < 1e-6)
        assert.ok(q.reduce((s,x,j) => s+x*values.at(i-1)[3+j],0) > .97,name)
      }
    }
  }
  const { design } = current.get(model)
  assert.throws(() => rocketWalk(design,45,1.5),/Invalid rocket/)
  assert.throws(() => footfallWalk({},351,35/3),/Invalid XRL0403/)
  assert.throws(() => footfallWalk(design,351,Math.fround(35/3)),/Expected XRL0404/)
})

const mean = v => v.reduce((s,n) => s+n,0)/v.length
const swing = v => (Math.max(...v)-Math.min(...v))/2
const near = (v,x,epsilon) => assert.ok(Math.abs(v-x) < epsilon,v+' vs '+x)

function checkKnee(joints,tracks,knee,shoe) {
  const [name,,,,upper,[w,a,b,c]] = joints[knee]
  const inverse = [w,-a,-b,-c]
  const lower = product(product([w,a,b,c],[0,...joints[shoe][4]]),inverse).slice(1)
  for (const pose of tracks.get(name)) {
    const axis = product(pose.slice(3),inverse).slice(1)
    for (const link of [upper,lower]) {
      const products = axis.map((x,i) => x*link[i])
      const projection = products.reduce((s,x) => s+x,0)
      const rounding = 2**-24*products.reduce((s,x) => s+Math.abs(x),0)
      near(projection,0,1e-10+rounding)
    }
  }
}

test('the deck isolates three rocket tubes and every runner clears the road', () => {
  const {design,lod,count} = current.get(model)
  const {vertices} = surface(design,lod,count)
  const scale = rigs.drl0204.scale
  const at = (i,t) => playback(packJoints,walk,i,scale,t)
  const heights = [[],[],[]]
  for (let t=0;t<45;t++) {
    const row = [22,21,20].map(i => at(i,t))
    assert.ok(row[0][0] > .06 && row[1][0] < -.05)
    assert.ok(Math.abs(row[2][0]) < .02)
    assert.ok(row[2][1]+.14 < Math.min(row[0][1],row[1][1]))
    for (const [i,p] of row.entries()) heights[i].push(p[1])
  }
  for (const [i,y] of heights.entries()) {
    near(mean(y),i === 2 ? .68 : .84,.005)
    near(swing(y),.023,.003)
  }
  for (const {knee,shoe} of design.legs) {
    checkKnee(packJoints,walk,knee,shoe)
    const bind = playback(packJoints,new Map(),shoe,scale,0)
    const gaps = Array.from({length:46},(_,t) => skinFloor(vertices,shoe,bind,at(shoe,t),scale))
    assert.ok(Math.min(...gaps) > .003)
    assert.ok(Math.max(...gaps) > .11)
  }
})

function checkFootfall(tracks) {
  const scale = rigs.xrl0403.scale
  const trace = i => Array.from({length:350},(_,t) => playback(kept,tracks,i,scale,t))
  for (const [foot,x,z,range] of [[9,4.41,2.33,1.94],[12,3.96,-2.19,1.59],[3,-4.4,2.35,1.95],[6,-3.96,-1.98,1.67]]) {
    const path = trace(foot)
    const forward = z > 0
    const heights = path.map(p => p[1])
    const count = h => heights.filter((v,i) => v < h && heights.at(i-1) >= h).length
    assert.equal(count(.1),1)
    assert.equal(count(1),1)
    near(mean(path.map(p => p[0])),x,.02)
    near(swing(path.map(p => p[0])),forward ? .22 : .011,.02)
    near(mean(path.map(p => p[2])),z,.08)
    near(swing(path.map(p => p[2])),range,.04)
    near(mean(heights),.455,.02)
    near(Math.min(...heights),forward ? .002 : -.045,.002)
    near(Math.max(...heights),forward ? 1.8 : 1.24,.004)
    checkKnee(kept,tracks,foot-1,foot)
  }
  for (const [slot,spread] of [[0,[.163,.119,.057]],[22,[.263,.217,.192]],[42,[.237,.119,.157]]]) {
    const path = trace(slot)
    for (const [i,v] of spread.entries()) near(swing(path.map(p => p[i])),v,.01)
  }
}

test('all four watched feet have one ground crossing and one high return before planting', () => {
  checkFootfall(tread)
})

function association(a,b) {
  const x = mean(a), y = mean(b)
  const centered = a.map(v => v-x), other = b.map(v => v-y)
  return centered.reduce((s,v,i) => s+v*other[i],0)/(Math.hypot(...centered)*Math.hypot(...other))
}

const diagonalClip = JSON.parse(edition('sim-64').clips.split('\n').find(line =>
  line.startsWith('{"path":"'+cycle+'"')))

test('diagonal support changes only the XRL0403 walk and preserves the firing controls', () => {
  const old = new Map(catalog('sim-63').files.map(r => [r.path,r.sha256]))
  const changed = []
  for (const { path,sha256 } of catalog('sim-64').files) {
    if (old.get(path) !== sha256) changed.push(path)
    assert.ok(old.delete(path))
  }
  assert.equal(old.size,0)
  assert.deepEqual(changed,['content'+cycle])
  const { motion,frames,duration } = selected('sim-64').get(cycle)
  const tracks = decoded(diagonalClip)
  assert.deepEqual([...tracks.keys()],[...tread.keys()])
  assert.deepEqual([frames,duration],[351,Math.fround(35/3)])
  assert.deepEqual(writeSCA(frames,duration,motion),encodeClip(diagonalClip))
  for (const [name,keys] of tracks) {
    assert.deepEqual(keys[0],keys.at(-1))
    if (kept.findIndex(p => p[0] === name) < 25) continue
    for (const [i,pose] of keys.entries()) {
      const prior = tread.get(name)[i]
      assert.deepEqual(pose.slice(0,3),prior.slice(0,3))
      for (let k=3;k<7;k++) {
        if (Math.abs(prior[k]) < Number.EPSILON) assert.ok(Math.abs(pose[k]) < Number.EPSILON)
        else assert.equal(pose[k],prior[k])
      }
    }
  }
  checkFootfall(tracks)
})

test('the front and rear tracks oppose one another as the load crosses the body', () => {
  const tracks = decoded(diagonalClip)
  const series = slot => Array.from({length:350},(_,t) =>
    playback(kept,tracks,slot,rigs.xrl0403.scale,t))
  const [root,left,right,rearLeft,rearRight] = [0,9,3,12,6].map(series)
  const side = root.map(p => p[0]), height = root.map(p => p[1])
  const difference = (a,b) => a.map((p,t) => p[2]-b[t][2])
  const raised = left.map((p,t) => p[1]+right[t][1]+rearLeft[t][1]+rearRight[t][1])
  assert.ok(association(side,difference(left,right)) > .95)
  assert.ok(association(side,difference(rearLeft,rearRight)) < -.95)
  assert.ok(association(height,raised) > .9)
})

test('both writers reject a disconnected exit and distinguish the turret from the passenger', () => {
  const { design,count } = current.get(model)
  for (const slot of [1,7,13,19,20,21,22]) {
    const renamed = design.bones.with(slot,{ ...design.bones[slot],name:'Other' })
    assert.throws(() => checkFrames({ ...design,bones:renamed },count),/Invalid mount/)
    const copy = structuredClone(forms.get(model))
    copy.joints[slot][0] = 'Other'
    assert.throws(() => encodeMesh(copy),/Invalid linked selector/)
  }
  const broken = design.bones.with(22,{ ...design.bones[22],parent:7 })
  assert.throws(() => rocketWalk({ ...design,bones:broken },46,1.5),/Invalid mount/)
  const copy = structuredClone(forms.get(model))
  copy.joints[19][1] = 13
  assert.throws(() => encodeMesh(copy),/parent/i)
})

test('the four falls start at the body and keep the independent displacements', () => {
  for (const path of falls) {
    const [name,,,,origin,rotation] = path.startsWith(pack) ? packJoints[0] : kept[0]
    const { motion,frames,duration } = before.get(path)
    const tracks = decoded(forms.get(path))
    assert.deepEqual([...tracks.keys()],[name])
    const poses = tracks.get(name)
    assert.deepEqual(poses[0],[...origin,...rotation])
    const start = motion[0].sample(0)
    for (const [i,p] of poses.entries()) {
      const prior = motion[0].sample(i/(frames-1))
      for (let k=0;k<3;k++) near(p[k],origin[k]+(prior[k]-start[k]),.000003)
      assert.deepEqual(p.slice(3),product(prior.slice(3),rotation).map(Math.fround))
    }
    const stale = [{name,sample:() => [0,0,0,1,0,0,0]}]
    const root = {name,parent:-1,local:origin,rotation}
    assert.throws(() => alignFall(path,frames+1,duration,stale,'sim-51',root),/Unexpected fall/)
    if (path.startsWith(large)) {
      assert.equal(motion[0].name,'Right_Leg01_B01')
      assert.throws(() => alignFall(path,frames,duration,motion,'sim-51',root),/Unexpected fall/)
      assert.throws(() => alignFall(path,frames,duration,motion,'sim-51'),/Missing fall root/)
    }
  }
})
