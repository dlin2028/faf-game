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
const current=edition('sim-121'),before=edition('sim-120')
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

test('T621 both encoders reproduce the three diagnostic layers and only those eleven files',()=>{
  const files=table('../../reproduction/sim-121-changes')
  assert.equal(changes.size,11)
  assert.deepEqual(new Set(files.map(t=>t.path.slice(7))),new Set(changes.keys()))
  const pending=new Set(changes.keys())
  const generated=[]
  for(const {path,design,lod,count,motion,duration,frames} of designs(ref,'sim-121')){
    if(!pending.delete(path))continue
    const {old,next}=changes.get(path)
    const bytes=motion?writeSCA(frames,duration,motion):writeSCM(design,surface(design,lod,count),count)
    assert(bytes.equals(motion?encodeClip(next):encodeMesh(next)),path)
    generated.push([path,bytes.length,sha(bytes)])
    if(!motion){
      assert.deepEqual({...next,joints:old.joints},old)
      const changed=next.joints.flatMap((joint,i)=>JSON.stringify(joint)===JSON.stringify(old.joints[i])?[]:[i])
      const points=[...table('T618/inputs'),...table('T620/inputs')]
        .filter(r=>r.id===design.id&&r.bindExact==='0')
      assert.deepEqual(changed,points.map(r=>+r.slot))
      const parents=changed.filter(n=>old.joints[n][1]!==next.joints[n][1])
      if(parents.length>1)for(const n of parents){
        assert.throws(()=>encodeMesh({...next,joints:next.joints.with(n,old.joints[n])}))
      }
    }else if(path.startsWith('/units/ual0303/')){
      const names=table('T617/controls').filter(r=>r.trackExact==='0').map(r=>r.selector)
      assert.deepEqual({...next,tracks:old.tracks},old)
      assert.deepEqual(next.tracks.map(r=>r[0]),old.tracks.map(r=>r[0]))
      assert.deepEqual(new Set(next.tracks.filter((track,n)=>
        JSON.stringify(track)!==JSON.stringify(old.tracks[n])).map(r=>r[0])),new Set(names))
    }else{
      assert.deepEqual({...next,tracks:next.tracks.slice(0,old.tracks.length)},old)
      const added=[...table('T618/inputs'),...table('T620/inputs')]
        .filter(r=>path.startsWith('/units/'+r.id+'/')&&r.status==='moving')
      assert.deepEqual(next.tracks.slice(old.tracks.length).map(r=>r[0]),added.map(r=>r.selector))
    }
  }
  assert.equal(pending.size,0)
  generated.sort(([a],[b])=>a<b?-1:1)
  assert.deepEqual(generated,files.map(r=>[r.path.slice(7),+r.bytes,r.sha256]))
  for(const set of ['T617','T618','T620']){
    const full=table(set+'/layers').filter(r=>r.arm==='full')
    const paths=new Set(full.map(r=>r.path??'/units/ual0303/ual0303_awalk.sca'))
    const rows=generated.filter(([path])=>paths.has(path))
    assert.equal(rows.length,paths.size)
    assert.equal(sha(JSON.stringify(rows)+'\n'),full[0].layer)
  }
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

test('T621 signs, selector case, rest, parents and every channel match the measured inputs',()=>{
  const controls=[...table('T617/controls'),...table('T618/inputs'),...table('T620/inputs')]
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

test('T621 preserves the absence of shared UAA0310 bindings and the unobserved gun slot',()=>{
  const mesh=encodeMesh(find('meshes','/units/uaa0310/uaa0310_lod0.scm'))
  const names=model(mesh).map(p=>p.name)
  const action=clip(encodeClip(changes.get('/units/uab2204/uab2204_aactivate.sca').next))
  assert.deepEqual(action.tracks.filter(t=>names.includes(t)),[])
  for(const r of table('T618/shared')){
    assert.equal(sha(mesh),r.sharedModelSHA256)
    assert.equal(names.indexOf(r.selector),+r.wouldAlsoBind)
  }
  assert.equal(names[9],'Lug9')
  assert(!action.tracks.includes('Lug9'))
  assert(!action.tracks.includes('Floatation'))
})

test('T621 rejects a mixed layout or action, including one altered shared claw sample',()=>{
  const plan=damagePointInputs(read)
  assert.deepEqual([plan.bindings.length,plan.anchors.length,plan.reads.size,plan.values.length],[35,33,5,34])
  const mutate=(name,change)=>damagePointInputs((key,root)=>{
    const rows=read(key,root)
    return key===name?change(rows):rows
  })
  for(const file of ['T617/controls','T618/inputs','T620/inputs']){
    const moving=r=>r.status==='moving'&&r.trackExact==='0'
    assert.throws(()=>mutate(file,rows=>rows.filter(r=>!moving(r))))
    assert.throws(()=>mutate(file,rows=>rows.concat(rows.find(moving))))
    for(const field of ['parent','selector','scale','duration','restXYZ_WXYZ','refSha256','bindExact']){
      assert.throws(()=>mutate(file,rows=>{
        const i=rows.findIndex(moving)
        return rows.with(i,{...rows[i],[field]:'wrong'})
      }))
    }
  }
  assert.throws(()=>mutate('T620/channels',rows=>rows.map(r=>
    r.group==='437'&&r.slot==='23'?{...r,Y:'00000000'}:r)),/Conflicting/)
  assert.throws(()=>mutate('T618/inputs',rows=>rows.map(r=>
    r.group==='58'&&r.slot==='6'?{...r,track:'6'}:r)),/motion/)
})
