import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import {edition} from '../../../forms/editions.mjs'

const table=name=>read(import.meta.url,name)
const measured=['../T63/a30','../T59/a29','../T59/a28'].flatMap(source=>table(source+'-model-queries'))
const rows=table('models')
const base=table('../../../forms/reproduction/results')
const parts={beam:6,round:5,block:4,plate:5}
const owners=new Map([
  ['uaa0303_lod0.scm',[6,0,288]],['uaa0304_lod0.scm',[6,0,288]],
  ['uea0305_lod0.scm',[4,0,144]],['ura0302_lod0.scm',[4,0,144]],
  ['ura0104_lod0.scm',[0,2,96]],['ura0104_lod1.scm',[0,2,96]],
  ['xsa0303_lod0.scm',[5,0,192]]
])

function designs(name){
  const {meshes,clips}=edition(name)
  const names=new Map([...base,...table('../../../forms/'+name+'/results')].map(r=>[r.path,r.sha256]))
  return {meshes:meshes.trimEnd().split('\n').map(JSON.parse),clips,names}
}

test('only the documented panel and clamp owners changed in the 18 revised meshes',()=>{
  const prior=designs('sim-29')
  const current=designs('sim-30')
  assert.equal(prior.clips,current.clips)
  assert.equal(prior.names.size,1702)
  assert.deepEqual([...prior.names.keys()],[...current.names.keys()])
  const changed=[...prior.names].filter(([file,hash])=>hash!==current.names.get(file))
  assert.equal(changed.length,18)
  assert.equal(rows.length,18)
  const old=new Map(prior.meshes.map(model=>[model.path,model]))
  const fresh=new Map(current.meshes.map(model=>[model.path,model]))
  let panels=0,clamps=0,vertices=0
  for(const [i,[file,hash]] of changed.entries()){
    const row=rows[i]
    const previous=old.get(file), next=fresh.get(file)
    assert.equal(row.model,file.split('/').at(-1))
    assert.equal(row.previous_sha256,hash)
    assert.equal(row.current_sha256,current.names.get(file))
    const moves=new Map()
    const slots=[]
    const at=measured.filter(r=>r.model===file.replace('_lod1.','_lod0.') && +r.index<previous.joints.length)
    assert.ok(at.length)
    if(row.model==='ura0104_lod0.scm'){
      for(const [source,target] of [[5,22],[6,23]]){
        assert.equal(previous.joints[target][0],'Lug'+target)
        previous.joints[target]=previous.joints[source]
        slots.push(target)
        moves.set(source,target)
      }
    }
    for(const {selector,index} of at){
      const slot=+index
      assert.equal(next.joints[slot][0],selector)
      if(!row.model.startsWith('ura0104_'))assert.equal(previous.joints[slot][0],'Lug'+slot)
      slots.push(slot)
      previous.joints[slot]=next.joints[slot]
      if(!moves.has(slot))moves.set(slot,0)
    }
    assert.equal(row.changed_joints,slots.sort((a,b)=>a-b).join(','))
    let redirected=0
    for(const part of previous.parts){
      const owner=parts[part[0]]
      assert.ok(Number.isInteger(owner))
      if(!moves.has(part[owner]))continue
      if(row.model.startsWith('ura0104_'))assert.equal(part[0],'block')
      part[owner]=moves.get(part[owner])
      redirected++
    }
    const expected=owners.get(row.model)??[0,0,0]
    assert.deepEqual([row.panels_to_root,row.clamp_blocks,row.vertex_owner_bytes],expected.map(String))
    assert.equal(redirected,expected[0]+expected[1])
    panels+=expected[0]
    clamps+=expected[1]
    vertices+=expected[2]
  }
  assert.deepEqual([panels,clamps,vertices],[25,4,1248])
  assert.deepEqual(prior.meshes,current.meshes)
})
