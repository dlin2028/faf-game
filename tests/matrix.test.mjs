import test from 'node:test'
import assert from 'node:assert/strict'
import {matrixPlan} from '../tools/matrix.mjs'
import {matchPlan} from '../tools/match.mjs'
import {readTable} from '../tools/runtime.mjs'
import {scenarios} from '../generators/maps.mjs'
import settings from '../spec/reference/fixtures/T01/settings.json' with {type:'json'}

const all=matrixPlan()
const byLabel=new Map(all.map(t=>[t.label,t]))
const defaults=Object.fromEntries(settings.options.map(t=>[t.key,t.default]))

test('the first 229 settings and opponents follow T04 with original project fields',()=>{
  const historical=readTable('fixtures/T04/runs')
  assert.equal(historical.length,229)
  assert.deepEqual(new Set(all.slice(0,229).map(t=>t.label)),new Set(historical.map(t=>t.test)))
  for(const row of historical){
    const {profile,request}=byLabel.get(row.test)
    assert.equal(profile.source,row.map.toUpperCase())
    assert.equal(request.seed,+row.seed)
    assert.equal(request.limit,row.last_beat==='550'?575:75)
    assert.equal(request.players.map(p=>p.faction).join(','),row.slot_factions)
    assert.equal(request.players.map(p=>p.team).join(','),row.teams)
    assert.equal(request.players.map(p=>p.personality).join(','),row.opponents)
    const change=row.override==='-'?{}:{[row.override]:JSON.parse(row.wire_value_json)}
    assert.deepEqual(request.options,{...defaults,...change},row.test)
    assert.equal(request.map,'/maps/'+profile.id+'.v0001/'+profile.id+'.scmap')
    assert.ok(!request.map.includes('scmp'))
  }
})

test('all typed choices, seat counts, first opponents and factions are represented',()=>{
  assert.equal(all.length,265)
  assert.equal(byLabel.size,265)
  assert.equal(all.filter(t=>t.label.startsWith('matrix-s')).length,208)
  assert.deepEqual(new Set(all.map(r=>r.request.players.length)),new Set([1,2,3,4,5,6,7,8]))
  const ai=all.filter(t=>t.request.limit===575)
  assert.equal(ai.length,48)
  for(const p of settings.ai){
    const rows=ai.filter(t=>t.request.players[0].personality===p)
    assert.deepEqual(rows.map(t=>t.request.players[0].faction).sort(),[1,2,3,4])
    for(const t of rows){
      const [a,b]=t.request.players
      assert.equal(b.personality,'adaptive')
      assert.equal(b.faction,a.faction%4+1)
    }
  }
  for(const option of settings.options){
    const values=new Set(all.map(t=>t.request.options[option.key]))
    assert.deepEqual(values,new Set(option.values))
  }
  assert.equal(all.reduce((n,t)=>n+t.request.players.length,0),550)
  assert.equal(all.reduce((n,t)=>n+t.request.limit+1,0),44140)
  assert.equal(all.reduce((n,t)=>n+Math.floor(t.request.limit/50)+1,0),1010)
  assert.ok(all[0].match.equals(all[1].match))
  assert.notEqual(all[0].request.limit,all[1].request.limit)
})

test('a selected cohort preserves the requested order and excludes traversal and unknown labels',()=>{
  const few=['matrix-n1','matrix-ai-medium','matrix-s0-2']
  assert.deepEqual(matrixPlan(few),few.map(k=>byLabel.get(k)))
  for(const labels of [['matrix-n1','matrix-n1'],['..'],['matrix-n0'],['A12'],['matrix-s0-1'],['--duel'],[1]]){
    assert.throws(()=>matrixPlan(labels))
  }
})

test('the one-player sandbox probe does not change normal opposing player requirements',()=>{
  const {request}=byLabel.get('matrix-n1')
  assert.equal(request.options.Victory,'sandbox')
  assert.equal(request.players.length,1)
  assert.throws(()=>matchPlan([{scenario:'kestrel_reach',players:[{faction:1,team:2,personality:'medium'}],
    options:{Victory:'sandbox'}}],scenarios),/capacity/)
})
