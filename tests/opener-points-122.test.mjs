import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { designs } from '../generators/models.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { damagePointInputs } from '../generators/model/consumer-controls.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, model } from '../spec/v2/evaluate.mjs'
import { inventory, scaled } from './helpers/attachment-frames.mjs'
import { decode, ref, table } from './helpers/weapon-models.mjs'

const sha=data=>hash('sha256',data)
const read=(name,fixtures)=>fixtures?table(name):inventory(name)
const current=edition('sim-122'),before=edition('sim-121')
const changes=new Map()
for(const kind of ['meshes','clips']){
  const prior=before[kind].trimEnd().split('\n'),now=current[kind].trimEnd().split('\n')
  assert.equal(now.length,prior.length)
  for(const [i,line] of now.entries()){
    if(line===prior[i])continue
    const old=JSON.parse(prior[i]),next=JSON.parse(line)
    assert.equal(old.path,next.path)
    assert(!changes.has(old.path))
    changes.set(next.path,{old,next})
  }
}

test('T625 both encoders reproduce exactly the thirteen changed structure files',()=>{
  const files=table('../../reproduction/sim-122-changes')
  assert.equal(changes.size,13)
  assert.deepEqual(new Set(files.map(t=>t.path.slice(7))),new Set(changes.keys()))
  const pending=new Set(changes.keys())
  const generated=[]
  for(const {path,design,lod,count,motion,duration,frames} of designs(ref,'sim-122')){
    if(!pending.delete(path))continue
    const {old,next}=changes.get(path)
    const bytes=motion?writeSCA(frames,duration,motion):writeSCM(design,surface(design,lod,count),count)
    assert(bytes.equals(motion?encodeClip(next):encodeMesh(next)),path)
    generated.push([path,bytes.length,sha(bytes)])
    if(!motion){
      assert.deepEqual({...next,joints:old.joints},old)
      const changed=next.joints.flatMap((joint,i)=>JSON.stringify(joint)===JSON.stringify(old.joints[i])?[]:[i])
      const points=table('T622/inputs')
        .filter(r=>r.id===design.id&&r.bindExact==='0')
      assert.deepEqual(changed,points.map(r=>+r.slot))
      const parents=changed.filter(n=>old.joints[n][1]!==next.joints[n][1])
      if(parents.length>1)for(const n of parents){
        assert.throws(()=>encodeMesh({...next,joints:next.joints.with(n,old.joints[n])}))
      }
    }else if(path==='/units/xrb3301/xrb3301_aopen.sca'){
      assert.deepEqual({...next,tracks:old.tracks},old)
      assert.deepEqual(old.tracks.map(r=>r[0]),['Lug1','XRB3301'])
      assert.deepEqual(next.tracks.map(r=>r[0]),['Lug1','XRB3301','Lug2'])
      assert.notDeepEqual(next.tracks[0],old.tracks[0])
      assert.deepEqual(next.tracks[1],old.tracks[1])
    }else{
      assert.deepEqual({...next,tracks:next.tracks.slice(0,old.tracks.length)},old)
      const added=table('T622/inputs')
        .filter(r=>path.startsWith('/units/'+r.id+'/')&&r.status==='moving')
      assert.deepEqual(next.tracks.slice(old.tracks.length).map(r=>r[0]),added.map(r=>r.selector))
    }
  }
  assert.equal(pending.size,0)
  generated.sort(([a],[b])=>a<b?-1:1)
  assert.deepEqual(generated,files.map(r=>[r.path.slice(7),+r.bytes,r.sha256]))
  const full=table('T622/layers').filter(r=>r.arm==='full')
  assert.equal(full.length,13)
  assert.deepEqual(generated,full.map(r=>[r.path,+r.bytes,r.sha256]))
  assert.equal(sha(JSON.stringify(generated)+'\n'),full[0].layer)
})

function trackHash(action,name) {
  const track=action.tracks.indexOf(name)
  if(track<0)return '-'
  assert.equal(action.tracks.lastIndexOf(name),track)
  const words=Buffer.alloc(action.frames*28)
  for(let i=0;i<action.frames;i++)action.key(track,i).forEach((x,j)=>words.writeFloatLE(x,i*28+j*4))
  return sha(words)
}

const find=(key,path)=>JSON.parse(current[key].split('\n').find(s=>s.includes(path)))

test('T625 signs, selector case, rest, parents and every channel match the measured inputs',()=>{
  const controls=table('T622/inputs')
  assert.equal(controls.length,47)
  const actions=new Map(inventory('actions').map(r=>[r.group,r.clip]))
  for(const [id,rows]of Map.groupBy(controls,r=>r.id)){
    const rig=model(encodeMesh(find('meshes','/units/'+id+'/'+id+'_lod0.scm')))
    const clips=new Map()
    for(const row of rows){
      const point=rig[+row.slot]
      assert.equal(point.name,row.selector)
      assert.equal(point.parent,+row.parent)
      assert.deepEqual(point.rest,decode(row.restXYZ_WXYZ))
      assert.deepEqual(scaled(id,point.rest),decode(row.scaledXYZ_WXYZ))
      if(row.group==='-')continue
      if(!clips.has(row.group))clips.set(row.group,clip(encodeClip(find('clips',actions.get(row.group)))))
      const motion=clips.get(row.group)
      assert.equal(motion.frames,+row.frames)
      assert.equal(trackHash(motion,point.name),row.refSha256,id+'/'+row.slot)
    }
  }
})

test('T625 composes opening slot 8 before 9 and 10 and leaves unrelated rest frames untouched',()=>{
  for(const {old,next} of changes.values()){
    if(!old.joints)continue
    const fixed=new Set(table('T622/inputs').filter(r=>next.path.startsWith('/units/'+r.id+'/')).map(r=>+r.slot))
    for(const [i,joint]of old.joints.entries()){
      assert(!fixed.has(joint[1]))
      assert.equal(next.joints[i][0],joint[0])
      if(!fixed.has(i))assert.deepEqual(next.joints[i],joint)
    }
  }
  const mesh=changes.get('/units/uab2303/uab2303_lod0.scm')
  assert.deepEqual(mesh.next.joints.slice(8,11).map(r=>r[1]),[6,8,8])
  assert.throws(()=>encodeMesh({...mesh.next,joints:mesh.next.joints.with(8,mesh.old.joints[8])}))
})

test('T625 keeps the previous controls separate and rejects incomplete or conflicting evidence',()=>{
  const earlier=damagePointInputs(read)
  assert.deepEqual([earlier.bindings.length,earlier.anchors.length,earlier.reads.size],[35,33,5])
  const active=damagePointInputs(read,true)
  assert.deepEqual([active.bindings.length,active.anchors.length,active.reads.size],[57,80,9])
  const changed=(name,change)=>damagePointInputs((key,root)=>{
    const rows=read(key,root)
    return key===name?change(rows):rows
  },true)
  for(const file of ['T622/inputs','T622/channels']){
    assert.throws(()=>changed(file,r=>r.slice(1)))
    assert.throws(()=>changed(file,r=>r.concat(r[0])))
  }
  for(const field of ['parent','scale','selector','slot','refSha256','frames','duration','restXYZ_WXYZ']){
    assert.throws(()=>changed('T622/inputs',r=>r.with(0,{...r[0],[field]:'bad'})),field)
  }
  assert.throws(()=>changed('T622/inputs',rows=>rows.map(r=>
    r.group==='327'&&r.slot==='3'?{...r,track:'3'}:r)),/motion/)
  assert.throws(()=>changed('T622/channels',rows=>rows.map(r=>
    r.group==='327'&&r.slot==='2'?{...r,refSha256:'0'.repeat(64)}:r)))
})
