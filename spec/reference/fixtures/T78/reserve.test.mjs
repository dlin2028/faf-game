import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../T33/revision.mjs'

const trials=read(import.meta.url,'reserve-trials')
const poses=read(import.meta.url,'reserve-poses')
const pins=Object.fromEntries(read(import.meta.url,'stationary-inputs').map(r=>[r.item,r.sha256]))
const fields=['east','oblique']
const waves=['final1','final3']
const checks=['596221e8a87d32d39a8e3e96d01a53cf','7b5e35c6f5e595b558e4dcfc5d7706d3',
  'ccff9b4641e89453c64f87ee41f9ce4a','bce63c72d52ced6ad209bf87a99811b9']
const five=['states','checks','views','entries','registry'].map(k=>k+'_sha256')
const decimal=['reports','exit','warnings','package_ops','original_ops','generated_ops',
  'states','views','live_entries','later_entries','objects','absences']
const distinct=(rows,k)=>new Set(rows.map(r=>r[k])).size

function verify(rows){
  assert.equal(rows.length,20)
  assert.equal(distinct(rows,'script_sha256'),8)
  assert.equal(distinct(rows,'receipt_sha256'),20)
  assert.equal(distinct(rows,'registry_sha256'),1)
  let n=0
  for(const place of fields)for(const wave of waves){
    const group=rows.filter(r=>r.place===place && r.wave===wave)
    const one=wave==='final1'
    const names=one?['R','S02']:['R','S06','S09']
    assert.deepEqual(group.map(r=>r.trial),[...names,...names])
    const hash=checks[n++]
    for(const k of five)assert.equal(distinct(group,k),1,k)
    for(const role of ['0','1']){
      const selected=group.filter(r=>r.observer===role)
      assert.deepEqual(selected.map(r=>r.trial),names)
      assert.equal(distinct(selected,'script_sha256'),1)
      assert.equal(distinct(selected,'observations_sha256'),1)
      for(const r of selected){
        const model=+(r.trial!=='R'),observed=+role
        assert.equal(r.model_sha256,model?pins[r.trial]:'-')
        assert.equal(r.check0,'ebbdf7577758ae7bc9a86cf15132d8fc')
        assert.equal(r.check50,hash)
        assert.deepEqual(decimal.map(k=>r[k]),(one?
          [2,1,9,9705,102-model,model,73,74,15530,3938,28*observed,0]:
          [1,0,8,9746,111-model,model,64,65,17102,1278,19*observed,5*observed]).map(String))
        for(const k of ['script_sha256','receipt_sha256',...five])assert.match(r[k],/^[a-f0-9]{64}$/)
        if(observed)assert.match(r.observations_sha256,/^[a-f0-9]{64}$/)
        else assert.equal(r.observations_sha256,'-')
      }
    }
  }
}

test('all six held placements match the five files of their own ordinary controls',()=>verify(trials))
for(const [key,value] of [['warnings','8'],['reports','1'],['check50',checks[1]],
  ['states_sha256',trials.at(-1).states_sha256],['observer','1'],['model_sha256',pins.S01]]){
  test('reject a crossed or incomplete '+key,()=>{
    const copy=structuredClone(trials)
    copy[1][key]=value
    assert.throws(()=>verify(copy),assert.AssertionError)
  })
}

test('poses identify the moved controls, attachments and successor at the new locations',()=>{
  assert.equal(poses.length,30)
  for(const [i,field] of fields.entries()){
    const rows=poses.filter(r=>r.place===field)
    const at=(id,t=5)=>{
      const matches=rows.filter(r=>+r.id===id && +r.tick===t)
      assert.equal(matches.length,1)
      return matches[0]
    }
    const xyzq=r=>['x','y','z','qw','qx','qy','qz'].map(k=>+r[k])
    const [x,z,a]=i?[201,111,27]:[60,100,90]
    for(const t of [5,8])for(const id of [82,67]){
      const r=at(id,t)
      assert.equal(r.wave,id===82?'final1':'final3')
      assert.deepEqual(xyzq(r).slice(0,3),[x,16,z])
      assert.ok(Math.abs(360*Math.atan2(+r.qy,+r.qw)/Math.PI-a)<.00001)
    }
    assert.equal(at(1609564162,8).parent,'82')
    assert.equal(at(1609564162,8).y,'16.5247498')
    assert.equal(at(1342177288,8).launcher,'67')
    assert.equal(at(1609564163,8).parent,'67')
    assert.deepEqual(xyzq(at(1342177288,8)),xyzq(at(1609564163,8)))
    assert.deepEqual(xyzq(at(1342177288,8)).slice(0,3),[x,17.2761173,z])
    assert.deepEqual(xyzq(at(96)),xyzq(at(97)))
    assert.deepEqual(xyzq(at(97)),xyzq(at(268435456)))
    assert.deepEqual(xyzq(at(97)).slice(0,3),i?[170,12,222]:[96,12,224])
    assert.equal(at(97).parent,'268435456')
    assert.equal(at(268435456).launcher,'97')
    assert.ok(!rows.some(r=>r.tick==='8' && r.id==='96'))
  }
})
