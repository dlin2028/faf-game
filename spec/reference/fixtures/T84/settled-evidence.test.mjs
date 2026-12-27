import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'

const sha = text => createHash('sha256').update(text).digest('hex')
const pins = {
  'settled-readers':'6ead4fee18e748b6b21451da69c5be76ea42d6c0ecdcc82f0bc5ed5f08176070',
  'settled-outcomes':'a47ec9b2c2e6b31ee05169f5a613760e34c4d753402c9c0351d04d843c6ce393',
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

const readers=table('settled-readers'), results=table('settled-outcomes')
const earlier=table('turn-readers'), profiles=table('turn-streams')
const initial=table('idle-gates'), turned=table('turn-gates'), events=table('turn-events')

test('the same plain creation-heading profiles cover all four settled readers',()=>{
  assert.equal(readers.length,4)
  assert.equal(new Set(readers.map(r=>r.script_sha256)).size,2)
  for (const [test,arm] of [['final2','01B'],['final3','02C']]) {
    const group=rows(readers,{test})
    assert.deepEqual(group.map(r=>r.pass),['R',arm])
    assert.equal(group[0].script_sha256,group[1].script_sha256)
    const profile=r=>one(profiles,{profile:r.profile})
    assert.equal(profile(group[0]).check0,profile(group[1]).check0)
    assert.notEqual(profile(group[0]).check50,profile(group[1]).check50)
    for(const r of group){
      const filter={test,layout:'create',pass:r.pass,boundary:'full'}
      const plain=one(earlier,{...filter,mode:'plain'})
      const observed=one(earlier,{...filter,mode:'observed'})
      for(const key of ['profile','reader_sha256','replay_sha256','ops_sha256','original_ops','generated_ops','spawns','exit','ended','mismatches','crash','warnings','checksum_warnings','tracebacks','errors'])
        assert.equal(r[key],plain[key])
      for(const k of ['script_sha256','receipt_sha256']) {
        assert.notEqual(r[k],plain[k])
        assert.notEqual(r[k],observed[k])
      }
      const point=profile(r)
      assert.equal(+r.exit,Number(point.reported_50!=='-'&&point.check50!==point.reported_50))
      assert.deepEqual([+r.moves,+r.gate_before_moves],[test==='final2'?70:71,1])
    }
  }
})
test('tick-9 qualification is separate from the failed tick-8 comparison and the original field',()=>{
  assert.equal(results.length,3)
  for(const unit of ['ual0401','url0402','url0001']) {
    const x=one(results,{unit}), first=one(initial,{unit}), old=one(turned,{unit,layout:'create'})
    assert.deepEqual([x.test,x.owner,x.object],[first.test,first.owner,first.object])
    assert.deepEqual([+x.ticks,+x.events_equal,+x.creation_events_equal],[56,1,1])
    const history=rows(events,{unit,layout:'create'})
    assert.equal(history.find(e=>e.idle==='1'&&e.done==='1').tick,x.first_idle_done)
    assert.equal(history.find(e=>e.moving==='1').tick,'10')
    if(unit==='url0001'){
      assert.deepEqual([x.reference,x.candidate],['excluded','excluded'])
      for(const k of ['world_tick','site','quarter_turn','raw_rounding','normalized','near_unit','owner_frame','position','orientation'])assert.equal(x[k],'-')
    }else{
      assert.deepEqual([old.reason,old.failed,old.world_tick],['heading','8','-'])
      assert.deepEqual([first.world_tick,x.world_tick,x.reference,x.candidate],['8','9','ok','ok'])
      assert.deepEqual([+x.site,+x.quarter_turn,+x.raw_rounding,+x.normalized,+x.near_unit],[1,1,0,1,1])
      for(const k of ['owner_frame','position','orientation'])assert.equal(x[k],first[k])
      assert.deepEqual([x.owner_frame,x.position,x.orientation],['equal','different','different'])
    }
  }
})
