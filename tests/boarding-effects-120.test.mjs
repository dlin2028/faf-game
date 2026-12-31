import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { designs } from '../generators/models.mjs'
import { writeSCA, writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { boardingEffectInputs } from '../generators/model/consumer-controls.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { clip, model } from '../spec/v2/evaluate.mjs'
import { inventory, scaled } from './helpers/attachment-frames.mjs'
import { decode, ref, table } from './helpers/weapon-models.mjs'

const sha=data=>hash('sha256',data)
const read=(name,fixtures)=>fixtures?table(name):inventory(name)
const current=edition('sim-120'),before=edition('sim-119')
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

test('T614 both encoders reproduce the three diagnostic layers and only those seven files',()=>{
  const files=table('../../reproduction/sim-120-changes')
  assert.equal(changes.size,7)
  assert.deepEqual(new Set(files.map(t=>t.path.slice(7))),new Set(changes.keys()))
  const pending=new Set(changes.keys())
  const generated=[]
  for(const {path,design,lod,count,motion,duration,frames} of designs(ref,'sim-120')){
    if(!pending.delete(path))continue
    const {old,next}=changes.get(path)
    const bytes=motion?writeSCA(frames,duration,motion):writeSCM(design,surface(design,lod,count),count)
    assert(bytes.equals(motion?encodeClip(next):encodeMesh(next)),path)
    generated.push([path,bytes.length,sha(bytes)])
    if(!motion){
      assert.deepEqual({...next,joints:old.joints},old)
      const changed=next.joints.flatMap((joint,i)=>JSON.stringify(joint)===JSON.stringify(old.joints[i])?[]:[i])
      assert.deepEqual(changed,design.id==='url0401'?[1,3,12,13,16,17,18,19,22,23,30,33,34]:[30,32,34])
      for(const n of changed){
        if(old.joints[n][1]===next.joints[n][1])continue
        assert.throws(()=>encodeMesh({...next,joints:next.joints.with(n,old.joints[n])}))
      }
    }else if(path.startsWith('/units/url0001/')){
      assert.deepEqual({...next,tracks:old.tracks},old)
      assert.deepEqual(old.tracks.slice(7,9).map(r=>r[0]),['Left_Footprint','Right_Footprint'])
      assert.deepEqual(next.tracks.map(r=>r[0]),old.tracks.filter((_,n)=>n!==7&&n!==8).map(r=>r[0]))
      assert.deepEqual(next.tracks[0],old.tracks[0])
      assert.deepEqual(next.tracks.slice(7),old.tracks.slice(9))
    }else{
      assert.deepEqual({...next,tracks:next.tracks.slice(0,old.tracks.length)},old)
    }
  }
  assert.equal(pending.size,0)
  generated.sort(([a],[b])=>a<b?-1:1)
  assert.deepEqual(generated,files.map(r=>[r.path.slice(7),+r.bytes,r.sha256]))
  const takeoff=table('T607/interventions').find(t=>t.profile==='full')
  const moving=table('T611/arms').find(t=>t.arm==='moving')
  const rider=table('T612/arms').find(t=>t.arm==='full')
  for(const [start,end,expected] of [[0,1,takeoff.overlay],[1,3,rider.layer],[3,7,moving.layer]]){
    assert.equal(sha(JSON.stringify(generated.slice(start,end))+'\n'),expected)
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

test('T614 signed local keys agree at each bound slot including existing walk and absent footprints',()=>{
  const controls=[...table('T611/controls'),...table('T612/controls')]
  const takeoff=table('T607/ura0104-193-lift-inputs')
  const actions=new Map(inventory('actions').map(r=>[r.group,r.clip]))
  const find=(key,path)=>JSON.parse(current[key].split('\n').find(s=>s.includes(path)))
  for(const [group,rows] of Map.groupBy(controls,r=>r.group)){
    const id=rows[0].id
    const rig=model(encodeMesh(find('meshes','/units/'+id+'/'+id+'_lod0.scm')))
    const action=clip(encodeClip(find('clips',actions.get(group))))
    for(const r of rows){
      const point=rig[+r.slot]
      assert.equal(point.name,r.selector==='-'?'Lug'+r.slot:r.selector)
      assert.equal(point.parent,+r.parent)
      assert.deepEqual(point.rest,decode(r.restXYZ_WXYZ))
      assert.deepEqual(scaled(id,point.rest),decode(r.scaledXYZ_WXYZ))
      assert.equal(action.frames,+r.frames)
      const digest=trackHash(action,point.name)
      if(r.status==='rest'&&r.trackExact==='0')assert.deepEqual([group,r.slot,digest],['262','24','-'])
      else assert.equal(digest,r.refSha256,group+'/'+r.slot)
    }
  }
  const flight=clip(encodeClip(changes.get(takeoff[0].clip).next))
  assert.deepEqual(flight.tracks.slice(-5),takeoff.map(r=>r.selector))
  for(const r of takeoff)assert.equal(trackHash(flight,r.selector),r.refSha256)
  assert(!flight.tracks.includes(table('T604/ura0104-193-lift-remove')[0].selector))
})

test('T614 missing parents, conflicting bindings and a fabricated footprint channel stop generation',()=>{
  const plan=boardingEffectInputs(read)
  assert.deepEqual([plan.bindings.length,plan.anchors.length,plan.reads.size],[37,16,5])
  const mutate=(file,edit)=>boardingEffectInputs((key,fixtures)=>{
    const rows=read(key,fixtures)
    return key===file?edit(rows):rows
  })
  for(const key of ['T611','T612']){
    const slot=r=>r.status==='moving'&&r.trackExact==='0'
    const source=key+'/controls'
    assert.throws(()=>mutate(source,rows=>rows.filter(t=>!slot(t))))
    assert.throws(()=>mutate(source,rows=>rows.concat(rows.find(slot))))
    for(const col of ['parent','selector','scale','duration','restXYZ_WXYZ','refSha256','bindExact']){
      assert.throws(()=>mutate(source,rows=>{
        const i=rows.findIndex(slot)
        return rows.with(i,{...rows[i],[col]:'wrong'})
      }))
    }
    assert.throws(()=>mutate(key+'/channels',rows=>rows.concat(rows)))
  }
  assert.throws(()=>mutate('T612/controls',rows=>rows.map(t=>t.group==='239'&&t.slot==='23'?{...t,track:'8'}:t)),/foot channel/)
  assert.throws(()=>mutate('T607/ura0104-193-lift-inputs',rows=>rows.slice(1)),/event/)
})
