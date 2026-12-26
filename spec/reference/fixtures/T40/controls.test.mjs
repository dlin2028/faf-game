import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {records} from '../../audit.mjs'

const text = file=>readFileSync(new URL(file+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
const table = file=>records(text(file),file)
const trial = table('../T06/runs').find(x=>x.test==='final1')
const prior = new Set(['../../model-limits','../../model-presence','../D07/models-extra','../D07/move-extra',
  '../T23/models-extra'].flatMap(n=>table(n).map(r=>r.vpath)))
const data = {requests:table('requests'),readings:table('readings'),models:table('models-extra')}

function validate({requests,readings,models}){
  assert.equal(prior.size,1429)
  assert.deepEqual(requests.map(r=>r.case),['p01','p02','p03','p04','p05'])
  assert.equal(new Set(requests.map(r=>r.request)).size,5)
  assert.deepEqual(requests.map(r=>+r.server),[49,52,1,3,3])
  assert.equal(readings.length,10)
  assert.equal(models.length,5)
  assert.equal(new Set(models.map(r=>r.vpath)).size,5)
  let aliases=0
  for (const req of requests){
    assert.match(req.request,/^\/projectiles\/[a-z0-9]+\/[a-z0-9]+_mesh$/)
    assert.equal(req.server,req.reader)
    const bits=readings.filter(r=>r.case===req.case)
    assert.deepEqual(bits.map(r=>r.provider),['reference','sim-11'])
    const hit=models.find(r=>r.read_in===req.case)
    assert.ok(hit && !prior.has(hit.vpath))
    assert.match(hit.vpath,/^\/projectiles\/[a-z0-9]+\/[a-z0-9]+_lod0\.scm$/)
    assert.equal(hit.provider,'projectiles.scd')
    assert.equal(hit.version,'5')
    assert.equal(hit.bone_count,'1')
    if (hit.vpath!==req.request.replace(/_mesh$/,'_lod0.scm'))aliases++
    for(const [i,r] of bits.entries()){
      assert.equal(r.recording_sha256,trial.replay_sha256)
      assert.deepEqual([r.states,r.checks,r.status,r.mismatches],['61','2','1','1'])
      assert.equal(r.vpath,i?'-':hit.vpath)
      assert.equal(r.operations,i?'0':'1')
      assert.equal(r.success,i?'false':'true')
      for(const key of ['plain','other']){
        assert.equal(r['first_state_vs_'+key],'5')
        assert.equal(r['first_check_vs_'+key],'50')
      }
    }
  }
  assert.equal(aliases,2)
}

test('the five new one-slot files have observed controls and negative counterparts',()=>{
  validate(data)
  for (const [file,pin] of [
    ['readings','c3f396212228b9ce154643d457922744b556d8817687a189e4fae2515a6fc659'],
    ['models-extra','7c0e13522e007558d3903b696adab46b2b4b7e78f5c57a1a87d298f9aab6d545']
  ])assert.equal(createHash('sha256').update(text(file)).digest('hex'),pin)
})

test('a warning token cannot substitute for a measured data read',()=>{
  for(const [file,i,key,value] of [
    ['requests',0,'reader','0'],['requests',1,'request',data.requests[0].request],
    ['models',0,'vpath',[...prior][0]],['models',2,'version','6'],['models',3,'read_in','p99'],
    ['models',4,'bone_count','0'],['readings',0,'success','false'],['readings',0,'operations','0'],
    ['readings',1,'vpath',data.readings[0].vpath],['readings',3,'recording_sha256','0'.repeat(64)],
    ['readings',7,'first_state_vs_plain','-'],['readings',9,'status','0']
  ]){
    const altered=structuredClone(data)
    altered[file][i][key]=value
    assert.throws(()=>validate(altered),assert.AssertionError)
  }
})
