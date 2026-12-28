import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { audit, groups } from './weapons.mjs'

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
