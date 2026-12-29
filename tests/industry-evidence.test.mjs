import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {familyCases,generate} from '../tools/differential/cases.mjs'

function read(name) {
  const url = new URL('../spec/reference/fixtures/T383/'+name+'.tsv',import.meta.url)
  const [header,...lines] = readFileSync(url,'utf8').trimEnd().split(/\r?\n/)
  const keys = header.split('\t')
  return lines.map(line=>{
    const cells = line.split('\t')
    assert.equal(keys.length,cells.length)
    return Object.fromEntries(keys.map((k,i)=>[k,cells[i]]))
  })
}
const sum = (rows,k)=>rows.reduce((n,r)=>n+Number(r[k]),0)
const counts = (rows,keys)=>keys.split(' ').map(k=>sum(rows,k))
const trials = read('trials')
const baseline = new Map(trials.filter(t=>t.arm==='93').map(t=>[t.job,t]))

test('T383 reuses each recorded factory input across different treatments',()=>{
  const main = familyCases('industry').map(opts=>generate(opts).job)
  assert.equal(main.length,34)
  assert.equal(baseline.size,50)
  for (const {id,digest,cap} of main) {
    const r = baseline.get(id)
    assert.deepEqual([r.script,+r.cap,+r.states],[digest,cap,cap+1])
  }
  const rows = main.map(job=>baseline.get(job.id))
  assert.deepEqual(counts(rows,'states checks entries events live ordered native'),
    [45634,946,1053652,1137633,28,21,160])
  const interventions = trials.filter(r=>r.arm!=='93')
  assert.equal(interventions.length,58)
  for(const r of interventions){
    const original = baseline.get(r.job)
    assert.match(r.layer,/^[a-f0-9]{64}$/)
    assert.equal(original.layer,'-')
    for(const key of ['script','recording','manifest','cap'])assert.equal(r[key],original[key])
  }
  const routes = read('routes')
  assert.equal(routes.length,68)
  assert.equal(routes.filter(r=>r.reference==='complete').length,67)
  assert.equal(routes.filter(r=>r.reference==='held').length,1)
  for (const route of routes) {
    assert.equal(route.reference,route.candidate)
    assert.equal(+route.different,0)
    for(const k of ['firstWork','complete','held','cleared'])assert.equal(route[k+'A'],route[k+'B'])
  }
})

test('T379–382 distinguish root, child placement and later observations',()=>{
  function pair(arm,tick,entity) {
    const t = trials.filter(r=>r.arm===arm)
    assert.equal(t.length,2)
    for (const r of t) {
      assert.equal(r.firstLive,String(tick??'-'))
      assert.equal(+r.live,tick===undefined?1:0)
      assert.equal(r.entity,entity??'-')
    }
  }
  pair('short379-seat',5,'5ff00000')
  pair('short379-root',13,'00000002')
  pair('short379-rootSeat')
  pair('short380-others',13,'00000002')
  pair('short380-seat')
  pair('first381b-left',13,'00000006')
  pair('first381b-right',5,'5ff00000')
  pair('flat382-others',13,'00000005')
  pair('flat382-seat')
  const minimum = trials.filter(t=>t.arm==='industry381-minimum')
  assert.deepEqual(counts(minimum,'live ordered native'),[6,3,0])
  assert(sum(minimum,'points')>0)
})

test('T383 keeps unknown layouts, unobserved slots and later differences distinct',()=>{
  const rows = read('coverage')
  assert.equal(new Set(rows.map(r=>r.id)).size,668)
  assert.equal(rows.filter(r=>+r.rows>0).length,314)
  assert.equal(rows.filter(r=>+r.different>0).length,42)
  assert.deepEqual(counts(rows,'matched different unobserved comparisons differentCases liveWithDifference'),
    [2798,426,4861,5127,590,279])
  assert.deepEqual(counts(rows,'rows differentRows staticSlots firstAncestors'),[1327834,103736,251,108])
  for(const r of rows) {
    assert(+r.differentCases>=+r.liveWithDifference && +r.comparisons>=+r.differentCases,r.id)
    assert(+r.staticSlots>=+r.firstAncestors && +r.different>=+r.staticSlots,r.id)
  }
})
