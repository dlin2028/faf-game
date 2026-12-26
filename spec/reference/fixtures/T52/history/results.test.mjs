import assert from 'node:assert/strict'
import test from 'node:test'
import {validateHistory,loadHistory} from '../../T33/reports.mjs'
import {read} from '../../T33/revision.mjs'

const original=loadHistory(import.meta.url)
const edition=['sim-26','8dc8f37c536edccc310f03dde8c78f0783ef52ad655dffad216f737c5b509bab']
const paths=new Set(['a30','a29'].flatMap(field=>read(import.meta.url,'../../T46/'+field+'-model-queries').map(r=>r.model)))
for(const id of ['xsa0203','uas0302','ura0203'])paths.add('/units/'+id+'/'+id+'_lod1.scm')

function check(d) {
  validateHistory(d,{cases:['A30','A29'],donor:edition,fresh:edition,paths:30})
  assert.deepEqual(new Set(d.reads.map(r=>r.model)),paths)
  const activity=d.history.map(h=>{
    const items=d.reads.filter(r=>r.case===h.case && r.scope===h.scope).map(r=>Number(r.operations))
    return [items.filter(n=>n>0).length,items.reduce((a,b)=>a+b,0)]
  })
  assert.deepEqual(activity,[[17,21],[18,23],[23,26],[25,27]])
  assert.deepEqual(d.history.map(r=>[+r.mismatches,r.end]),[[129,'24195'],[421,'24283'],[302,'-'],[518,'-']])
  assert.deepEqual(d.differences.filter(r=>r.baseline==='server').map(r=>[+r.different,r.first]),[
    [6473,'17725'],[129,'17750'],[20911,'62'],[421,'100'],
    [15122,'12879'],[303,'12900'],[25856,'62'],[519,'100']])
  assert.deepEqual(d.historyWarnings.map(r=>[+r.selector,+r.missingMesh,+r.aiFault]),
    [[491,313,0],[634,0,5],[859,3131,2],[463,0,9]])
  assert.deepEqual(d.notices.map(r=>[r.missing_warnings,r.prior_advances]),
    [['-','-'],['-','-'],['28000','absent'],['28000','absent']])
}

test('thirty mounted paths and the full installation give distinct historical results',()=>check(original))
for(const [label,change] of Object.entries({
  tag:d=>d.builds[1].tag='sim-21',
  checksum:d=>d.history[2].mismatches='303',
  report:d=>d.notices[2].missing_warnings='-',
  timing:d=>d.notices[3].prior_advances='28000',
  model:d=>d.reads[0].model='/units/uaa0304/uaa0304_lod1.scm',
  count:d=>d.reads[0].operations='1',
  state:d=>d.differences[4].first='61',
  stop:d=>d.history[3].end='28001',
  warning:d=>d.historyWarnings[1].selector='0',
}))test('reject changed historical '+label,()=>{
  const d=structuredClone(original)
  change(d)
  assert.throws(()=>check(d),assert.AssertionError)
})
