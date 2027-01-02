import { launcherBands, launcherBandCases } from './launcher-bands.mjs'
import { dart, dartCases } from './dart.mjs'
import { releaseBuild, releaseCases, travelCases, seraphimCases } from './release-build.mjs'
import { incoming, incomingFamilies } from './incoming.mjs'
import { split, splitCases } from './split.mjs'
import { flare, tacticalCases } from './tactical.mjs'
import { preset, presetCases, presetPilot, presetRest } from './preset.mjs'
import { vision, visionCases, structureVisionCases, landSightFamilies } from './vision.mjs'
import { shoreDeath, shoreDeathCases, shoreSeedCases, shoreEarlySeedCases, shoreLateCases } from './shore-death.mjs'
import { shoreTurn, shoreTurnCases } from './shore-turn.mjs'
import { crossing, rearCases, shoreCases } from './rear.mjs'
import { storm,stormCases } from './storm.mjs'
import { creationEffects,effectsCases } from './creation-effects.mjs'
import { orbital,orbitalCases } from './orbital.mjs'
import { recoveryCases } from './orbital-recovery.mjs'
import { afloat,afloatCases } from './afloat.mjs'
import { undersea,underseaCases } from './undersea.mjs'
import { waterEntry,waterEntryCases } from './water-entry.mjs'
import { structureHits,structureHitsCases } from './structure-hits.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { sha256 } from '../files.mjs'
import { dock, dockFamilies } from './dock.mjs'
import { plant, plantFamilies } from './plant.mjs'
import { mobileBuilder, mobileFamilies } from './mobile-builders.mjs'
import { landEffects, landCases, activeCases } from './land-effects.mjs'
import { boardingContact, boardingCases, approachCases, turnCases } from './boarding-contact.mjs'
import { ferry, ferryFamilies } from './ferry.mjs'
import { dive, diveFamilies } from './dive.mjs'
import { aim, aimFamilies } from './aim.mjs'
import { charge, chargeCases } from './charge.mjs'
import { pods, podFamilies } from './pods.mjs'
import { crash, crashCases, crashContact } from './crash.mjs'
import { walk } from './walk.mjs'
import { crossings, crossingCases, beachCases } from './crossings.mjs'
import { travel } from './travel.mjs'
import { water, waterFamilies, airWaterFamilies } from './water.mjs'
import { sonar, sonarCases, sensorCases, sensors } from './sonar.mjs'
import { enhancement, enhancementCases } from './enhancement.mjs'
import { ride, rideCases } from './ride.mjs'
import { works, worksCases } from './works.mjs'
import { industry, industryFamilies } from './industry.mjs'
import { economy, economyStores } from './economy.mjs'
import { wreck, wreckCases } from './wreck.mjs'
import { defense, defenseCases } from './defense.mjs'
import { generatePower, generatorCases } from './power.mjs'
import { strategic, strategicCases, strategicExtended } from './strategic.mjs'
import { socketCase, sockets } from './sockets.mjs'
import { personal, personalShields } from './personal.mjs'
import { barrier, barrierFamilies } from './barrier.mjs'
import { arms, armsCases } from './arms.mjs'
import { airTargets, airUpgrade, airReturn } from './air-targets.mjs'
import { coastalFamilies } from './coastal.mjs'
import { strikeFamilies } from './strike.mjs'
import { groundFamilies } from './ground-targets.mjs'
import { scoutFamilies } from './scout.mjs'
import { precisionFamilies } from './long-range.mjs'
import { fire, fireCases } from './fire.mjs'
import { indirectFamilies } from './indirect.mjs'
import { sink, sinkCases } from './sink.mjs'
import { injury, injuryCases, passiveCases } from './injury.mjs'
import { service, serviceCases, engineerFamilies } from './service.mjs'
import { patrol, patrol740, patrol741 } from './patrol.mjs'
import { yardService, service763, service763Pilot } from './yard-service.mjs'
import { yardHelpers, helpers771 } from './yard-helpers.mjs'
import { podOrders,pods778 } from './pod-orders.mjs'
import { shield, shieldCases, powerCases } from './shield.mjs'
import { structure, structureCases } from './structure.mjs'
import { plume, plumeCases } from './plume.mjs'
import { unfoldFire, unfoldCases } from './unfold.mjs'
import { deathTarget, deathTargetCases, naturalTargetCases } from './death-target.mjs'
import { rearTurret, rearTurretCases } from './rear-turret.mjs'
import { mobileDamage,mobileDamageCases } from './mobile-damage.mjs'
import { riderDamage,riderCases } from './rider-damage.mjs'
import { structureDamage,structureDamageCases } from './socket-damage.mjs'

export const first = ['flat', 'slope', 'still'].flatMap(name =>
  [false, true].map(probe => ({
    id: `walk-${name}-${probe ? 'p' : 'a'}`,
    kind: 'walk', field: name === 'slope' ? name : 'flat', still: name === 'still', probe
  })))

export const standard = [...first, ...rideCases, ...worksCases]
const generators = { plant, pods, dock, crash, walk, crossings, ride, works, industry, barrier, arms, sink, shield, service, injury, fire, enhancement, sonar }
const families = { ...dockFamilies, ...airWaterFamilies, crashContact, crash:crashCases, crashPilot:crashCases.slice(0,2), crashRest:crashCases.slice(2), airUpgrade, airReturn, crossings:crossingCases, beach:beachCases, arms:armsCases, sink:sinkCases, shield:shieldCases, power:powerCases, service:serviceCases, injury:injuryCases, fire:fireCases, enhancement:enhancementCases, sonar:sonarCases, sensors:sensorCases, ...waterFamilies, ...industryFamilies, ...barrierFamilies }

families.passive=passiveCases
generators.mobileBuilders=mobileBuilder
generators.riderDamage=riderDamage
families.riderDamage=riderCases
generators.structureDamage=structureDamage
families.structureDamage=structureDamageCases
generators.mobileDamage=mobileDamage
families.mobileDamage=mobileDamageCases
generators.structureHits=structureHits
families.structureHits=structureHitsCases
generators.waterEntry=waterEntry
families.waterEntry=waterEntryCases
generators.undersea=undersea
families.undersea=underseaCases
generators.afloat=afloat
families.afloat=afloatCases
generators.orbital=orbital
generators.patrol=patrol
generators.yardService=yardService
generators.yardHelpers=yardHelpers
families.helpers771=helpers771
generators.podOrders=podOrders
families.pods778=pods778
families.service763=service763
families.service763Pilot=service763Pilot
families.patrol740=patrol740
families.patrol741=patrol741
families.orbital=orbitalCases
families.orbitalRecovery=recoveryCases
generators.creationEffects=creationEffects
families.creationEffects=effectsCases
generators.launcherBands=launcherBands
generators.dart=dart
generators.rear=crossing
families.launcherBands=launcherBandCases
families.dart=dartCases
families.rear=rearCases
families.shore=shoreCases
generators.shoreTurn=shoreTurn
families.shoreTurn=shoreTurnCases
generators.releaseBuild=releaseBuild
families.releaseBuild=releaseCases
families.releaseTravel=travelCases
families.releaseSeraphim=seraphimCases
generators.incoming=incoming
Object.assign(families,incomingFamilies)
generators.split=split
families.split=splitCases
generators.flare=flare
families.flare=tacticalCases
generators.preset=preset
families.preset=presetCases
families.presetPilot=presetPilot
families.presetRest=presetRest
generators.vision=vision
families.vision=visionCases
families.structureVision=structureVisionCases
Object.assign(families,landSightFamilies)
generators.shoreDeath=shoreDeath
families.shoreDeath=shoreDeathCases
families.shoreSeed=shoreSeedCases
families.shoreEarlySeed=shoreEarlySeedCases
families.shoreLate=shoreLateCases
generators.storm=storm
families.storm=stormCases
generators.landEffects=landEffects
generators.boardingContact=boardingContact
families.boardingContact=boardingCases
families.boardingApproach=approachCases
families.releaseTurn=turnCases
families.landEffects=landCases
families.activeEffects=activeCases
Object.assign(families,mobileFamilies)
generators.economy=economy
families.economyStores=economyStores
generators.defense=defense
families.defense=defenseCases
generators.wreck=wreck
families.wreck=wreckCases
generators.generation=generatePower
families.generation=generatorCases
generators.strategic=strategic
families.strategic=strategicCases
families.strategicExtended=strategicExtended
generators.sockets=socketCase
families.commanderSockets=sockets
generators.personal=personal
families.personalShields=personalShields
generators.structure=structure
families.structure=structureCases
generators.plume=plume
families.plume=plumeCases
generators.unfoldFire=unfoldFire
families.unfoldFire=unfoldCases
generators.deathTarget=deathTarget
families.deathTarget=deathTargetCases
families.naturalTarget=naturalTargetCases
generators.rearTurret=rearTurret
families.rearTurret=rearTurretCases
generators.ferry=ferry
generators.dive=dive
generators.aim=aim
generators.charge=charge
families.charge=chargeCases
Object.assign(families,coastalFamilies,strikeFamilies,plantFamilies,engineerFamilies,indirectFamilies,podFamilies,diveFamilies,ferryFamilies,aimFamilies,groundFamilies,scoutFamilies,precisionFamilies)

export function familyCases(name) {
  if (name==='airTargets' || name==='airPilot' || name==='airRest') {
    const {cases} = airTargets()
    return name==='airPilot' ? cases.slice(0,2) : name==='airRest' ? cases.slice(2) : cases
  }
  assert(Object.hasOwn(families,name),'choose --family from airTargets, airPilot, airRest, '+Object.keys(families).join(', '))
  return families[name]
}

export function generate(options) {
  const { id, kind } = options
  assert.match(id, /^[a-z][a-z0-9-]{0,79}$/)
  assert(Object.hasOwn(generators,kind), 'unknown case kind')
  const build=kind==='sonar' && options.sensors===true ? sensors :
    kind==='sink' && options.water===true ? water :
    kind==='crossings' && options.subject==='travel' ? travel : generators[kind]
  const { plan, script } = build(options)
  const job={ id, ...plan, digest: sha256(script) }
  if(kind==='fire'&&options.ground)assert.deepEqual(options,job)
  return { job, script }
}

export function writeCases(out, cases) {
  const jobs = cases.map(generate)
  assert(jobs.length && new Set(jobs.map(({job}) => job.id)).size === jobs.length)
  mkdirSync(out)
  for (const { job, script } of jobs) {
    writeFileSync(join(out, job.id + '.lua'), script, { flag: 'wx' })
    writeFileSync(join(out, job.id + '.json'), JSON.stringify(job, null, 2) + '\n', { flag: 'wx' })
  }
  writeFileSync(join(out, 'cases.json'), JSON.stringify(cases, null, 2) + '\n', { flag: 'wx' })
}

export { lines, table } from './tables.mjs'
