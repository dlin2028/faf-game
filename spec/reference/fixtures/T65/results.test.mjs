import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import edition from '../../../forms/sim-29/edition.json' with {type:'json'}
import {cases,scenario} from './plan.mjs'
import {progression} from './progress.mjs'

const data=Object.fromEntries(['trials','flow','reports','checks','warnings','access','mounts'].map(k=>[k,read(import.meta.url,k)]))
const ids=cases.map(c=>c.name)
const digest=/^[a-f0-9]{64}$/

function float(token) {
  assert.match(token,/^(?:0|[1-9]\d*)(?:\.\d+)?$/)
  const f=Math.fround(Number(token))
  assert.ok(Number.isFinite(f))
  return f
}

function compare(actual, expected) {
  if (expected===null) assert.deepEqual(actual,Array(actual.length).fill('-'))
  else assert.deepEqual(actual.map(float),expected)
}

function verify(d) {
  for (const k of ['trials','access','mounts']) assert.deepEqual(d[k].map(r=>r.case),ids)
  for (const table of Object.values(d)) assert.ok(table.every(r=>ids.includes(r.case)))
  assert.equal(new Set(d.trials.map(r=>r.replay_sha256)).size,cases.length)
  assert.equal(d.trials.reduce((n,r)=>n+Number(r.reader_states),0),1895)
  for(const [i,c] of cases.entries()){
    const select=rows=>rows.filter(r=>r.case===c.name)
    const t=d.trials[i]
    assert.equal(t.manifest_sha256,edition.manifest_sha256)
    assert.equal(t.match_sha256,'7d8d320fbc58c62833bce36140a244306402fc7baf1d68dcca9fea96ae625c43')
    assert.equal(t.script_sha256,createHash('sha256').update(scenario(c.name)).digest('hex'))
    assert.match(t.replay_sha256,digest)
    assert.deepEqual([t.x,t.actor,t.arrival,t.gap],[String(c.x||'-'),c.id||'-',String(c.tick||'-'),c.tick?c.name.at(-1):'-'])
    assert.deepEqual([t.limit,t.end,t.result,t.registry,t.done,t.entries],
      ['195','195','stop','5334','185',c.tick?'911':'907'])
    assert.ok(+t.bytes>0 && +t.advances>=195 && +t.advances<=294)
    assert.deepEqual([+t.server_states,+t.reader_states,+t.server_checks,+t.reader_checks],[196,+t.advances+3,4,5])
    assert.deepEqual([t.state_diffs,t.check_diffs,t.native_mismatches],['0','0','0'])
    const extra=c.name!=='storage-30-2'
    const reports=select(d.reports)
    assert.deepEqual([t.extra,+t.reports,t.last_report_after],[extra?'200':'-',extra?5:4,reports.at(-1).after])
    assert.equal(reports.length,+t.reports)
    for(const [j,r] of reports.entries()){
      assert.deepEqual([r.source,+r.beat,r.in_live,r.reference_match,r.reader_match],
        ['0',50*j,String(j<4),j<4?'true':'-','true'])
      const lag=+r.after-Number(r.beat)
      assert.ok(Number.isSafeInteger(lag) && lag>=0 && lag<=127 && +r.after<+t.advances)
      if (!j)assert.equal(lag,0)
    }
    const a=d.access[i]
    assert.deepEqual([a.maps,a.tools,a.recording,a.runtime,d.mounts[i].tool_manifest,d.mounts[i].archive_count],['7','1','1','8','1','7'])
    assert.ok(+a.access_count>+a.packages+Number(a.content)+17 && +a.content>0 && +a.packages>0)
    assert.equal(a.registry_digest,'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0')
    const w=select(d.warnings), checks=select(d.checks)
    assert.equal(w.length,2)
    assert.equal(checks.length,4)
    for (const [k,role] of ['server','reader'].entries()) {
      const r=w[k]
      assert.deepEqual([r.role,+r.total,+r.preferences,+r.other,+r.adjacency,+r.other_fault],[role,5+2*k,1,4+2*k,0,0])
      for(const [m,lane] of ['state','digests'].entries()){
        const trace=checks[2*k+m]
        assert.deepEqual([trace.role,trace.lane,trace.rows],[role,lane,t[role+(m?'_checks':'_states')]])
        assert.ok(+trace.size>(m?32:16)*Number(trace.rows))
        assert.match(trace.sha256,digest)
      }
    }
    const samples=select(d.flow)
    assert.equal(samples.length,181)
    for(const {tick,main,neighbor,massUsage,energyUsage} of progression(c)){
      const r=samples[tick-5]
      assert.deepEqual([+r.tick,r.other,+r.present,+r.neighbor],[tick,'0',Number(!!main),Number(!!neighbor)])
      compare([r.fraction,r.health,r.energy_out,r.mass_out,r.energy_in,r.mass_in],main)
      compare([r.neighbor_energy_out,r.neighbor_mass_out,r.neighbor_energy_in,r.neighbor_mass_in],neighbor)
      compare([r.mass_usage,r.energy_usage],[massUsage,energyUsage])
    }
  }
}

test('the progress and adjacency rules reproduce every tick of all nine trials',()=>verify(data))
for(const [label,mutate] of [
  ['missing sample',d=>d.flow.splice(170,1)],
  ['invented actor',d=>d.flow[0].fraction='0'],
  ['early completion',d=>d.flow[128].fraction='1'],
  ['rounding drift',d=>d.flow[126].health='586.6'],
  ['unexpected adjacency',d=>d.warnings.at(-2).adjacency='1'],
  ['unknown actor',d=>d.trials[1].actor='ueb1105'],
  ['different placement',d=>d.trials[2].x='18.5'],
  ['report after stop silently dropped',d=>d.reports.splice(4,1)],
  ['false live coverage',d=>d.reports[4].reference_match='true'],
  ['wrong recording',d=>d.trials[1].replay_sha256=d.trials[0].replay_sha256],
  ['time-shifted usage',d=>d.flow.find(r=>r.case==='defense-30-0'&&r.tick==='135').energy_usage='19.584'],
  ['early loss of storage bonus',d=>d.flow.find(r=>r.case==='storage-150-0'&&r.tick==='170').energy_out='20'],
  ['unread map',d=>d.access[2].maps='0'],
  ['different implementation',d=>d.trials[4].script_sha256=d.trials[3].script_sha256],
]) {
  test('T65 rejects '+label,()=>{
    const d=structuredClone(data)
    mutate(d)
    assert.throws(()=>verify(d),assert.AssertionError)
  })
}
