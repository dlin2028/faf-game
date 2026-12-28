import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { audit, firingCoverage, groups } from './weapons.mjs'

const {results,later,calls} = audit()
const totals = rows => Object.fromEntries([...Map.groupBy(rows,r=>r.current)].map(([k,g])=>[k,g.length]))

test('the sim-79 audit separates missing, numeric and supplemental selectors', () => {
  const names = results.filter(p=>p.kind==='name')
  assert.deepEqual(totals(names),{binding:12,parent:32,local:127,equal:530,absent:6})
  assert.deepEqual(totals(results.filter(p=>p.kind==='numeric')),{local:2,equal:8})
  assert.deepEqual(totals(later),{unconfirmed:6,absent:2,equal:8})
  for (const pair of [...results,...later]) assert.equal(pair.current,pair.difference,pair.model)
  assert.equal(names.filter(p=>p.sim74!==p.current).length,22)
  assert.equal(names.filter(p=>p.sim74==='equal'&&p.current!=='equal').length,0)
  const list = groups(results)
  assert.equal(list.trimEnd().split('\n').length,122)
  assert.equal(list,readFileSync(new URL('./weapons/groups.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n'))
})

test('creation queries retain the weapon order and keep beams and entity helpers separate', () => {
  const shots = test => calls.filter(r=>r.test===test && r.op==='weapon_projectile')
  assert.deepEqual(totals(shots('T03')),{equal:22})
  assert.deepEqual(totals(shots('T07')),{equal:13})
  assert.deepEqual(totals(shots('T16')),{equal:53,parent:9,local:32})
  const candidates = shots('T16').filter(q=>q.current!=='equal')
  assert.equal(new Set(candidates.map(q=>q.unit)).size,21)
  assert.ok(candidates.every(q=>q.verified==='query_only'))
  assert.equal(calls.filter(q=>q.op==='beam_setup').length,24)
  const helpers = calls.filter(q=>q.op==='entity_projectile')
  assert.equal(helpers.length,6)
  assert.ok(helpers.every(q=>q.kind==='number' && q.selector==='0' && q.current==='separate'))
  const manifest = readFileSync(new URL('./weapons/weapons.tsv',import.meta.url),'utf8')
  const rows = manifest.trimEnd().split(/\r?\n/).slice(1).map(l=>l.split('\t'))
  assert.equal(rows.length,642)
  assert.equal(rows.filter(r=>r[3]==='0').length,124)
  assert.equal(rows.reduce((n,r)=>n+Number(r[3]),0),661)
  assert.equal(rows.reduce((n,r)=>n+Number(r[4]),0),876)
})

test('ordered firing observations stay distinct from declarations and setup queries', () => {
  const samples = firingCoverage(results)
  const events = k=>samples.filter(s=>s.kind===k && Number(s.test.slice(1))<=240)
  const shots = events('launch')
  assert.equal(shots.length,1177)
  assert.equal(new Set(shots.map(s=>s.pair)).size,135)
  const beams = events('impacts')
  assert.equal(beams.length,170)
  assert.equal(new Set(beams.map(s=>s.pair)).size,3)
  const rows = groups(results,samples).trimEnd().split('\n')
  assert.equal(rows[0].split('\t').at(-1),'observedFirings')
  assert.ok(rows.some(s=>s.startsWith('ura0203/') && s.endsWith('T239')))
  const wrong = results.map(p=>p.declarations.includes('uea0203/1/1/1') ? {...p,refSlot:'99'} : p)
  assert.throws(()=>firingCoverage(wrong),/uea0203/)
})
