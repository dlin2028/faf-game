import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {records} from '../../audit.mjs'

const input=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const rows=name=>records(input(name+'.tsv'),name)
const tests=rows('../T06/runs')
function verify(checked,receipt,cases,models) {
  const expected=[]
  for(const [name,prefix,n] of cases) {
    const queries=rows(prefix+'-model-queries')
    assert.equal(queries.length,n)
    const controls=rows(prefix+'-controls')
    for(const q of queries) {
      const list=controls.filter(r=>r.test===q.tests && r.observer==='true')
      assert.equal(list.length,2)
      assert.equal(list.find(r=>r.provider==='reference').validity,'true')
      assert.equal(list.find(r=>r.provider!=='reference').validity,'false')
      assert.equal(q.status,'hit')
      const r=tests.find(r=>r.test===q.tests)
      const unreported=q.tests==='final3'
      expected.push({
        case:name,test:q.tests,model:q.model,selector:q.selector,verified_slot:q.index,
        manifest_sha256:receipt.manifest_sha256,recording_sha256:r.replay_sha256,registry:'5334',
        states:'61',checks:r.live_checks,reports:unreported?'1':'2',clean_reads:'1',observer_reads:'1',
        clean_status:unreported?'0':'1',observer_status:unreported?'0':'1',warnings:unreported?'7':'8',
        mismatches:unreported?'0':'1',ended:'False',first_state_vs_reference:'5',first_check_vs_reference:'50'
      })
    }
  }
  const sorted=arr=>[...arr].sort((a,b)=>(a.model+a.selector).localeCompare(b.model+b.selector))
  assert.deepEqual(sorted(checked),sorted(expected))
  assert.equal(new Set(checked.map(r=>r.model)).size,models)
}

for(const [version,cases,models] of [
  ['sim-24',[['A30','a30',14],['A11','../T48/a11',2]],13],
  ['sim-26',[['A29','a29',26]],17]
]){
  const receipt=JSON.parse(input('../../../forms/'+version+'/edition.json'))
  const hits=rows('verified-'+version)
  test(version+' native pairs confirm the names and preserve all remaining differences',
    ()=>verify(hits,receipt,cases,models))
  for(const key of Object.keys(hits[0]))test(version+' rejects a changed control value in '+key,()=>{
    const copy=structuredClone(hits)
    copy[0][key]='-'
    assert.throws(()=>verify(copy,receipt,cases,models),{name:'AssertionError'})
  })
}
