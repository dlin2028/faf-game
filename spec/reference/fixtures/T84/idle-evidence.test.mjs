import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'

const sha = text => createHash('sha256').update(text).digest('hex')
const pins = {
  'idle-passes': '10494ed29352b4a9bb4f377e48d91b7f840e487cf3b8344cab6b32d289e938a3',
  'idle-gates': 'bec37cbb3430c6b2ec24878585615d59f0127b9fca45ef0d11d7457197929acf',
  'idle-events': '2d3e8bdb7c5a3310d27767d4a5df332f18a3b5224515771d403468c2928881a9',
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
const passes=table('idle-passes'), gates=table('idle-gates'), events=table('idle-events')

test('four paired observations match the five complete T76 files and preserve the report boundary',()=>{
  assert.equal(passes.length,8)
  for (const [test,control] of [['final2','01B'],['final3','02C']]) {
    const field=one(prior('controls'),{test})
    const reference=one(passes,{test,pass:'R',mode:'plain'})
    const observed=one(passes,{test,pass:'R',mode:'observed'})
    for (const pass of ['R',control]) {
      const runs=rows(passes,{test,pass})
      const old=one(prior('runs'),{test,pass})
      const outputs=one(prior('streams'),{test,pass})
      assert.deepEqual(runs.map(r=>r.mode),['plain','observed'])
      assert.equal(runs[0].access_rows,old.access_rows)
      assert.equal(runs[0].script_sha256,field.plain_script_sha256)
      assert.equal(runs[1].script_sha256,observed.script_sha256)
      assert.notEqual(runs[0].script_sha256,runs[1].script_sha256)
      assert.notEqual(runs[0].receipt_sha256,runs[1].receipt_sha256)
      for (const row of runs) {
        for (const key of ['reader_sha256','replay_sha256','residual_ops','residual_paths']) assert.equal(row[key],field[key])
        for (const key of ['original_ops','generated_ops','exit','mismatches','warnings','checksum_warnings','tracebacks','errors','ended','crash']) assert.equal(row[key],old[key])
        assert.equal(+row.generated_ops,Number(pass!=='R'))
        assert.equal(+row.original_ops + +row.generated_ops,+field.residual_ops)
        assert.equal(row.ops_sha256,reference.ops_sha256)
        for (const key of files) assert.equal(row[key],outputs[key])
        assert.equal(sha('0 '+row.check0+'\r\n50 '+row.check50+'\r\n'),row.checks_sha256)
        assert.equal(row.check0,reference.check0)
        assert.equal(row.check50===reference.check50,pass==='R')
        assert.equal(+row.exit,Number(pass!=='R'&&field.reports==='2'))
        assert.equal(+row.warnings,8 + +row.exit)
      }
    }
  }
})

test('only the two eligible objects were compared at tick 8',()=>{
  const cases=table('cases')
  assert.equal(gates.length,3)
  for (const g of gates) {
    const c=one(cases,{unit:g.unit})
    assert.deepEqual([g.test,g.owner,g.object],[c.wave,c.owner,c.object])
    assert.equal(g.control,g.test==='final2'?'01B':'02C')
    assert.deepEqual([g.from,g.to,g.ticks,g.accepted,g.events_equal],['5','60','56','9','1'])
    const eligible=g.unit!=='url0001'
    if (eligible) assert.equal(c.model,g.control)
    assert.deepEqual([g.reference,g.candidate,g.world_tick,g.owner_frame,g.position,g.orientation],
      eligible?['ok','ok','8','equal','different','different']:['excluded','excluded','-','-','-','-'])
  }
})

test('movement and walk-sensitive intervals separate without any moving spatial sample',()=>{
  const intervals=table('intervals')
  const counts={model:[0,0],both:[0,0]}
  assert.equal(events.length,13)
  for (const [unit,last,finish] of [['ual0401',48,50],['url0402',60,null],['url0001',52,54]]) {
    const gate=one(gates,{unit})
    const changes=rows(events,{unit})
    assert.deepEqual(changes.map(r=>+r.tick),finish?[5,9,10,last+1,finish]:[5,9,10])
    for (let tick=5;tick<=60;tick++) {
      const e=changes.findLast(r=>+r.tick<=tick)
      assert.deepEqual([e.who,e.what,e.enabled,e.attack,e.build],['ok','ok','0','0','0'])
      assert.equal(+e.moving,Number(tick>=10&&tick<=last))
      assert.equal(+e.idle,Number(tick<9||tick>last))
      assert.equal(e.done,tick<9?'-':finish&&tick>=finish?'1':'0')
      const hits=rows(intervals,{unit,period:'live'}).filter(r=>+r.first<=tick&&+r.last>=tick)
      assert(hits.length<=1)
      if (hits.length) counts[hits[0].walk==='R'?'model':'both'][+e.moving]++
    }
    assert.equal(gate.first_idle_done,String(finish??'-'))
    assert.equal(gate.order_at_60,finish?'complete':'pending')
  }
  assert.deepEqual(counts,{model:[16,6],both:[12,125]})
})
