import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'

const sha = text => createHash('sha256').update(text).digest('hex')
const pins = {
 'turn-readers':'7384da5dc2cea82a759955e18e0f0b2a928e6a3b1e928a42c19b4361fd2d5ac5',
 'turn-streams':'d27c401abf25050d868dfb50abcbed1b2c267f82bfc8d4fd33daea39c5dff86a',
 'turn-gates':'d89e765ef3400d18f2d6103cd967a0b8fe1d57efcb6c7e15c660ad5c630d838c',
 'turn-events':'af17fba220e70b0ff3d5ee6ee1e6fe3eed35d09016a8987bf060c24dc7ac1333',
 'turn-differences':'78e15855ad6f026c26dcb164a5c62866c25249e8d935405cd8d2772ae9f49a22',
}
function table(name) {
  const raw = readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
  if (pins[name]) assert.equal(sha(raw),pins[name])
  const [header,...rows] = raw.trimEnd().split('\n')
  const keys = header.split('\t')
  return rows.map(row => {
    const fields = row.split('\t')
    assert.equal(fields.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const rows = (list,dict) => list.filter(r=>Object.entries(dict).every(([key,val])=>r[key]===val))
const one = (list,dict) => {
  const found=rows(list,dict)
  assert.equal(found.length,1)
  return found[0]
}
const prior = k => table('../T76/interventions-'+k)
const files = ['states','checks','views','entries','registry'].map(k=>k+'_sha256')
const readers=table('turn-readers'), streams=table('turn-streams'), initial=table('idle-passes')
const gates=table('turn-gates'), events=table('turn-events'), differences=table('turn-differences')
const setups=['warp','create']
const fields=[['final2','01B'],['final3','02C']]
const full=(layout,test,pass)=>one(streams,{profile:[layout,test,pass,'full'].join('_')})

test('all 18 perpendicular readers retain separate stored and computed checks',()=>{
  assert.equal(readers.length,18)
  assert.equal(streams.length,10)
  for(const layout of setups) {
    assert.equal(rows(readers,{layout}).length,9)
    for(const [test,candidate] of fields) {
      const original=one(initial,{test,pass:'R',mode:'plain'})
      const control=one(prior('controls'),{test})
      for(const pass of ['R',candidate]){
        const pair=rows(readers,{layout,test,pass,boundary:'full'})
        assert.deepEqual(pair.map(r=>r.mode),['plain','observed'])
        assert.notEqual(pair[0].script_sha256,pair[1].script_sha256)
        const p=full(layout,test,pass)
        assert(pair.every(r=>r.profile===p.profile))
        for(const k of files) assert.equal(p[k],full('warp',test,pass)[k])
      }
      for(const r of rows(readers,{layout,test})){
        const p=one(streams,{profile:r.profile})
        assert.equal(p.registry_sha256,original.registry_sha256)
        assert.equal(p.check0,original.check0)
        assert.notEqual(p.check50,original.check50)
        assert.equal(p.reported_50,test==='final2'?original.check50:'-')
        assert.equal(sha('0 '+p.check0+'\r\n50 '+p.check50+'\r\n'),p.checks_sha256)
        assert.equal(r.reader_sha256,control.reader_sha256)
        assert.equal(r.replay_sha256,control.replay_sha256)
        assert.equal(r.ops_sha256,original.ops_sha256)
        assert.equal(+r.generated_ops,Number(r.pass!=='R'))
        assert.equal(+r.original_ops + +r.generated_ops,+control.residual_ops)
        assert.equal(+r.spawns,test==='final2'?106:117)
        assert.equal(+r.relocations,Number(layout==='create'))
        const mismatch=Number(p.reported_50!=='-'&&p.reported_50!==p.check50)
        assert.deepEqual([+r.exit,+r.mismatches,+r.warnings,+r.checksum_warnings],[mismatch,mismatch,8+mismatch,mismatch])
        assert.deepEqual([r.ended,r.crash,+r.errors,+r.tracebacks],['False','False',0,1])
      }
    }
  }
})
test('one short and one long plain attempt preserve the live interval',()=>{
  const extra=readers.filter(r=>r.boundary!=='full')
  assert.equal(extra.length,2)
  for(const [layout,test,boundary,delta] of [['warp','final3','short',-301],['create','final2','long',276]]){
    const r=one(extra,{test,layout,pass:'R',boundary,mode:'plain',attempt:'01'})
    const p=one(streams,{profile:r.profile}), q=full(layout,test,'R')
    assert.equal(one(readers,{test,layout,pass:'R',mode:'plain',boundary:'full'}).attempt,'03')
    assert.equal(+p.views - +q.views,Math.sign(delta))
    assert.equal(+p.entries - +q.entries,delta)
    assert.equal(p.live_entries_sha256,q.live_entries_sha256)
    assert.deepEqual(files.filter(k=>p[k]!==q[k]),['views_sha256','entries_sha256'])
  }
})
test('each altered setup differs from its own reference on the one witnessed object',()=>{
  assert.equal(differences.length,16)
  for(const layout of setups)for(const [test,candidate] of fields){
    const reference=full(layout,test,'R'), current=full(layout,test,candidate)
    const first=test==='final2'
    assert.notEqual(current.check50,reference.check50)
    assert.deepEqual(files.filter(k=>current[k]!==reference[k]),files.slice(0,4))
    const d=rows(differences,{layout,test})
    for(const stream of ['states','views',first?'e_50000007':'e_5000000e']){
      const r=one(d,{stream})
      assert.deepEqual([r.live,+r.live_count,r.later,+r.later_count],['5-60',56,first?'61-71':'61-62',first?11:2])
    }
    const check=one(d,{stream:'checks'})
    assert.deepEqual([check.live,check.later,+check.live_count,+check.later_count],['50','-',1,0])
  }
})
test('eight eligible observers reject heading at 8 and all activity remains non-spatial',()=>{
  const original=table('idle-events')
  assert.equal(gates.length,6)
  assert.equal(events.length,30)
  for(const layout of setups)for(const [unit,done] of [['ual0401',41],['url0402',40],['url0001',54]]){
    const g=one(gates,{layout,unit}), excluded=unit==='url0001'
    assert.deepEqual([g.reason,g.failed],excluded?['excluded','-']:['heading','8'])
    for(const k of ['world_tick','site','quarter_turn','rounded','owner_frame','position','orientation'])assert.equal(g[k],'-')
    assert.deepEqual([+g.accepted,+g.ticks,+g.events_equal,+g.initial_events_equal,+g.first_idle_done],[9,56,1,+excluded,done])
    const changes=rows(events,{layout,unit})
    assert.deepEqual(changes.map(r=>+r.tick),[5,9,10,done-1,done])
    for(const r of changes){
      const t=+r.tick
      assert.deepEqual([r.who,r.what,+r.enabled,+r.attack,+r.build],['ok','ok',0,0,0])
      assert.equal(+r.moving,Number(t>=10&&t<done-1))
      assert.equal(+r.idle,Number(t===5||t>=done-1))
      assert.equal(r.done,t===5?'-':t===done?'1':'0')
      if(excluded)assert.deepEqual(r,{layout,...one(original,{unit,tick:r.tick})})
    }
  }
})
