import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash} from 'node:crypto'
import {writeSCM} from '../generators/model/format.mjs'
import {edition,changesBetween} from '../spec/forms/editions.mjs'
import {encodeMesh} from '../spec/forms/reproduction/reproduce.mjs'
import {proposals} from '../spec/reference/fixtures/T82/proposals.mjs'

const old=edition('sim-31')
const path='/units/uaa0310/uaa0310_lod0.scm'
const carrier=JSON.parse(old.meshes.split('\n').find(line=>line.includes('"'+path+'"')))
const hash=b=>createHash('sha256').update(b).digest('hex')

const current=edition('sim-32')
const edits=changesBetween(old,current).trimEnd().split('\n').filter(Boolean).map(line=>JSON.parse(line))

test('the carrier uses the K07 frames only at the measured detail level',()=>{
  assert.deepEqual(edits.filter(r=>r.path.includes('/uaa0310/')).map(r=>r.path),[path])
  const mesh=edits.find(r=>r.path===path)
  const before=encodeMesh(carrier),after=encodeMesh(mesh)
  assert.equal(hash(after),hash(proposals().K07))
  assert.deepEqual(mesh.parts,carrier.parts)
  assert.deepEqual(after.subarray(after.readUInt32LE(16)),before.subarray(before.readUInt32LE(16)))
  assert.equal(mesh.joints.length,carrier.joints.length)
  for(const [i,j] of mesh.joints.entries()){
    if(i===13||i===15){
      assert.equal(j[1],4)
      assert.equal(j[3].length,4)
    }else assert.deepEqual(j,carrier.joints[i])
  }
  assert.equal(hash(current.clips),hash(old.clips))
})

const vertices={vertices:Array(17*3).fill(0),skin:1,indices:[0,1,2]}
function generated(restRotation,weighted=false){
  const root={name:'Base',parent:-1,rest:[2,3,4],local:[2,3,4],rotation:[1,0,0,0]}
  const end={name:'Emitter',parent:0,rest:[2,3,4],local:[0,0,0],rotation:[1,2,3,4],restRotation}
  const surface=weighted ? { ...vertices, skin:2, vertices:vertices.vertices.with(16,1) } : vertices
  return writeSCM({bones:[root,end]},surface,2)
}

test('the stored rotation stays unscaled while its inverse bind uses a unit quaternion',()=>{
  const b=generated([1,2,3,4]),offset=b.readUInt32LE(8)+108
  const scaled=generated([2,4,6,8])
  assert.deepEqual(scaled,b)
  assert.deepEqual([0,1,2,3].map(i=>b.readFloatLE(offset+76+4*i)),[1,2,3,4])
  const expected=[-20,4,22,0,20,-10,20,0,10,28,4,0,-60,-90,-120,30]
  for(const [i,n] of expected.entries())assert.equal(b.readFloatLE(offset+i*4),Math.fround(n/30))
})

test('both writers reject malformed or unusable rest orientations',()=>{
  for(const q of [null,0,'0',[],[0,0,1],[1,2,3,4,5],[0,0,0,0],[1,NaN,0,0],
    [1,'2',0,0],[0,Infinity,0,0],[Number.MAX_VALUE,Number.MAX_VALUE,0,0]]){
    assert.throws(()=>generated(q))
    if(q!==0){
      const mesh=structuredClone(carrier)
      mesh.joints[13][3]=q
      assert.throws(()=>encodeMesh(mesh))
    }
  }
})

test('both writers exclude compound controls from rigid art',()=>{
  const q=[1,0,0,0]
  assert.throws(()=>generated(q,true),/Weighted compound control/)
  const mesh=structuredClone(carrier)
  const b=encodeMesh(mesh)
  const owner=b[b.readUInt32LE(16)+64]
  mesh.joints[owner][3]=q
  assert.throws(()=>encodeMesh(mesh),/Weighted compound control/)
})

test('sim-32 changes six effect meshes and one carrier, preserving every earlier hook',()=>{
  const slots={
    uaa0203_0:[10],ues0202_0:[24],ura0104_0:[4,25],
    ura0104_1:[4],urs0201_0:[39],xsl0303_0:[10]
  }
  const expected=Object.keys(slots).map(key=>{
    const [id,lod]=key.split('_')
    return '/units/'+id+'/'+id+'_lod'+lod+'.scm'
  })
  assert.deepEqual(edits.map(e=>e.path),[...expected,path].sort())
  const original=new Map(old.meshes.trimEnd().split('\n').map(s=>{
    const r=JSON.parse(s)
    return [r.path,r]
  }))
  for(const mesh of edits.filter(e=>e.path!==path)){
    const prior=original.get(mesh.path)
    const key=mesh.path.split('/')[2]+'_'+mesh.detail
    assert.deepEqual(mesh.scale,prior.scale)
    assert.equal(mesh.joints.length,prior.joints.length)
    for(const [i,joint] of mesh.joints.entries()){
      if(!slots[key].includes(i))assert.deepEqual(joint,prior.joints[i],key+' slot '+i)
      else assert.notEqual(joint[0],prior.joints[i][0])
    }
    const transport=key.startsWith('ura0104_')
    if(key==='ura0104_0')assert.deepEqual(mesh.joints[25],prior.joints[4])
    const before=encodeMesh(prior),after=encodeMesh(mesh)
    const from=before.readUInt32LE(16),to=after.readUInt32LE(16)
    const vertices=before.readUInt32LE(24)
    assert.equal(after.readUInt32LE(24),vertices)
    assert.equal(after.readUInt32LE(32),before.readUInt32LE(32))
    let moved=0
    for(let i=0;i<vertices;i++){
      const offset=i*68+64
      if(transport && before[from+offset]===4){
        before[from+offset]=mesh.detail===0 ? 25 : 0
        moved++
      }
    }
    assert.equal(moved,transport ? 48 : 0,key)
    assert.ok(before.subarray(from).equals(after.subarray(to)),key+' body or topology changed')
  }
})
