import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { syrtis120Pins } from '../tools/neroxis-field.mjs'
import { table } from '../tools/differential/tables.mjs'

const file=p=>new URL('../spec/reference/fixtures/'+p,import.meta.url)
const json=p=>JSON.parse(readFileSync(file(p)))
const path=name=>'T615/fourteen/'+name
const records=name=>table(file(path(name+'.tsv')))
const data=name=>json(path(name+'.json'))
const digest=s=>createHash('sha256').update(s).digest('hex')

test('T615 reproduces both T533 native tapes on two separate installations',()=>{
  const peers=json('T615/peers.json')
  const previous=json('T603/playback.json')
  assert.deepEqual(peers.map(r=>r.tag),['host','guest'])
  for(const [i,run]of peers.entries()){
    const {receipt,readers,...current}=run
    const {receipt:old,readers:prior,...control}=previous[i]
    assert.deepEqual(current,control)
    assert.match(receipt,/^[a-f0-9]{64}$/)
    assert.notEqual(receipt,old)
    assert.deepEqual(readers.map(r=>r.manifest),[syrtis120Pins.player,syrtis120Pins.independent])
    assert.deepEqual(readers.map(r=>r.launcher),prior.map(r=>r.launcher))
    for(const r of readers)assert.deepEqual([r.build,r.registrations],['sim-120',5334])
    assert.deepEqual([run.states,run.checks,run.tail,run.results.lastBeat],[268,6,2,267])
    assert.deepEqual(run.results.events.map(e=>[e.beat,e.army]),[[185,1],[237,2]])
    assert.equal(run.results.totalDesyncs,0)
    assert.equal(run.reports.complete,true)
  }
  assert.notEqual(peers[0].recording.file.sha256,peers[1].recording.file.sha256)
  assert.deepEqual(peers[0].recording.commands,peers[1].recording.commands)
})

test('T615 verifies selected screened Fourteen records against the review seal',()=>{
  const seal=file(path('SHA256SUMS.tsv'))
  const text=f=>readFileSync(f,'utf8').replaceAll('\r\n','\n')
  assert.equal(digest(text(seal)),'85da037ca3cdb24b842170720ae2f3c118523e2cb984635c6fc30fd55464428e')
  const listed=table(seal)
  assert.equal(listed.length,25)
  for(const name of ['access.tsv','changed-paths.tsv','counters.tsv','digests.tsv','faults.tsv','identities.tsv',
    'ordered.tsv','path-phases.tsv','playerOnRef.json','playerSelf.json','refSelf.json','reports.tsv',
    'results.tsv','runtime.json','writers.json']){
    const body=text(file(path(name)))
    const row=listed.find(r=>r.file===name)
    assert.equal(Buffer.byteLength(body),Number(row.bytes),name)
    assert.equal(digest(body),row.sha256,name)
  }
})

test('T615 keeps the new Fourteen writer independent of report insertion timing',()=>{
  const original=json('T602/fourteen.json')
  const {reference,player,comparison}=data('writers')
  const runtime=data('runtime')
  assert.equal(runtime.kit,syrtis120Pins.player)
  assert.equal(runtime.writerLaunch,player.launchSHA256)
  assert.deepEqual(reference,original.reference)
  assert.equal(player.replay.sha256,'77c9faba55791b7c8e3b39c82848f6886909705854ce93304a2dd4705b9152a7')
  assert.notEqual(player.replay.sha256,original.player.replay.sha256)
  assert.notEqual(player.rawCommandRegionSHA256,reference.rawCommandRegionSHA256)
  assert.deepEqual([player.ended,player.end,player.advances,player.serverStates,player.stored],
    [true,17543,17544,17544,351])
  assert.equal(player.seed,4165)
  for(const key of ['matchSHA256','seed','source','rawHeaderSHA256','commandSHA256','throughEndCommandSHA256',
    'armies','players','options','stateSHA256','checkSHA256','end','serverStates','serverChecks','scriptFaults']){
    assert.deepEqual(player[key],reference[key],key)
  }
  assert.equal(comparison.sameReplay,false)
  assert.equal(comparison.states.matched,17544)
  assert.equal(comparison.checks.matched,351)
  const rows=records('reports')
  assert.equal(rows.length,351)
  for(const [i,r]of rows.entries()){
    assert.equal(+r.beat,i*50)
    for(const side of ['ref','player']){
      assert.equal(r[side+'_source'],'0')
      assert.equal(r[side+'_stored'],r.ref_computed)
      assert.equal(r[side+'_computed'],r.ref_computed)
      assert.equal(+r[side+'_prior']-Number(r.beat),+r[side+'_lag'])
    }
  }
  const delta=rows.filter(r=>r.ref_offset!==r.player_offset)
  assert.deepEqual([delta.length,delta[0].beat],[218,'50'])
  assert.equal(Math.max(...rows.map(r=>+r.ref_lag)),38)
  assert.equal(Math.max(...rows.map(r=>+r.player_lag)),18)
  const phases=records('path-phases')
  assert.equal(phases.length,70)
  assert.equal(phases.every(r=>r.mismatches==='0'),true)
})

test('T615 reproduces Fourteen through shutdown, including lane counters and shared faults',()=>{
  const baseline=json('T602/fourteen.json').readers.refSelf
  const {reference,player}=data('writers')
  for(const name of ['refSelf','playerSelf','playerOnRef']){
    const reader=data(name)
    assert.equal(reader.recording,(name==='refSelf'?reference:player).replay.sha256)
    for(const key of ['stateSHA256','checkSHA256','lanesSHA256','syncSHA256','registrySHA256','shutdown','sync'])
      assert.deepEqual(reader[key],baseline[key],name+' '+key)
    assert.deepEqual([reader.sync.totalDesyncs,reader.sync.readerBeats,reader.sync.players.length],[0,17546,14])
    assert.deepEqual(records('counters').filter(r=>r.run===name).map(r=>[+r.beat,r.field,+r.count]),
      [[12250,'decals_add',576],[12290,'decals_remove',561]])
    assert.equal(records('results').filter(r=>r.run===name).length,14)
  }
  const faults=records('faults')
  const sequence=name=>faults.filter(r=>r.run===name).map(r=>[r.category,r.unit])
  assert.equal(sequence('refSelf').length,16)
  for(const name of ['playerSelf','playerOnRef','refWriter','playerWriter'])
    assert.deepEqual(sequence(name),sequence('refSelf'))
})

test('T624 verifies both writers and both x64 lobby roles against the earlier four-way playbacks',()=>{
  const runs=json('T615/roles.json')
  const kit=table(file('T615/verification.tsv'))
  assert.deepEqual(kit.map(k=>[k.installation,+k.files,+k.bytes,+k.scenarios]),[
    ['T600-Player',6666,3558196723,68],['T615-Player',6666,3558484491,68],
    ['T615-Independent',6652,3558237151,68]
  ])
  assert.deepEqual(kit.slice(1).map(k=>k.manifestSHA256),[syrtis120Pins.player,syrtis120Pins.independent])
  assert.deepEqual(runs.map(r=>[r.trial,r.tag,r.side]),[
    ['m01','host','x64'],['m01','guest','32-bit'],['m02','host','32-bit'],['m02','guest','x64']
  ])
  for(const r of runs){
    const prefix='T530/'+r.trial
    const prior=json(prefix+'.json')
    const first=r.trial==='m01'
    const expected=prior.pairs.find(t=>t.role===r.tag)
    const {bytes,sha256,headerSha256}=expected.recorder
    assert.equal(expected.side,r.side)
    assert.deepEqual(r.recording.file,{bytes,sha256})
    assert.equal(r.recording.header.sha256,headerSha256)
    assert.equal(r.recording.commands.sha256,prior.commandsSha256)
    assert.equal(sha256,json(prefix+'-map.json').native[r.tag])
    assert.equal(sha256,json(prefix+'-desktop.json').recordings[r.tag])
    assert.deepEqual(r.order,prior.order)
    assert.deepEqual([r.order.source,r.order.priorAdvances],first?[0,113]:[1,112])
    assert.deepEqual([r.recording.version,r.recording.producer,r.recording.seed,r.recording.advances],
      [3840,'syrtis-peer',prior.seed,prior.advances])
    assert.equal(r.files.length,7)
    assert.deepEqual(r.files,json('T615/peers.json')[0].files)
    assert.deepEqual(r.readers.map(a=>a.manifest),kit.slice(1).map(a=>a.manifestSHA256))
    assert.ok(r.readers.every(a=>a.registrations===5334&&a.build==='sim-120'))
    const commands=table(file('T615/roles/commands.tsv')).filter(t=>t.trial===r.trial)
    const rows=commands.filter(t=>t.name==='VerifyChecksum').map(t=>{
      const source=+t.source,beat=+t.beat,priorAdvances=+t.priorAdvances
      const check=prior.reports.find(p=>p.beat===beat)
      assert.equal(check.positions[source],priorAdvances)
      assert.equal(check.digest,t.checksum)
      return {source,beat,priorAdvances,position:priorAdvances===beat?'same':'later',
        ordered:true,extra:false,digest:check.digest,computed:check.digest}
    })
    assert.equal(rows.map(t=>t.source).join(''),first?'010101010101':'011010010101')
    assert.equal(rows.length,12)
    assert.deepEqual(r.positions,rows.map(t=>[t.source,t.beat,t.priorAdvances]))
    assert.equal(r.reportRows,digest(JSON.stringify(rows)))
    assert.deepEqual([r.reports.covered,r.reports.complete,r.reports.failed],[12,true,false])
    assert.deepEqual([r.states,r.checks,r.tail,r.results.lastBeat,r.results.totalDesyncs],
      [prior.end+1,6,2,prior.end,0])
    for(const trace of prior.readers){
      assert.deepEqual(r.results.players,trace.outcomes.players)
      for(const [path,name]of [['state.txt','state.txt'],['checks.txt','ticks.txt'],['sync.bin','sync.bin'],
        ['lanes.csv','lanes.csv'],['blueprint.txt','registry.txt']])
        assert.equal(r.outputs[path].sha256,trace.hashes[name])
    }
  }
})

test('T624 keeps the two commander envelopes distinct from notices and from each writer header',()=>{
  const tapes=json('T615/roles.json')
  const trials=table(file('T615/roles/trials.tsv'))
  const controls=table(file('T615/roles/envelopes.tsv'))
  const commands=table(file('T615/roles/commands.tsv'))
  assert.equal(trials.length,2)
  for(const t of trials){
    const first=t.trial==='m01'
    const list=tapes.filter(r=>r.trial===t.trial)
    assert.equal(list.length,2)
    assert.notEqual(list[0].recording.header.sha256,list[1].recording.header.sha256)
    for(const {recording:r,tag,side,results,order} of list){
      assert.equal(t.x64===tag,side==='x64')
      assert.deepEqual([+t.firstOffset,+t.commandBytes,+t.records,+t.advance,t.commandsSHA256],
        [r.header.bytes,r.commands.bytes,r.records,r.advances,r.commands.sha256])
      assert.deepEqual([+t.seed,+t.readerEnd,+t.physicalEOF,+t.finalOffset+7],
        [r.seed,results.lastBeat,r.file.bytes,r.file.bytes])
      assert.deepEqual([+t.orderSource,+t.orderPrior],[order.source,order.priorAdvances])
    }
    const notes=controls.filter(r=>r.trial===t.trial)
    const actions=commands.filter(r=>r.trial===t.trial)
    assert.equal(notes.length,12)
    assert.equal(actions.length+ +t.select+ +t.advance,+t.records)
    const toggle=notes.filter(r=>r.callback==='ToggleSelfDestruct')
    assert.equal(toggle.length,1)
    const r=toggle[0]
    assert.equal(+r.offset,first?5086:5075)
    assert.deepEqual([r.firstKey,r.firstType,r.secondKey,r.secondType,r.secondValue],
      ['owner','f32le','noDelay','bool','false'])
    assert.deepEqual([+r.bytes,+r.source,+r.firstValue,+r.count,+r.soleEntity],
      [55,+t.orderSource,1+ +t.orderSource,1,1048576*Number(t.orderSource)])
    const actor=actions.find(a=>a.name==='ProcessInfoPair'&&a.entity===r.soleEntity)
    assert.equal(actor.source,r.source)
    for(const row of notes){
      const a=actions.find(a=>a.ordinal===row.ordinal)
      assert.deepEqual([a.offset,a.bytes,a.source,a.callback],[row.offset,row.bytes,row.source,row.callback])
      if(row===r)continue
      assert.equal(row.callback,'ModeratorEvent')
      assert.equal(+row.count,0)
      assert.ok(+row.messageLength>0)
      assert.match(row.messageSHA256,/^[a-f0-9]{64}$/)
    }
  }
})
