import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../T33/revision.mjs'

const table=name=>read(import.meta.url,name)
const hashes=row=>['states','checks','views','entries','registry'].map(k=>row[k+'_sha256'])
const rows=table('identity-streams')
const runs=table('interventions-streams')
const names=table('identity-names')
const inputs=Object.fromEntries(table('identity-inputs').map(r=>[r.name,r.sha256]))
function one(list,where) {
  const matches=list.filter(where)
  assert.equal(matches.length,1)
  return matches[0]
}
const ordinary=(field,role)=>one(rows,r=>r.wave===field && r.provider===role && r.series===(role==='S'?'2':'1'))
const step=(field,pass)=>one(runs,r=>r.test===field && r.pass===pass)

test('two generated inputs and three fixed final4 readers agree with the T75 trials',()=>{
  const proposal=one(table('../T75/models'),r=>r.proposal==='C12')
  const files=table('interventions-files')
  for(const id of ['uea0001','xsb2301']){
    assert.equal(inputs[id],proposal[id+'_sha256'])
    assert.equal(one(files,r=>r.test==='all' && r.file===id+'_lod0.scm').sha256,inputs[id])
  }
  const fixed=table('../T75/runs').filter(r=>r.field==='fixed')
  for(const [role,p] of [['R','R'],['S','S30'],['C','C12']])
    assert.deepEqual(hashes(ordinary('final4',role)),hashes(one(fixed,r=>r.proposal===p)))
})

test('the converse substitutions return the exact identity controls on each field',()=>{
  const controls=table('interventions-controls')
  const picks=table('interventions-runs')
  const coverage=table('identity-coverage')
  const sets=[['final1','06all','06omitAll',15],['final2','01ABD','01omitABD',3],['final3','02all','04omitAll',7]]
  for(const [field,forward,reverse,count] of sets){
    const base=one(controls,r=>r.test===field)
    for(const key of ['reader','manifest','terrain','save','descriptor','script'])
      assert.equal(base[(key==='script'?'plain_script':key)+'_sha256'],inputs[key])
    assert.equal(base.replay_sha256,one(names,r=>r.wave===field).replay_sha256)
    const selection=pass=>one(picks,r=>r.test===field && r.pass===pass)
    assert.equal(selection(forward).labels.length,count)
    assert.equal(selection(forward).labels,selection(reverse).labels)
    assert.equal(selection(forward).directive,'only')
    assert.equal(selection(reverse).directive,'omit')
    for(const [role,control,trial] of [['R','R',reverse],['C','F',forward]]){
      const original=hashes(ordinary(field,role))
      assert.deepEqual(hashes(step(field,control)),original)
      assert.deepEqual(hashes(step(field,trial)),original)
    }
    for(const interval of ['live','later']){
      const c=one(coverage,r=>r.wave===field && r.interval===interval)
      assert.equal(base[interval+'_entries'],c.entries)
      assert.equal(selection('F')[interval+'_entries'],c.C_differences)
    }
  }
})

test('every remaining C12 update is the same field, lane, object and beat in both studies',()=>{
  const byObject=[],byFile=[]
  for(const r of table('identity-keys')){
    for(const window of [r.C_R,r.C_R_later]){
      if(window==='-')continue
      for(const span of window.split(',')){
        const [first,last=first]=span.split('-').map(Number)
        for(let t=first;t<=last;t++)byObject.push([r.wave,r.lane,r.id_hex,t].join('/'))
      }
    }
  }
  for(const r of table('interventions-effects')){
    if(!r.matches_F.split(',').includes('F'))continue
    for(let t=+r.first;t<=+r.last;t++)byFile.push([r.test,r.lane,r.entity,t].join('/'))
  }
  assert.deepEqual(byObject.sort(),byFile.sort())
  assert.equal(new Set(byObject).size,2169+359)
  const live=byObject.map(s=>s.split('/')).filter(r=>+r[3]<=60)
  assert.equal(live.length,2169)
  assert.equal(new Set(live.map(([field,,id])=>field+'/'+id)).size,48)
})
