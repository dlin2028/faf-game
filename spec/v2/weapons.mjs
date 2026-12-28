import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { edition } from '../forms/editions.mjs'
import { encodeMesh } from '../forms/reproduction/reproduce.mjs'
import { chain, model } from './evaluate.mjs'

function table(name) {
  const text = readFileSync(new URL('./weapons/'+name+'.tsv',import.meta.url),'utf8')
  const [header,...rows] = text.trimEnd().split(/\r?\n/)
  const keys = header.split('\t')
  return rows.map(row => {
    const values = row.split('\t')
    assert.equal(values.length,keys.length,name)
    return Object.fromEntries(keys.map((key,i)=>[key,values[i]]))
  })
}

const word = x => {
  const buf = Buffer.alloc(4)
  buf.writeFloatBE(x)
  return buf.toString('hex')
}
const bits = (point,scale) => point.rest.map((v,i)=>word(i<3 ? v*scale : v)).join(' ')
const index = (rows,key) => new Map(rows.map(r=>[r[key],r]))
const models = index(table('models'),'model')
const supplementalScale = new Map(table('../data/unit-index')
  .filter(r=>r.model!=='-').map(r=>[r.model,Number(r.uniform_scale)]))
const controls = new Map(table('controls').map(r=>[r.model+'#'+r.slot,r]))
const declared = index(table('declarations'),'key')
const pairs = table('pairs')
const queries = table('queries')

function comparison(pair,actual,base,scale) {
  const {kind,selector,refSlot,refPath} = pair
  const slot = kind === 'numeric' ? Number(selector) : actual.findIndex(p=>p.name===selector)
  if (slot<0 && refSlot==='-') return 'absent'
  if (!actual[slot] || String(slot)!==refSlot) return 'binding'
  const path = chain(actual,slot)
  if (path.join('>')!==refPath) return 'parent'
  for (const i of path) {
    const control = controls.get(pair.model+'#'+i)
    if (control) {
      assert.equal(control.scaleBits,word(scale))
      assert.equal(control.parent,String(actual[i].parent))
    } else assert.equal(pair.difference,'equal',pair.model+'#'+i)
    const expected = control?.scaledXYZ_WXYZ ?? bits(base[i],scale)
    if (bits(actual[i],scale)!==expected) return 'local'
  }
  return 'equal'
}

export function audit(readModel) {
  const previous = edition('sim-79').meshes.trimEnd().split('\n').map(line=>JSON.parse(line))
  const baseline = index(previous,'path')
  const seen = new Map()
  function check(pair) {
    const p = pair.model
    if (p==='-') return 'unconfirmed'
    const entry = models.get(p)
    if (entry?.provider==='units.nx2') {
      assert.equal(entry.refSHA256,entry.sha79)
      assert.ok(['equal','absent'].includes(pair.difference))
      return pair.difference
    }
    if (!seen.has(p)) {
      assert.match(p,/^\/units\/[a-z0-9_]+\/[a-z0-9_]+\.scm$/)
      const original = encodeMesh(baseline.get(p))
      if (entry) assert.equal(hash('sha256',original),entry.sha79,p)
      const base = model(original)
      const actual = readModel ? model(readModel(p)) : base
      seen.set(p,{actual,base})
    }
    const {actual,base} = seen.get(p)
    const scale = entry ? Number(entry.scale) : supplementalScale.get(p)
    if (pair.refSlot!=='-') assert.ok(scale>0,p)
    return comparison(pair,actual,base,scale)
  }
  const results = pairs.map(pair=>({...pair,current:check(pair),queries:[]}))
  const byKey = new Map()
  for (const result of results) {
    for (const key of result.declarations.split(',')) {
      const use = declared.get(key)
      assert.equal(use.model,result.model)
      assert.equal(use.kind,result.kind)
      assert.equal(use.selector,result.selector)
      assert.ok(!byKey.has(key))
      byKey.set(key,result)
    }
  }
  const later = table('supplement').map(proof => {
    const pair = {...declared.get(proof.key),...proof}
    assert.ok(!byKey.has(proof.key) && declared.has(proof.key))
    byKey.set(proof.key,pair)
    return {...pair,current:check(pair)}
  })
  assert.equal(byKey.size,declared.size)
  const calls = queries.map(q=>{
    if (q.matching_declaration_keys==='-') return {...q,current:'separate'}
    const matches = new Set(q.matching_declaration_keys.split(',').map(key=>{
      assert.equal(key.split('/')[0],q.unit)
      return byKey.get(key)
    }))
    assert.equal(matches.size,1)
    const [pair] = matches
    assert.equal(q.selector,pair.selector)
    assert.equal(q.resolved,pair.refSlot)
    assert.equal(q.sim79_difference,pair.difference)
    pair.queries.push(q)
    return {...q,current:pair.current}
  })
  return {results,later,calls}
}

const differs = r => ['binding','parent','local'].includes(r.current)
export function groups(results) {
  const paths = Map.groupBy(results.filter(differs),r=>r.group==='-' ? r.model : r.group)
  const fields = ['path','selectors','difference','weaponCalls','beamSetup','declarations']
  const lines = [...paths].map(([path,rows])=>{
    const calls = rows.flatMap(r=>r.queries)
    const unique = a => [...new Set(a)].join(',') || '-'
    const tests = op => unique(calls.filter(q=>q.op===op).map(q=>q.test))
    return [path,rows.map(r=>r.selector).join(','),unique(rows.map(r=>r.current)),
      tests('weapon_projectile'),tests('beam_setup'),rows.map(r=>r.declarations).join(',')]
  })
  lines.sort((a,b)=>Number(a[3]==='-')-Number(b[3]==='-'))
  return [fields,...lines].map(cells=>cells.join('\t')+'\n').join('')
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const root = process.argv[2]
  assert.ok(root,'Supply the installed content directory')
  const {results,later,calls} = audit(path=>readFileSync(join(root,path)))
  const counts = list => Object.fromEntries([...Map.groupBy(list,r=>r.current)].map(([k,g])=>[k,g.length]))
  for (const kind of ['name','numeric'])
    console.error(kind,counts(results.filter(p=>p.kind===kind)))
  console.error('supplemental declarations',counts(later))
  console.error('projectile queries',counts(calls.filter(q=>q.op==='weapon_projectile')))
  process.stdout.write(groups(results))
}
