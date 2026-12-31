import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import duel from '../spec/reference/scenario-duel.json' with { type:'json' }
import { table } from '../tools/differential/tables.mjs'
import { diagnosePlayback } from '../tools/evidence.mjs'
import { sha256 } from '../tools/files.mjs'
import { sevenFields, syrtis118Pins } from '../tools/neroxis-field.mjs'
import { rosterPlan } from '../tools/neroxis-rosters.mjs'
import { checkCommands, checkRoster } from './helpers/neroxis-commands.mjs'

const fixture = name => new URL('../spec/reference/fixtures/'+name,import.meta.url)
const rows = name => table(fixture(name+'.tsv'))
const registry = sha256(rows('T02/registry').map(r => r.ordinal+' '+r.identifier+'\r\n').join(''))
const providers = rows('T289/providers')
const fields = rows('T599/fields')
const archive = role => providers.filter(r => r.role===role).map(r => [r.input,'/',r.sha256])
const manifest = { scenarios:[
  { id:duel.id, title:duel.title, slots:duel.starts.length, scenarioFile:duel.expected.scenarioFile },
  ...sevenFields
] }
const writers = ['reference','player']
const readers = ['refSelf','refOnPlayer','playerOnRef','playerSelf']
const runs = ['refWriter','playerWriter',...readers]
const projections = {
  // States, checks, displaced reports, first such beat, byte offset, faults, built.
  nine:     [17704,355,159,100,6506, 37, 5880],
  ten:      [18188,364,243,200,7415, 55, 7181],
  eleven:   [14740,295,157, 50,6791, 22, 5093],
  twelve:   [17932,359,152, 50,7047, 60, 7163],
  thirteen: [16180,324,151,200,8523, 28, 6970],
  fourteen: [17544,351,185, 50,7688, 16, 8766],
  fifteen:  [16444,329,138, 50,8103, 57, 8694],
  sixteen:  [17720,355,175, 50,8329,156,10097]
}

function expand(blocks, n, header) {
  const reports = []
  let states = '', digests = ''
  assert.equal(blocks.length,Math.ceil(n/50))
  for (const [i,r] of blocks.entries()) {
    const beat = 50*i
    assert.equal(r.beat,String(beat))
    assert.match(r.states,/^[a-f0-9]+$/)
    assert.equal(r.states.length,16*Math.min(50,n-beat))
    assert.match(r.check,/^[a-f0-9]{32}$/)
    const entry = { beat }
    for (const side of writers) {
      assert.match(r[side],/^(0|[1-9]\d*)$/)
      entry[side] = r.check
      entry[side+'_prior_advances'] = +r[side]
      entry[side+'_offset'] = header + 4 + 7*r[side] + 23*i
    }
    reports.push(entry)
    for (let j=0; j<r.states.length; j+=16)
      states += (beat+j/16)+' '+r.states.slice(j,j+16)+'\r\n'
    digests += beat+' '+r.check+'\r\n'
  }
  return { reports, states, digests }
}

function checkOrigins(game, field, each, plan) {
  const info = each('identities')
  assert.deepEqual(info.map(r=>r.run),runs)
  const runtime = ['runtime','/scfa/','5995767eb26f091264e6eb353a5e9cea90ea0042f0d010bcd0a884d0039a3c54']
  const inputs = [
    [...archive('faf'),...archive('reference'),['generated','/maps/'+game.field+'/',field.fieldLedgerSHA256],runtime],
    [...archive('faf'),['content','/',game.profile],runtime]
  ]
  const mounts = each('mounts')
  for (const [i,list] of inputs.entries()) {
    assert.deepEqual(mounts.filter(m=>m.run===runs[i]).map(m=>[+m.order,m.provider,m.virtual,m.identity]),
      list.map((entry,j)=>[j+1,...entry]))
  }
  for (const [i,r] of info.entries()) {
    const run = i<2 ? game[writers[i]] : game.readers[r.run]
    const played = i<2 ? sha256(plan.match) : game[writers[i<4 ? 0:1]].replay.sha256
    assert.equal(i<2 ? run.matchSHA256 : run.recording,played)
    assert.equal(r.input_sha256,played)
    assert.deepEqual([+r.status,run.status,+r.budget_s],[0,0,3600])
    const old = i===0 || i===2
    const source = old && game.case==='ten' ? 'retrospective' :
      old && game.case==='sixteen' ? 'supplemental' : 'launch'
    assert.deepEqual([r.source,r.launch_s],[source,source==='launch'?'3600':'-'])
    assert.equal(run.elapsedMs,source==='launch'?+r.elapsed_ms:null)
    assert(+r.elapsed_ms>0 && +r.elapsed_ms<=3600000)
    assert.equal(+r.mounts,inputs[i%2].length)
    assert.equal(run.initSHA256,game[writers[i%2]].initSHA256)
    assert.equal(run.exeSHA256,providers.find(p=>p.input===(i<2?'server':'headless')+'_x64.exe').sha256)
    assert.deepEqual([r.exe_sha256,r.init_sha256,r.launch_sha256,r.files_sha256],
      [run.exeSHA256,run.initSHA256,run.launchSHA256,run.filesSHA256])
  }
  assert.deepEqual(each('access').map(r=>[r.run,r.terrain_sha256]),readers.map(k=>[k,field.scmapSHA256]))
  const root = '/maps/'+game.field+'/'+game.field
  assert.deepEqual(each('field-operations').map(r=>[r.run,r.op,r.provider,r.vpath]),readers.flatMap((k,i)=>
    ['.scmap','_save.lua','_script.lua'].map((ext,j)=>[k,j?'map':'open',i%2?'content':'generated',root+ext])))
}

for (const t of rows('T599/setups')) {
  const id = t.case
  const [n,checks,moved,first,offset,faults,built] = projections[id]
  const count = +t.occupied
  const plan = rosterPlan(manifest,id)
  const each = name => rows('T602/'+name).filter(r=>r.case===id)
  const game = JSON.parse(readFileSync(fixture('T602/'+id+'.json')))
  const { reference,player,comparison:c } = game
  const base = game.readers.refSelf
  const label = 'T602 '+id

  test(label+' uses the same field, simulation options and participants in both installations',()=>{
    const field = fields.find(r=>r.starts===t.starts)
    assert.deepEqual([game.case,game.field,game.profile],[id,field.mapName,syrtis118Pins.player])
    assert.equal(sha256(plan.match),t.matchSHA256)
    assert.equal(Object.keys(plan.request.options).length,33)
    checkOrigins(game,field,each,plan)
    const wins = plan.request.players.filter(p=>p.army%2).map(p=>p.army)
    assert.equal(reference.players.reduce((a,p)=>a+p.built,0),built)
    assert.deepEqual(player.players,reference.players)
    for (const [i,w] of [reference,player].entries()) {
      checkRoster(w,plan.request,reference.players.map(p=>p.built),wins)
      assert(w.ended && !w.stoppedBy)
      assert.deepEqual([w.end,w.serverStates,w.serverChecks,w.stored,w.scriptFaults],[n-1,n,checks,checks,faults])
      const extra = id==='thirteen' && i===0 ? 9:0
      assert.deepEqual([w.advances,w.advancesBeyondEnd],[n+extra,extra+1])
      assert.deepEqual(w.issues,{missing:[],extra:[],wrong:[],sourceOrLag:[]})
    }
    assert.equal(reference.rawHeaderSHA256,player.rawHeaderSHA256)
    assert.equal(reference.throughEndCommandSHA256,player.throughEndCommandSHA256)
    assert.equal(reference.commandSHA256===player.commandSHA256,id!=='thirteen')
    assert.notEqual(reference.replay.sha256,player.replay.sha256)
    assert.deepEqual(each('controls').map(r=>[r.mutation,r.result]),
      ['wrong-map','invalid-last-slot','missing-army','changed-report'].map(m=>[m,'rejected']))
  })

  test(label+' reproduces each recording and the four ordered reads through end and shutdown',()=>{
    const { reports,states,digests } = expand(rows('T602/'+id),n,reference.rawHeaderBytes)
    const different = reports.filter(r=>r.reference_offset!==r.player_offset)
    assert.deepEqual([different.length,different[0].beat],[moved,first])
    assert.equal(Math.min(different[0].reference_offset,different[0].player_offset),offset)
    assert.deepEqual([c.offset.different,c.offset.first,c.firstByte],[moved,first,offset])
    const output = states + base.shutdown.map(r=>r.beat+' '+r.state+'\r\n').join('')
    const computed = digests + base.shutdown.filter(r=>r.check).map(r=>r.beat+' '+r.check+'\r\n').join('')
    assert.deepEqual(base.shutdown.map(r=>r.beat),[n,n+1])
    for (const [i,side] of writers.entries()) {
      const w = game[side]
      assert.deepEqual([w.stateSHA256,w.checkSHA256],[sha256(states),sha256(digests)])
      const delivered = checkCommands(side,w,reports)
      const expected = diagnosePlayback({states,digests,result:{beats:n,ended:true}},
        {states:output,digests:computed},{reports:delivered})
      assert.equal(expected.reports.covered,checks)
      for (const k of readers.slice(2*i,2*i+2)) {
        const r = game.readers[k]
        assert.deepEqual(r.verification,expected)
        assert.deepEqual(r.shutdown,base.shutdown)
        assert.deepEqual([r.registrations,r.registrySHA256,r.scriptFaults],[5334,registry,faults])
        assert.deepEqual([r.stateSHA256,r.checkSHA256],[sha256(output),sha256(computed)])
        assert.deepEqual([r.syncSHA256,r.sync],[base.syncSHA256,base.sync])
        const decal = id==='fourteen' && (k==='refOnPlayer'||k==='playerSelf')
        const index = readers.indexOf(k)
        assert.equal(r.lanesSHA256===base.lanesSHA256,!decal)
        assert.equal(game.comparisons[index].firstLaneDifference,decal?1028583:null)
        assert.deepEqual([r.sync.lastBeat,r.sync.frames,r.sync.totalDesyncs,r.sync.missing],[n-1,n+2,0,[]])
      }
    }
    const events = each('events')
    assert.deepEqual([events.at(-1).event,+events.at(-1).beat],['end',n-1])
    assert.deepEqual(events.filter(r=>/^(defeat|victory) /.test(r.event))
      .map(r=>({army:+r.army,result:r.event,beat:+r.beat})),base.sync.events)
    assert.deepEqual(base.sync.events.toSorted((a,b)=>a.army-b.army),base.sync.players)
    assert.deepEqual(base.sync.players.map(p=>[p.army,p.result]),reference.players.map(p=>[p.army,p.result]))
    assert.equal(base.sync.events.length,count)
    assert.equal(base.sync.events.at(-1).beat,n-31)
  })

  test(label+' preserves order, blocker transforms and limits of path and fault observations',()=>{
    const initial = each('initial')[0]
    assert.deepEqual([+initial.beat,+initial.new_units,+initial.new_grids,+initial.army_updates],[0,count,count+2,count+2])
    const points = each('blocker-identities')
    const solid = points.filter(p=>p.blocking==='true')
    const active = each('blocker-mass-history')
    assert.equal(solid.length,t.starts==='10'?10:6)
    assert.equal(new Set(points.map(p=>p.entity)).size,points.length)
    const low = points.filter(p=>p.blocking==='false')
    assert.deepEqual(low.map(p=>[+p.at_ordinal,+p.matched_ordinal,+p.mass]).sort(),
      t.starts==='10' ? [[1869,1503,10],[1870,1504,10]]:[])
    for (const p of points) {
      assert.equal(+p.entity - +p.matched_ordinal,804257791)
      const target = solid.find(v=>v.at_ordinal===p.at_ordinal)
      assert.deepEqual([p.x,p.z],[target.x,target.z])
      assert(Number.isFinite(+p.reclaim_y))
      for (const axis of ['xx','xy','xz','yx','yy','yz','zx','zy','zz','saved_y']) {
        if (p.blocking==='true') assert(Number.isFinite(+p[axis]))
        else assert.equal(p[axis],'-')
      }
    }
    for (const p of solid) {
      const observations = active.filter(r=>r.entity===p.entity)
      const first = observations[0]
      assert.deepEqual([first.ordinal,first.prop,first.mass,first.sequence,first.x,first.y,first.z],
        [p.matched_ordinal,p.matched_prop,p.mass,p.sequence,p.x,p.reclaim_y,p.z])
      assert.equal(first.beat,'0')
      assert(observations.slice(1).every(r=>+r.beat>0))
    }
    const [economy] = each('resource-checks')
    assert.equal(+economy.resource_rows,+economy.score_publications*count)
    assert(+economy.initial_records>0 && +economy.reclaim_records>+economy.initial_records)
    const phase = each('path-phases')
    assert(phase.every(r=>r.checked==='0'&&r.mismatches==='0'))
    const a = phase.filter(r=>r.run==='refWriter'), b = phase.filter(r=>r.run==='playerWriter')
    assert.equal(a.length+b.length,phase.length)
    assert.deepEqual(a.map(r=>r.phase),b.map(r=>r.phase))
    const missed = a.filter((r,i)=>r.searches_ahead!==b[i].searches_ahead)
    assert.equal(missed.length,game.paths.runsAheadUnequal)
    const first = missed[0]
    assert.deepEqual([first.phase,first.searches_ahead,b[a.indexOf(first)].searches_ahead],game.paths.firstPhaseRefPlayer)
    const order = each('warning-order')
    assert.deepEqual(order.map(r=>r.run),runs)
    for (const [i,row] of order.entries()) {
      const w = each('warnings').filter(r=>r.run===row.run)
      assert.equal(row.sequenceSHA256,order[i<2?0:2].sequenceSHA256)
      assert.equal(w.reduce((s,r)=>s+ +r.count,0),+row.rows)
      assert.equal(w.reduce((s,r)=>s+r.script_fault*r.count,0),faults)
    }
  })
}

test('T602 both fourteen-seat recordings show one extra decal on the Player side for forty beats',()=>{
  const differences = rows('T602/lane-differences')
  assert.deepEqual(differences.map(r=>[+r.beat,r.field,+r.refSelf,+r.refOnPlayer,+r.playerOnRef,+r.playerSelf]),[
    [12250,'decals_add',576,577,576,577],
    [12290,'decals_remove',561,562,561,562]
  ])
  const context = rows('T602/lane-context')
  const observed = []
  for (const [beat,group] of Map.groupBy(context,r=>+r.beat)) {
    const sides = readers.map(k=>group.find(r=>r.role===k))
    assert(sides.every(Boolean))
    for (const field of Object.keys(sides[0]).filter(k=>k!=='role')) {
      const [a,b,c,d] = sides.map(r=>r[field])
      assert.equal(a,c)
      assert.equal(b,d)
      if (a!==b) observed.push([beat,field,+b- +a])
    }
  }
  assert.deepEqual(observed,[[12250,'decals_add',1],[12290,'decals_remove',1]])
})

test('T602 rejects a missing tick or a shifted report with the same number of rows',()=>{
  const blocks = rows('T602/nine')
  const { reference:w } = JSON.parse(readFileSync(fixture('T602/nine.json')))
  const check = list => checkCommands('reference',w,expand(list,w.serverStates,w.rawHeaderBytes).reports)
  const changed = structuredClone(blocks)
  changed[3].states = changed[3].states.slice(16)
  assert.throws(()=>check(changed))
  const shifted = structuredClone(blocks)
  shifted[3].reference = String(+blocks[3].reference+1)
  assert.throws(()=>check(shifted))
})

test('T602 preserves the report totals, independent lane evidence and warning classifications',()=>{
  const all = kind => rows('T602/'+kind)
  const sum = (group,k) => group.reduce((n,r)=>n+ +r[k],0)
  const trials = all('trials')
  assert.deepEqual(trials.map(r=>r.case),Object.keys(projections))
  for (const t of trials) {
    const [states,checks,moved] = projections[t.case]
    assert.deepEqual([+t.end,+t.matching_states,+t.matching_checks,+t.stored_both],[states-1,states,checks,2*checks])
    assert.deepEqual([+t.matched_state_sync_result_reads,+t.results,+t.desyncs,+t.report_position_changes],
      [4,+t.occupied,0,moved])
  }
  assert.deepEqual(['matching_states','matching_checks','results','rejected_controls','run_ahead_count_changes']
    .map(k=>sum(trials,k)),[136452,2732,100,32,254])
  assert.deepEqual(['reclaim_records','score_publications','resource_rows']
    .map(k=>sum(all('resource-checks'),k)),[72445,9662,117061])
  const lanes = JSON.parse(readFileSync(fixture('T602/lane-observations.json')))
  const game = JSON.parse(readFileSync(fixture('T602/fourteen.json')))
  assert.equal(lanes.exactLiveStateCheckReportSyncRegistryAndOutcome,true)
  assert.equal(lanes.exactLaneCounts,false)
  assert.deepEqual(lanes.readers.map(r=>[r.reader,r.lanesSHA256]),readers.map(k=>[k,game.readers[k].lanesSHA256]))
  const late = all('tail-advances')
  assert.deepEqual(late.map(r=>[r.writer,+r.ending_advance,+r.record_offset]),[
    ...Array.from({length:10},(_,i)=>['reference',16180+i,127666+7*i]),
    ['player',16180,127666]
  ])
  const faults = all('warning-details')
  assert.equal(faults.length,24)
  assert.equal(sum(all('warning-order'),'faults'),2586)
  for (const {run,case:name} of all('warning-order')) {
    const count = sum(all('warnings').filter(r=>r.case===name&&r.run===run&&r.category==='unclassified'),'count')
    assert.equal(faults.filter(r=>r.case===name&&r.run===run).length,count)
  }
})
