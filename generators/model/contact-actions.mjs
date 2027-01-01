import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { hasBoardingActions, hasContactActions, hasCrossingControls, hasNavalControls, hasProductionControls, hasEventControls, hasWaterImpactControls, hasTransferControls, hasConsumerControls, hasFlightControls, hasSharedTakeoffFix, hasEmitterControls, hasDeathAndTargetControls, hasLandRoots, hasYardControls, hasUpgradeControls, hasResourceControls, hasSinkingControls, hasWaterEffects, hasNaturalTargets, hasCargoLossControls, hasAlternateRiderControls, hasWalkerLossControls, hasExtraRiderControls, hasStaticRiderControls, hasPowerControls, hasDamageEmitters, hasCarrierTimers, hasActivationTargets, hasCarrierTakeoff, hasBoardingEffects, hasDamagePoints, hasOpenerPoints, hasTorpedoParents, hasRearTorpedoControl, hasLauncherControls, hasPassengerTargets, hasReleaseTargets, hasSupportFold, hasReleaseBuild, hasSeraphimRelease, hasDeploymentControls, hasStormControls, hasHeldControls, hasMovementControls, hasWaterlineControls } from '../../spec/inventory/edition.mjs'
import { sinkingInputs, shipLossInputs } from './sinking-controls.mjs'
import { navalInputs } from './naval-controls.mjs'
import { productionInputs } from './production-controls.mjs'
import { eventInputs } from './event-controls.mjs'
import { emitterModel, openingInputs } from './unit-emitters.mjs'
import { powerModel, powerLossInputs } from './power-controls.mjs'
import { waterImpactInputs } from './water-impact-controls.mjs'
import { aimModel, activationTargetInputs, carrierLiftInputs, boardingEffectInputs, damagePointInputs, carrierTimerInputs, chargeInputs, deathAndTargetInputs, landActionInputs, yardInputs, upgradeInputs, resourceInputs, diveInputs, receivingInputs, deploymentInputs, stormInputs, launcherInputs, passengerInputs, remainingPassengerInputs, supportFoldInputs, releaseBuildInputs, seraphimReleaseInputs, secondSinkInputs, structureModel } from './consumer-controls.mjs'
import { transferInputs, transferRoot, cargoLossInputs, alternateRiderInputs, walkerLossInputs, extraRiderInputs } from './transfer-controls.mjs'
import { crossingInputs, waterInputs, waterPath } from './crossings.mjs'

function table(name,root = new URL('../../spec/v2/attachments/',import.meta.url)) {
  const file = new URL(name+'.tsv',root)
  const [header,...rows] = readFileSync(file,'utf8').trimEnd().split(/\r?\n/)
  const columns = header.split('\t')
  return rows.map(row => {
    const values = row.split('\t')
    if (values.length !== columns.length) throw Error('Invalid '+name+' row')
    return Object.fromEntries(columns.map((key,i)=>[key,values[i]]))
  })
}

function value(word) {
  if (!/^[0-9a-f]{8}$/.test(word)) throw Error('Invalid binary32 word')
  const n = Buffer.from(word,'hex').readFloatBE()
  if (!Number.isFinite(n)) throw Error('Invalid contact value')
  return n
}

const details = {
  ual0201:[0,5], ual0101:[0,3], xsa0107:[0,1,15], urs0203:[0,3],
  ual0105:11, uel0105:13, url0105:10, url0208:11, url0309:12, urs0103:16,
  uab1202:11, uab3201:7, urb3101:12,
}

function layouts() {
  const assigned = Object.groupBy(table('assigned'), r=>r.id)
  const controls = Object.groupBy(table('controls'), r=>r.key)
  if (Object.keys(assigned).length !== Object.keys(details).length) throw Error('Unexpected contact model')
  return new Map(Object.entries(details).map(([id,plan])=>{
    const slots = Array.isArray(plan) ? plan : Array.from({length:plan},(_,i)=>i)
    const labels = assigned[id] ?? []
    if (labels.length !== slots.length || new Set(labels.map(r=>r.name)).size !== slots.length)
      throw Error('Incomplete attachment roster on '+id)
    const entries = slots.map((i,k)=>{
      const spec = controls[id]?.[i]
      const {name,slot} = labels[k]
      if (!spec || +spec.slot !== i || +slot !== i || !name ||
          (spec.selector !== '-' && spec.selector !== name) ||
          +spec.parent >= i || +spec.parent < -1 || (i > 0 && !slots.includes(+spec.parent)))
        throw Error('Unexpected attachment on '+id+' at '+i)
      const key = spec.XYZ_WXYZ.split(' ').map(value)
      if (key.length !== 7 || Math.abs(Math.hypot(...key.slice(3))-1)>1e-5)
        throw Error('Wrong frame on '+id)
      return [i,+spec.parent,name,key.slice(0,3),key.slice(3)]
    })
    return [id,entries]
  }))
}

let selected
export function hasContactModel(id,edition) {
  return hasContactActions(edition) && Object.hasOwn(details,id)
}

export function contactLayout(id,edition,prior) {
  if (!hasContactModel(id,edition)) return prior
  selected ??= layouts()
  const entries = selected.get(id)
  const partial = Array.isArray(details[id])
  if (partial && !prior) throw Error('Missing prior control path on '+id)
  const parents = partial ? prior[1].slice() : []
  for (const [slot,parent] of entries) parents[slot]=parent
  return [(set,product)=>{
    const current = new Map()
    if (partial) prior[0]((i,...fields)=>current.set(i,[i,...fields]),product)
    for (const entry of entries) current.set(entry[0],entry)
    for (const i of [...current.keys()].sort((a,b)=>a-b)) set(...current.get(i))
  },parents]
}

function expand(input,frames) {
  if (/^[0-9a-f]{8}$/.test(input)) return Array(frames).fill(value(input))
  const lane = []
  for (const token of input.split(',')) {
    const [word,run] = token.split('*')
    const n = run === undefined ? 1 : Number(run)
    if (!/^[0-9a-f]{8}(?:\*[1-9]\d*)?$/.test(token) || lane.length+n>frames)
      throw Error('Invalid attachment sample run')
    lane.push(...Array(n).fill(value(word)))
  }
  if (lane.length !== frames) throw Error('Incomplete attachment samples')
  return lane
}

function sampled(record) {
  const frames = +record.frames
  if (!Number.isInteger(frames) || frames<2 || frames>65535) throw Error('Invalid attachment duration')
  const lanes = ['X','Y','Z','QW','QX','QY','QZ'].map(k=>expand(record[k],frames))
  const bytes = Buffer.alloc(frames*28)
  const keys = Array.from({length:frames},(_,i)=>{
    const key = lanes.map((lane,j)=>{
      bytes.writeFloatLE(lane[i],i*28+j*4)
      return lane[i]
    })
    if (Math.abs(Math.hypot(...key.slice(3))-1)>1e-5) throw Error('Nonunit contact rotation')
    return key
  })
  if (hash('sha256',bytes) !== record.sha256) throw Error('Contact sample mismatch')
  return keys
}

function observedActions(actions,held) {
  const observed = new Set()
  const records = table('movement-access')
  if (held) records.push(...table('held-access'))
  for (const r of records) {
    if (actions.get(r.clip)?.group!==r.group || !/^[1-9]\d*$/.test(r.reads) ||
        !/^S\d\d$/.test(r.field) || !/^[0-9a-f]{64}$/.test(r.recordingSHA256))
      throw Error('Unexpected stock action evidence on '+r.clip)
    observed.add(r.clip)
  }
  if (held) for (const family of ['injury','fire']) {
    const key = new RegExp('^'+family+'-[0-9]+-[0-9]+-[0-9a-f]{12}-a$')
    for (const r of table(family+'-access')) {
      if (actions.get(r.clip)?.group!==r.group || !/^[1-9]\d*$/.test(r.reads) ||
          !key.test(r.job) || !/^[0-9a-f]{64}$/.test(r.nativeSHA256))
        throw Error('Unexpected '+family+' action evidence on '+r.clip)
      observed.add(r.clip)
    }
  }
  return observed
}

function bySlot(rows) {
  return rows.sort((a,b)=>+a.slot-+b.slot)
}

function motions(plan='layers',samples='values',held=false,reads,owners) {
  const actions = new Map(table('actions').map(a=>[a.clip,a]))
  if (owners) for (const row of table('actions')) {
    if (owners.get(row.clip)===row.group) actions.set(row.clip,row)
  }
  const channels = new Map(table('channels').map(c=>[c.group+'/'+c.slot,c.refSha256]))
  const values = Array.isArray(samples) ? samples : table(samples)
  const bindings = Array.isArray(plan) ? plan : table(plan)
  if (held) {
    values.push(...table('held-values'))
    bindings.push(...table('held-motion'))
  }
  const keys = new Map(values.map(r=>[r.sha256,sampled(r)]))
  if (held && keys.size!==values.length) throw Error('Duplicate held motion data')
  const tracks = Map.groupBy(bindings,r=>r.clip)
  if (held) for (const rows of tracks.values()) bySlot(rows)
  const observed = reads ?? (plan==='movement-motion' && observedActions(actions,held))
  const result = new Map()
  for (const [path,rows] of tracks) {
    const action = actions.get(path)
    const frames = +action.frames, seconds = value(action.secondsBits)
    if ((action.read_in === '-' && !(observed && observed.has(path))) || !(seconds>0) || new Set(rows.map(r=>r.name)).size !== rows.length)
      throw Error('Invalid action binding on '+path)
    const motion = rows.map(({name,slot,sha256},index)=>{
      const data = keys.get(sha256)
      if (!name || (index && +slot<=+rows[index-1].slot) ||
          channels.get(action.group+'/'+slot)!==sha256 || data?.length!==frames)
        throw Error('Invalid assignment on '+path+' at '+slot)
      return {name,sample(t) {
        const n = t*(frames-1), i = Math.round(n)
        if (!data[i] || Math.abs(n-i)>1e-7) throw Error('Invalid contact phase')
        return data[i].slice()
      }}
    })
    result.set(path,{frames,seconds,motion})
  }
  return result
}

function measuredControls(inputs) {
  let controls
  return ()=>{
    if (!controls) {
      const {anchors,bindings,values,reads,additions,sources,roots,previous}=inputs(table)
      controls={roots,previous,anchors:boarding(anchors),actions:motions(bindings,values,false,reads,sources),additions}
    }
    return controls
  }
}

const navalControls=measuredControls(navalInputs)
const productionControls=measuredControls(productionInputs)
const eventControls=measuredControls(eventInputs)
const waterImpactControls=measuredControls(waterImpactInputs)
const transferControls=measuredControls(transferInputs)
const cargoLossControls=measuredControls(cargoLossInputs)
const alternateRiderControls=measuredControls(alternateRiderInputs)
const walkerLossControls=measuredControls(walkerLossInputs)
const extraRiderControls=measuredControls(extraRiderInputs)
const diveControls=measuredControls(diveInputs)
const receivingControls=measuredControls(receivingInputs)
const flightControls=measuredControls(table=>receivingInputs(table,true))
const stormControls=measuredControls(stormInputs)
const launcherControls=measuredControls(launcherInputs)
const passengerControls=measuredControls(passengerInputs)
const remainingPassengerControls=measuredControls(remainingPassengerInputs)
const supportFold=measuredControls(supportFoldInputs)
const releaseBuild=measuredControls(releaseBuildInputs)
const seraphimRelease=measuredControls(seraphimReleaseInputs)
const secondSinkControls=measuredControls(secondSinkInputs)
const deploymentControls=measuredControls(deploymentInputs)
const torpedoControls=measuredControls(table=>receivingInputs(table,true,true))
const rearControls=measuredControls(table=>receivingInputs(table,true,true,{rear:true}))
const chargeControls=measuredControls(chargeInputs)
const deathAndTargetControls=measuredControls(deathAndTargetInputs)
const initialLand=measuredControls(landActionInputs)
const allLand=measuredControls(table=>landActionInputs(table,true))
const landActions=edition=>hasNaturalTargets(edition)?allLand():initialLand()
const yardActions=measuredControls(yardInputs)
const upgradeActions=measuredControls(upgradeInputs)
const resourceActions=measuredControls(resourceInputs)
const sinkingActions=measuredControls(sinkingInputs)
const shipLossActions=measuredControls(shipLossInputs)
const powerLossActions=measuredControls(powerLossInputs)
const openingActions=measuredControls(openingInputs)
const carrierTimers=measuredControls(carrierTimerInputs)
const activationTargets=measuredControls(activationTargetInputs)
const carrierLift=measuredControls(carrierLiftInputs)
const boardingEffects=measuredControls(boardingEffectInputs)
const damagePoints=measuredControls(damagePointInputs)
const openerPoints=measuredControls(table=>damagePointInputs(table,true))
const damageControls=edition=>hasOpenerPoints(edition)?openerPoints():damagePoints()

export function productionModel(record,edition) {
  if (!hasPowerControls(edition)) return record
  const base=powerModel(record,edition,table,value)
  return hasDamageEmitters(edition) ? emitterModel(base,edition,table,value) : base
}

export function transferModel(record,edition) {
  if (!hasTransferControls(edition)) return record
  const next=transferRoot(record,transferControls().roots)
  const aimed=hasConsumerControls(edition) ? aimModel(next,table) : next
  return hasEmitterControls(edition) ? structureModel(aimed,table,edition) : aimed
}

let active, fold
export function contactMotion(path,frames,duration,edition) {
  if (!hasContactActions(edition)) return
  if (hasLandRoots(edition) && landActions(edition).additions.has(path)) {
    const entry=landActions(edition).actions.get(path)
    if (entry.frames!==frames || entry.seconds!==duration) throw Error('Unexpected land clock on '+path)
    return entry.motion
  }
  const controls = hasEventControls(edition) && eventControls().additions.has(path)
    ? eventControls()
    : hasProductionControls(edition) && productionControls().additions.has(path)
      ? productionControls() : hasNavalControls(edition) && navalControls()
  if (controls && controls.additions.has(path)) {
    const entry=controls.actions.get(path)
    if (entry.frames!==frames || entry.seconds!==duration) throw Error('Unexpected measured clock on '+path)
    return entry.motion
  }
  if (hasCrossingControls(edition) && path===waterPath) {
    if (!fold) {
      const {bindings,values} = waterInputs(table)
      fold = motions(bindings,values,false,new Set([waterPath])).get(waterPath)
    }
    if (fold.frames!==frames || fold.seconds!==duration) throw Error('Unexpected water clock on '+path)
    return fold.motion
  }
  active ??= motions()
  const entry = active.get(path)
  if (!entry) return
  if (entry.frames!==frames || entry.seconds!==duration) throw Error('Unexpected contact clock on '+path)
  return entry.motion
}


// Existing joints outside these paths retain the earlier provider's layout.
const independent = {
  opc2002:5, uab5202:12, ual0208:9, ual0307:8, ual0309:10,
  ueb5202:8, uel0307:10, uel0309:16, urb5202:8, url0306:12,
  xsb5202:19, xsl0307:2, xsl0309:9
}

function boarding(plan='boarding-anchors',extra) {
  const controls = Object.groupBy(table('controls'), r=>r.key)
  const units = new Map(table('roster').map(u=>[u.id,u]))
  const anchors = Array.isArray(plan) ? plan : table(plan)
  if (extra) anchors.push(...table(extra))
  const grouped = Map.groupBy(anchors,r=>r.id)
  if (extra) for (const rows of grouped.values()) bySlot(rows)
  const result = new Map()
  for (const [id,rows] of grouped) {
    const path = '/units/'+id+'/'+id+'_lod0.scm'
    const seen = new Set()
    const entries = rows.map(({slot,parent,key,name},i)=>{
      const point = controls[key]?.[+slot]
      if (units.get(key)?.model!==path || point?.slot!==slot || point.parent!==parent ||
          +parent >= +slot || +parent < -1 || (!+slot)!==(+parent===-1) ||
          (i && +slot<=+rows[i-1].slot) || !name || seen.has(name))
        throw Error('Invalid transport path on '+id+' at '+slot)
      seen.add(name)
      const rest = point.XYZ_WXYZ.split(' ').map(value)
      if (rest.length!==7 || Math.abs(Math.hypot(...rest.slice(3))-1)>1e-5)
        throw Error('Invalid socket frame on '+id+' at '+slot)
      return [+slot,+parent,name,rest.slice(0,3),rest.slice(3)]
    })
    result.set(id,entries)
  }
  return result
}

let sockets
export function hasBoardingModel(id,edition) {
  if (!hasBoardingActions(edition)) return false
  sockets ??= boarding()
  return sockets.has(id)
}

export function boardingLayout(id,edition,prior) {
  if (!hasBoardingModel(id,edition)) return prior
  const entries = sockets.get(id)
  const parents = prior ? prior[1].slice() : Array(independent[id]).fill(0)
  if (!prior) {
    if (!Object.hasOwn(independent,id)) throw Error('Missing control layout on '+id)
    parents[0] = -1
    if (id==='uel0309') {
      parents[5] = 3
      parents.fill(5,13)
    } else if (id==='xsl0309') {
      parents[3] = parents[4] = 2
      parents.fill(4,6)
    }
  }
  for (const [slot,parent] of entries) {
    if (slot>=parents.length) throw Error('Invalid transport slot '+id+' '+slot)
    parents[slot] = parent
  }
  return [(set,product)=>{
    const controls = new Map()
    if (prior) prior[0]((i,...fields)=>controls.set(i,[i,...fields]),product)
    for (const entry of entries) controls.set(entry[0],entry)
    for (const i of [...controls.keys()].sort((a,b)=>a-b)) set(...controls.get(i))
  },parents]
}

const renameSocket = new Map([
  ['/units/url0208/url0208_awheels.sca','Lug5'],
  ['/units/url0309/url0309_awheels.sca','Lug6'],
])

let layers
export function boardingAction(record,edition) {
  if (!record.motion || !hasBoardingActions(edition)) return record
  const {path,motion} = record
  const previous = renameSocket.get(path)
  if (previous) {
    if (motion.filter(x=>x.name===previous).length!==1 || motion.some(x=>x.name==='AttachPoint'))
      throw Error('Invalid water socket on '+path)
    return {...record,motion:motion.map(x=>x.name===previous ? {...x,name:'AttachPoint'} : x)}
  }
  layers ??= motions('boarding-motion','boarding-values')
  return reviseMotion(record,layers.get(path))
}

function reviseMotion(record,change) {
  if (!change) return record
  const {path,frames,duration,motion} = record
  if (frames!==change.frames || duration!==change.seconds)
    throw Error('Unexpected attachment playback on '+path)
  const byName = new Map(motion.map(track=>[track.name,track]))
  if (byName.size!==motion.length) throw Error('Ambiguous track on '+path)
  for (const track of change.motion) byName.set(track.name,track)
  return {...record,motion:[...byName.values()]}
}

let corrections, structures, heldStructures
export function contactPoints(id,edition) {
  const prior=effectPoints(id,edition)
  if (!hasNavalControls(edition)) return prior
  const rows=navalControls().anchors.get(id)?.slice() ?? []
  if (hasProductionControls(edition)) rows.push(...(productionControls().anchors.get(id)??[]))
  if (!rows.length) return prior
  const bySlot=new Map((prior??[]).map(r=>[r[0],r]))
  for(const r of rows)bySlot.set(r[0],r)
  return [...bySlot.values()].sort((a,b)=>a[0]-b[0])
}

function effectPoints(id,edition) {
  if (!hasWaterlineControls(edition)) return
  corrections ??= boarding('waterline-anchors')
  if (hasHeldControls(edition)) {
    heldStructures ??= boarding('structure-anchors','held-anchors')
    if (heldStructures.has(id)) return heldStructures.get(id)
  } else if (hasMovementControls(edition)) {
    structures ??= boarding('structure-anchors')
    if (structures.has(id)) return structures.get(id)
  }
  return corrections.get(id)
}

let effects
export function waterlineAction(record,edition) {
  if (!record.motion || !hasWaterlineControls(edition)) return record
  effects ??= motions('waterline-motion','waterline-values')
  return reviseMotion(record,effects.get(record.path))
}

// Transfer bindings only on the recorded provider. A shared model can serve
// several actors, each with its own scale and set of actions.
function movementTables() {
  const models = new Map(table('roster').map(u=>[u.id,u.model]))
  const controls = Object.groupBy(table('controls'),p=>p.key)
  const names = Map.groupBy(table('movement-names'),row=>row.model)
  const tracks = Map.groupBy(table('movement-tracks'),row=>row.clip)
  const retained = 'xsl0104'
  for (const [path,rows] of names) {
    for (const [i,r] of rows.entries()) {
      const parent = r.control==='retained'
      const key = parent ? retained : r.control
      const slot = controls[key]?.[+r.slot]
      if (models.get(key)!==path || slot?.slot!==r.slot || !r.before || !r.name ||
          slot.selector!==(parent ? '-' : r.name) || (i && +r.slot<=+rows[i-1].slot))
        throw Error('Unexpected movement selector on '+path+' at '+r.slot)
    }
  }
  const actors = new Map(table('actions').map(a=>[a.clip,a.id]))
  for (const [path,rows] of tracks) {
    const model = names.get(models.get(actors.get(path)))
    for (const [i,r] of rows.entries()) {
      const slot = model?.find(p=>p.slot===r.slot)
      if (slot?.name!==r.name || slot.before!==r.before || (i && +r.track<=+rows[i-1].track))
        throw Error('Unexpected movement binding on '+path+' at '+r.track)
    }
  }
  return {names,tracks,anchors:boarding('movement-anchors')}
}

let crossings
function crossingControls() {
  if (!crossings) {
    const {anchors,bindings,values,expected} = crossingInputs(table)
    crossings = {anchors:boarding(anchors),actions:motions(bindings,values),expected}
  }
  return crossings
}

// T452. The takeoff action also plays on XEA0306. Its unrelated slots
// 6 and 7 must remain under AUnfold throughout that playback.
const takeoffLegs = [
  {slot:6,before:'Lug6',name:'Back_Right_Leg_B01'},
  {slot:7,before:'Lug7',name:'Back_Left_Leg_B01'},
]

function bindTakeoff(record) {
  const motion = record.motion.slice()
  for (const {before,name} of takeoffLegs) {
    const i=motion.findIndex(t=>t.name===before)
    if(i<0 || motion.some(t=>t.name===name))throw Error('Unexpected takeoff selector '+before)
    motion[i]={...motion[i],name}
  }
  return {...record,motion}
}

// T544. Existing articulated models keep their named anchors.
let staticRiders
function staticRiderPoints(id) {
  if (!staticRiders) {
    const slots = {ual0104:[4],ual0111:[2,5,6],ual0304:[4],url0111:[6]}
    staticRiders = boarding(Object.entries(slots).flatMap(([key,indices]) =>
      indices.map(slot => ({id:key,key,slot:String(slot),name:'Lug'+slot,parent:key==='url0111'?'2':'0'}))))
  }
  return staticRiders.get(id) ?? []
}

let movement
export function movementPoints(design,edition) {
  if (!hasMovementControls(edition)) return
  movement ??= movementTables()
  const existing = movement.names.get(design.path)
  const names = hasSharedTakeoffFix(edition) && design.id==='uea0104'
    ? [...(existing??[]),...takeoffLegs] : existing
  if (hasCrossingControls(edition)) {
    // Extent selectors can be assigned by the movement name transfer itself.
    const crossing = crossingControls().anchors.get(design.id) ?? []
    const events = hasEventControls(edition) ? eventControls().anchors.get(design.id) ?? [] : []
    const impact = hasWaterImpactControls(edition) ? waterImpactControls().anchors.get(design.id) ?? [] : []
    const transfer = hasTransferControls(edition) ? transferControls().anchors.get(design.id) ?? [] : []
    const receiving = hasConsumerControls(edition) ? receivingControls().anchors.get(design.id) ?? [] : []
    const rider = hasExtraRiderControls(edition) ? extraRiderControls().anchors.get(design.id) ?? [] : []
    const fixed = hasStaticRiderControls(edition) ? staticRiderPoints(design.id) : []
    const landing = hasBoardingEffects(edition) ? boardingEffects().anchors.get(design.id) ?? [] : []
    const points = hasDamagePoints(edition) ? damageControls(edition).anchors.get(design.id) ?? [] : []
    const effects = hasStormControls(edition) ? stormControls().anchors.get(design.id) ?? [] : []
    if (effects.length || points.length || landing.length || crossing.length || events.length || impact.length || transfer.length || receiving.length || rider.length || fixed.length) {
      const prior = movement.anchors.get(design.id) ?? []
      const anchors=[...prior,...crossing,...events,...impact,...transfer,...receiving,...rider,...fixed,...landing,...points,...effects].sort((a,b)=>a[0]-b[0])
      return {names:names ?? [],anchors}
    }
  }
  if (names) return {names,anchors:movement.anchors.get(design.id) ?? []}
}

let movementLayers, heldLayers
function applyBoardingEffects(record,edition) {
  if (!hasBoardingEffects(edition)) return record
  const patch=boardingEffects().actions.get(record.path)
  if (!patch) return record
  if (record.path.startsWith('/units/url0001/')) {
    const prior=record.motion, changed=patch.motion
    if (prior.length!==14 || changed.length!==6 || prior[0].name!=='URL0001' ||
        changed.some((track,i)=>track.name!==prior[i+1].name) ||
        prior[7].name!=='Left_Footprint' || prior[8].name!=='Right_Footprint')
      throw Error('Unexpected boarding controls on '+record.path)
    return reviseMotion({...record,motion:[...prior.slice(0,7),...prior.slice(9)]},patch)
  }
  const extended=reviseMotion(record,patch)
  if (extended.motion.length!==record.motion.length+patch.motion.length)
    throw Error('Control already present on '+record.path)
  return extended
}

function applyDamagePoints(record,edition) {
  if (!hasDamagePoints(edition)) return record
  const patch=damageControls(edition).actions.get(record.path)
  if (!patch) return record
  const walk=record.path==='/units/ual0303/ual0303_awalk.sca'
  const open=record.path==='/units/xrb3301/xrb3301_aopen.sca'
  if (open && (record.motion.length!==2 || record.motion[0].name!=='Lug1' ||
      record.motion[1].name!=='XRB3301' || patch.motion.length!==2 ||
      patch.motion[0].name!=='Lug1' || patch.motion[1].name!=='Lug2'))
    throw Error('Unexpected XRB3301 opener order')
  const names=new Set(record.motion.map(t=>t.name))
  if (patch.motion.some(t=>names.has(t.name)!==(walk || open && t.name==='Lug1')))
    throw Error('Unexpected damage binding on '+record.path)
  return reviseMotion(record,patch)
}

const deploymentBindings=new Map([
  ['/units/xeb2402/xeb2402_aopen.sca',['Tower_B04','XEB2402','B03','Attachpoint01']],
  ['/units/xeb2402/xeb2402_aopen01.sca',['XEB2402','B03','Attachpoint01']],
  ['/units/xel0209/xel0209_afold.sca',['XEL0209','Lug3','Lug4','Dust02','Dust01']]
])

function applyDeployment(record,edition) {
  if (!hasDeploymentControls(edition)) return record
  const prior=deploymentBindings.get(record.path)
  if (!prior) return record
  const patch=deploymentControls().actions.get(record.path)
  if (!patch || prior.length!==record.motion.length ||
      prior.some((name,i)=>record.motion[i].name!==name))
    throw Error('Unexpected deployment binding on '+record.path)
  return reviseMotion(record,patch)
}

function applyStorm(record,edition) {
  if (!hasStormControls(edition)) return record
  const patch=stormControls().actions.get(record.path)
  if (!patch) return record
  if (record.motion.length!==1 || record.motion[0].name!=='XSL0401' ||
      patch.motion[0].name!=='XSL0401')
    throw Error('Unexpected storm animation binding on '+record.path)
  return reviseMotion(record,patch)
}

function applyLauncher(record,edition) {
  if (!hasLauncherControls(edition)) return record
  const patch=launcherControls().actions.get(record.path)
  if (!patch) return record
  if (record.motion.length!==1 || record.motion[0].name!=='B05_Launcher' ||
      patch.motion[3].name!=='B05_Launcher')
    throw Error('Unexpected launcher binding on '+record.path)
  // The measured set includes the former launcher, in ascending slot order.
  return reviseMotion({...record,motion:[]},patch)
}

function applySecondSink(record) {
  const patch=secondSinkControls().actions.get(record.path)
  if (!patch) return record
  const expected=['URS0201','Leg_L03_B01','Leg_L01_B01','Turret_AA','Leg_R03_B01',
    'Leg_R02_B01','Leg_R01_B01','Barrel_AA','Leg_R03_B02','Leg_R02_B02']
  if (record.motion.length!==expected.length ||
      record.motion.some((t,i)=>t.name!==expected[i]))
    throw Error('Unexpected sinking bindings on '+record.path)
  const revised=reviseMotion(record,patch)
  if (revised.motion.length!==26) throw Error('Duplicate sinking binding on '+record.path)
  return revised
}

function applyPassenger(record,controls) {
  const {actions,previous}=controls()
  const patch=actions.get(record.path)
  if (!patch) return record
  const {frames,path,motion}=record
  const bindings=previous.get(path)
  for (const r of bindings) {
    const index=motion.findIndex(t=>t.name===r.selector)
    if (index!==+r.previous) throw Error('Unexpected passenger binding on '+path+' at '+r.slot)
    if (index<0) continue
    const samples=Buffer.alloc(frames*28)
    for (let i=0;i<frames;i++) {
      const pose=motion[index].sample(i/(frames-1))
      pose.forEach((v,j)=>samples.writeFloatLE(v,i*28+j*4))
    }
    if (hash('sha256',samples)!==r.priorSha256)
      throw Error('Changed prior passenger motion on '+path+' at '+r.slot)
  }
  const omit=new Set(bindings.filter(t=>t.op==='omit').map(t=>+t.previous))
  const added=bindings.filter(t=>t.op==='append').length
  const retained=motion.filter((_,i)=>!omit.has(i))
  const result=reviseMotion({...record,motion:retained},patch)
  if (result.motion.length!==retained.length+added) throw Error('Passenger track count on '+path)
  return result
}

export function movementAction(record,edition) {
  const recorded=applyBoardingEffects(earlierMotion(record,edition),edition)
  const deployed=applyDeployment(applyDamagePoints(recorded,edition),edition)
  const current=applyLauncher(applyStorm(deployed,edition),edition)
  if (!hasPassengerTargets(edition)) return current
  const corrected=applyPassenger(applySecondSink(current),passengerControls)
  if (!hasReleaseTargets(edition)) return corrected
  const released=applyPassenger(corrected,remainingPassengerControls)
  if (!hasSupportFold(edition)) return released
  const boarded=applyPassenger(released,supportFold)
  if (!hasReleaseBuild(edition)) return boarded
  const built=applyPassenger(boarded,releaseBuild)
  return hasSeraphimRelease(edition)?applyPassenger(built,seraphimRelease):built
}

function earlierMotion(record,edition) {
  const result=movementLayersFor(record,edition)
  if (!hasNavalControls(edition)) return result
  const apply=(record,{actions,additions})=>additions.has(record.path)
    ? record : reviseMotion(record,actions.get(record.path))
  const naval=apply(result,navalControls())
  if (!hasProductionControls(edition)) return naval
  const production=apply(naval,productionControls())
  if (!hasEventControls(edition)) return production
  const event=apply(production,eventControls())
  if (!hasWaterImpactControls(edition)) return event
  const water=apply(event,waterImpactControls())
  if (!hasTransferControls(edition)) return water
  const transfer=apply(water,transferControls())
  if (!hasConsumerControls(edition)) return transfer
  const actions=hasRearTorpedoControl(edition) ? rearControls() :
    hasTorpedoParents(edition) ? torpedoControls() :
    hasFlightControls(edition) ? flightControls() : receivingControls()
  const flight=apply(apply(transfer,diveControls()),actions)
  const emitters=hasEmitterControls(edition) ? apply(flight,chargeControls()) : flight
  const aimed=hasDeathAndTargetControls(edition) ? apply(emitters,deathAndTargetControls()) : emitters
  let updated=aimed
  if (hasLandRoots(edition)) {
    if (aimed.path==='/units/xsb2108/xsb2108_adeath.sca') {
      if (aimed.motion.length!==1 || aimed.motion[0].name!=='XSB2108') throw Error('Unexpected XSB2108 root')
      updated={...aimed,motion:[{...aimed.motion[0],name:'xsb2108'}]}
    }
    updated=apply(updated,landActions(edition))
  }
  if (hasCargoLossControls(edition)) updated=apply(updated,cargoLossControls())
  if (hasAlternateRiderControls(edition)) updated=apply(updated,alternateRiderControls())
  if (hasWalkerLossControls(edition)) updated=apply(updated,walkerLossControls())
  if (hasExtraRiderControls(edition)) updated=apply(updated,extraRiderControls())
  if (hasYardControls(edition)) updated=apply(updated,yardActions())
  if (hasUpgradeControls(edition)) updated=apply(updated,upgradeActions())
  if (hasResourceControls(edition)) updated=apply(updated,resourceActions())
  if (hasSinkingControls(edition)) updated=apply(updated,sinkingActions())
  if (hasPowerControls(edition)) updated=apply(updated,powerLossActions())
  if (hasDamageEmitters(edition)) updated=apply(updated,openingActions())
  if (hasWaterEffects(edition)) {
    const revised=apply(updated,shipLossActions())
    if (revised!==updated) {
      const extra=shipLossActions().actions.get(updated.path).motion.length
      if (revised.motion.length!==updated.motion.length+extra) throw Error('Replaced ship control on '+updated.path)
      updated=revised
    }
  }
  if (hasSharedTakeoffFix(edition) && record.path==='/units/uea0104/uea0104_atakeoff01.sca')
    updated=bindTakeoff(updated)
  if (!hasCarrierTimers(edition)) return updated
  const lift=hasCarrierTakeoff(edition) && carrierLift().actions.get(updated.path)
  if (lift) {
    const names=['Lug1','URA0104','Char01','Lug20','Front_Right_Leg01_B02']
    if (updated.motion.length!==names.length || updated.motion.some((t,i)=>t.name!==names[i]))
      throw Error('Unexpected prior takeoff controls on '+updated.path)
    updated={...updated,motion:updated.motion.slice(1)}
  }
  const extra=lift || carrierTimers().actions.get(updated.path) ||
    (hasActivationTargets(edition) && activationTargets().actions.get(updated.path))
  if (!extra) return updated
  const extended=reviseMotion(updated,extra)
  if (extended.motion.length!==updated.motion.length+extra.motion.length)
    throw Error('Replaced existing control on '+updated.path)
  return extended
}

function movementLayersFor(record,edition) {
  if (!hasMovementControls(edition)) return record
  movement ??= movementTables()
  const transfers = movement.tracks.get(record.path)
  if (transfers) {
    const motion = record.motion.slice()
    for (const {track,before,name} of transfers) {
      if (motion[track]?.name!==before || motion.some(t=>t.name===name))
        throw Error('Invalid transfer on '+record.path+' at '+track)
      motion[track] = {...motion[track],name}
    }
    record = {...record,motion}
  }
  if (!hasHeldControls(edition)) {
    movementLayers ??= motions('movement-motion','movement-values')
    return reviseMotion(record,movementLayers.get(record.path))
  }
  // T336 found no root binding. Keep an inert channel for the positive track count.
  if (record.path==='/units/xrb0204/xrb0204_aopen.sca') {
    if (record.motion.length!==1 || record.motion[0].name!=='xrb0204')
      throw Error('Unexpected XRB0204 open control')
    return {...record,motion:[{...record.motion[0],name:'NoControl324'}]}
  }
  heldLayers ??= motions('movement-motion','movement-values',true)
  const result = reviseMotion(record,heldLayers.get(record.path))
  if (hasCrossingControls(edition)) {
    const {actions,expected} = crossingControls()
    const update = actions.get(result.path)
    if (update) {
      for (const [name,index] of expected.get(result.path))
        if (result.motion.findIndex(t=>t.name===name)!==index)
          throw Error('Unexpected crossing binding on '+result.path+' at '+name)
      return reviseMotion(result,update)
    }
  }
  // T337 requires the lower controller to survive on the leg while folded.
  if (result.path!=='/units/ual0106/ual0106_afold01.sca') return result
  const motion = result.motion.filter(t=>t.name!=='Lug9')
  if (motion.length!==8 || result.motion.length!==9)
    throw Error('Unexpected UAL0106 fold controls')
  return {...result,motion}
}
