import { activateLauncherBands } from './launcher-bands.mjs'
import { activateDart, schedule as dartSchedule } from './dart.mjs'
import { activateRelease } from './release-observations.mjs'
import { releaseProfile } from './release-build.mjs'
import { activateIncoming } from './incoming-observations.mjs'
import { activateSplit, splitContrasts } from './split-observations.mjs'
import { activateFlare, flareContrasts } from './flare-observations.mjs'
import { activatePreset } from './preset-observations.mjs'
import { activateVision } from './vision.mjs'
import { activateShoreDeath, killTick } from './shore-death.mjs'
import { activateTurn } from './shore-turn-observations.mjs'
import { activateRear, placementTick } from './rear.mjs'
import { activateStorm } from './storm.mjs'
import { activateCreationEffects } from './creation-effects.mjs'
import { activateOrbital } from './orbital.mjs'
import { activatePatrol } from './patrol-observations.mjs'
import { activateYardService } from './yard-service-observations.mjs'
import { activateYardHelpers } from './yard-helper-observations.mjs'
import { activatePodOrders } from './pod-order-observations.mjs'
import { activateAfloat } from './afloat.mjs'
import { activateUndersea } from './inspect-undersea.mjs'
import { activateEntry } from './inspect-entry.mjs'
import assert from 'node:assert/strict'
import { matchSeed } from './actor-lab.mjs'
import { cargoSummary } from './cargo-observations.mjs'
import { activateDock, dockSummary } from './dock-observations.mjs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { sha256 } from '../files.mjs'
import { commonDifference, compareCase, compareStreams } from './compare.mjs'
import { lines, table } from './cases.mjs'
import { activateCrossings, travelSummary } from './crossing-observations.mjs'
import { activateSonar } from './sonar-observations.mjs'
import { activateGeneration } from './power-observations.mjs'
import { activateDefense } from './defense-observations.mjs'
import { activateStrategic } from './strategic-observations.mjs'
import { activateSockets } from './socket-observations.mjs'
import { activatePersonal } from './personal-observations.mjs'
import { activateEconomy } from './economy-observations.mjs'
import { activateIndustry } from './industry-observations.mjs'
import { activateEngineers, engineerSummary } from './service-observations.mjs'
import { activatePods } from './pod-observations.mjs'
import { activatePlant } from './plant-observations.mjs'
import { activateBoarding } from './boarding-observations.mjs'
import { activateLand } from './land-effect-observations.mjs'
import { activateMobile, mobileSummary } from './mobile-observations.mjs'
import { activateStructure, structureSummary } from './structure-observations.mjs'
import { activatePlume, plumeSummary } from './plume-observations.mjs'
import { activateUnfold } from './unfold-observations.mjs'
import { activateDeathTarget, loadedDeathTarget } from './death-target-observations.mjs'
import { activateRearTurret, rearTurretSummary } from './rear-turret-observations.mjs'
import { activateFerry } from './ferry-observations.mjs'
import { activateHelper } from './helper-roles.mjs'
import { activateDive, diveSummary } from './dive-observations.mjs'
import { activateAim, aimSummary } from './aim-observations.mjs'
import { activateCharge, chargeSummary } from './charge-observations.mjs'
import { activateBarrier } from './barrier-observations.mjs'
import { activateEnhancement } from './enhancement-observations.mjs'
import { activateRiders } from './inspect-rider.mjs'
import { activateDamage } from './inspect-damage.mjs'

const read = p => JSON.parse(readFileSync(p,'utf8'))
const streams = ['state','checks','views','entries']

export function readBatch(root, work) {
  const { cases, pin, overlay } = read(join(root,'verified.json'))
  assert(cases.length && new Set(cases).size===cases.length, 'empty or duplicate trial')
  return cases.map(id => {
    assert.match(id,/^[a-z][a-z0-9-]{0,79}$/)
    const dir = join(root,id), ref = join(work,'screened',id)
    const record = read(join(dir,'record.json'))
    assert.equal(record.job.id,id)
    assert.equal(record.candidate,pin)
    assert.equal(record.overlay ?? null,overlay ?? null)
    return { dir, ref, record }
  })
}

export function activation(row,neutral=false) {
  const { job, events } = row
  const items = []
  // Each observation is scoped to this particular use. A watch read cannot
  // promote contact decisions, target selection or arbitrary movements.
  function add(id,mechanic,stage,scope,counts=events.byStage[stage]) {
    const state = !counts ? 'unobserved' : counts.different ? 'different' : 'matched'
    items.push({id,mechanic,stage,scope,state,case:job.id, ...counts})
  }
  if (job.kind==='charge') {
    if (job.probe&&neutral) activateCharge(job,events,add)
  } else if (job.kind==='aim') {
    activateAim(job,events,add)
  } else if (job.kind==='dive') {
    activateDive(job,events,add)
  } else if (job.kind==='generation') {
    if (job.probe && neutral) activateGeneration(job,events,add)
  } else if (job.kind==='defense') {
    if (job.probe && neutral) activateDefense(job,events,add)
  } else if (job.kind==='strategic') {
    if (job.probe && neutral) activateStrategic(job,events,add)
  } else if (job.kind==='sockets') {
    if (job.probe && neutral) activateSockets(job,events,add)
  } else if (job.kind==='personal') {
    if (!job.probe || neutral) activatePersonal(job,events,add)
  } else if (job.kind==='economy') {
    if (!job.probe || neutral) activateEconomy(job,events,add)
  } else if (job.kind==='plant') {
    if (!job.probe || neutral) activatePlant(job,events,add)
  } else if (job.kind==='riderDamage') {
    if(!job.probe||neutral)activateRiders(job,events,add)
  } else if (job.kind==='structureHits'||job.kind==='mobileDamage'||job.kind==='structureDamage') {
    if(!job.probe||neutral)activateDamage(job,events,add)
  } else if (job.kind==='boardingContact') {
    if(job.probe&&neutral)activateBoarding(job,events,add)
  } else if (job.kind==='landEffects') {
    if(job.probe&&neutral)activateLand(events,add)
  } else if (job.kind==='mobileBuilders') {
    if (!job.probe || neutral) activateMobile(job,events,add)
  } else if (job.kind==='structure') {
    if (job.probe&&neutral) activateStructure(job,events,add)
  } else if (job.kind==='plume') {
    if (!job.probe||neutral) activatePlume(job,events,add)
  } else if (job.kind==='launcherBands') {
    if(!job.probe||neutral) activateLauncherBands(job,events,add)
  } else if (job.kind==='dart') {
    if(!job.probe||neutral) activateDart(job,events,add)
  } else if (job.kind==='releaseBuild') {
    if(!job.probe||neutral) activateRelease(job,events,add)
  } else if (job.kind==='incoming') {
    if(job.probe&&neutral) activateIncoming(job,events,add)
  } else if (job.kind==='split') {
    if(job.probe&&neutral) activateSplit(job,events,add)
  } else if (job.kind==='flare') {
    if(job.probe&&neutral) activateFlare(job,events,add)
  } else if (job.kind==='preset') {
    if(job.probe&&neutral) activatePreset(job,events,add)
  } else if (job.kind==='vision') {
    if(job.probe&&neutral) activateVision(events,add,job.id)
  } else if (job.kind==='shoreDeath') {
    if(!job.probe||neutral) activateShoreDeath(job,events,add)
  } else if (job.kind==='shoreTurn') {
    if(!job.probe||neutral) activateTurn(job,events,add)
  } else if (job.kind==='rear') {
    if(!job.probe||neutral) activateRear(job,events,add)
  } else if (job.kind==='storm') {
    if(!job.probe||neutral) activateStorm(job,events,add)
  } else if (job.kind==='creationEffects') {
    if(!job.probe||neutral) activateCreationEffects(job,events,add)
  } else if (job.kind==='orbital') {
    if(!job.probe||neutral) activateOrbital(job,events,add)
  } else if (job.kind==='patrol') {
    if(!job.probe||neutral) activatePatrol(job,events,add)
  } else if (job.kind==='yardService') {
    if(!job.probe||neutral) activateYardService(job,events,add)
  } else if (job.kind==='yardHelpers') {
    if(job.probe&&neutral)activateYardHelpers(events,add)
  } else if (job.kind==='podOrders') {
    if(job.probe&&neutral)activatePodOrders(events,add)
  } else if (job.kind==='afloat') {
    if(!job.probe||neutral) activateAfloat(job,events,add)
  } else if (job.kind==='undersea') {
    if(!job.probe||neutral) activateUndersea(job,events,add)
  } else if (job.kind==='waterEntry') {
    if(!job.probe||neutral) activateEntry(job,events,add)
  } else if (job.kind==='unfoldFire') {
    if(job.probe&&neutral) activateUnfold(job,events,add)
  } else if (job.kind==='deathTarget') {
    if(job.probe&&neutral) activateDeathTarget(row,add)
  } else if (job.kind==='rearTurret') {
    if (!job.probe||neutral) activateRearTurret(job,events,add)
  } else if (job.kind==='ferry') {
    if (!job.probe || neutral) activateFerry(job,events,add)
  } else if (job.kind==='pods') {
    if (!job.amounts||!job.probe||neutral) activatePods(job,events,add)
  } else if (job.kind==='dock') {
    activateDock(job,events,add)
  } else if (job.kind==='crash') {
    const counts=events.alignedStages
    add(job.unit,'destruction','gone','aircraft disappearance',counts.gone)
    if (job.probe) {
      add(job.unit,'collision','collision','observed terrain callbacks',counts.collision)
      add(job.unit,'terrain','point','height and clearance over the shore',counts.surface)
      for (const slot of job.slots)
        add(job.unit,'attachment','point','aircraft slot '+slot,events.points[job.unit+'/'+slot])
    }
  } else if (job.kind==='barrier') {
    activateBarrier(job,events,add)
  } else if (job.kind==='industry') {
    if(!(job.field==='syrtis'||job.field==='yard')||!job.probe||neutral)activateIndustry(job,events,add)
  } else if (job.kind==='sonar') {
    activateSonar(job,events,add)
  } else if (job.kind==='enhancement') {
    activateEnhancement(job,events,add)
  } else if (job.kind==='crossings') {
    activateCrossings(job,events,add)
  } else if (job.kind==='walk') {
    for (const u of job.actors) {
      if (u.orders.length) add(u.id,'movement','move','order')
      if (!job.probe) continue
      add(u.id,'movement','body','observed cohort poses')
      add(u.id,'collision','bounds','cohort bounds')
      add(u.id,'contact','contact','collision decision')
      for (const s of u.slots) add(u.id,'watch','watch',s.name,events.points[u.id+'/'+s.slot])
    }
  } else if (job.kind==='ride') {
    add(job.carrier,'transport','attach','rider attached')
    add(job.carrier,'release','detach','rider detached')
    add(job.rider,'rider','detach','seat and timing')
    add(job.rider,'stimulus','target','target introduced')
    if (job.probe) {
      add(job.rider,'weapons','birth','creation and velocity')
      for (const slot of job.route) add(job.rider,'attachment','point','slot '+slot,events.points[job.rider+'/'+slot])
    }
  } else if (job.kind==='fire') {
    if((job.strike||job.cloak||job.precision)&&job.probe&&!neutral)return items
    for (const a of events.fire) {
      if(a.stance&&job.precision!=='normal')
        add(a.id,'special','stance','sniper setting after '+job.precision,a.events.stance)
      if(job.cloak&&job.probe){
        add(a.id,'intel','sight','cloak, stealth, vision and radar after '+job.cloak,a.events.sight)
        if(a.gates.some(g=>!g.enabled)||a.events.gate?.different)
          add(a.id,'special','gate','observed weapon enable requests after '+job.cloak,a.events.gate)
      }
      if(job.nanite==='issue') {
        const installed=a.upgrades.find(r=>r.tick===job.start-1)?.installed
        const status=a.events.upgrade
        add(a.id,'enhancement','upgrade','NaniteMissileSystem before contact',
          installed || status.different ? status : null)
      }
      const hp=a.events.health
      add(job.enemy,'damage','health','target '+a.target+' opposite '+a.id,a.damaged || hp.different ? hp : null)
      if (!job.probe) continue
      if(job.strike){
        const {reference,candidate}=events.ground
        if(reference.strike.flight.firstMoved&&candidate?.strike.flight.firstMoved)
          add(a.id,'movement','flight','actual airborne displacement during attack',a.events.flight)
      }
      if(job.ground)for(const slot of job.ground.route)
        add(job.enemy,'attachment','point','target slot '+slot+' at launch',events.points[job.enemy+'/'+slot]??null)
      for (const slot of job.actors[a.index].route)
        add(a.id,'attachment','point','sampled slot '+slot,events.points[a.id+'/'+slot] ?? null)
      for (const m of a.mounts) {
        const name='weapon '+m.index+' '+m.label
        if (!m.selectors.length) add(a.id,'weapons','launch',name,null)
        for (const s of m.selectors) {
          const scope=name+' '+s.kind+' '+s.selector
          // A coincident XYZ or projectile row cannot be credited to a
          // selector when the candidate used a different launcher.
          const linked=c=>s.events.launch?.different && !c?.different ? null : c ?? null
          add(a.id,'targeting','launch',scope+' target',s.events.target ?? null)
          add(a.id,'weapons','launch',scope+' call',s.events.launch ?? null)
          add(a.id,'attachment','muzzle',scope+' sampled XYZ',linked(s.events.muzzle))
          add(a.id,'weapons','birth',scope+' projectile',linked(s.events.birth))
          if(job.precision) add(a.id,'weapons','ammo',scope+' projectile type',linked(s.events.ammo))
        }
      }
    }
  } else if (job.kind==='injury'||job.kind==='wreck') {
    for (const a of events.injury) {
      const counts=key=>events.effects[a.entity+'/'+key]
      const record=(observed,mechanic,stage,scope)=>{
        const c=counts(stage)
        add(a.id,mechanic,stage,scope,observed || c?.different ? c : null)
      }
      record(a.injured,'damage','injure','nonlethal hit and measured HP loss')
      record(a.killed,'destruction','lethal','lethal hit and death')
      record(a.removed,'destruction','gone','first object absence')
      record(a.site,'site','site','remaining actors and reclaimables')
      if (!job.probe) continue
      record(a.wreckCallback,'death-effects','stage','observed callbacks including wreck creation')
      record(a.reads,'attachment','read','observed position call')
      if (job.kind==='wreck' && neutral) {
        record(true,'death-effects','copied','Wreck transfer acceptance')
        record(true,'attachment','wreck-point','Transfer, immediate and deferred poses')
        if (counts('debris')) record(true,'death-effects','debris','Wreck emitter selections')
      }
      for (const slot of job.actors[a.index].route)
        add(a.id,'attachment','point','sampled slot '+slot,events.points[a.id+'/'+slot])
    }
  } else if (job.kind==='service'&&job.engineer) {
    activateEngineers(job,events,add)
  } else if (job.kind==='service') {
    for (const [i,op] of ['repair','reclaim','capture'].entries()) {
      const lane = i+1
      add(job.actor,op,'site','site '+lane+' health and ownership',events.sites['site/'+lane])
      if (job.probe) add(job.actor,op,'work','focus and progress on site '+lane,events.sites['work/'+lane])
      if (job.clear && job.probe) add(job.actor,'interruption','work',op+' clear and reissue',events.sites['work/'+lane])
    }
    if (job.probe) {
      add(job.actor,'economy','eco','army supply and salvage income')
      for (const slot of job.route) add(job.actor,'attachment','point','slot '+slot,events.points[job.actor+'/'+slot])
    }
  } else if (job.kind==='shield') {
    add(job.enemy,'shields','checkpoint','stored charge, toggle setting and active shield')
    add(job.enemy,'damage','checkpoint','hull and shield after automatic fire')
    add(job.power,'economy','checkpoint','defending army energy and usage')
    if (job.probe) {
      const scope = job.restore===72 ? 'power interruption and recovery' :
        job.enabled ? 'collapse and recharge' : 'disabled maintenance'
      add(job.enemy,'shields','shield',scope)
      if (job.restore!==undefined) {
        add(job.power,'economy','supply','income, request and delivered fraction')
        add(job.actor,'targeting','aim','slot 19 position and direction')
      }
      add(job.station,'intel','contact','radar contact without direct vision')
      add(job.actor,'targeting','contact','automatic selection and release')
      add(job.actor,'weapons','launch','target on weapon 1 through final hold')
      add(job.actor,'weapons','birth','muzzle position and projectile velocity')
      for (const slot of job.route) add(job.actor,'attachment','point','slot '+slot,events.points[job.actor+'/'+slot])
    }
  } else if (job.kind==='arms') {
    add(job.idUnit,'construction','build','order and build eligibility')
    add(job.idUnit,'construction','progress','UAB1101 progress and completion')
    add(job.enemy,'damage','health','target health at 75 and 147')
    if (job.probe) {
      add(job.idUnit,'weapons','launch','weapon 1 and muzzle selector')
      add(job.idUnit,'weapons','birth','projectile identity, position, rotation and velocity')
      for (const slot of job.route) add(job.idUnit,'attachment','point','slot '+slot,events.points[job.idUnit+'/'+slot])
    }
  } else if (job.kind==='sink') {
    if (job.subject==='drop') {
      if(job.carried){
        const {reference:a,candidate:b}=events.carried
        const carry=events.byStage.carry
        add(job.unit,'rider','carry','verified passenger before move and carrier loss',
          a.loaded||b.loaded?{...carry,different:Math.max(carry.different,Number(a.loaded!==b.loaded))}:null)
        if(!a.loaded||!b.loaded)return items
        if(job.probe){
          add(job.unit,'attachment','control','scheduled parent controls')
          add(job.unit,'pose','rider','observed body and controller clocks')
        }
      }
      add(job.carrier??'ura0104','transport','attach','loaded seat and timing')
      if (job.water && events.water.cargo!==1) return items
      add(job.carrier??'ura0104','crash','kill','cargo count and position over water')
      add(job.unit,'rider','detach','seat and crash detachment')
      if (job.water && events.water.gone) add(job.unit,'destruction','gone','first rider removal observation')
      else add(job.unit,'presence','present','passenger observed before cap')
    } else {
      const aircraft=job.subject==='aircraft'
      add(job.unit,aircraft?'crash':'naval','kill','layer and position at kill')
      if(aircraft&&job.probe) {
        const first=events.water.firstImpact
        add(job.unit,'collision','impact','aircraft impact callback')
        if(first?.water)add(job.unit,'sinking','impact','unguarded water impact')
      }
      if (job.water && !events.water.gone) add(job.unit,'presence','present',aircraft?'aircraft observed before cap':'vessel observed before cap')
      else add(job.unit,'destruction','gone','first removal observation')
    }
    if (job.probe) {
      const owner=job.carrierParents?job.carrier:job.unit
      for (const [name,counts] of Object.entries(events.callbacks)) {
        const mechanic = name==='SinkDestructionEffects' ? 'death-effects' : 'sinking'
        add(owner,mechanic,'stage',name+' entry',counts)
      }
      add(owner,'death-effects','offset','actor offset triples')
      if (job.water && events.water.projectileSlots.length)
        add(owner,'sinking','projectile','creation at slots '+events.water.projectileSlots.join(','))
      else if (!job.water && job.subject==='drop') add(job.unit,'sinking','projectile','creation at slot 0')
      for (const [key,counts] of Object.entries(events.reads))
        add(owner,'attachment','read','numeric GetPosition slot '+key.split('/')[1],counts)
      for (const [key,counts] of Object.entries(events.points))
        add(owner,'attachment','point','diagnostic chain slot '+key.split('/')[1],counts)
    }
  } else if (job.kind==='works') {
    add('url0105','construction','progress','product fractions in cohort')
    add('urb0101','factory','census','completed products in cohort')
    add('urb3101','upgrade','progress','upgrade fractions in cohort')
    if (job.clear) add('urb3101','interruption','census','post-clear station')
    if (job.cancel) add('urb3101','stop','stop','issued during upgrade')
    if (job.probe) {
      add('urb3101','intel','contact','near and far during upgrade')
      add('urb1201','economy','eco','cohort income, storage and usage')
      for (const [key,counts] of Object.entries(events.points)) {
        const [id,slot] = key.split('/')
        add(id,'attachment','point','slot '+slot,counts)
      }
    }
  }
  if(!job.probe||neutral)activateHelper(row,add)
  return items
}

function probeImpact(a,b,job) {
  const load = path => Object.fromEntries(streams.map(k=>[k,lines(join(path,k+'.txt'))]))
  const markers = path => table(join(path,'events.tsv'))
  const diffs = compareStreams(load(a),load(b),job.cap)
  const rows = Object.fromEntries(streams.map(k=>[k,diffs[k].live.rows]))
  const firstEvent = commonDifference(job,markers(a),markers(b))
  const first = streams.map(k=>diffs[k].live.first).filter(Boolean).sort((x,y)=>x.tick-y.tick)[0] ?? null
  return { matched:!firstEvent && !first,events:!firstEvent,rows,firstEvent,first }
}

export function family(job) {
  const { id, probe, digest, ...inputs } = job
  if (job.kind==='storm') inputs.seed=matchSeed(id)
  if (job.kind==='rear') inputs.placed=placementTick(id)
  if (job.kind==='shoreTurn') Object.assign(inputs,{placed:148,returnTick:187})
  if (job.kind==='shoreDeath') {
    inputs.seed=matchSeed(id)
    inputs.killed=killTick(id)
  }
  if (job.kind==='dart') inputs.schedule = dartSchedule(job)
  if (job.kind==='releaseBuild') inputs.profile = releaseProfile(job)
  return sha256(JSON.stringify(inputs))
}

export function report(batch) {
  assert(batch.length)
  const records = new Map(), trials = []
  for (const input of batch) {
    const r = compareCase(input)
    assert(!records.has(r.job.id),'duplicate case '+r.job.id)
    assert.equal(r.candidate,batch[0].record.candidate)
    assert.equal(r.overlay,batch[0].record.overlay ?? null)
    records.set(r.job.id,input)
    r.exercises = activation(r)
    trials.push(r)
  }
  const pairs = []
  for (const [key, group] of Map.groupBy(trials,r=>family(r.job))) {
    const clean = group.find(r=>!r.job.probe)
    const probe = group.find(r=>r.job.probe)
    assert.equal(group.length,Number(!!clean)+Number(!!probe),'repeated trial conditions')
    const pair = {key,ordinary:clean?.job.id ?? null,probe:probe?.job.id ?? null}
    if (clean && probe) {
      const a = records.get(pair.ordinary), b = records.get(pair.probe)
      for (const side of ['ref','dir']) pair[side==='ref'?'reference':'candidate'] =
        probeImpact(a[side],b[side],clean.job)
      pair.sameLiveBehavior = pair.reference.matched && pair.candidate.matched
      if (clean.job.kind==='shoreTurn') {
        pair.sameLiveBehavior &&= clean.decals.digest===probe.decals.digest
      }
      if (((probe.job.kind==='industry'&&['yard','syrtis'].includes(probe.job.field))||probe.job.entry||probe.job.strike||probe.job.cloak||probe.job.precision||probe.job.amounts||['wreck','defense','generation','strategic','sockets','personal','economy','plant','mobileBuilders','landEffects','riderDamage','structureHits','mobileDamage','structureDamage','boardingContact','ferry','charge','structure','plume','rearTurret','unfoldFire','waterEntry','undersea','afloat','orbital','patrol','yardService','yardHelpers','podOrders','creationEffects','storm','rear','shoreTurn','shoreDeath','dart','launcherBands','vision','preset','flare','split','incoming','releaseBuild'].includes(probe.job.kind)) && pair.sameLiveBehavior) probe.exercises=activation(probe,true)
      if (probe.job.kind==='deathTarget'&&pair.sameLiveBehavior&&loadedDeathTarget(clean))
        probe.exercises=activation(probe,true)
      pair.confirmedDivergence = pair.sameLiveBehavior && !clean.live && !probe.live
      pair.poseOnly = pair.sameLiveBehavior && clean.live && probe.live && probe.events.different>0 &&
        (probe.job.kind!=='releaseBuild'||probe.events.releaseBuild.poseFieldsOnly) &&
        (probe.job.kind!=='incoming'||probe.events.incoming.poseFieldsOnly) &&
        (probe.job.kind!=='storm'||probe.events.storm.poseFieldsOnly) &&
        (probe.job.kind!=='creationEffects'||probe.events.creationEffects.poseFieldsOnly) &&
        (probe.job.kind!=='landEffects'||probe.events.landEffects.aligned) &&
        (probe.job.kind!=='riderDamage'||probe.events.riderDamage.poseFieldsOnly) &&
        (probe.job.kind!=='launcherBands'||probe.events.launcherBands.poseFieldsOnly) &&
        (probe.job.kind!=='dart'||probe.events.dart.poseFieldsOnly) &&
        (probe.job.kind!=='shoreDeath'||probe.events.shoreDeath.poseFieldsOnly) &&
        (!['rear','shoreTurn'].includes(probe.job.kind)||probe.events.rear.poseFieldsOnly) &&
        (probe.job.kind!=='structureHits'||probe.events.structureHits.poseFieldsOnly) &&
        (probe.job.kind!=='mobileDamage'||probe.events.mobileDamage.poseFieldsOnly) &&
        (probe.job.kind!=='structureDamage'||probe.events.structureDamage.poseFieldsOnly) &&
        (probe.job.kind!=='boardingContact'||probe.events.boardingContact.poseFieldsOnly) &&
        !clean.events.different && Object.entries(probe.events.byStage)
          .every(([stage,v])=>!v.different || ['pose','point','watch'].includes(stage) ||
            probe.job.kind==='releaseBuild'&&['source','request'].includes(stage) ||
            probe.job.kind==='dart'&&stage==='slot' ||
            probe.job.kind==='storm'&&['joint','segment'].includes(stage) ||
            probe.job.kind==='creationEffects'&&stage==='frame' ||
            probe.job.kind==='landEffects'&&stage==='socket' ||
            ['defense','wreck'].includes(probe.job.kind)&&['wreck-point','wreck-body'].includes(stage) ||
            probe.job.kind==='deathTarget'&&stage==='control' ||
            probe.job.kind==='pods'&&stage==='effect-point' ||
            ['charge','structure','economy'].includes(probe.job.kind)&&stage==='named')
      if(probe.job.kind==='landEffects')
        pair.socketOnly=pair.poseOnly&&probe.events.byStage.socket?.different===probe.events.different
    }
    pairs.push(pair)
  }
  flareContrasts(trials,pairs)
  splitContrasts(trials,pairs)
  const count = test => trials.filter(test).length
  const sum = select => trials.reduce((n,t)=>n+select(t),0)
  const metrics = Object.fromEntries(streams.map(k=>[k,{
    live:sum(t=>t.streams[k].live.reference), differentRows:sum(t=>t.streams[k].live.rows),
    differentTicks:sum(t=>t.streams[k].live.different), tailDifferences:sum(t=>t.streams[k].tail.rows)
  }]))
  const stages = {}
  for (const t of trials) for (const [name,data] of Object.entries(t.events.byStage)) {
    const x = stages[name] ??= {rows:0,different:0}
    x.rows += data.rows
    x.different += data.different
  }
  const summary = {
    trials:trials.length, paired:pairs.filter(p=>p.sameLiveBehavior).length,
    matchedLive:count(t=>t.live), matchedEvents:count(t=>!t.events.different),
    strict:count(t=>t.strict), exactTails:count(t=>t.tails),
    confirmed:pairs.filter(p=>p.confirmedDivergence).map(p=>p.ordinary),
    poseOnly:pairs.filter(p=>p.poseOnly).map(p=>p.probe),
    nativeMismatches:sum(t=>t.native), missingReports:sum(t=>t.scheduled.missing.length), metrics, stages
  }
  for(const t of trials) for(const [name,counts] of Object.entries(t.events.alignedStages ?? {})) {
    const stages=summary.alignedStages ??= Object.create(null)
    const total=stages[name] ??= {}
    for(const [key,n] of Object.entries(counts))total[key]=(total[key] ?? 0)+n
  }
  const travel=travelSummary(trials)
  if(travel)summary.travel=travel
  const docking=dockSummary(trials)
  if(docking)summary.dock=docking
  const cargo=cargoSummary(trials,pairs)
  if(cargo)summary.cargo=cargo
  const dive=diveSummary(trials,pairs)
  if(dive)summary.dive=dive
  const aim=aimSummary(trials,pairs)
  if(aim)summary.aim=aim
  const structure=structureSummary(trials,pairs)
  if(structure)summary.structure=structure
  const plume=plumeSummary(trials,pairs)
  if(plume)summary.plume=plume
  const rearTurret=rearTurretSummary(trials,pairs)
  if(rearTurret)summary.rearTurret=rearTurret
  const charge=chargeSummary(trials,pairs)
  if(charge)summary.charge=charge
  const mobile=mobileSummary(trials,pairs)
  if(mobile)summary.mobileBuilders=mobile
  const engineers=engineerSummary(trials,pairs)
  if(engineers){
    const {actors,...counts}=engineers
    summary.engineers=counts
    return {summary,pairs,trials,engineers:actors}
  }
  return { summary,pairs,trials }
}
