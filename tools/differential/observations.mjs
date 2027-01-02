import { launcherFields, launcherProbes } from './launcher-bands.mjs'
import { dartFields, dartProbes } from './dart.mjs'
import { releaseFields, releaseProbes } from './release-build.mjs'
import { incomingFields,incomingProbes } from './incoming.mjs'
import { splitFields,splitProbes } from './split.mjs'
import { flareFields,flareProbes } from './tactical.mjs'
import { presetFields,presetProbes } from './preset.mjs'
import { visionFields,visionProbes } from './vision.mjs'
import { shoreDeathFields,shoreDeathProbes } from './shore-death.mjs'
import { shoreTurnFields,shoreTurnProbes } from './shore-turn.mjs'
import { rearFields,rearProbes } from './rear.mjs'
import { stormFields,stormProbes } from './storm.mjs'
import { effectsFields,effectsProbes } from './creation-effects.mjs'
import { orbitalFields,orbitalProbes } from './orbital.mjs'
import { patrolFields,patrolProbes } from './patrol-observations.mjs'
import { yardFields,yardProbes } from './yard-service-observations.mjs'
import { helperFields,helperProbes } from './yard-helper-observations.mjs'
import { podOrderFields } from './pod-order-observations.mjs'
import { afloatFields,afloatProbes } from './afloat.mjs'
import { underseaFields,underseaProbes } from './undersea.mjs'
import { entryFields,entryProbes } from './water-entry.mjs'
import { structurePointFields,structurePointProbes } from './structure-hits.mjs'
import assert from 'node:assert/strict'
import { isLift } from './lift.mjs'
import { cargoFields, cargoProbes, ordinaryDropRows } from './cargo-observations.mjs'
import { dockFields, dockProbes } from './dock-observations.mjs'
import { plantFields, plantProbes } from './plant-observations.mjs'
import { mobileFields, mobileProbes } from './mobile-observations.mjs'
import { boardingFields, boardingProbes } from './boarding-observations.mjs'
import { landFields, landProbes } from './land-effect-observations.mjs'
import { ferryFields, ferryProbes } from './ferry-observations.mjs'
import { diveFields, diveProbes } from './dive-observations.mjs'
import { aimFields, aimProbes } from './aim-observations.mjs'
import { chargeFields, chargeProbes } from './charge-observations.mjs'
import { podFields, podProbes } from './pod-observations.mjs'
import { crashFields, crashProbes } from './crash-observations.mjs'
import { fireFields, fireProbes, inspectFire } from './fire-observations.mjs'
import { crossingFields, crossingProbes } from './crossing-observations.mjs'
import { sonarFields, sonarProbes } from './sonar-observations.mjs'
import { wreckFields, wreckProbes } from './wreck-observations.mjs'
import { generationFields, generationProbes } from './power-observations.mjs'
import { defenseFields, defenseStage, defenseProbes } from './defense-observations.mjs'
import { strategicFields, strategicProbes } from './strategic-observations.mjs'
import { socketFields, socketProbes } from './socket-observations.mjs'
import { personalFields, personalProbes } from './personal-observations.mjs'
import { economyFields, economyProbes } from './economy-observations.mjs'
import { industryFields, industryProbes } from './industry-observations.mjs'
import { barrierFields, barrierProbes } from './barrier-observations.mjs'
import { enhancementFields, enhancementProbes } from './enhancement-observations.mjs'
import { describeInjury, injuryFields, injuryProbes } from './injury-observations.mjs'
import { describeService, serviceFields, serviceProbes } from './service-observations.mjs'
import { describeShield, shieldFields, shieldProbes } from './shield-observations.mjs'
import { structureFields, structureProbes } from './structure-observations.mjs'
import { plumeFields, plumeProbes } from './plume-observations.mjs'
import { unfoldFields, unfoldProbes } from './unfold-observations.mjs'
import { rearTurretFields, rearTurretProbes } from './rear-turret-observations.mjs'
import { mobileHitFields,mobileHitProbes } from './mobile-damage.mjs'
import { riderFields,riderProbes } from './rider-damage.mjs'
import { damageFields,damageProbes } from './socket-damage.mjs'

const arms = {
  spawn:'entity id army x y z', build:'entity product x y z canBuild place',
  progress:'entity id fraction building', health:'entity health',
  pose:'serial stage entity x y z w qx qy qz building focus',
  point:'serial slot x y z forwardX forwardY forwardZ',
  launch:'serial index selector argc', birth:'serial index selector entity x y z w qx qy qz vx vy vz'
}
const sink = {
  ...cargoFields,
  completion:'entity fraction', impact:'entity kind prior',
  spawn:'entity id layer x y z surface terrain', load:'entity carrier',
  prelude:'entity id layer x y z',
  attach:'entity seat', detach:'entity seat', move:'entity cargo x y z',
  kill:'entity layer x y z cargo surface terrain', gone:'entity', present:'entity',
  random:'draw helper low high value', read:'serial slot x y z draw',
  pose:'serial x y z w qx qy qz seconds rate duration', point:arms.point,
  offset:'serial x y z draw', projectile:'slot entity x y z w qx qy qz draw',
  stage:'callback serial draw'
}

export const fields = { dock:dockFields, crash:crashFields, arms, sink, shield:shieldFields, service:serviceFields, injury:injuryFields, fire:fireFields, crossings:crossingFields, enhancement:enhancementFields, sonar:sonarFields, industry:industryFields }
fields.structure=structureFields
fields.plume=plumeFields
fields.unfoldFire=unfoldFields
const projectile='serial projectile x y z w qx qy qz vx vy vz targetX targetY targetZ'
fields.deathTarget={
  spawn:'id entity layer x y z',attack:'entity victim',kill:'entity health',gone:'entity',
  binding:'entity weapon create',launch:'serial muzzle victim x y z',empty:'serial',
  target:'entity x y z w qx qy qz seconds rate duration',control:cargoFields.control,
  birth:projectile,flight:projectile
}
fields.naturalTarget={
  ...fields.deathTarget,spawn:fireFields.spawn,health:fireFields.health,
  launch:'serial weapon muzzle victim x y z',victim:'health dead',absent:''
}
fields.rearTurret=rearTurretFields
fields.barrier=barrierFields
fields.pods=podFields
fields.wreck=wreckFields
fields.generation=generationFields
fields.strategic=strategicFields
fields.defense=defenseFields
fields.sockets=socketFields
fields.personal=personalFields
fields.economy=economyFields
fields.plant=plantFields
fields.mobileBuilders=mobileFields
fields.riderDamage=riderFields
fields.structureDamage=damageFields
fields.mobileDamage=mobileHitFields
fields.structureHits=structurePointFields
fields.waterEntry=entryFields
fields.undersea=underseaFields
fields.afloat=afloatFields
fields.orbital=orbitalFields
fields.patrol=patrolFields
fields.yardService=yardFields
fields.yardHelpers=helperFields
fields.podOrders=podOrderFields
fields.creationEffects=effectsFields
fields.launcherBands=launcherFields
fields.dart=dartFields
fields.rear=rearFields
fields.shoreTurn=shoreTurnFields
fields.releaseBuild=releaseFields
fields.incoming=incomingFields
fields.split=splitFields
fields.flare=flareFields
fields.preset=presetFields
fields.vision=visionFields
fields.shoreDeath=shoreDeathFields
fields.storm=stormFields
fields.boardingContact=boardingFields
fields.landEffects=landFields
fields.ferry=ferryFields
fields.dive=diveFields
fields.aim=aimFields
fields.charge=chargeFields
const probes = {
  charge:chargeProbes,
  aim:aimProbes,
  wreck:wreckProbes,
  generation:generationProbes,
  strategic:strategicProbes,
  sockets:socketProbes,
  personal:personalProbes,
  economy:economyProbes,
  plant:plantProbes,
  mobileBuilders:mobileProbes,
  riderDamage:riderProbes,
  structureDamage:damageProbes,
  mobileDamage:mobileHitProbes,
  structureHits:structurePointProbes,
  waterEntry:entryProbes,
  undersea:underseaProbes,
  afloat:afloatProbes,
  orbital:orbitalProbes,
  patrol:patrolProbes,
  yardService:yardProbes,
  yardHelpers:helperProbes,
  podOrders:helperProbes,
  creationEffects:effectsProbes,
  launcherBands:launcherProbes,
  dart:dartProbes,
  rear:rearProbes,
  shoreTurn:shoreTurnProbes,
  releaseBuild:releaseProbes,
  incoming:incomingProbes,
  split:splitProbes,
  flare:flareProbes,
  preset:presetProbes,
  vision:visionProbes,
  shoreDeath:shoreDeathProbes,
  storm:stormProbes,
  boardingContact:boardingProbes,
  landEffects:landProbes,
  structure:structureProbes,
  plume:plumeProbes,
  unfoldFire:unfoldProbes,
  rearTurret:rearTurretProbes,
  ferry:ferryProbes,
  dive:diveProbes,
  pods:podProbes,
  dock:dockProbes, crash:crashProbes,
  barrier:barrierProbes,
  industry:industryProbes,
  enhancement:enhancementProbes, sonar:sonarProbes,
  crossings:crossingProbes,
  fire:fireProbes,
  injury:injuryProbes, service:serviceProbes, shield:shieldProbes,
  walk:['body','watch','bounds'], ride:['pose','point','launch','birth','no-shot'],
  works:['eco','contact','work','pose','radar','point'],
  arms:['pose','point','launch','birth','no-shot'],
  sink:['read','pose','point','offset','random','projectile','stage','impact',...cargoProbes]
}
probes.deathTarget=[...probes.sink,'binding','launch','birth','empty','target','victim','absent']

export function commonEvents(job, rows) {
  if (job.kind==='defense')return rows.filter(r=>!defenseProbes.has(defenseStage(r.marker)))
  return rows.filter(r=>!probes[job.kind].includes(r.marker.split('|',1)[0]))
}

function reader(job, rows) {
  let i = 0
  function take(tick, stage, ...expected) {
    const row = rows[i++]
    assert.equal(row?.tick,String(tick), 'missing '+stage+' at '+tick)
    const [key,...args] = row.marker.split('|')
    assert.equal(key,stage)
    assert.deepEqual(args.slice(0,expected.length),expected.map(String))
    const count = fields[job.kind][stage]?.split(' ').length ?? 0
    const optional = job.kind==='sink' && (stage==='spawn' && job.subject==='drop' ? 2 :
      stage==='kill' && ['ship','aircraft','hover'].includes(job.subject) ? 3 : 0)
    assert.equal(args.length,count-optional,row.marker)
    return args.slice(expected.length)
  }
  function end() {
    take(job.cap-1,'end')
    assert.equal(i,rows.length)
  }
  return {take,end,peek:()=>rows[i]}
}

function numeric(values) {
  assert(values.every(v=>v.trim() && Number.isFinite(+v)), 'expected finite probe components')
}

function point(take,tick,serial,slot) {
  const values = take(tick,'point',serial,slot)
  numeric(values)
  return values.slice(0,3)
}

// These checks validate the reviewed reference. A different candidate must
// still reach ordered comparison so its first unequal component is retained.
export function validateArms(job, rows) {
  const {take,end} = reader(job,rows)
  const {idUnit,build,enemy,route} = job
  take(5,'spawn',1,idUnit,1,100,16,96)
  take(5,'spawn',2,'urb1201',1,56,16,88)
  let serial = 0, health
  for (let t=5;t<job.cap-1;t++) {
    if (t===10) take(t,'build',1,build,104,16,96,true,true)
    if (t===25) {
      const [fraction,building] = take(t,'progress',3,build)
      assert(+fraction>0 && +fraction<1 && building==='true')
    }
    if (t===70) take(t,'progress',3,build,1,false)
    if (t===75) {
      take(t,'spawn',1048577,enemy,2,114,16,112)
      health = take(t,'health',1048577)[0]
      numeric([health])
    }
    if (t===147) {
      const [remaining] = take(t,'health',1048577)
      numeric([remaining])
      assert(+remaining < +health)
    }
    if (!job.probe) continue
    function pose(stage) {
      const data = take(t,'pose',++serial,stage,1)
      numeric(data.slice(0,7))
      assert(['false','true'].includes(data[7]) && /^(-1|\d+)$/.test(data[8]))
      if (t===25) assert.deepEqual(data.slice(7),['true','3'])
      let muzzle
      for (const slot of route) {
        const xyz = point(take,t,serial,slot)
        if (slot===19) muzzle = xyz
      }
      return muzzle
    }
    pose('sample')
    if (t>=85 && (t-85)%10===0) {
      const xyz = pose('launch')
      take(t,'launch',serial,1,'Arm_Left_Muzzle',0)
      const [projectile,...birth] = take(t,'birth',serial,1,'Arm_Left_Muzzle')
      assert.match(projectile,/^\d+$/)
      numeric(birth)
      assert.deepEqual(birth.slice(0,3),xyz)
    }
  }
  end()
  return new Map([['1',idUnit],['2','urb1201'],['3',build],['1048577',enemy]])
}

function sinkProbe(job, {peek,take},seat) {
  const parents=job.carrierParents??job.parents
  const drop = job.subject==='drop'
  let serial=0, draw=0, offsets=0, projectiles=0
  const callbacks=[]
  while (peek() && !/^(gone|present)\|/.test(peek().marker)) {
    const {tick,marker} = peek()
    const stage = marker.split('|',1)[0]
    if (job.water) assert(+tick>=job.at && +tick<job.cap)
    if (stage==='impact' && job.water && job.subject==='aircraft') {
      const [kind,prior]=take(tick,stage,1)
      assert(/^[A-Za-z]+$/.test(kind)&&['0','1'].includes(prior))
    } else if (stage==='detach' && job.water && drop && seat) {
      take(tick,'detach',2,seat)
      seat=undefined
    } else if (stage==='random') {
      const [helper,low,high,value] = take(tick,stage,++draw)
      assert(['GetRandomInt','GetRandomFloat'].includes(helper))
      numeric([low,high,value])
      assert(+low<=+value && +value<=+high)
      if (helper==='GetRandomInt') assert(Number.isInteger(+value))
    } else if (stage==='stage') {
      const [name,seq,index] = take(tick,stage)
      assert.deepEqual([seq,index],[String(serial),String(draw)])
      if (job.water) assert(['StartSinking','SeabedWatcher','CreateWreckage','SinkDestructionEffects'].includes(name))
      callbacks.push(name)
    } else if (stage==='projectile') {
      const [slot,entity,...pose] = take(tick,stage)
      if (job.water) assert(/^(?:-1|\d+)$/.test(slot) && +slot<parents.length)
      else assert.equal(slot,'0')
      assert.match(entity,/^\d+$/)
      assert.equal(pose.pop(),String(draw))
      numeric(pose)
      projectiles++
    } else if (stage==='read') {
      const [slot,...xyz] = take(tick,stage,++serial)
      assert.equal(xyz.pop(),String(draw))
      numeric(xyz)
      assert((job.water && slot==='-1' || /^\d+$/.test(slot)) && +slot<parents.length)
      const pose = take(tick,'pose',serial)
      numeric(pose.slice(0,7))
      if (!pose.slice(7).every(x=>x==='-')) numeric(pose.slice(7))
      const chain = []
      for (let n=+slot;n>=0;n=parents[n]) {
        assert(parents[n]<n)
        chain.unshift(n)
      }
      let sample
      for (const n of chain) sample = point(take,tick,serial,n)
      if (slot!=='-1') assert.deepEqual(sample,xyz)
      if (peek()?.marker.startsWith('offset|')) {
        const v = take(tick,'offset',serial)
        assert.equal(v.pop(),String(draw))
        numeric(v)
        offsets++
      }
    } else {
      assert.fail('unexpected sinking observation '+marker)
    }
  }
  if (job.water) return
  assert.deepEqual([serial,draw,offsets,projectiles],drop ? [5,50,4,1] : [219,16,4,0])
  assert.deepEqual(callbacks,drop ? ['StartSinking','SinkDestructionEffects'] :
    ['SeabedWatcher','SinkDestructionEffects','CreateWreckage'])
}

// For generated cases the seed fixes the commands. The engine determines
// the death variant, callback order, read count and removal tick.
function validateWater(job,input) {
  const {take,peek,end}=input
  const drop=job.subject==='drop'
  let seat
  if (drop) {
    take(5,'spawn',1,job.carrier??'ura0104','Air',112,25,108)
    take(5,'spawn',2,job.unit,'Land',112,16,112)
    take(10,'load',2,1)
    if (peek()?.marker.startsWith('attach|')) {
      assert(+peek().tick>=10 && +peek().tick<=100)
      seat=take(peek().tick,'attach',2)[0]
      assert(seat.length)
    }
    take(100,'move',1,seat ? 1 : 0,job.x,12,job.z)
    const [layer,x,y,z,cargo,surface,terrain]=take(job.at,'kill',1)
    assert(['Air','Water'].includes(layer))
    assert.equal(cargo,seat ? '1' : '0')
    numeric([x,y,z,surface,terrain])
    assert(+surface>+terrain)
  } else {
    const [layer,x,y,z,surface,terrain]=take(5,'spawn',1,job.unit)
    const aircraft=job.subject==='aircraft'
    if(aircraft){
      assert.deepEqual([layer,+y,+surface,+terrain],['Air',job.y,12,4])
      take(5,'completion',1,1)
    } else if(job.subject==='hover'){
      assert.deepEqual([layer,+y,+surface,+terrain],['Water',12,12,4])
    } else assert(['Water','Sub','Seabed'].includes(layer))
    numeric([x,y,z,surface,terrain])
    assert.deepEqual([+x,+z],[job.x,job.z])
    assert(+surface>+terrain)
    // A ship may allocate other entities before the scouts spawn.
    const allocated=new Set(['1'])
    for(let n=1;n<=job.prelude;n++) {
      const [entity,...scout]=take(aircraft?5:6,'prelude')
      assert(/^[1-9]\d*$/.test(entity) && +entity<=0xffffffff && !allocated.has(entity))
      allocated.add(entity)
      assert.deepEqual(scout,['uel0101','Land',String(96+16*((n-1)%8)),'16',n>8?'80':'64'])
    }
    const [actual,...xyz]=take(job.at,'kill',1)
    if(aircraft)assert.deepEqual([actual,...xyz.map(Number)],['Air',job.x,job.y,job.z])
    else if(job.subject==='hover')assert.equal(actual,'Water')
    else assert(['Water','Sub','Seabed'].includes(actual))
    numeric(xyz)
  }
  if (job.probe) sinkProbe(job,input,seat)
  else if (drop && seat && peek()?.marker.startsWith('detach|')) take(peek().tick,'detach',2,seat)
  const id=drop ? 2 : 1
  if (peek()?.marker.startsWith('gone|')) {
    assert(+peek().tick>=job.at && +peek().tick<job.cap-1)
    take(peek().tick,'gone',id)
  } else take(job.cap-1,'present',id)
  end()
  return drop ? new Map([['1',job.carrier??'ura0104'],['2',job.unit]]) : new Map([['1',job.unit]])
}

export function waterFacts(job,rows) {
  const row=stage=>rows.find(r=>r.marker.startsWith(stage+'|'))
  const kill=row('kill').marker.split('|')
  const spawn=rows.filter(r=>r.marker.startsWith('spawn|')).at(-1).marker.split('|')
  const drop=job.subject==='drop'
  const [surface,terrain]=(drop?kill:spawn).slice(-2)
  const impact=row('impact')
  const [,entity,kind,prior]=impact?.marker.split('|')??[]
  const firstImpact=impact?{entity,tick:+impact.tick,kind,prior:+prior,water:kind==='Water'&&prior==='0'}:null
  return {...(job.subject==='aircraft'?{firstImpact}:{}),seed:job.seed,at:job.at,x:job.x,z:job.z,heading:job.heading,field:job.field,
    spawn:spawn[3],layer:kill[2],surface,terrain,
    cargo:drop?+kill[6]:null,seat:row('attach')?.marker.split('|')[2]??null,
    detached:row('detach')?.tick??null,gone:row('gone')?.tick??null,
    projectileSlots:[...new Set(rows.filter(r=>r.marker.startsWith('projectile|')).map(r=>r.marker.split('|')[1]))]}
}

export function validateSink(job,rows) {
  const input = reader(job,job.carried?ordinaryDropRows(rows):rows)
  if (job.water) {
    for (let i=1;i<rows.length;i++) assert(+rows[i].tick>=+rows[i-1].tick)
    return validateWater(job,input)
  }
  const {take,end} = input
  const drop = job.subject==='drop'
  if (drop) {
    take(5,'spawn',1,'ura0104','Air',112,25,108)
    take(5,'spawn',2,job.unit,'Land',112,16,112)
    take(10,'load',2,1)
    take(50,'attach',2,'Right_Attachpoint05')
    take(100,'move',1,1,112,12,204)
    const [x,y,z,cargo,surface,terrain] = take(250,'kill',1,'Water')
    numeric([x,y,z])
    assert.deepEqual([cargo,surface,terrain],['1','12','4'])
    take(250,'detach',2,'Right_Attachpoint05')
  } else {
    take(5,'spawn',1,job.unit,'Water',112,12,192,12,4)
    take(10,'kill',1,'Water',112,12,192)
  }
  if (job.probe) sinkProbe(job,input)
  if (drop) take(job.cap-1,'present',2)
  else take(228,'gone',1)
  end()
  return drop ? new Map([['1','ura0104'],['2',job.unit]]) : new Map([['1',job.unit]])
}

function choice(rows,i) {
  const a = rows[i-1], b = rows[i]
  if (!a || !b || a.tick!==b.tick) return
  const [kind,draw,helper,low,high,value] = a.marker.split('|')
  const [stage,,slot,,,,index] = b.marker.split('|')
  if (kind==='random' && helper==='GetRandomInt' && stage==='read' &&
      value===slot && draw===index) return {helper,low,high,slot:+slot}
}

// This classification is derived from a sampled Y on the test surface at placement or carrier loss.
// It is not an observation of an effect branch or a floor contact.
function waterSamples(job,rows) {
  const at = job.subject==='drop' ? 'kill|' : 'spawn|'
  const surfaceY = rows.find(r=>r.marker.startsWith(at))?.marker.split('|')[7]
  const samples = new Map()
  if (!surfaceY || !Number.isFinite(+surfaceY)) return samples
  for (const [i,{tick,marker}] of rows.entries()) {
    if (!marker.startsWith('read|') || !choice(rows,i)) continue
    const [,serial,slot,,y,,draw] = marker.split('|')
    if (!rows[i+1]?.marker.startsWith('pose|'+serial+'|')) continue
    let j=i+2
    if(job.carrierParents&&rows[j]?.marker.startsWith('flight|1|'+serial+'|'))j++
    while (rows[j]?.marker.startsWith('point|'+serial+'|')) j++
    const offset = rows[j]
    if (offset?.tick!==tick || !offset.marker.startsWith('offset|'+serial+'|') ||
        !offset.marker.endsWith('|'+draw) || !y || !Number.isFinite(+y)) continue
    const depth = +surfaceY - +y
    const key = [tick,draw,serial,slot].join('/')
    samples.set(key,{tick:+tick,draw:+draw,serial:+serial,slot:+slot,y,surfaceY,
      ...(job.staticModel?{xyz:marker.split('|').slice(3,6),body:rows[i+1].marker.split('|').slice(2,9)}:{}),
      derivedDepth:depth,derivedSide:depth<0 ? 'above' : 'submerged'})
  }
  return samples
}

export function waterline(job,left,right) {
  const reference=waterSamples(job,left), candidate=waterSamples(job,right)
  const samples=[...new Set([...reference.keys(),...candidate.keys()])].map(key=>{
    const a=reference.get(key), b=candidate.get(key)
    const state=!a || !b ? 'unobserved' : a.derivedSide===b.derivedSide ? 'matched' : 'different'
    return {reference:a ?? null,candidate:b ?? null,state}
  })
  return {samples,bottomContact:'unobserved'}
}

// Preserve input spellings. In particular a global helper call does not
// identify a unit unless it is paired with the observed numeric selector.
export function describeProbe(job,rows) {
  if (job.kind==='barrier'||job.kind==='waterEntry') return
  if (job.kind==='crossings' || job.kind==='enhancement' || job.kind==='sonar' || job.kind==='industry') return
  if (job.kind==='fire') return inspectFire(job,rows).describe
  if (job.kind==='injury') return describeInjury(job,rows)
  if (job.kind==='service') return describeService(job,rows)
  if (job.kind==='shield') return describeShield(job,rows)
  const entity = job.subject==='drop'&&!job.carrierParents ? '2' : '1'
  let sample,rider,carrier,effect
  return i => {
    const row = rows[i]
    if (!row) return
    const [stage,key,value,...rest] = row.marker.split('|')
    if (!probes[job.kind].includes(stage)) return
    if(isLift(job.seed)){
      if(stage==='effect'){
        effect={draw:+key,selector:value,namedSlot:rest[0]==='-1'?null:+rest[0],scale:rest[1]}
        return {entity,input:effect}
      }
      if(stage==='carrierbody'||stage==='effectbody'){
        const pose=[value,...rest]
        carrier={...(stage==='effectbody'?effect:{}),body:pose.slice(0,7),clocks:pose.slice(7)}
        return {entity,input:carrier}
      }
      if(stage==='carrierpoint'||stage==='effectpoint'){
        const path=[]
        for(let n=+value;n>=0;n=job.carrierParents[n])path.unshift(n)
        return {entity,slot:+value,input:carrier,path}
      }
    }
    if(job.carried&&stage==='rider'){
      rider={parent:value,attached:rest[0],layer:rest[1],body:rest.slice(2,9),
        death:rest.slice(9,12),fold:rest.slice(12,15)}
      return {entity:'2',input:rider}
    }
    if(job.carried&&stage==='control'){
      const path=[]
      for(let n=+value;n>=0;n=job.parents[n])path.unshift(n)
      return {entity:'2',slot:+value,input:rider,path}
    }
    if(stage==='flight')return {entity:'1',input:{serial:+value,clocks:rest}}
    if (job.kind==='arms') {
      if (stage==='pose') sample = { serial:+key, phase:value, building:rest[8], focus:rest[9] }
      const launch = ['launch','birth','no-shot'].includes(stage)
      const slot = launch ? 19 : stage==='point' ? +value : undefined
      return { entity, slot, selector:slot===19 ? 'Arm_Left_Muzzle' : undefined,
        projectile:stage==='birth' ? rest[1] : undefined,
        input:launch ? {...sample,weapon:+value,selector:rest[0]} : sample }
    }
    if (stage==='random') {
      const paired = choice(rows,i+1)
      return { entity:paired ? entity : undefined, slot:paired?.slot,
        input:{draw:+key,helper:value,low:rest[0],high:rest[1]} }
    }
    if (stage==='stage') return {entity,input:{callback:key,serial:+value,draw:+rest[0]}}
    if (stage==='projectile') return {entity,slot:+key,projectile:value,input:{draw:+rest.at(-1)}}
    if (stage==='read') {
      const pose=rows[i+1].marker.split('|')
      const [seconds,rate,duration] = pose.slice(-3)
      sample = { serial:+key, slot:+value, draw:+rest[3], seconds, rate, duration, ...choice(rows,i) }
      if(job.staticModel||job.carrierParents){
        if(job.carrierParents)sample.clocks=rows[i+2].marker.split('|').slice(3)
        sample.body=pose.slice(2,9)
        sample.path=[]
        for(let n=+value;n>=0;n=(job.carrierParents??job.parents)[n])sample.path.unshift(n)
      }
    }
    return {entity,slot:stage==='point' ? +value : sample?.slot,input:sample}
  }
}
