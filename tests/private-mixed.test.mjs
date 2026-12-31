import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'

const path=name=>new URL('../spec/reference/fixtures/T518/'+name,import.meta.url)
const read=name=>readFileSync(path(name),'utf8').replaceAll('\r\n','\n')
const receipt=id=>JSON.parse(read(id+'.json'))
const trials=['b04','b05','m01','m02']

test('T518 uses the pinned peer and four additional map files, with startup failures recorded separately',()=>{
  const pre=receipt('preflight'),post=receipt('post-mixed')
  assert.equal(hash('sha256',read('inputs.tsv')),pre.inputTableSha256)
  assert.equal(hash('sha256',read('../../../changes/2026-12-31-private-mixed.md')),pre.protocolSha256)
  const rows=table(path('inputs.tsv'))
  const accepted=rows.filter(r=>r.status==='match')
  assert.deepEqual([accepted.length,post.inputHashes,post.playerContentHashes],[39,39,6370])
  assert.equal(accepted.filter(r=>r.pin==='maps').length,4)
  for(const r of accepted)assert.equal(r.required_sha256,r.observed_sha256)
  assert.equal(rows.filter(r=>r.status==='unavailable').length,4)
  assert.deepEqual(rows.filter(r=>r.status==='different').map(r=>r.scope),['system'])
  assert.deepEqual(post.trials,trials)
  assert.equal(post.stableFileIdentities,true)
  assert.equal(post.recordings,8)
  for(const id of ['b01','b03','b11']){
    const run=receipt(id+'-startup')
    assert(!trials.includes(run.id))
    assert(run.rows.every(r=>!r.recording))
  }
})

test('T518 checks ordinary commands, both army results and the opposite writer on each desktop',()=>{
  const files=new Set()
  for(const id of trials){
    const r=receipt(id),host=id==='b04'||id==='m01',mixed=id[0]==='m'
    const source=host?0:1,loser=source+1,winner=3-loser
    const results=[[loser,'defeat -10'],[winner,'victory 10']]
    assert.deepEqual([r.profile,r.x64,r.version,r.order.source,r.order.priorAdvances,r.advances],
      [mixed?'player':'original',host?'host':'guest',3840,source,id==='b04'?112:113,id==='b04'?277:280])
    assert.deepEqual(r.pairs.map(p=>p.role),['host','guest'])
    assert.equal(r.pairs[source].side,'x64')
    assert.equal(r.pairs[1-source].side,'32-bit')
    assert.match(r.commandsSha256,/^[0-9a-f]{64}$/)
    assert.equal(r.reorderedTables,6)
    for(const p of r.pairs){
      assert.deepEqual([p.score,p.revision,p.exit,p.forced,p.faults.desync],[true,true,0,false,0])
      assert.deepEqual(p.events.filter(e=>e.command==='GameResult').map(e=>e.args),results)
      assert(p.events.some(e=>e.command==='GameEnded'))
      assert.equal(p.recorder.fileUnchanged,true)
      assert.equal(p.faults.imageLoads,id==='m02'&&p.side==='x64'?2:0)
      files.add(p.recorder.sha256)
      const other=r.pairs.find(a=>a!==p)
      const play=r.desktop.find(d=>d.name===(p.side==='x64'?'cross-x64':'cross-peer'))
      assert.deepEqual([play.source,play.digest],[other.role,other.recorder.sha256])
      assert.deepEqual([play.receipt.code,play.receipt.forced,play.endEvents,play.score,play.faults.desync],
        [0,false,2,true,0])
    }
    const probe=r.desktop.filter(d=>d.name==='preflight')
    assert.equal(probe.length,mixed?0:1)
    if(!mixed)assert.equal(probe[0].faults.imageLoads,id==='b05'?1:0)
  }
  assert.equal(files.size,8)
})

test('T518 counts each mixed recording once and compares the two provider reads through shutdown',()=>{
  let states=0,checks=0,tails=0
  for(const id of trials){
    const r=receipt(id),end=id==='b04'?267:271
    assert.deepEqual(r.mismatches,[])
    assert.equal(r.end,end)
    assert.deepEqual(r.reports.map(c=>c.beat),[0,50,100,150,200,250])
    for(const c of r.reports){
      assert.equal(c.positions.length,2)
      assert(c.positions.every(n=>Number.isInteger(n)&&n>=c.beat&&n<r.advances))
      assert.match(c.digest,/^[a-f0-9]{32}$/)
    }
    assert.equal(r.readers.length,4)
    const outputs=r.readers[0]
    const defeat=r.order.source+1
    for(const writer of ['host','guest']){
      const rows=r.readers.filter(a=>a.writer===writer)
      assert.deepEqual(rows.map(a=>a.profile),['original','player'])
      for(const a of rows){
        assert.deepEqual([a.liveThroughEnd,a.checks,a.tails,a.verdict],[end+1,6,2,true])
        assert.deepEqual(a.hashes,outputs.hashes)
        assert.deepEqual(a.outcomes,outputs.outcomes)
        assert.equal(a.outcomes.lastBeat,end)
        assert.deepEqual(a.outcomes.players.toSorted((a,b)=>a.beat-b.beat),[
          {army:defeat,result:'defeat -10',beat:end-82},
          {army:3-defeat,result:'victory 10',beat:end-30}
        ])
      }
      if(r.profile==='player'){
        states+=rows[0].liveThroughEnd
        checks+=rows[0].checks
        tails+=rows[0].tails
      }
    }
  }
  assert.deepEqual([states,checks,tails],[1088,24,8])
})
