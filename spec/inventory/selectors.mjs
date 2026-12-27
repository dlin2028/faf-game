import {fieldReads} from './field-reads.mjs'
import { fields, qualify, qualifyT79 } from './selector-controls.mjs'
import { qualifyT104 } from './creation.mjs'
import { atlas, continuation, followups, hasCreationBindings, sleeves, trials } from './edition.mjs'
import { byIndex, requireFact, sameSet, uint, unique } from './tables.mjs'

const columns = 'model api arg rule kind selector index status'
const argumentSlots = {
  strict: {
    cfunc_EntityCreatePropAtBoneL: '2', cfunc_UnitHideBoneL: '2', cfunc_UnitShowBoneL: '2',
    DecodeEntityDetachAllArgs: '2', cfunc_EntityGetPositionXYZL: '2', cfunc_EntityGetPositionL: '2',
    cfunc_CreateRotatorL: '2', cfunc_EntityCreateProjectileAtBoneL: '3',
  },
  extended: {
    cfunc_AttachBeamEntityToEntityL: '24', cfunc_CreateLightParticleIntelL: '2',
    cfunc_CreateAttachedEmitterL: '2', cfunc_EntityAttachBoneToL: '24', cfunc_CollisionBeamEntity__initL: '6',
    cfunc_CreateEmitterAtBoneL: '2', cfunc_EntityAttachToL: '3', cfunc_CreateSplatOnBoneL: '3',
    cfunc_CreateBeamEmitterOnEntityL: '2', cfunc_CreateTrailL: '2', cfunc_CreateLightParticleL: '2',
    cfunc_UnitWeaponCreateProjectileL: '2',
  },
  actor: {
    cfunc_CCollisionManipulatorWatchBone: '2', cfunc_CreateAimControllerL: '345',
    cfunc_CreateBuilderArmControllerL: '234', cfunc_CreateFootPlantControllerL: '234',
    cfunc_CreateSliderL: '2', cfunc_CreateSlaverL: '23', cfunc_CreateThrustControllerL: '3',
    cfunc_CreateStorageManipL: '2',
  },
  test: { cfunc_EntityIsValidBoneL: '2' },
  count: { cfunc_EntityGetBoneCountL: '0' },
  reverse: { cfunc_EntityGetBoneNameL: '2' },
  carrier: { OnTransportAttach: '1', OnTransportDetach: '1' },
  passenger: { GetBestAttachPoint: '0' },
}

function checkQuery(row, model, corroboration) {
  const { at, api, arg, rule, kind, selector, index, status } = row
  const slots = argumentSlots[rule]?.[api]
  requireFact(typeof slots === 'string' && /^\d$/.test(arg) && slots.includes(arg), `${at} unknown binding`)
  const valid = ok => requireFact(ok, `${at} invalid ${rule} result`)
  const last = model.bone_count === undefined ? 65534 : model.bone_count - 1
  if (rule === 'count') {
    valid(kind === 'none' && selector === '-' && status === 'count' && uint(index, at) === model.bone_count)
  } else if (rule === 'reverse') {
    valid(kind === 'omitted' && selector === '-' && index === '-' && ['present', 'absent'].includes(status))
  } else if (kind === 'string') {
    valid(/^[A-Za-z0-9_]+$/.test(selector) && (rule !== 'passenger' || selector === 'AttachPoint'))
    if (status === 'miss') valid(index === '-' && ['test', 'passenger'].includes(rule))
    else valid(status === (rule === 'carrier' ? 'callback' : 'hit'))
    const slot = status === 'miss' ? null : uint(index, at, 0, last)
    if (corroboration) valid(model.bindings.has(selector))
    bind(model, selector, slot, at)
  } else if (status === 'special') {
    valid(rule === 'extended' && ((kind === 'nil' && selector === '-' && index === '-1') ||
      (kind === 'number' && ['-1', '-2'].includes(selector) && index === 'same')))
  } else {
    valid(kind === 'number' && status === 'hit' && index === 'same' && ['actor', 'strict', 'extended'].includes(rule))
    let previous = -1
    for (const run of selector.split(',')) {
      const [lo, hi = lo, extra] = run.split('..')
      const start = uint(lo, at, 0, last)
      const end = uint(hi, at, 0, last)
      valid(extra === undefined && previous < start && start <= end)
      for (let i = start; i <= end; i++) model.indices.add(i)
      previous = end
    }
  }
}

function bind(model, name, index, at) {
  requireFact(!model.bindings.has(name) || model.bindings.get(name) === index, `${at} contradicts ${name}`)
  if (index !== null) {
    requireFact(!model.slots.has(index) || model.slots.get(index) === name, `${at} conflicting slot ${index}`)
    model.slots.set(index, name)
  }
  model.bindings.set(name, index)
}

function crossCheckTargets(table, actors, prefix, queries) {
  const commander = prefix === 'T14/'
  const rows = table('fixtures/' + prefix + 'targets.tsv', 'test unit ' + (commander ? 'role' : 'model') +
    ' order selector index prior')
  const targets = new Map()
  const checked = new Map()
  for (const row of rows) {
    const actor = actors.get(row.unit)
    requireFact(actor && (commander || actor.test === row.test && actor.model === row.model),
      `${row.at} actor mismatch`)
    row.model = actor.model
    if (!targets.has(row.unit)) targets.set(row.unit, [])
    const ordered = targets.get(row.unit)
    if (row.role === 'slider') requireFact(row.order === '-', `${row.at} slider in target list`)
    else {
      requireFact((!commander || row.role === 'target') && uint(row.order, row.at) === ordered.length + 1,
        `${row.at} target order`)
      ordered.push(row)
    }
    const key = [row.test, row.model, row.selector].join('/')
    requireFact(!checked.has(key) || checked.get(key) === row.index, `${row.at} incompatible targets`)
    checked.set(key, row.index)
  }
  if (!commander) {
    const counts = table('fixtures/' + prefix + 'counts.tsv', 'test unit model count')
    const units = new Map()
    for (const row of counts) {
      const actor = actors.get(row.unit)
      requireFact(actor?.test === row.test && actor.model === row.model &&
        uint(row.count, row.at) === (targets.get(row.unit)?.length ?? 0), `${row.at} target count`)
      unique(units, row.unit, actor, row.at)
    }
    requireFact([...targets.keys()].every(u => units.has(u)) && (prefix !== 'T15/' || units.size === actors.size),
      `${prefix} missing target count`)
  }
  for (const q of queries) {
    requireFact(q.rule === 'test' && q.kind === 'string', `${q.at} expected validity probe`)
    for (const test of q.tests.split(',')) {
      const key = [test, q.model, q.selector].join('/')
      requireFact(checked.get(key) === q.index && checked.delete(key), `${q.at} unsupported validity result`)
    }
  }
  requireFact(!checked.size, `${prefix} unmatched target`)
  return rows
}

function checkAtlasProbes(table, file, trial, targets, series) {
  const later = series === 'T42'
  const hasExit = Object.hasOwn(attachmentTrials,series)
  const provider = later ? (trial === 'A11' ? 'sim-15' : trial === 'B11' ? 'overlay' : 'sim-18')
    : series === 'T45' ? (trial === 'A09' ? 'sim-19' : 'overlay')
    : series === 'T48' ? 'sim-20'
    : series === 'T41' || hasExit ? 'overlay' : 'sim-11'
  const individual = later ? trial === 'B11' : trial === 'A11' && series==='T35'
  const recordings = table('fixtures/T06/runs.tsv','test last_beat live_checks server_warnings reader_beats reader_checks reader_warnings selector_calls no_model replay_sha256')
  const reports = !individual && series !== 'T35'
  const header = 'test provider observer recording_sha256 registry states checks '
  const controls = table(file('controls'), header + (individual ? 'warnings mismatches ended' :
    (reports ? 'reports ' : '') + 'model_reads warnings mismatches ended ' + (hasExit?'exit ':'') + 'validity'))
  const variants = new Set(['reference/true', 'reference/false', provider+'/true', provider+'/false'])
  const expected = new Set()
  const groups = Map.groupBy(targets, r => r.test)
  const panels = Map.groupBy(controls, r => r.test)
  sameSet([...panels.keys()], new Set(groups.keys()), trial)
  const result = r => r.observer === 'true' ? String(r.provider === 'reference') : '-'
  for (const [test, group] of groups) {
    const panel = panels.get(test)
    const count = new Set(group.map(t => t.model)).size
    sameSet(panel.map(r => r.provider + '/' + r.observer), variants, trial)
    const recording = recordings.find(r=>r.test===test)
    requireFact(recording && panel.every(r => r.recording_sha256===recording.replay_sha256 &&
      r.registry === '5334' && r.states === '61' && r.checks === '2' &&
      (!reports || r.reports === (test === 'final3' ? '1' : '2')) &&
      (!hasExit || r.ended==='False' && r.exit===r.mismatches &&
        r.exit===(r.provider==='reference'?'0':'1') && uint(r.warnings,r.at)===7+Number(r.exit)) &&
      (individual || uint(r.model_reads, r.at, 1) === count && r.validity === result(r))),
      `${trial} invalid ${series} controls`)
    for (const t of group) for (const variant of variants)
      expected.add([test, variant, t.unit, t.model, t.selector].join('/'))
  }
  if (!individual) return
  const rows = table(file('validity'), 'test provider observer unit model model_reads selector validity')
  sameSet(rows.map(r => [r.test, r.provider, r.observer, r.unit, r.model, r.selector].join('/')), expected, trial)
  requireFact(rows.every(r => uint(r.model_reads, r.at, 1) && r.validity === result(r)), `${trial} invalid ${series} controls`)
}

function checkObserved(table, file, trial, requests) {
  const [observed] = table(file('observed'), 'case rows errors invalid ordinary_misses', 1)
  const errors = requests.reduce((total, row) => total + uint(row.calls, row.at, 1), 0)
  requireFact(observed.case === trial && uint(observed.errors, observed.at) === errors,
    `${observed.at} unsupported error count`)
  return errors
}

function firstPlayback(table, file, trial, requests) {
  const errors = checkObserved(table, file, trial, requests)
  const legacy = trial === 'A02'
  const fields = legacy ? 'model_reads slider_errors' :
    trial === 'A11' ? 'selector_errors mesh_warnings' : 'selector_errors'
  const playback = table(file('playback'),
    `case role recording_sha256 manifest_sha256 registry states checks game_end mismatches ${fields} warnings`, 3)
  sameSet(playback.map(r => r.role), new Set(['reader', 'observer', 't16-plain']), trial)
  requireFact(playback.every(r => r.case === trial && r.registry === '5334' &&
    r.recording_sha256 === playback[0].recording_sha256 && r.manifest_sha256 === playback[0].manifest_sha256 &&
    r.states === playback[0].states && r.game_end === playback[0].game_end && r.checks === playback[0].checks &&
    r.mesh_warnings === playback[0].mesh_warnings && uint(r.slider_errors ?? r.selector_errors, r.at) === errors), `${trial} inconsistent playback`)
  const paths = new Set(requests.map(r => r.model))
  if (legacy) {
    requireFact(paths.size === 1 && playback.every(r => uint(r.model_reads, r.at, 1)), 'A02 missing read')
  } else {
    const reads = table(file('reads'), 'case model reader observer t16_plain')
    sameSet(reads.map(r => r.model), paths, trial)
    requireFact(reads.every(r => r.case === trial && uint(r.reader, r.at, 1) &&
      r.reader === r.observer && r.reader === r.t16_plain), `${trial} inconsistent model reads`)
  }
  return playback[0]
}

function replacementReads(table, file, trial, paths, sourceFor) {
  const reads = table(file('reads'), 'role model source reads')
  const grouped = Map.groupBy(reads, r => r.model)
  sameSet([...grouped.keys()], paths, trial)
  for (const [model,group] of grouped) {
    sameSet(group.map(r => r.role), new Set(['original','overlay','observer','plain']), trial)
    requireFact(group.every(r => r.source === (r.role === 'original' ? 'sim-11' : sourceFor(model)) &&
      uint(r.reads, r.at, 1) && r.reads === group[0].reads), `${trial} inconsistent model reads`)
  }
}

function followupReads(table, file, trial, requests, original) {
  const [input] = table(file('inputs'), 'case recording_sha256 base_sha256 donor_sha256 overlay_files', 1)
  requireFact(input.case === trial && input.base_sha256 === original.manifest_sha256 &&
    input.recording_sha256 === original.recording_sha256 && input.overlay_files === '5' &&
    input.donor_sha256 === '1538fddb33f6c4ca05b07d7d9f793093399503b9587f4e1372c76917d0dc6701', `${trial} wrong replacement set`)
  const paths = new Set(requests.map(r => r.model))
  const transferred = ['/units/uel0205/','/units/xaa0202/','/units/ueb2304/','/units/xsb2104/']
  replacementReads(table,file,trial,paths,model=>transferred.some(prefix=>model.startsWith(prefix)) ? 'sim-16' : 'sim-11')
}

function continuationReads(table,file,trial,requests,originals,targets) {
  const errors = checkObserved(table,file,trial,requests)
  const shoals = '7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f'
  if (trial === 'B11') {
    const [input] = table(file('inputs'), 'case recording_sha256 base_sha256 donor_sha256 overlay_files', 1)
    const original = originals.get('A11')
    requireFact(input.case === trial && input.base_sha256 === original.manifest_sha256 &&
      input.recording_sha256 === original.recording_sha256 && input.overlay_files === '10' &&
      input.donor_sha256 === shoals, `${trial} wrong replacement set`)
    const paths = new Set(targets.map(t=>t.model))
    requireFact(requests.every(r=>paths.has(r.model)), `${trial} missing replacement`)
    return replacementReads(table,file,trial,paths,()=>'sim-18')
  }
  const prior = trial === 'A11'
  const provider = prior ? 'sim-15' : 'sim-18'
  const manifest = prior ? '99b1bbd5669a816656a46dd1ba9feb692f97ff1aa1f23651f4f8097a64ed7bfa' : shoals
  const recording = prior ? 'cf9fa21d7380590a5636e7970983d2608dda862ef6f56fc184b4c50f6eb487ce'
    : 'a0f7990bc621d0f2fd34893e2871be78e5b30beb3216b8eb1705460cede6b09a'
  const playback = table(file('playback'),
    'case role recording_sha256 manifest_sha256 registry states checks game_end mismatches selector_errors warnings', 3)
  const roles = new Set(['reader','observer','t16-plain'])
  sameSet(playback.map(r=>r.role),roles,trial)
  requireFact(playback.every(r=>r.case === trial && r.recording_sha256 === recording &&
    r.manifest_sha256 === manifest && r.registry === '5334' && r.mismatches === '0' &&
    r.game_end === (prior ? '17643' : '17783') && uint(r.states,r.at) === +r.game_end + 3 &&
    uint(r.checks,r.at) === Math.ceil(r.states/50) && uint(r.selector_errors,r.at) === errors),
    `${trial} inconsistent playback`)
  const reads = table(file('reads'), 'role model source reads')
  const groups = Map.groupBy(reads,r=>r.model)
  sameSet([...groups.keys()],new Set(requests.map(r=>r.model)),trial)
  for (const group of groups.values()) {
    sameSet(group.map(r=>r.role),roles,trial)
    requireFact(group.every(r=>r.source === provider && uint(r.reads,r.at,1) && r.reads === group[0].reads),
      `${trial} inconsistent model reads`)
  }
}

const attachmentTrials = {
  T50: { source: 'T45', tag: 'sim-22', profile: '54eba79992ff2c24c7d9d3848e3f2b25cbd39738d5f501386bbd22d0dc46da20',
    warnings: '83', outside: '0', first: '-', last: '-' },
  T56: { source: 'T53', tag: 'sim-27', profile: '28ade323beb38810c5e2203e4632405ff852a078232bf88cd1cb3370c22b28f8',
    warnings: '89', outside: '0', first: '-', last: '-' },
  T53: { source: 'T50', tag: 'sim-25', profile: '345dd6cd4af4c2fdd9dec0afdd91bca0690dd1e304885e533ba4231c68bce98d',
    warnings: '76', outside: '4', first: '13350', last: '13500' },
}

function sleevePlayback(table,file,series,trial,requests,originals) {
  const attachment=attachmentTrials[series]
  const source='fixtures/'+(attachment?.source??'T41')+'/matches/'
  const builds=table(source+'builds.tsv','type tag manifest_sha256',3)
  const version=builds.find(b=>b.type==='replacement')
  const original=originals.get('A09')
  const errors=checkObserved(table,file,trial,requests)
  if (trial==='A09') {
    const fresh=table('fixtures/T41/matches/fresh.tsv',
      'case field seats order match_sha256 replay_sha256 verdict winner built last advances live_states live_checks tail_states tail_checks first_state first_check changed_states changed_checks reports covered missing extra duplicate outOfOrder different wrongSource badTiming')
      .find(r=>r.case===trial)
    const stream=table(file('playback'),
      'case role recording_sha256 manifest_sha256 registry states checks game_end mismatches model_reads slider_errors warnings',3)
    sameSet(stream.map(r=>r.role),new Set(['reader','observer','t16-plain']),trial)
    requireFact(fresh?.verdict==='pass' && requests.length===1 && stream.every(r=>
      r.case===trial && r.recording_sha256===fresh.replay_sha256 && r.manifest_sha256===version.manifest_sha256 &&
      r.registry==='5334' && r.mismatches==='0' && r.game_end===fresh.last && r.model_reads==='1' &&
      uint(r.slider_errors,r.at)===errors && +r.states===Number(fresh.live_states)+Number(fresh.tail_states) &&
      +r.checks===Number(fresh.live_checks)+Number(fresh.tail_checks)), `${trial} inconsistent playback`)
    return
  }

  const [input]=table(file('inputs'),'case recording_sha256 base_sha256 donor_sha256 '+
    (attachment?'profile_sha256 ':'')+'overlay_files',1)
  const overlay=table(source+'history.tsv',
    'case scope recording_sha256 status mismatches old_end end registry states checks').find(r=>r.case==='A09' && r.scope==='overlay')
  requireFact(input.case===trial && input.recording_sha256===original.recording_sha256 &&
    input.base_sha256===original.manifest_sha256 && input.donor_sha256===version.manifest_sha256 &&
    input.overlay_files==='6' && overlay?.recording_sha256===input.recording_sha256 &&
    (!attachment || input.profile_sha256===attachment.profile),
    `${trial} incompatible ${series} input`)
  const roles=new Set(['overlay','observer','plain'])
  const observed=attachment?'outside first_outside last_outside old_emitter_errors old_trail_errors emitter_errors':'selector_errors'
  const stream=table(file('playback'),'role registry states checks game_end ended exit crash reports mismatches first_mismatch '+observed+' warnings',4)
  if (attachment) {
    const mounts=table(file('mounts'),'model donor_sha256 overlay_reads observer_reads plain_reads',6)
    const old=table(source+'reads.tsv','case scope model operations').filter(r=>r.case==='A09'&&r.scope==='overlay')
    const expected=new Map(old.map(r=>[r.model,r.operations]))
    sameSet(mounts.map(r=>r.model),new Set(expected.keys()),trial)
    requireFact(version.tag===attachment.tag && mounts.every(r=>/^[0-9a-f]{64}$/.test(r.donor_sha256) &&
      r.overlay_reads===expected.get(r.model) && r.overlay_reads===r.observer_reads && r.overlay_reads===r.plain_reads),
      `${trial} inconsistent ${series} mounts`)
  }
  sameSet(stream.map(r=>r.role),new Set([...roles,'original']),trial)
  for(const r of stream) {
    const base=r.role==='original'
    const result=base ? original : overlay
    requireFact(r.registry==='5334' && r.crash==='False' && r.checks===result.checks &&
      r.states===result.states && r.game_end===(base ? result.game_end : result.end) &&
      r.mismatches===result.mismatches && (base || uint(attachment?r.emitter_errors:r.selector_errors,r.at)===errors) &&
      (!attachment || r.ended===(r.game_end==='-'?'False':'True') && r.exit===(base?'0':'1') && r.reports==='271' &&
        r.first_mismatch===(base?'-':'11550') && r.warnings===(base?'44':attachment.warnings) &&
        r.outside===(base?'0':attachment.outside) && r.first_outside===(base?'-':attachment.first) &&
        r.last_outside===(base?'-':attachment.last) && r.old_emitter_errors===(base?'1':'0') &&
        r.old_trail_errors===(base?'3':'0')),
      `${trial} inconsistent playback`)
  }
  const reads=table(file('reads'),'role model source reads')
  for(const req of requests) {
    const active=reads.filter(r=>r.model===req.model && roles.has(r.role))
    sameSet(active.map(r=>r.role),roles,trial)
    const expected=req.unit==='ueb2304' ? version.tag : 'sim-11'
    requireFact(active.every(r=>r.source===expected && uint(r.reads,r.at,1)===+active[0].reads),
      `${trial} inconsistent model reads`)
  }
}

function attribute(actors, trial, series, requests, targets, established) {
  const local = new Map()
  for (const target of targets) {
    const { unit, model, selector, test, index, prior, at } = target
    const matches = requests.filter(r => r.unit === unit && r.model === model && r.selector === selector && r.control === test)
    requireFact(matches.length && !matches.some(r => r.case !== trial) && prior === '-' && index !== '-',
      `${at} unsupported ${series} positive`)
    const key = [model, selector, test].join('/')
    unique(local, key, target, at)
    const previous = established.get(key)
    requireFact(!previous || previous.unit === unit && previous.index === index,
      `${at} contradictory ${series} positive`)
    established.set(key, target)
  }
  for (const row of requests) {
    const key = [row.model, row.selector, row.control].join('/')
    uint(row.calls, row.at, 1)
    requireFact(row.case === trial && actors.get(row.unit)?.model === row.model &&
      (row.reported === '-' || row.reported === row.unit) && row.kind === 'string' && row.status === 'error' &&
      /^\d$/.test(row.arg) && argumentSlots[row.rule]?.[row.api]?.includes(row.arg) &&
      established.get(key)?.unit === row.unit, `${row.at} unattributed ${series} failure`)
  }
}


function splitProps(table, catalog, props) {
  const groups = new Set()
  for (const row of table('fixtures/T08/children.tsv', 'model index spawned_blueprint')) {
    const { at, spawned_blueprint } = row
    const model = catalog.get(row.model)
    requireFact(model?.bone_count && row.model.endsWith('_lod0.scm') &&
      props.has(row.model.replace(/_lod0\.scm$/, '_prop.bp')) && props.has(spawned_blueprint) &&
      spawned_blueprint.endsWith('_prop.bp'), `${at} unregistered prop`)
    const index = uint(row.index, at, 1, model.bone_count - 1)
    const label = spawned_blueprint.split('/').at(-1).slice(0, -'_prop.bp'.length) + '_' + index
    requireFact(!model.children.some(c => c.index === index) && !model.bindings.has(label) && !model.slots.has(index),
      `${at} prop label conflict`)
    model.children.push({ index, spawned_blueprint, label })
    groups.add(model)
  }
  for (const model of groups) {
    requireFact(model.children.length === model.bone_count - 1, `${model.vpath} incomplete child results`)
    model.children.sort(byIndex)
  }
}

export function selectors(table, { catalog, evidence, props }, edition) {
  const actors = new Map()
  for (const actor of table('fixtures/T06/actors.tsv', 'test seq predecessor depth unit x z layer_5 hp_5 rate_5 choices_5 layer_9 hp_9 rate_9 choices_9 order_9 displaced_53 model_evidence model', 429)) {
    unique(actors, actor.unit, actor, actor.at)
  }
  for (const model of catalog.values()) {
    if (model.family === 'scm') Object.assign(model, {
      bindings: new Map(), slots: new Map(), indices: new Set(), queries: [], children: [],
    })
  }

  function observe(tag, prefix, count) {
    const source = `fixtures/${prefix}model-queries.tsv`
    const plain = ['T01', 'T02', 'T03', 'T04', 'T07'].includes(tag)
    const rows = table(source, columns + (plain ? '' : ' tests'), count)
    const seen = new Set()
    for (const row of rows) {
      const { at, model: path, api, arg, rule, kind, selector, index, status, tests } = row
      const model = catalog.get(path)
      requireFact(model?.family === 'scm' && (model.role === 'load' ||
        (tag === 'T16' && model.provider.endsWith('.nx2'))), `${at} no model read`)
      const events = evidence.get(path).events
      if (plain) requireFact(events.get(tag)?.data, `${at} missing trial read`)
      if (tests !== undefined) {
        const cases = tests.split(',')
        requireFact(cases.every(t => /^[a-z0-9]+$/.test(t)) && new Set(cases).size === cases.length, `${at} tests`)
        if (tag === 'T06') {
          const reads = [events.get('T06'), events.get('T06-actions')].filter(r => r?.data)
          requireFact(cases.every(t => reads.some(r => r.cases === '*' || r.cases.split(',').includes(t))),
            `${at} no matching case read`)
        }
      }
      if (tag === 'T63' || tag === 'T59' || tag === 'T79' || tag === 'T104') {
        requireFact(api === 'cfunc_EntityIsValidBoneL' && status === 'hit' &&
          !model.bindings.has(selector) && !model.slots.has(+index), `${at} expected new positive slot`)
      }
      checkQuery(row, model, tag === 'T07')
      const key = [path, api, arg, rule, kind, selector, index, status].join('|')
      requireFact(!seen.has(key), `${at} duplicate query group`)
      seen.add(key)
      model.queries.push({ source, api, arg: +arg, rule, kind, selector, index, status,
        tests: tests?.split(',').sort() ?? [] })
    }
    return rows
  }

  const targets = new Map()
  for (const [tag, count] of Object.entries(trials)) {
    const rows = observe(tag, tag + '/', count)
    if (['T14', 'T15', 'T16', 'T23', 'T26', 'T32'].includes(tag)) {
      const controls = tag === 'T16' ? rows.filter(r => r.tests.includes('final')) : rows
      if (tag === 'T16') {
        const copy = table('fixtures/T16/control-queries.tsv', columns + ' tests', 6)
        const key = ({ at, ...row }) => JSON.stringify(row)
        sameSet(controls.map(key), new Set(copy.map(key)), tag)
      }
      targets.set(tag, crossCheckTargets(table, actors, tag + '/', controls))
    }
  }
  const orders = rows => rows.filter(r => !r.role || r.role === 'target')
    .map(r => [r.unit, r.order, r.selector, r.index].join('/'))
  const survey = new Set(orders(targets.get('T15')))
  requireFact(orders(targets.get('T14')).every(key => survey.has(key)), 'T14 and T15 target order mismatch')
  for (const actor of actors.values()) {
    const model = catalog.get(actor.model)
    requireFact(model?.family === 'scm', `${actor.at} unknown actor model`)
    const selectors = targets.get('T15').filter(r => r.unit === actor.unit).map(r => r.selector)
    model.targets ??= []
    model.targets.push({ unit: actor.unit, selectors })
  }
  const established = new Map(targets.get('T32').map(r=>[[r.model,r.selector,r.test].join('/'),r]))
  const originals = new Map()
  const shoals = []
  for (const [series, cases] of [['T35',atlas],['T41',followups],['T42',continuation],['T45',sleeves],
    ['T46',[['A30','a30-',14],['A29','a29-',26]]],['T48',[['A11','a11-',2]]],
    ['T50',[['C09','c09-',1]]],['T53',[['D09','d09-',1]]],['T56',[['E09','e09-',1]]]]) {
    for (const [trial, name, count] of cases) {
      const prefix = series + '/' + name
      const file = suffix => 'fixtures/' + prefix + suffix + '.tsv'
      const rows = observe(series, prefix, count)
      const targets = crossCheckTargets(table, actors, prefix, rows)
      const requests = table(file('requests'), 'case unit reported model api arg rule kind selector status calls control' +
        (series==='T46' ? ' log_actor log_api' : ''))
      checkAtlasProbes(table, file, trial, targets, series)
      if (series === 'T35') {
        originals.set(trial, firstPlayback(table, file, trial, requests))
        if (trial === 'A11') shoals.push(...targets)
      } else if (series === 'T41') followupReads(table, file, trial, requests, originals.get(trial))
      else if (series === 'T45' || attachmentTrials[series]) sleevePlayback(table,file,series,trial,requests,originals)
      else if (series==='T46' || series==='T48') fieldReads(table,file,series,trial,requests,targets,established)
      else continuationReads(table,file,trial,requests,originals,shoals)
      attribute(actors, trial, series, requests, targets, established)
    }
  }
  for (const [trial, requests, added] of [['A30', 10, 9], ['A14', 2, 0]]) {
    const prefix = 'T57/' + trial.toLowerCase() + '-'
    const queries = observe('T57', prefix, added)
    const targets = crossCheckTargets(table, actors, prefix, queries)
    const failed = table('fixtures/' + prefix + 'requests.tsv',
      'case unit reported model api arg rule kind selector status calls control log_actor log_api', requests)
    attribute(actors, trial, 'T57', failed, targets, established)
  }
  for (const field of fields) {
    const { series, trial, added } = field
    const prefix = series + '/' + trial.toLowerCase() + '-'
    const queries = observe(series, prefix, added)
    const targets = crossCheckTargets(table, actors, prefix, queries)
    const failed = qualify(table, prefix, field, catalog, actors, established, targets)
    attribute(actors, trial, series, failed, targets, established)
  }
  qualifyT79(table, actors, catalog, evidence, observe('T79', 'T79/a29-', 5))
  if (hasCreationBindings(edition)) qualifyT104(table, actors, catalog, evidence, observe('T104', 'T104/a29-', 7))
  observe('T07', 'T07/', 351)
  splitProps(table, catalog, props)
  for (const model of catalog.values()) {
    if (model.family !== 'scm') continue
    if (model.targets) model.targets.sort((a, b) => a.unit < b.unit ? -1 : Number(a.unit > b.unit))
    const groups = Map.groupBy(model.queries, q => q.source)
    model.queries = [...groups.values()].flatMap(rows => rows.sort((a, b) =>
      JSON.stringify(a) < JSON.stringify(b) ? -1 : 1))
    model.names = [...model.slots].map(([index, name]) => ({ name, index })).sort(byIndex)
    model.misses = [...model.bindings].filter(([, index]) => index === null).map(([name]) => name).sort()
    model.numeric = [...model.indices].sort((a, b) => a - b)
    delete model.bindings
    delete model.slots
    delete model.indices
  }
}
