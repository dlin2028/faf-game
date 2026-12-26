import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {records} from '../../audit.mjs'

const input=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const table=file=>records(input(file+'.tsv'),file)
const recording=table('../T06/runs').find(r=>r.test==='final1').replay_sha256
const earlier=new Set(table('../T40/models-extra').map(r=>r.vpath))
const manifest=JSON.parse(input('../../../forms/sim-21/edition.json')).manifest_sha256
const changes=new Set(table('../../../forms/sim-21/results').map(r=>r.path))
const observed={names:table('requests'),before:table('readings'),added:table('models-extra'),after:table('verified-sim-21')}

function verify({names,before,added,after}) {
  const codes=['p01','p02','p03','p04']
  assert.deepEqual(names.map(r=>r.case),codes)
  assert.deepEqual(before.map(r=>r.case),codes.flatMap(n=>[n,n]))
  assert.deepEqual(after.map(r=>r.case),codes)
  assert.deepEqual(added.map(r=>r.read_in),['p01','p04'])
  assert.deepEqual(new Set(added.map(r=>r.vpath)),changes)
  assert.equal(new Set(names.map(r=>r.request)).size,4)
  const prior=table('../T40/requests').map(r=>r.request)
  for(const [i,req] of names.entries()) {
    assert.match(req.request,/^\/projectiles\/[a-z0-9]+\/[a-z0-9]+_mesh$/)
    assert(!prior.includes(req.request))
    assert.deepEqual([+req.server_29,+req.reader_29,+req.server_30,+req.reader_30],
      [[27,27,0,0],[240,240,0,0],[3369,3370,0,0],[210,210,16,16]][i])
    const [ref,old]=before.slice(2*i,2*i+2)
    const now=after[i]
    const path=ref.vpath
    const exists=earlier.has(path)
    assert.deepEqual([ref.provider,old.provider,now.provider],['reference','sim-20','sim-21'])
    assert.equal(now.manifest,manifest)
    for(const row of [ref,old,now]) {
      assert.equal(row.recording_sha256,recording)
      const ok=row!==old||exists
      assert.equal(row.vpath,ok?path:'-')
      assert.equal(row.success,String(ok))
      assert.equal(row.operations,ok?'1':'0')
      assert.deepEqual([row.states,row.checks,row.status,row.mismatches],['61','2','1','1'])
      for(const target of ['plain',row===now?'reference':'other']){
        assert.equal(row['first_state_vs_'+target],'5')
        assert.equal(row['first_check_vs_'+target],'50')
      }
    }
    const model=added.find(r=>r.read_in===req.case)
    if(exists) assert(!model)
    else assert.deepEqual([model?.vpath,model?.provider,model?.version,model?.bone_count],[path,'projectiles.scd','5','1'])
  }
}
test('two existing and two new projectile paths load through the measured requests',()=>verify(observed))
for(const [label,change] of [
  ['lost trailing operation',d=>{d.names[2].reader_29='3369'}],
  ['different control',d=>{d.before[1].recording_sha256=d.after[0].manifest}],
  ['predicted model name',d=>{d.after[0].vpath=d.names[0].request.replace('_mesh','_lod0.scm')}],
  ['wrong manifest',d=>{d.after[1].manifest=recording}],
  ['absent model',d=>{d.added.pop()}],
  ['invented agreement',d=>{d.after[3].mismatches='0'}]
])test('reject '+label,()=>{
  const changed=structuredClone(observed)
  change(changed)
  assert.throws(()=>verify(changed))
})
