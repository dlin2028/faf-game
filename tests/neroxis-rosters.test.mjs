import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import duel from '../spec/reference/scenario-duel.json' with { type: 'json' }
import { table } from '../tools/differential/tables.mjs'
import { diagnosePlayback } from '../tools/evidence.mjs'
import { sha256 } from '../tools/files.mjs'
import { eight, plateau, six, threeFields } from '../tools/neroxis-field.mjs'
import { eightPin, libraryPin } from '../tools/neroxis-library.mjs'
import { neroxis112 } from '../tools/neroxis-player.mjs'
import { rosterPlan } from '../tools/neroxis-rosters.mjs'
import { checkCommands } from './helpers/neroxis-commands.mjs'

const file = name => new URL('../spec/reference/fixtures/' + name,import.meta.url)
const json = name => JSON.parse(readFileSync(file(name + '.json')))
const tableOf = name => table(file(name + '.tsv'))
const manifest = { scenarios: [
  { id:duel.id, title:duel.title, slots:duel.starts.length, scenarioFile:duel.expected.scenarioFile },
  ...threeFields
] }
const registry = tableOf('T02/registry')
const registryHash = sha256(registry.map(r => r.ordinal + ' ' + r.identifier + '\r\n').join(''))
const providers = tableOf('T289/providers')
const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const writers = ['reference','player']
const paths = {
  refSelf:['reference','reference'], refOnPlayer:['reference','player'],
  playerOnRef:['player','reference'], playerSelf:['player','player']
}
const readers = Object.keys(paths)
const runs = ['refWriter','playerWriter',...readers]
const projected = {
  teams:   [537,8807,[522,116,508,205],[8808,8808],144,5148,1,[1,3],[8800]],
  rematch: [537,6999,[396,104,404,144],[7000,7000],107,5148,1,[1,3],[]],
  ffa:     [537,7679,[488,82,140],[7693,7692],129,4908,1,[1],[]],
  six:     [539,11255,[700,175,535,242,479,333],[11256,11256],186,5800,31,[1,3,5],[11250]],
  sixseed: [541,13339,[724,205,759,400,669,249],[13353,13340],213,5807,19,[1,3,5],[]],
  five:    [541,19891,[1604,843,779,645,998],[19892,19892],304,5525,75,[1,3,5],[]],
  open:    [541,18275,[1018,1066],[18289,18289],295,4800,3,[1],[]],
  seven:   [548,12583,[535,218,712,261,319,319,654],[12584,12584],192,6195,11,[1,3,5,7],[]],
  eight:   [548,16899,[1186,241,779,435,652,522,1216,411],[16900,16900],246,6426,16,[1,3,5,7],[]],
}

function checkSources(rows, field) {
  const archive = role => providers.filter(p => p.role === role).map(p => [p.input,'/',p.sha256])
  const map = field === plateau ? ['vault',sha256(readFileSync(file('T525/files.tsv')))]
    : ['generated',json(field === six ? 'T538/generation' : 'T547/generation').digest]
  const expected = []
  for (const role of ['server','reader']) for (const side of writers) {
    const data = side === 'reference'
      ? [...archive(side),[map[0],'/maps/' + field.id + '/',map[1]]]
      : [['content','/',field === plateau ? neroxis112 : field === six ? libraryPin : eightPin]]
    const runtime = ['runtime','/scfa/','5995767eb26f091264e6eb353a5e9cea90ea0042f0d010bcd0a884d0039a3c54']
    for (const [i,row] of [...archive('faf'),...data,runtime].entries())
      expected.push([side + '-' + role,i+1,...row])
  }
  assert.deepEqual(rows.map(m => [m.profile,+m.order,m.provider,m.virtual,m.identity]),expected)
}

function checkInputs(game, field, manifestRows, plan, rows) {
  const {match,request} = plan
  const receipts = rows('identities')
  assert.deepEqual(receipts.map(r => r.run),runs)
  for (const [i,r] of receipts.entries()) {
    const [source,side] = i < 2 ? [writers[i],writers[i]] : paths[r.run]
    const input = i < 2 ? { sha256:sha256(match),bytes:match.length } : game[source].replay
    const observed = i < 2 ? game[side] : game.readers[r.run]
    assert.equal(r.profile,side + (i < 2 ? '-server' : '-reader'))
    assert.equal(+r.mounts,manifestRows.filter(m => m.profile === r.profile).length)
    assert.deepEqual([r.input_sha256,+r.input_bytes],[input.sha256,input.bytes])
    assert.deepEqual([observed.status,observed.exeSHA256,observed.initSHA256,observed.filesSHA256],
      [0,r.exe_sha256,r.init_sha256,r.files_sha256])
    assert.equal(i < 2 ? observed.matchSHA256 : observed.recording,input.sha256)
    if (i >= 2) assert(Date.parse(receipts[writers.indexOf(source)].end_utc) <= Date.parse(r.start_utc))
  }
  const access = rows('access')
  assert.deepEqual(access.map(r => r.run),readers)
  const operations = []
  for (const row of access) {
    assert.deepEqual([+row.unexpected_sources,+row.missing_field_inputs],[0,0])
    assert(+row.meshes >= +row.unit_meshes && +row.unit_meshes > 0)
    const source = paths[row.run][1] === 'player' ? 'content' : field === plateau ? 'vault' : 'generated'
    for (const ext of ['.scmap','_save.lua','_script.lua'])
      operations.push([row.run,ext === '.scmap' ? 'open':'map',source,request.map.slice(0,-6)+ext])
  }
  assert.deepEqual(rows('field-operations').map(r => [r.run,r.operation,r.provider,r.vpath]),operations)
}

function checkRoster(w, request, built, winners) {
  const n = built.length
  assert.equal(w.seed,request.seed)
  assert.deepEqual(w.options,{ ...request.options,ScenarioFile:request.scenarioFile,ScfaSimFixes:fixes })
  assert.deepEqual([w.fixes,w.source,w.armies.length],[fixes,0,n+2])
  assert.equal(request.players.length,n)
  assert.deepEqual(w.armies.slice(0,n),request.players.map(({ army,name,faction,team,personality }) => ({
    id:army-1, ownerIDPresent:false, human:false, ready:true, armyColor:army, playerColor:army,
    name:'ARMY_' + army, player:name, team, faction, start:army, civilian:false, personality, sources:[]
  })))
  assert.deepEqual(w.armies.slice(n),['ARMY_17','NEUTRAL_CIVILIAN'].map((name,i) => ({
    id:n+i, ownerIDPresent:false, human:false, ready:false, armyColor:1, playerColor:1,
    name, player:'civilian', team:1, faction:5, start:1, civilian:true, personality:'', sources:[]
  })))
  assert.deepEqual(w.players,request.players.map(({ army,name,team },i) => ({
    name,army,team,human:false,built:built[i],result:winners.includes(army) ? 'victory 10':'defeat -10'
  })))
}

test('Neroxis rosters require a registered game and its full field descriptor', () => {
  assert.throws(() => rosterPlan(manifest,'constructor'),/Unknown Neroxis roster/)
  for (const [field,id] of [[six,'six'],[eight,'eight']]) {
    const other = manifest.scenarios.filter(s => s !== field)
    assert.throws(() => rosterPlan({ scenarios:other },id))
    assert.throws(() => rosterPlan({ scenarios:[...other,{ ...field,slots:4 }] },id))
  }
  assert.equal(rosterPlan(manifest,'norush').request.options.NoRushOption,'1')
  assert.equal(rosterPlan(manifest,'default').request.options.NoRushOption,'Off')
})

for (const [id,[tag,end,built,advances,moved,offset,faults,winners,missing]] of Object.entries(projected)) {
  const prefix = 'T' + tag + '/'
  const game = json(prefix + id)
  const { reference,player,comparison:c } = game
  const field = tag === 537 ? plateau : tag === 548 ? eight : six
  const rows = name => tableOf(prefix + name)
  const each = name => rows(name).filter(r => r.case === id)
  const reports = rows(id + '-reports')
  const live = rows(id + '-live')
  const checks = Math.floor(end/50)+1
  const count = checks - missing.length
  const label = 'T' + tag + ' ' + id

  test(label + ' binds all six processes to the expected providers, armies and results', () => {
    const plan = rosterPlan(manifest,id)
    const mounts = rows('mounts')
    assert.deepEqual([game.case,game.field,plan.request.scenarioFile],[id,field.id,field.scenarioFile])
    checkSources(mounts,field)
    checkInputs(game,field,mounts,plan,each)
    for (const [i,side] of writers.entries()) {
      const w = game[side]
      checkRoster(w,plan.request,built,winners)
      assert.deepEqual([w.end,w.serverStates,w.serverChecks,w.stored],[end,end+1,checks,count])
      assert.deepEqual([w.advances,w.advancesBeyondEnd,w.scriptFaults],[advances[i],advances[i]-end,faults])
      assert.deepEqual(w.issues,{ missing,extra:[],wrong:[],sourceOrLag:[] })
    }
    assert.equal(reference.rawHeaderSHA256,player.rawHeaderSHA256)
    assert.equal(reference.throughEndCommandSHA256,player.throughEndCommandSHA256)
    assert.notEqual(reference.replay.sha256,player.replay.sha256)
    assert.deepEqual([c.headerIdentical,c.outcomesAndBuildsEqual,c.liveCommandIdentical,c.fullCommandIdentical],
      [true,true,true,advances[0] === advances[1]])
  })

  test(label + ' independently reconciles live digests, report timing, replay bytes and ordered results', () => {
    assert.equal(live.length,end+1)
    assert.equal(reports.length,checks)
    for (const [i,row] of live.entries()) {
      assert.equal(row.beat,String(i))
      assert.match(row.reference_state,/^[a-f0-9]{16}$/)
      assert.equal(row.reference_state,row.player_state)
      assert.equal(row.reference_check,row.player_check)
      if (i%50) assert.equal(row.reference_check,'-')
      else {
        assert.match(row.reference_check,/^[a-f0-9]{32}$/)
        const report = reports[i/50]
        assert.equal(report.beat,row.beat)
        if (missing.includes(i)) assert(Object.entries(report).every(([k,v]) => k === 'beat' || v === '-'))
        else assert.deepEqual([report.reference,report.player],[row.reference_check,row.player_check])
      }
    }
    assert.deepEqual(c.missingBoth,missing)
    assert.equal(c.reportPayloadDifferences,0)
    const changed = reports.filter(r => r.reference_prior_advances !== r.player_prior_advances)
    const first = changed[0]
    assert.deepEqual([changed.length,+first.beat,Math.min(first.reference_offset,first.player_offset)],[moved,150,offset])
    assert.deepEqual([c.placementDifferences,c.firstReportPosition,c.firstRawByte],[moved,150,offset])

    const base = game.readers.refSelf
    const tail = base.shutdown
    assert.deepEqual(tail.map(r => r.beat),[end+1,end+2])
    const states = live.map(r => r.beat+' '+r.reference_state+'\r\n').join('')
    const digests = live.filter(r => r.reference_check !== '-').map(r => r.beat+' '+r.reference_check+'\r\n').join('')
    const output = states + tail.map(r => r.beat+' '+r.state+'\r\n').join('')
    const computed = digests + tail.filter(r => r.check).map(r => r.beat+' '+r.check+'\r\n').join('')
    assert.deepEqual(base.sync.players.map(({army,result}) => [army,result]),reference.players.map(p => [p.army,p.result]))
    assert.deepEqual(base.sync.events.slice().sort((a,b) => a.army-b.army),base.sync.players)
    assert(base.sync.events.every((r,i,t) => !i || r.beat >= t[i-1].beat))
    assert.equal(base.sync.events.at(-1).beat,end-30)
    for (const side of writers) {
      const w = game[side]
      assert.deepEqual([w.stateSHA256,w.checkSHA256],[sha256(states),sha256(digests)])
      const delivered = checkCommands(side,w,reports.filter(r => r[side] !== '-'))
      const observed = diagnosePlayback({ states,digests,result:{ beats:end+1,ended:true } },
        { states:output,digests:computed },{ reports:delivered })
      assert.deepEqual(observed.reports.missing,missing)
      assert.equal(observed.reports.covered,count)
      for (const run of readers.filter(n => paths[n][0] === side)) {
        const r = game.readers[run]
        assert.deepEqual(r.verification,observed)
        assert.deepEqual(r.shutdown,tail)
        assert.equal(r.scriptFaults,faults)
        assert.deepEqual([r.registrations,r.registrySHA256],[5334,registryHash])
        assert.deepEqual([r.stateSHA256,r.checkSHA256],[sha256(output),sha256(computed)])
        assert.deepEqual([r.syncSHA256,r.lanesSHA256,r.sync],[base.syncSHA256,base.lanesSHA256,base.sync])
        assert.deepEqual([r.sync.frames,r.sync.totalDesyncs,r.sync.missing],[end+3,0,[]])
      }
    }
    const samples = rows(id + '-samples')
    const seen = new Set()
    for (const [beat,group] of Map.groupBy(samples,r => +r.beat)) {
      const row = live[beat] || tail[beat-end-1]
      seen.add(beat)
      assert.deepEqual(group.map(r => r.run),beat <= end ? runs : readers)
      for (const r of group) assert.deepEqual([r.state,r.check],[row.reference_state ?? row.state,row.reference_check ?? row.check ?? '-'])
    }
    for (const b of [0,end,end+1,end+2,...base.sync.events.map(e => e.beat)]) assert(seen.has(b))
  })
}

test('T537 keeps the shared script fault separate from missing source reports', () => {
  const logs = tableOf('T537/log-order')
  for (const id of ['teams','rematch','ffa']) {
    const order = json('T537/'+id).readers.refSelf.sync.events
    const expected = ['AI-GetLocationCoords-unavailable']
    if (id === 'teams') expected.push('AI-MAIN-location')
    for (const run of runs) {
      const markers = logs.filter(r => r.case === id && r.run === run)
      assert.deepEqual(markers.filter(r => r.event.startsWith('AI-')).map(r => r.event),expected)
      if (run.endsWith('Writer')) assert.deepEqual(markers.filter(r => r.event.startsWith('Test')).map(r => r.event),
        order.map(e => 'Test'+e.army+'-'+e.result.split(' ')[0]))
    }
  }
})

function checkRocks(tag,id) {
  const field = tableOf(tag+'/placement')
  assert.deepEqual(field.map(r => [+r.placements,+r.exact_blockers,+r.prop_types,r.field_sha256]),
    Array(2).fill(tag === 'T548' ? [2850,16,12,json('T547/generation').digest]
      : [1920,6,11,json('T538/generation').digest]))
  assert.equal(field[0].prop_section_sha256,field[1].prop_section_sha256)
  assert.equal(field[0].save_sha256,field[1].save_sha256)
  const blockers = tableOf(tag+'/blockers')
  const operations = tableOf(tag+'/prop-operations')
  for (const run of readers) {
    const select = r => (r.case === undefined || r.case === id) && r.run === run
    const models = blockers.filter(select)
    assert.deepEqual(models.map(r => [r.prop,+r.placements,+r.definition_maps,+r.lod0_reads]),tag === 'T548' ? [
      ['/env/redrocks/props/rock03_prop.bp',8,2,1],
      ['/env/redrocks/props/searock02_prop.bp',6,2,1],
      ['/env/redrocks/props/boulder01_prop.bp',2,2,1]
    ] : [
      ['/env/redrocks/props/rock03_prop.bp',4,2,1],
      ['/env/redrocks/props/searock02_prop.bp',2,2,1]
    ])
    for (const r of models) {
      const side = paths[run][1] === 'player' ? 'library' : 'reference'
      const provider = tag === 'T548'
        ? tableOf('T547/blocker-roots').find(b => b.prop === r.prop && b.profile === side).source : 'env.nx2'
      const actual = operations.filter(select).filter(x => x.operation === 'read' &&
        x.provider === provider && x.vpath === r.prop.replace('_prop.bp','_lod0.scm'))
      assert.equal(actual.length,1)
    }
  }
}

function rows548(name,id,run) {
  return tableOf('T548/'+name).filter(row => row.case === id && row.run === run)
    .map(({run, ...row}) => row)
}

for (const [id,frames,records,posts,resources,keys,updates,warningCount] of [
  ['eight',6226,12269,845,6760,857,32,49],
  ['seven',2996,5587,699,4893,709,29,31],
]) {
  test('T548 '+id+' checks reclaim positions and resources in both playback directions', () => {
    checkRocks('T548',id)
    const [,,built] = projected[id]
    const inputs = tableOf('T547/blocking')
    const heights = tableOf('T548/blocker-heights')
    const select = key => rows548(key,id,'refSelf')
    assert.equal(inputs.length,16)
    assert.deepEqual(heights.map(r => [r.ordinal,r.x,r.saved_y,r.z]),inputs.map(r => [r.ordinal,r.x,r.y,r.z]))
    const timeline = select('blocker-reclaim')
    assert.equal(timeline.length,updates)
    const initial = timeline.filter(r => +r.beat === 0)
    assert.equal(new Set(initial.map(r => r.entity)).size,16)
    for (const p of inputs) {
      const h = heights.find(r => r.ordinal === p.ordinal)
      const history = timeline.filter(r => r.ordinal === p.ordinal)
      const first = history[0]
      assert.deepEqual([first.prop,+first.beat,first.x,first.y,first.z],
        [p.prop,0,p.x,h.reclaim_y_0,p.z])
      for (const r of history) {
        assert.equal(r.entity,first.entity)
        if (r.publication === 'absent') assert.deepEqual([r.mass,r.x,r.y,r.z],['-','-','-','-'])
        else {
          assert.equal(r.publication,'mass')
          assert(+r.mass > 0)
          assert.deepEqual([r.x,r.y,r.z],[first.x,first.y,first.z])
        }
      }
    }
    const [summary] = select('resource-checks')
    assert.deepEqual([+summary.reclaim_frames,+summary.reclaim_records,+summary.initial_records,
      +summary.score_publications,+summary.resource_rows,+summary.event_keys],
      [frames,records,1540,posts,resources,keys])
    assert.equal(resources,posts*built.length)
    for (const name of ['reclaim_sha256','economy_sha256','key_order_sha256']) {
      assert.match(summary[name],/^[a-f0-9]{64}$/)
    }
    for (const key of ['events','event-order','scores','blocker-reclaim','resources','resource-checks','ai','initial']) {
      const ref = select(key)
      assert(ref.length > 0)
      for (const run of readers.slice(1)) assert.deepEqual(rows548(key,id,run),ref,key+' '+run)
    }
    const events = select('events')
    assert.deepEqual(events.filter(r => /^(victory|defeat) /.test(r.event))
      .map(r => ({army:+r.army,beat:+r.beat,result:r.event})),json('T548/'+id).readers.refSelf.sync.events)
    assert.deepEqual(select('ai').map(r => [+r.army,+r.faction,+r.team,r.requested,r.creation_key]),
      rosterPlan(manifest,id).request.players.map(p => [p.army,p.faction,p.team,p.personality,p.personality]))
  })

  test('T548 '+id+' keeps the shared warnings in their measured phases', () => {
    const common = run => rows548('warnings',id,run).map(r => [r.kind,r.module,r.line,r.callback,r.unit,r.warning])
    const reference = common('refWriter')
    assert.equal(reference.length,warningCount)
    for (const run of runs) {
      assert.deepEqual(common(run),reference)
      const faults = rows548('faults',id,run)
      assert.equal(faults.length,projected[id][6])
      for (const f of faults) assert.equal(reference[+f.warning_ordinal-1][0],'script')
      assert.deepEqual(faults.map(r => r.category),rows548('faults',id,'refWriter').map(r => r.category))
    }
  })
}

test('T548 retains only a matching prefix for the interrupted reference playback', () => {
  const a = json('T548/eight-interruption')
  assert.equal(a.status,'interrupted')
  assert.equal(a.role,'refSelf')
  assert.deepEqual(a.source,json('T548/eight').reference.replay)
  assert.equal(a.inputSHA256AfterStop,a.source.sha256)
  assert.deepEqual([a.syncBytes,a.syncPrefixAgrees],[2449037,true])
  for (const [stream,count,end,partial] of [['states',5635,5634,20],['checks',108,5350,15]]) {
    const row = a[stream]
    assert.deepEqual([row.completeRows,row.lastCompleteBeat,row.partialBytes,row.firstUnequalRow,row.partialPrefixAgrees],
      [count,end,partial,null,true])
  }
})

test('T539 checks the six blocking placements and the late writer callbacks', () => {
  checkRocks('T539','six')
  const warnings = tableOf('T539/warnings')
  const categories = run => warnings.filter(r => r.run === run)
    .map(r => [r.kind,r.module,r.line,r.callback,r.unit,r.warning])
  const same = categories('refSelf')
  assert.equal(same.length,50)
  assert.equal(same.filter(row => row[0] === 'script').length,31)
  for (const run of runs) {
    assert.deepEqual(categories(run).slice(0,50),same)
    const later = warnings.filter(r => r.run === run && +r.ordinal > 50)
    const ids = run.endsWith('Writer') ? ['ueb0201','ueb0201','ueb1101','ueb1101'] : []
    assert.deepEqual(later.map(r => [r.unit,r.callback,r.last_writer_result]),
      ids.map(unit => [unit,'OnNotAdjacentTo','5-victory']))
  }
})

function select541(name,id,run) {
  return tableOf('T541/'+name).filter(r => r.case === id && r.run === run)
}

test('T541 preserves event order, reported AI choice and selected archetype across all four readers', () => {
  const deaths = {
    sixseed:[[9095,6,3],[10229,2,5],[13232,4,5]],
    five:[[15360,4,3],[19785,2,1]],
    open:[[18168,2,1]]
  }
  for (const [id,losses] of Object.entries(deaths)) {
    const game = json('T541/'+id)
    const { request } = rosterPlan(manifest,id)
    const withoutRun = rows => rows.map(({ run,...rest }) => rest)
    for (const run of readers) {
      for (const name of ['events','scores','initial','ai','transfers']) {
        assert.deepEqual(withoutRun(select541(name,id,run)),withoutRun(select541(name,id,'refSelf')))
      }
      const events = select541('events',id,run)
      assert(events.every((r,i) => +r.ordinal === i+1 && (!i || +r.beat >= +events[i-1].beat)))
      assert.deepEqual(events.filter(r => r.event === 'commander-lost').map(r => [+r.beat,+r.army,+r.instigator]),losses)
      assert.deepEqual(events.filter(r => /^(?:defeat|victory) /.test(r.event))
        .map(r => ({ army:+r.army,beat:+r.beat,result:r.event })),game.readers[run].sync.events)
      assert.deepEqual([events.at(-1).event,+events.at(-1).beat],['end',game.reference.end])
      const ai = select541('ai',id,run)
      assert.deepEqual(ai.map(r => [+r.army,+r.faction,+r.team,r.requested,r.creation_key,+r.process_module_reads]),
        request.players.map(p => [p.army,p.faction,p.team,p.personality,p.personality,1]))
      if (id === 'five') assert.deepEqual([ai[3].brain_family,ai[3].archetype],['adaptive','RushMainBalanced'])
      if (id === 'open') {
        assert.deepEqual([ai[0].brain_family,ai[0].archetype,ai[1].archetype],['adaptive','TurtleMain','TurtleMain'])
        const initial = select541('initial',id,run)[0]
        assert.deepEqual([+initial.beat,+initial.new_units,+initial.army_updates],[0,20,4])
        const first = select541('scores',id,run).filter(r => r.beat === '16')
        assert.deepEqual(first.map(r => [+r.army,+r.score_update_tick,+r.units,+r.cap,+r.commander_built,+r.structures_built]),
          [[1,11,10,250,1,9],[2,11,10,250,1,9]])
      }
    }
  }
})

test('T541 distinguishes commander loss, defeat, score updates and the FullShare transfer', () => {
  for (const run of readers) {
    const events = select541('events','five',run)
    assert.deepEqual(events.slice(0,3).map(r => [+r.beat,r.event,+r.army]),[
      [15360,'commander-lost',4],[15385,'defeat -10',4],[15488,'army-transfer',4]
    ])
    assert.deepEqual(select541('transfers','five',run).map(r => [+r.beat,r.reason,+r.from_army,+r.to_army]),
      [[15488,'FullShare',4,2]])
    const score = select541('scores','five',run)
    const at = (beat,army) => score.find(r => +r.beat === beat && +r.army === army)
    assert.deepEqual([at(15385,2).cap,at(15399,2).cap],['1000','2000'])
    assert.deepEqual([at(15483,4).units,at(15497,4).units,at(15497,2).units,at(15511,2).units],['107','0','158','265'])
  }
})

test('T541 checks each blocker and preserves the interrupted Five reader as a partial result', () => {
  for (const id of ['sixseed','five','open']) checkRocks('T541',id)
  const x = json('T541/five-interruption'), file = json('T541/five').player.replay
  assert.equal(x.status,'interrupted')
  assert.equal(x.gameEndedObserved,false)
  assert(x.freeBytes < 4 * 1024**3)
  assert.deepEqual(x.source,file)
  assert.equal(x.inputSHA256AfterStop,file.sha256)
  assert.deepEqual([x.syncBytes,x.syncPrefixAgrees],[4026814,true])
  for (const [stream,count,end,partial] of [['states',10277,10276,19],['checks',108,5350,15]]) {
    const r = x[stream]
    assert.deepEqual([r.completeRows,r.lastCompleteBeat,r.partialBytes,r.firstUnequalRow,r.partialPrefixAgrees],
      [count,end,partial,null,true])
  }
})

test('T541 preserves common script faults and the final writer-only adjacency warning', () => {
  for (const [id,count,faults] of [['sixseed',34,19],['five',106,75],['open',30,3]]) {
    const events = run => select541('warnings',id,run).map(r => [r.kind,r.module,r.line,r.callback,r.unit,r.warning])
    const common = events('refSelf')
    assert.equal(common.length,count)
    assert.equal(common.filter(row => row[0] === 'script').length,faults)
    for (const run of runs) {
      const actual = events(run)
      assert.deepEqual(actual.slice(0,count),common)
      const extra = id === 'five' && run.endsWith('Writer')
      assert.equal(actual.length,count+Number(extra))
      if (extra) assert.deepEqual(actual.at(-1).slice(3,5),['OnNotAdjacentTo','ueb1301'])
    }
  }
})
