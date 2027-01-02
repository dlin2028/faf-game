import { inspectLauncherBands } from './launcher-bands.mjs'
import { inspectDart } from './dart.mjs'
import { inspectRelease } from './release-observations.mjs'
import { inspectIncoming } from './incoming-observations.mjs'
import { inspectSplit } from './split-observations.mjs'
import { inspectFlare } from './flare-observations.mjs'
import { inspectPreset } from './preset-observations.mjs'
import { inspectVision } from './vision.mjs'
import { inspectShoreDeath } from './shore-death.mjs'
import { inspectTurn, compareTurnDecals } from './shore-turn-observations.mjs'
import { inspectRear } from './rear.mjs'
import { inspectStorm } from './storm.mjs'
import { inspectCreationEffects } from './creation-effects.mjs'
import { inspectOrbital } from './orbital.mjs'
import { inspectPatrol } from './patrol-observations.mjs'
import { inspectYardService } from './yard-service-observations.mjs'
import { inspectYardHelpers } from './yard-helper-observations.mjs'
import { inspectPodOrders } from './pod-order-observations.mjs'
import { inspectAfloat } from './afloat.mjs'
import { inspectUndersea } from './inspect-undersea.mjs'
import { inspectEntry } from './inspect-entry.mjs'
import { inspectStructurePoints } from './inspect-structure-points.mjs'
import assert from 'node:assert/strict'
import { inspectCargo } from './cargo-observations.mjs'
import { inspectFire, groundEvidence } from './fire-observations.mjs'
import { helperEvidence } from './helper-roles.mjs'
import { inspectCrossings } from './crossing-observations.mjs'
import { inspectSonar } from './sonar-observations.mjs'
import { defenseStage, inspectDefense } from './defense-observations.mjs'
import { inspectWreck } from './wreck-observations.mjs'
import { inspectGeneration } from './power-observations.mjs'
import { inspectStrategic } from './strategic-observations.mjs'
import { inspectSockets } from './socket-observations.mjs'
import { inspectPersonal } from './personal-observations.mjs'
import { inspectEconomy } from './economy-observations.mjs'
import { inspectIndustry } from './industry-observations.mjs'
import { inspectBarrier } from './barrier-observations.mjs'
import { inspectEnhancement } from './enhancement-observations.mjs'
import { validateInjury, injuryFacts } from './injury-observations.mjs'
import { inspectEngineers, validateService } from './service-observations.mjs'
import { inspectPods } from './pod-observations.mjs'
import { inspectPlant } from './plant-observations.mjs'
import { inspectBoarding } from './boarding-observations.mjs'
import { inspectLand } from './land-effect-observations.mjs'
import { inspectMobile, mobileContext } from './mobile-observations.mjs'
import { inspectStructure } from './structure-observations.mjs'
import { inspectPlume } from './plume-observations.mjs'
import { inspectUnfold, unfoldActor } from './unfold-observations.mjs'
import { inspectDeathTarget, deathActor } from './death-target-observations.mjs'
import { inspectRearTurret, rearTurretActor } from './rear-turret-observations.mjs'
import { inspectFerry } from './ferry-observations.mjs'
import { inspectDive } from './dive-observations.mjs'
import { inspectAim } from './aim-observations.mjs'
import { inspectCharge } from './charge-observations.mjs'
import { validateShield } from './shield-observations.mjs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { hashFile } from '../files.mjs'
import { lines, table } from './cases.mjs'
import { inspectDock } from './dock-observations.mjs'
import { inspectCrash } from './crash-observations.mjs'
import { commonEvents, describeProbe, fields, validateArms, validateSink, waterline, waterFacts } from './observations.mjs'
import { inspectMobileHits } from './inspect-mobile-damage.mjs'
import { inspectRider } from './inspect-rider.mjs'
import { inspectStructureDamage } from './inspect-structure-damage.mjs'

const lanes = ['c','u','e','n','d','x']
const streams = ['state','checks','views','entries']
const rideStages = {
  load: 'entity carrier', attach: 'entity seat', detach: 'entity seat',
  unload: 'cargo x y z', cargo: 'cargo', target: 'entity id x y z',
  pose: 'serial stage entity x y z w qx qy qz seconds rate duration',
  point: 'serial slot x y z forwardX forwardY forwardZ',
  launch: 'serial index selector argc',
  birth: 'serial index selector entity x y z w qx qy qz vx vy vz',
  'no-shot': 'serial index selector'
}

function validateRide(job, rows) {
  const base = rows.filter(r => !/^(pose|point|launch|birth|no-shot)\|/.test(r.marker))
  const { rider, carrier, enemy, acquire, cap } = job
  assert.equal(base.length,9)
  const [plane,subject] = base.map(r => r.marker.split('|')[1])
  assert.match(plane,/^\d+$/)
  assert.match(subject,/^\d+$/)
  assert.notEqual(plane,subject)
  const byKey = Object.fromEntries(base.map(r => [r.marker.split('|')[0] + ':' + r.marker.split('|')[1],r]))
  const target = base.find(r => r.marker.startsWith('target|'))
  assert.match(target?.marker ?? '',/^target\|\d+\|[a-z0-9]+\|169\|16\|100$/)
  const [,victim,id] = target.marker.split('|')
  assert.equal(id,enemy)
  const attached = byKey['attach:' + subject], released = byKey['detach:' + subject]
  assert(+attached.tick > 10 && +attached.tick < 200 && +released.tick > 200 && +released.tick < cap-3)
  assert.equal(acquire < +released.tick, acquire === 235)
  const expected = [
    [5,`spawn|${plane}|${carrier}|112|25|80`],
    [5,`spawn|${subject}|${rider}|112|16|84`],
    [10,`load|${subject}|${plane}`],
    [+attached.tick,`attach|${subject}|Attachpoint_Lrg_01`],
    [200,'unload|1|160|16|96'],
    [+released.tick,`detach|${subject}|Attachpoint_Lrg_01`],
    [acquire,target.marker],
    [cap-3,'cargo|0'],
    [cap-1,'end']
  ].sort((a,b) => a[0]-b[0])
  assert.deepEqual(base.map(r => [+r.tick,r.marker]),expected)
  const samples = [], births = []
  let serial = 0
  const numeric = fields => fields.every(v => v.length && Number.isFinite(Number(v)))
  for (let i=0; i<rows.length; i++) {
    const {tick,marker} = rows[i]
    if (!marker.startsWith('pose|')) {
      assert(!/^(launch|birth|point|no-shot)\|/.test(marker), 'orphan observation')
      continue
    }
    assert(job.probe)
    const [,n,stage,owner,...pose] = marker.split('|')
    assert.equal(n,String(++serial))
    assert.equal(owner,subject)
    assert.equal(pose.length,10)
    assert(numeric(pose.slice(0,7)))
    assert(numeric(pose.slice(7)) || pose.slice(7).every(v=>v==='-'))
    let muzzle
    for (const slot of job.route) {
      const point = rows[++i]
      assert.equal(point.tick,tick)
      const [kind,key,idx,...fields] = point.marker.split('|')
      assert.deepEqual([kind,key,idx],['point',n,String(slot)])
      assert(fields.length===6 && numeric(fields))
      muzzle = fields.slice(0,3)
    }
    if (stage === 'sample') samples.push(+tick)
    else if (stage === 'launch') {
      assert(+tick >= +released.tick && +tick >= acquire)
      const launch = rows[++i], birth = rows[++i]
      assert.equal(launch.tick,tick)
      assert.equal(birth.tick,tick)
      const [kind,key,index,selector,count] = launch.marker.split('|')
      assert.deepEqual([kind,key,selector],['launch',n,'Turret_Muzzle_02'])
      assert(/^\d+$/.test(count) && /^\d+$/.test(index))
      const [type,pair,weapon,label,entity,...values] = birth.marker.split('|')
      assert.deepEqual([type,pair,weapon,label],['birth',n,index,selector])
      assert(/^\d+$/.test(entity) && values.length===10 && numeric(values))
      assert.deepEqual(values.slice(0,3),muzzle)
      births.push(entity)
    } else {
      assert(['attach','detach'].includes(stage))
      assert.equal(tick,byKey[stage + ':' + subject].tick)
    }
  }
  if (job.probe) {
    assert.deepEqual(samples,Array.from({length:116},(_,i)=>225+i))
    assert(births.length && new Set(births).size===births.length)
    assert.equal(serial,118+births.length)
  }
  return new Map([[plane,carrier],[subject,rider],[victim,enemy]])
}

const schema = {
  ...rideStages,
  body: 'entity x y z w qx qy qz moving',
  bounds: 'entity minX minY minZ maxX maxY maxZ',
  watch: 'entity slot x y z forwardX forwardY forwardZ',
  spawn: 'entity id x y z',
  move: 'entity x y z',
  turn: 'entity x y z',
  stop: 'entity'
}
const readJSON = p => JSON.parse(readFileSync(p,'utf8'))
const jsonEqual = (a,b) => JSON.stringify(a) === JSON.stringify(b)

export function validateStreams(data, cap) {
  for (const k of ['state','checks']) {
    const step = k === 'state' ? 1 : 50
    const pattern = k === 'state' ? /^\d+ [0-9a-f]{16}$/ : /^\d+ [0-9a-f]{32}$/
    assert(data[k].length > Math.floor(cap / step), 'incomplete ' + k)
    for (const [i, row] of data[k].entries()) {
      assert.match(row, pattern)
      assert.equal(parseInt(row), i * step, k)
    }
  }
  assert(data.views.length > cap, 'incomplete views')
  let cursor = 0
  for (const [i, row] of data.views.entries()) {
    const v = row.split(' ')
    assert.equal(v.length,14)
    assert.equal(v[0],String(i))
    assert(v.slice(1,7).every(x => /^\d+$/.test(x)))
    assert(v.slice(7).every(x => /^[0-9a-f]{16}$/.test(x)))
    const counts = lanes.map(()=>0)
    while (data.entries[cursor]?.startsWith(i + ' ')) {
      const entry = data.entries[cursor++]
      assert.match(entry, /^\d+ [cuendx] [0-9a-f]{8} [0-9a-f]{16}$/)
      counts[lanes.indexOf(entry.split(' ')[1])]++
    }
    assert.deepEqual(counts, v.slice(1,7).map(Number), 'entries at ' + i)
  }
  assert.equal(cursor, data.entries.length)
}

function compareRows(left, right, name, cap) {
  const live = { reference: 0, candidate: 0, different: 0, rows: 0, first: null }
  const tail = { ...live }
  let a = 0, b = 0
  const beat = row => row === undefined ? Infinity : parseInt(row)
  while (a < left.length || b < right.length) {
    const tick = Math.min(beat(left[a]), beat(right[b]))
    const counter = tick <= cap ? live : tail
    const x = a, y = b
    while (beat(left[a]) === tick) a++
    while (beat(right[b]) === tick) b++
    counter.reference += a-x
    counter.candidate += b-y
    let unequal = false
    for (let j=0; j<Math.max(a-x,b-y); j++) {
      const r = x+j < a ? left[x+j] : null
      const c = y+j < b ? right[y+j] : null
      if (r === c) continue
      counter.rows++
      unequal = true
      if (counter.first) continue
      const lv = r?.split(' '), rv = c?.split(' ')
      const index = lv && rv ? lv.findIndex((f,i) => rv[i] !== f) : -1
      const field = index < 0 ? 'presence' : name === 'entries' ? ['tick','lane','entity','digest'][index]
        : name === 'views' ? 'column-' + index : 'digest'
      counter.first = { tick, stage: name, row: j+1, field, reference: r, candidate: c }
      if (name === 'entries') counter.first.entity = (lv ?? rv)[2]
    }
    if (unequal) counter.different++
  }
  return { live, tail }
}

function validateWalk(job, events) {
  const actors = new Map()
  let i = 0
  function take(t, stage, entity) {
    const row = events[i++]
    assert(row && row.tick === String(t), 'missing ' + stage + ' at tick ' + t)
    const [name, id, ...fields] = row.marker.split('|')
    assert.equal(name, stage)
    assert.match(id, /^\d+$/)
    if (entity !== undefined) assert.equal(id, entity)
    assert.equal(fields.length + 1, schema[stage].split(' ').length)
    return [id,...fields]
  }
  for (const { id, x, z } of job.actors) {
    const [entity, ...args] = take(5,'spawn')
    assert.deepEqual(args, [id,String(x),'16',String(z)])
    assert(!actors.has(entity))
    actors.set(entity, id)
  }
  const subjects = [...actors.keys()]
  for (let tick=5; tick<job.cap-1; tick++) {
    if (job.probe) {
      for (const [j, actor] of job.actors.entries()) {
        const entity = subjects[j]
        const body = take(tick,'body',entity)
        assert(['true','false'].includes(body.at(-1)))
        const values = [...body.slice(1,-1), ...take(tick,'bounds',entity).slice(1)]
        for (const { slot } of actor.slots) {
          const [, n, ...v] = take(tick,'watch',entity)
          assert.equal(n, String(slot))
          values.push(...v)
        }
        assert(values.every(v => v.length && Number.isFinite(+v)), 'invalid probe')
      }
    }
    for (const [j, actor] of job.actors.entries()) {
      for (const [t, order, x, z] of actor.orders) {
        if (t !== tick) continue
        const [, ...args] = take(t,order,subjects[j])
        if (order !== 'stop') assert.deepEqual(args, [x,job.field === 'slope' ? 22 : 16,z].map(String))
      }
    }
  }
  assert.equal(events.length, i+1)
  return actors
}

const worksStages = {
  clear:'entity',
  spawn:'entity id army x y z', build:'entity product x y z canBuild place',
  make:'entity product count canBuild', upgrade:'entity product canBuild',
  progress:'entity id fraction building', census:'entity id fraction',
  eco:'mass energy incomeMass incomeEnergy usedMass usedEnergy', contact:'near far',
  work:'entity id fraction progress health inProgress building upgrading focus parent',
  pose:'entity x y z w qx qy qz', radar:'entity enabled radius',
  point:'entity slot x y z forwardX forwardY forwardZ'
}

const worksSlots = {
  url0105:[0,3], urb0101:[0,64,3,14,36,50,65,4,20,40,54,68],
  urb3101:[0,1,3,8], urb3201:[0,1,3,8]
}

function validateWorks(job, rows) {
  const owners = new Map(), readings = new Map()
  const orders = [], census = [], progress = []
  for (const {tick,marker} of rows) {
    const [stage,entity,id,...rest] = marker.split('|')
    if (stage==='end') continue
    const fields = worksStages[stage] ?? schema[stage]
    assert(fields && marker.split('|').length === fields.split(' ').length+1,marker)
    if (['spawn','progress','work','census'].includes(stage)) {
      if (owners.has(entity)) assert.equal(owners.get(entity),id)
      owners.set(entity,id)
    }
    if (['spawn','build','make','upgrade','stop','clear'].includes(stage)) orders.push([+tick,marker])
    else if (stage==='census') census.push([+tick,id,rest[0]])
    else if (stage==='progress') progress.push([+tick,id,+rest[0]])
    else {
      assert(job.probe)
      if (!readings.has(+tick)) readings.set(+tick,[])
      readings.get(+tick).push(marker)
    }
  }
  assert.equal(orders.filter(([,m])=>m.startsWith('spawn|')).length,6)
  assert.deepEqual(orders.slice(6),[
    [10,'build|2|urb1101|124|16|128|true|true'],
    [10,'make|3|url0101|1|true'],
    [10,'upgrade|4|urb3201|true'],
    ...(job.cancel ? [[140,'stop|4']] : job.clear ? [[140,'clear|4']] : [])
  ])
  for (const product of ['urb1101',job.clear ? 'urb3101' : 'urb3201','url0101']) {
    assert(census.some(([t,id,x])=>t===717 && id===product && x==='1'),product)
  }
  assert(progress.some(([t,id,x])=>t===139 && id==='urb3201' && x>0 && x<1))
  assert.equal(progress.some(([t,id,x])=>t===150 && id==='urb3201' && x>0 && x<1),!job.clear)
  if (job.probe) {
    assert.equal(readings.size,171)
    for (const markers of readings.values()) {
      assert(markers[0].startsWith('eco|') && markers[1].startsWith('contact|'))
      for (let i=2; i<markers.length; i++) {
        const [kind,entity,id] = markers[i].split('|')
        assert.equal(kind,'work')
        assert(markers[++i].startsWith('pose|'+entity+'|'))
        if (id==='urb3101' || id==='urb3201') assert(markers[++i].startsWith('radar|'+entity+'|'))
        for (const slot of worksSlots[id] ?? []) assert(markers[++i].startsWith('point|'+entity+'|'+slot+'|'))
      }
    }
    assert(readings.get(12).some(s=>s.startsWith('work|5|url0101|') && s.endsWith('|3')))
    assert(readings.get(42).some(s=>s.startsWith('work|5|url0101|1|') && s.endsWith('|5')))
    assert(readings.get(7).includes('contact|1|-'))
    assert(readings.get(610).includes(job.clear ? 'contact|1|-' : 'contact|1|1'))
    assert.equal(readings.get(140).some(m=>m.startsWith('work|6|urb3201|')),!job.clear)
  }
  return owners
}

function difference(job,stage,i,a,b) {
  const v = a?.marker.split('|'), w = b?.marker.split('|')
  const j = v && w ? v.findIndex((s,k)=>s!==w[k]) : -1
  const kind=job.kind==='deathTarget'?({308:'naturalTarget',309:'sink'}[job.group]??job.kind):job.kind
  const key=kind==='defense'?defenseStage((a??b).marker):
    kind==='landEffects'&&job.deployment&&stage==='unit'?'product':stage
  const columns = (kind==='boardingContact'&&job.approach?fields[kind]['approach-'+key]:null) ?? fields[kind]?.[key] ?? (job.kind==='works' ? worksStages[stage] : null) ?? schema[stage]
  const field = !a || !b ? 'presence' : a.tick!==b.tick ? 'tick' : j===0 ? 'stage' :
    j<0 ? 'presence' : columns?.split(' ')[j-1] ?? 'field-'+j
  const delta = { tick:+(a ?? b).tick,stage,row:i+1,field,reference:a?.marker ?? null,candidate:b?.marker ?? null }
  if (field==='tick') delta.actualTick = +b.tick
  return delta
}

export function commonDifference(job,ordinary,probe) {
  const shared = commonEvents(job,probe)
  for (let i=0;i<Math.max(ordinary.length,shared.length);i++) {
    const a = ordinary[i], b = shared[i]
    if (a && b && a.tick===b.tick && a.marker===b.marker) continue
    const [stage,entity] = (a ?? b).marker.split('|')
    const delta={ ...difference(job,stage,i,a,b),entity }
    if(job.kind==='mobileBuilders')Object.assign(delta,mobileContext(job,ordinary,i))
    if(job.kind==='unfoldFire')Object.assign(delta,unfoldActor(job,ordinary,delta))
    if(job.kind==='deathTarget')Object.assign(delta,deathActor(job,ordinary[i]??shared[i]))
    if(job.kind==='rearTurret')Object.assign(delta,rearTurretActor(job,ordinary,delta))
    return delta
  }
  return null
}

const fieldStats = (detail,id,stage) => {
  const key=id+'/'+stage
  return detail.byUnit[key] ??= {rows:0,different:0,first:null}
}

// Only numeric changes in an observed transform qualify. A different
// owner, selector, serial, callback, time or row count changes the event.
function observedPose(a,b,shortSlot=false) {
  if (!a || !b || a.tick!==b.tick) return false
  const left=a.marker.split('|'),right=b.marker.split('|')
  if (left.length!==right.length || left.length<(shortSlot?8:9)) return false
  return left.every((v,i)=>i<left.length-6 ? v===right[i] :
    [v,right[i]].every(t=>t.trim()!=='' && Number.isFinite(+t)))
}

export function compareEvents(job, left, right) {
  for (const rows of [left,right]) {
    assert(rows.length && rows.at(-1).marker === 'end', 'missing end event')
    assert.equal(rows.at(-1).tick, String(job.cap - (['rearTurret','unfoldFire'].includes(job.kind)?2:1)))
    for (const [i, { tick, marker }] of rows.entries()) {
      assert(/^\d+$/.test(tick) && (!i || +tick >= +rows[i-1].tick) && marker)
    }
  }
  const firing = job.kind==='fire' ? inspectFire(job,left) : null
  const crossings = job.kind==='crossings' ? inspectCrossings(job,left,right,difference) : null
  const enhanced = job.kind==='enhancement' ? inspectEnhancement(job,left,right,difference) : null
  const sonar = job.kind==='sonar' ? inspectSonar(job,left) : null
  const defense = job.kind==='defense' ? inspectDefense(job,left,right) : null
  const wreck = job.kind==='wreck' ? inspectWreck(job,left,right) : null
  const generation = job.kind==='generation' ? inspectGeneration(job,left,right) : null
  const strategic = job.kind==='strategic' ? inspectStrategic(job,left,right) : null
  const sockets = job.kind==='sockets' ? inspectSockets(job,left,right) : null
  const personal = job.kind==='personal' ? inspectPersonal(job,left,right) : null
  const economy = job.kind==='economy' ? inspectEconomy(job,left,right) : null
  const industry = job.kind==='industry' ? inspectIndustry(job,left,right,difference) : null
  const barrier = job.kind==='barrier' ? inspectBarrier(job,left,right,difference) : null
  if(job.kind==='sink'&&(job.subject==='aircraft'||job.subject==='hover'||job.carried))validateSink(job,right)
  const dock = job.kind==='dock' ? inspectDock(job,left,right,difference) : null
  const pods = job.kind==='pods' ? inspectPods(job,left,right) : null
  const plant = job.kind==='plant' ? inspectPlant(job,left,right) : null
  const rider = job.kind==='riderDamage' ? inspectRider(job,left,right) : null
  const damage = job.kind==='structureDamage' ? inspectStructureDamage(job,left,right) : null
  const mobileHits = job.kind==='mobileDamage' ? inspectMobileHits(job,left,right) : null
  const bands = job.kind==='launcherBands' ? inspectLauncherBands(job,left) : null
  const dart = job.kind==='dart' ? inspectDart(job,left) : null
  const tactical = job.kind==='flare' ? inspectFlare(job,left) : job.kind==='split' ? inspectSplit(job,left) :
    job.kind==='incoming' ? inspectIncoming(job,left) : job.kind==='releaseBuild' ? inspectRelease(job,left) : null
  const support = job.kind==='preset' ? inspectPreset(job,left) : null
  const sight = job.kind==='vision' ? inspectVision(job,left) : null
  const sinking = job.kind==='shoreDeath' ? inspectShoreDeath(job,left) : null
  const opposed = job.kind==='rear' ? inspectRear(job,left) :
    job.kind==='shoreTurn' ? inspectTurn(job,left) : null
  const storm = job.kind==='storm' ? inspectStorm(job,left) : null
  const creationEffects = job.kind==='creationEffects' ? inspectCreationEffects(job,left) : null
  const orbital = job.kind==='orbital' ? inspectOrbital(job,left) : null
  const patrol = job.kind==='patrol' ? inspectPatrol(job,left,right) : null
  const yardService = job.kind==='yardService' ? inspectYardService(job,left,right,difference) : null
  const yardHelpers = job.kind==='yardHelpers' ? inspectYardHelpers(job,left,right,difference) : null
  const podOrders = job.kind==='podOrders' ? inspectPodOrders(job,left,right,difference) : null
  const afloat = job.kind==='afloat' ? inspectAfloat(job,left) : null
  const sea = job.kind==='undersea' ? inspectUndersea(job,left,right) : null
  const waterEntry = job.kind==='waterEntry' ? inspectEntry(job,left,right) : null
  const structurePoints = job.kind==='structureHits' ? inspectStructurePoints(job,left,right) : null
  const boarding = job.kind==='boardingContact' ? inspectBoarding(job,left,right,difference) : null
  const land = job.kind==='landEffects' ? inspectLand(job,left) : null
  const mobile = job.kind==='mobileBuilders' ? inspectMobile(job,left,right) : null
  const structure = job.kind==='structure' ? inspectStructure(job,left,right) : null
  const plume = job.kind==='plume' ? inspectPlume(job,left,right) : null
  const unfold = job.kind==='unfoldFire' ? inspectUnfold(job,left,right) : null
  const death = job.kind==='deathTarget' ? inspectDeathTarget(job,left,right) : null
  const rearTurret = job.kind==='rearTurret' ? inspectRearTurret(job,left,right) : null
  const ferry = job.kind==='ferry' ? inspectFerry(job,left,right) : null
  const dive = job.kind==='dive' ? inspectDive(job,left,right) : null
  const aim = job.kind==='aim' ? inspectAim(job,left,right) : null
  const charge = job.kind==='charge' ? inspectCharge(job,left,right) : null
  const engineer = job.kind==='service'&&job.engineer ? inspectEngineers(job,left,right) : null
  const crash = job.kind==='crash' ? inspectCrash(job,left,right,difference) : null
  const owners = podOrders?.owners ?? yardHelpers?.owners ?? yardService?.owners ?? patrol?.owners ?? tactical?.owners ?? support?.owners ?? sight?.owners ?? bands?.owners ?? dart?.owners ?? sinking?.owners ?? opposed?.owners ?? storm?.owners ?? creationEffects?.owners ?? orbital?.owners ?? afloat?.owners ?? sea?.owners ?? waterEntry?.owners ?? structurePoints?.owners ?? mobileHits?.owners ?? rider?.owners ?? damage?.owners ?? boarding?.owners ?? land?.owners ?? mobile?.owners ?? defense?.owners ?? death?.owners ?? unfold?.owners ?? rearTurret?.owners ?? plume?.owners ?? structure?.owners ?? charge?.owners ?? plant?.owners ?? ferry?.owners ?? aim?.owners ?? dive?.owners ?? pods?.owners ?? engineer?.owners ?? dock?.owners ?? crash?.owners ?? barrier?.owners ?? wreck?.owners ?? generation?.owners ?? strategic?.owners ?? sockets?.owners ?? personal?.owners ?? economy?.owners ?? industry?.owners ?? sonar?.owners ?? enhanced?.owners ?? crossings?.owners ?? firing?.owners ?? {walk:validateWalk,ride:validateRide,works:validateWorks,arms:validateArms,sink:validateSink,shield:validateShield,service:validateService,injury:validateInjury}[job.kind](job,left)
  const summary = { reference: left.length, candidate: right.length, different: 0, first: null, byStage: {}, points: {} }
  if (crash) Object.assign(summary,{crash:crash.summary,points:crash.points,alignedStages:crash.stages})
  if (dock) Object.assign(summary,{dock:dock.summary,points:dock.points,alignedStages:dock.stages})
  if (pods) summary.pods=pods.summary
  if (plant) summary.plant=plant.summary
  if (rider) summary.riderDamage=rider.summary
  if (damage) summary.structureDamage=damage.summary
  if (mobileHits) summary.mobileDamage=mobileHits.summary
  const effects=bands?.summary ?? dart?.summary ?? sinking?.summary ?? opposed?.summary ?? storm?.summary ?? creationEffects?.summary
  if(effects) Object.assign(effects,{poseFieldsOnly:true,byUnit:{}})
  if (bands) summary.launcherBands=bands.summary
  if (dart) summary.dart=dart.summary
  if (tactical) summary[job.kind]=tactical.summary
  if (support) summary.preset=support.summary
  if (sight) summary.vision=sight.summary
  if (sinking) summary.shoreDeath=sinking.summary
  if (opposed) summary.rear=opposed.summary
  if (storm) summary.storm=storm.summary
  if (creationEffects) summary.creationEffects=creationEffects.summary
  if (orbital) summary.orbital=orbital.summary
  if (patrol) summary.patrol=patrol.summary
  if (yardService) summary.yardService=yardService.summary
  if (yardHelpers) summary.yardHelpers=yardHelpers.summary
  if (podOrders) summary.podOrders=podOrders.summary
  if (afloat) summary.afloat=afloat.summary
  if (sea) summary.undersea=sea.summary
  if (waterEntry) summary.waterEntry=waterEntry.summary
  if (structurePoints) summary.structureHits=structurePoints.summary
  if (boarding) Object.assign(summary,{boardingContact:boarding.summary,points:boarding.points,alignedStages:boarding.stages})
  if (land) summary.landEffects=land.summary
  if (mobile) summary.mobileBuilders=mobile.summary
  if (structure) summary.structure=structure.summary
  if (plume) summary.plume=plume.summary
  if (unfold) summary.unfoldFire=unfold.summary
  if (death) summary.deathTarget=death.summary
  if (rearTurret) summary.rearTurret=rearTurret.summary
  if (ferry) summary.ferry=ferry.summary
  if (dive) summary.dive=dive.summary
  if(aim)summary.aim=aim.summary
  if(charge)summary.charge=charge.summary
  const describe = podOrders?.describe ?? yardHelpers?.describe ?? yardService?.describe ?? patrol?.describe ?? tactical?.describe ?? support?.describe ?? sight?.describe ?? bands?.describe ?? dart?.describe ?? sinking?.describe ?? opposed?.describe ?? storm?.describe ?? creationEffects?.describe ?? orbital?.describe ?? afloat?.describe ?? sea?.describe ?? waterEntry?.describe ?? structurePoints?.describe ?? mobileHits?.describe ?? rider?.describe ?? damage?.describe ?? boarding?.describe ?? land?.describe ?? mobile?.describe ?? defense?.describe ?? wreck?.describe ?? generation?.describe ?? strategic?.describe ?? sockets?.describe ?? personal?.describe ?? economy?.describe ?? death?.describe ?? unfold?.describe ?? rearTurret?.describe ?? plume?.describe ?? structure?.describe ?? charge?.describe ?? plant?.describe ?? ferry?.describe ?? aim?.describe ?? dive?.describe ?? pods?.describe ?? dock?.describe ?? crash?.describe ?? firing?.describe ?? (fields[job.kind] && describeProbe(job,left))
  if (firing) Object.assign(summary,{fire:firing.fire,shots:firing.shots})
  if (firing&&job.ground&&job.probe)summary.ground=groundEvidence(job,firing,right)
  if (job.water) summary.water=waterFacts(job,left)
  if (job.carried) Object.assign(summary,{carried:inspectCargo(job,left,right),controls:{}})
  if (sonar) summary.sonar=sonar.summary
  if (defense) summary.defense=defense.summary
  if (wreck) summary.wreck=wreck.summary
  if (generation) summary.generation=generation.summary
  if (strategic) summary.strategic=strategic.summary
  if (sockets) summary.sockets=sockets.summary
  if (personal) summary.personal=personal.summary
  if (economy) summary.economy=economy.summary
  if (industry) summary.industry=industry.summary
  if (barrier) summary.barrier=barrier.summary
  if (enhanced) summary.enhancement=enhanced.enhancement
  if (crossings) Object.assign(summary,{crossings:crossings.crossings,points:crossings.points,alignedStages:crossings.alignedStages})
  if (job.kind==='service') summary.sites = {}
  if (engineer) summary.engineer=engineer.summary
  if (job.kind==='injury' || wreck) {
    summary.injury=injuryFacts(job,left)
    summary.effects={}
  }
  if (job.kind==='sink') Object.assign(summary,{reads:{},helpers:{},callbacks:{}})
  if (job.kind==='sink' && job.probe) summary.waterline = waterline(job,left,right)
  for (let i=0; i<Math.max(left.length,right.length); i++) {
    const a = left[i], b = right[i]
    const [stage,key,value,actor,projectile] = (a ?? b).marker.split('|')
    assert(/^[a-z][a-z-]*$/.test(stage) && !Object.hasOwn(Object.prototype,stage))
    const probe = describe?.(i)
    const slot = dart && stage==='slot' ? key : (firing || rearTurret || unfold || tactical) && stage==='point' ? probe?.slot : value
    const entity = job.egg && stage==='random' ? undefined :
      (industry || barrier) && ['bank','frame','grant'].includes(stage) ? undefined :
      probe ? probe.entity : fields[job.kind] ? key :
      job.kind==='works' ? (['eco','contact','end'].includes(stage) ? undefined : key) : stage==='pose' ? actor : stage==='birth' ? projectile :
      ['launch','point'].includes(stage) ? [...owners.keys()][1] : key
    const stats = summary.byStage[stage] ??= { rows: 0, different: 0 }
    stats.rows++
    const id = podOrders ? probe?.input?.unit : owners.get(entity)
    const point = !boarding && !dock && !crossings && !crash && !(mobile && probe?.missing) && (['watch','point'].includes(stage) || dart && stage==='slot' || land && stage==='socket' || creationEffects && stage==='frame' || storm && ['joint','segment'].includes(stage)) && id && slot!==undefined ?
      (summary.points[id + '/' + slot] ??= { rows: 0, different: 0, first: null }) : null
    const assessed=effects&&id ? fieldStats(effects,id,stage) : null
    if(assessed)assessed.rows++
    if (point) point.rows++
    let observation
    if ((job.kind==='injury' || wreck) && a && id) {
      const name=['hit','result','follow','skip'].includes(stage) ? slot :
        ['gone','site','stage','read'].includes(stage) || wreck && ['copy','copied','debris','wreck-point'].includes(stage) ? stage : null
      if (name) {
        observation = summary.effects[entity+'/'+name] ??= {rows:0,different:0,first:null}
        observation.rows++
      }
    }
    if (job.kind==='service' && a && ['order','work','clear','site'].includes(stage)) {
      observation = summary.sites[stage+'/'+slot] ??= {rows:0,different:0,first:null}
      observation.rows++
    }
    if (job.kind==='sink' && a) {
      const group = stage==='control' ? summary.controls : stage==='read' ? summary.reads : stage==='random' ? summary.helpers :
        stage==='stage' ? summary.callbacks : null
      if (group) {
        const name = stage==='read'||stage==='control' ? id+'/'+slot : stage==='random' ? slot : key
        observation = group[name] ??= { rows:0,different:0,first:null }
        observation.rows++
      }
    }
    if (a && b && a.tick === b.tick && a.marker === b.marker) continue
    summary.different++
    stats.different++
    const delta = { ...difference(job,stage,i,a,b), entity, id, ...probe }
    if(unfold)Object.assign(delta,unfoldActor(job,left,delta))
    if(rearTurret)Object.assign(delta,rearTurretActor(job,left,delta))
    if(job.water)delta.input={...summary.water,...delta.input}
    if(sonar)delta.input=sonar.input(entity,delta.tick)
    if(industry)delta.input=industry.input(entity,delta.tick,stage,slot)
    if(barrier)delta.input=barrier.input(entity,delta.tick)
    if(enhanced)delta.input={item:job.item,order:job.orders.findLast(o=>o[0]<delta.tick) ?? null}
    if (crossings && id) {
      const actor=job.actors.find(u=>u.id===id)
      delta.input={field:job.field,order:actor.orders.findLast(o=>o[0]<delta.tick) ?? null}
      if(stage==='point')delta.slot=+slot
      if(stage==='contact')delta.selector=(a ?? b).marker.split('|')[3]
    }
    tactical?.difference(i,delta)
    support?.difference(i,delta)
    sight?.difference(i,delta)
    firing?.difference(i,delta)
    structure?.difference(i,delta)
    charge?.difference(i,delta)
    rider?.difference(i,delta)
    damage?.difference(i,delta)
    structurePoints?.difference(i,delta)
    mobileHits?.difference(i,delta)
    land?.difference(i,delta)
    mobile?.difference(i,delta)
    if(effects && (!point || !observedPose(a,b,dart && stage==='slot')))effects.poseFieldsOnly=false
    if(assessed){
      assessed.different++
      assessed.first ??= delta
    }
    stats.first ??= delta
    if (observation) {
      observation.different++
      observation.first ??= delta
    }
    if (point) {
      delta.slot = +slot
      if (stage === 'watch') delta.selector = job.actors.find(u => u.id === id)?.slots.find(p => p.slot === +slot)?.name
      point.different++
      point.first ??= delta
    }
    summary.first ??= delta
  }
  return summary
}

export function compareStreams(reference, candidate, cap) {
  validateStreams(reference, cap)
  validateStreams(candidate, cap)
  return Object.fromEntries(streams.map(name => [name, compareRows(reference[name],candidate[name],name,cap)]))
}

function readStreams(dir) {
  return Object.fromEntries(streams.map(key => [key, lines(join(dir,key+'.txt'))]))
}

export function compareCase({ dir, ref, record }) {
  const { job, observed, manifest, candidate, replay, native, reads, outcomes, reports } = record
  const path = join(ref, 'manifest.json')
  assert.equal(hashFile(path).sha256, manifest)
  const source = readJSON(path)
  assert.equal(source.id, job.id)
  assert.equal(source.digest, job.digest)
  assert.equal(source.replaySHA256, replay)
  assert.equal(source.variant,job.field)
  assert.equal(source.cap,job.cap)
  for (const [root, hashes] of [[dir,observed],[ref,source.outputs]]) {
    for (const k of ['state.txt','checks.txt','views.txt','entries.txt','events.tsv','order.txt']) {
      assert.equal(hashFile(join(root,k)).sha256,hashes[k],k)
    }
  }
  for (const k of ['access.tsv','results.tsv']) assert.equal(hashFile(join(ref,k)).sha256,source.outputs[k])
  const left = readStreams(ref), right = readStreams(dir)
  const comparison = compareStreams(left,right,job.cap)
  left.markers=table(join(ref,'events.tsv'))
  right.markers=table(join(dir,'events.tsv'))
  const events = compareEvents(job,left.markers,right.markers)
  const helper=helperEvidence(job,events,left,right)
  if(helper)events.helper=helper
  assert.equal(events.reference, source.writer.events)
  const results = table(join(ref,'results.tsv'))
  const observedResults = outcomes.players.map(p => [p.army,p.result])
  const expectedResults = results.filter(r => r.result !== '-').map(r => [+r.army,r.result])
  const matchedResults = jsonEqual(observedResults,expectedResults)
  const missingReports = left.checks.filter(s => parseInt(s) <= job.cap && !reports.some(r => r.beat === parseInt(s)))
  const comparisonList = Object.values(comparison)
  const decals = job.kind==='shoreTurn' ? compareTurnDecals(readFileSync(join(dir,'lanes.csv'),'utf8'),
    table(new URL('../../spec/reference/fixtures/T701/decals.tsv',import.meta.url))) : null
  const live = !decals?.different && comparisonList.every(r => !r.live.different) && native === 0 && matchedResults
  const tails = comparisonList.every(r => !r.tail.different)
  const first = comparisonList.map(r => r.live.first).concat(decals?.first).filter(Boolean).sort((a,b) => a.tick-b.tick)[0] ?? null
  const referenceReads = table(join(ref,'access.tsv')).filter(r => /\.(?:scm|sca)$/.test(r.path))
  return {
    job, candidate, replay, manifest, overlay: record.overlay ?? null, live, tails, native, events, streams: comparison, ...(decals ? {decals} : {}),
    strict: live && tails && !events.different && !missingReports.length,
    first, scheduled: { received: reports.length, missing: missingReports.map(s => parseInt(s)) },
    outcomes: { expectedResults, observedResults, matchedResults, unresolved: outcomes.missing },
    reads: { reference: referenceReads, candidate: reads },
    warnings: [source.writer.faults, source.reader.faults, record.warnings]
  }
}
