import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { expandSlots, installed } from '../../spec/v2/attachments.mjs'
import { table } from './cases.mjs'
import { pointCoverage } from './point-coverage.mjs'

const spec = resolve(import.meta.dirname,'../../spec')
const roster = table(resolve(spec,'v2/attachments/roster.tsv'))
const controls = Map.groupBy(table(resolve(spec,'v2/attachments/controls.tsv')), r => r.key)
const capabilities = table(resolve(spec,'reference/fixtures/T306/capabilities.tsv'))
const flags = new Map(table(resolve(spec,'reference/fixtures/T306/flags.tsv')).map(u => [u.id,u]))
const units = new Map(roster.map(u => [u.id,u]))
const pair = u => u.model + '@' + u.scaleBits
const aliases = Map.groupBy(roster.filter(r=>r.model!=='-'), pair)
const tally = list => Object.fromEntries(Object.entries(Object.groupBy(list,k=>k)).map(([k,v])=>[k,v.length]))
const applicable = x => !['-','?','0'].includes(x)
const has = (list, entry) => list.split(',').includes(entry)

export function mechanics(unit) {
  const f = flags.get(unit.id)
  const mobile = f.mobile === '1' && unit.motion !== 'RULEUMT_None'
  const builder = +unit.buildOptions > 0
  const orders = unit.commands
  const traits = {
    movement: mobile, terrain: mobile || f.structure==='1',
    collision: applicable(unit.collision), targeting: +unit.targetCount>0 || +unit.weaponCount>0,
    weapons: +unit.weaponCount>0, construction: builder, factory: unit.factory==='1',
    repair: unit.repair==='1', upgrade: applicable(unit.upgradeTo),
    interruption: builder || applicable(unit.upgradeTo) || applicable(unit.enhancements),
    transport: unit.load==='1' || applicable(unit.seats), release: unit.unload==='1',
    rider: f.callTransport==='1', docking: f.dock==='1' || applicable(unit.docking),
    naval: unit.naval==='1', sinking: unit.naval==='1' && mobile,
    damage: true, destruction: true, 'death-effects': applicable(unit.death),
    shields: applicable(unit.shield), economy: applicable(unit.economy), intel: applicable(unit.intel),
    enhancement: applicable(unit.enhancements), special: applicable(unit.abilities),
    reclaim: has(orders,'RULEUCC_Reclaim'), capture: has(orders,'RULEUCC_Capture'),
    patrol: has(orders,'RULEUCC_Patrol')
  }
  return Object.keys(traits).filter(k=>traits[k])
}

function slotList(request) {
  if (request.status !== 'hit') return []
  if (request.selectorKind === 'slot') return expandSlots(request.selector)
  return /^\d+$/.test(request.slot) ? [+request.slot] : []
}

function byPath(rows, field) {
  const result = new Map()
  for (const trial of rows) {
    for (const r of trial.reads[field]) {
      if (!result.has(r.path)) result.set(r.path,new Set())
      result.get(r.path).add(trial.job.id)
    }
  }
  return result
}

function groupPaths(result, trials) {
  const candidates = new Map(), paths = new Map()
  const byModel = Map.groupBy(roster.filter(r=>r.model!=='-'), u=>u.model)
  const ref = byPath(trials,'reference'), kit = byPath(trials,'candidate')
  for (const cause of result.causes) {
    const key = cause.model + '@' + cause.scale + '#' + cause.slot
    assert(!candidates.has(key))
    candidates.set(key, { ...cause, refReads:[...ref.get(cause.model) ?? []],
      candidateReads:[...kit.get(cause.model) ?? []], slots:[], operations:new Set() })
  }
  for (const [key,points] of controls) {
    const variant = pair(units.get(key))
    const family = []
    for (const {slot,parent} of points) {
      const chain = [...(family[parent]?.chain ?? []),+slot]
      const cause = chain.map(i=>variant+'#'+i).find(k=>candidates.has(k))
      candidates.get(cause)?.slots.push(+slot)
      family.push({chain,cause})
    }
    paths.set(variant,family)
  }
  const actions = Map.groupBy(result.records, r=>r.id)
  const consumers = []
  const perFamily = Map.groupBy(result.records, r=>pair(units.get(r.id)))
  const resolution = (r, u, slot) => {
    const key = pair(u)
    const point = paths.get(key)?.[slot]
    if (!point) return {slot,status:'unresolved'}
    candidates.get(point.cause)?.operations.add(r.operation)
    const records = r.origin === 'binding' ? actions.get(u.id) : perFamily.get(key)
    const affected = []
    for (const a of records ?? []) {
      const channels = result.channelByGroup.get(a.group)
      const at = point.chain.find(i=>!['none','exact'].includes(channels[i]))
      if (at === undefined && ['exact','retained'].includes(a.timing)) continue
      if (affected.some(x=>x.group===a.group)) continue
      const status = at === undefined ? a.timing : channels[at] ?? 'unobserved'
      affected.push({group:a.group,at:at ?? null,status})
    }
    return {key,slot,chain:point.chain,first:point.cause ?? null,actions:affected}
  }
  for (const r of result.requests) {
    // A query at model level is evidence for the model. It cannot identify an alias.
    const u = units.get(r.id ?? r.key)
    const variants = r.origin==='binding' ? [u] :
      [...new Map(byModel.get(u.model).map(v=>[pair(v),v])).values()]
    const routes = variants.flatMap(v=>slotList(r).map(slot=>resolution(r,v,slot)))
    consumers.push({...r,model:u.model,routes})
  }
  const causes = [...candidates].map(([group, {operations,...cause}]) => {
    assert.equal(cause.affected,cause.slots.length)
    return {group,...cause,operations:[...operations].sort()}
  })
  const actionPaths = result.records.map(a => {
    const u = units.get(a.id), changed = new Map()
    for (const {chain} of paths.get(pair(u)) ?? []) {
      const channels = result.channelByGroup.get(a.group)
      const at = chain.find(i=>!['none','exact'].includes(channels[i]))
      if (at===undefined) continue
      if (!changed.has(at)) changed.set(at,{slot:at,comparison:channels[at] ?? 'unobserved',descendants:[]})
      changed.get(at).descendants.push(chain.at(-1))
    }
    return {...a, groups:[...changed.values()], referenceReads:[...ref.get(a.path) ?? []],
      candidateReads:[...kit.get(a.path) ?? []]}
  })
  return { causes, consumers, actionPaths, paths }
}

export function inventory(result, trials = []) {
  assert.equal(units.size,675)
  assert.deepEqual(capabilities.map(u=>u.id),[...units.keys()])
  assert.equal(result.overview.ids,units.size)
  const { causes, consumers, actionPaths, paths } = groupPaths(result, trials)
  const sampled = pointCoverage(roster,paths,trials)
  const selected = trials.flatMap(trial=>trial.exercises ?? [])
  const operations = Map.groupBy(selected,x=>x.id)
  for (const id of operations.keys()) assert(units.has(id), id)
  const modelGaps = Map.groupBy(causes,c=>c.model+'@'+c.scale)
  const actionGaps = Map.groupBy(actionPaths.filter(x=>x.differing || !['retained','exact'].includes(x.timing)),x=>x.id)
  const measured = byPath(trials,'candidate'), original = byPath(trials,'reference')
  const unitsById = capabilities.map(u => {
    const model = units.get(u.id), family = pair(model)
    const exercises = operations.get(u.id) ?? []
    const relevant = mechanics(u)
    const commands = u.commands==='-' ? [] : u.commands.split(',')
    const tested = new Set(exercises.filter(x=>x.state!=='unobserved').map(x=>x.mechanic))
    const missing = relevant.filter(x=>!tested.has(x))
    return {
      id:u.id, base:u.base, variant:u.variant, model:model.model,
      resolution:model.rule, scale:model.scaleBits, aliases:aliases.get(family)?.map(a=>a.id) ?? [],
      mechanics:relevant, commands, toggles:u.toggles, layers:u.layers,
      weaponCount:+u.weaponCount, targetCount:+u.targetCount, builds:+u.buildOptions,
      referenceReads:[...original.get(model.model) ?? []], candidateReads:[...measured.get(model.model) ?? []],
      structuralGroups:(modelGaps.get(family) ?? []).map(r=>r.group),
      actionGroups:[...new Set((actionGaps.get(u.id) ?? []).map(a=>a.group))],
      exercises, untested:missing,
      blocked:model.model==='-' ? ['unresolved model'] : model.rule==='placeholder' ? ['conditional model'] : []
    }
  })
  const difference = x => !['exact','absent','count','special'].includes(x.comparison)
  const observed = actionPaths.filter(a=>(a.pathRead ?? a.read)!=='-')
  const summary = {
    ids:unitsById.length, variants:tally(unitsById.map(u=>u.variant)),
    applicable:tally(unitsById.flatMap(u=>u.mechanics)), untested:tally(unitsById.flatMap(u=>u.untested)),
    exercisedIds:operations.size, exercises:tally(selected.map(x=>x.state)),
    unresolved:result.overview.unresolved, conditional:result.overview.conditional,
    structural:{groups:causes.length,paths:causes.reduce((n,g)=>n+g.affected,0),
      t246Groups:causes.filter(g=>g.read).length, t246Models:new Set(causes.filter(g=>g.read).map(g=>g.model)).size},
    queries:result.overview.queries, bindings:result.overview.bindings,
    consumers:consumers.length, consumerGaps:consumers.filter(difference).length,
    operationsWithChannelLeads:consumers.filter(r=>r.routes.some(p=>p.actions?.length)).length,
    actions:{...result.actions,
      observedNonExactPaths:new Set(observed.filter(a=>a.differing).map(a=>a.path)).size,
      testedNonExactPaths:new Set(actionPaths.filter(a=>a.differing && a.candidateReads.length).map(a=>a.path)).size}
  }
  summary.points = sampled.summary
  const inventory = {summary,units:unitsById,causes,consumers,actions:actionPaths,points:sampled.points}
  if (sampled.props) {
    inventory.props = sampled.props
    summary.props = {
      slots:sampled.props.length,
      rows:sampled.props.reduce((n,r)=>n+r.rows,0),
      differentRows:sampled.props.reduce((n,r)=>n+r.different,0)
    }
  }
  return inventory
}

export function auditInstallation(kit, pin, trials) {
  const data = installed(kit)
  assert.equal(data.manifest,pin)
  for (const t of trials) {
    assert.equal(t.candidate,pin)
    assert.equal(t.overlay,null,'use the effective installation for a structural audit')
  }
  return inventory(data,trials)
}
