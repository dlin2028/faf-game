import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { table } from '../tools/differential/tables.mjs'
import { audit } from '../spec/v2/attachments.mjs'
import { clip } from '../spec/v2/evaluate.mjs'
import { simulationFrames, inventory, controls } from './helpers/attachment-frames.mjs'

const fixtures=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const rows=name=>fixtures('T613/'+name)
const digest=b=>hash('sha256',b)
const byGroup=a=>new Map(a.map(t=>[t.group,t]))
const sources=byGroup(rows('sources'))
const actions=byGroup(inventory('actions'))

test('T613 binds mixed-provider statuses to the generated action and numeric model slot',()=>{
  const {bytes}=simulationFrames('sim-119')
  const expectations=new Map(inventory('channels').map(r=>[r.group+'/'+r.slot,r]))
  const framePins=new Map(inventory('mixed-119').map(r=>[r.group+'/'+r.slot,r]))
  const published=rows('bindings')
  const plans=new Map()
  const tally={}
  assert.equal(sources.size,27)
  assert.equal(new Set([...sources.values()].map(t=>t.id)).size,13)
  assert.equal(published.length,247)
  assert.equal(framePins.size,published.length)
  for(const [group,r] of sources){
    const action=actions.get(group),raw=bytes(action.clip)
    assert.deepEqual([r.id,r.frames,r.secondsBits,r.sim119ActionSHA256],
      [action.id,action.frames,action.secondsBits,digest(raw)])
    assert.equal(controls[r.id].length,+r.slots)
    const plan=clip(raw)
    assert.equal(plan.frames,+r.frames)
    plans.set(group,plan)
  }
  for(const r of published){
    const {group,slot,id}=r,key=group+'/'+slot
    const v=expectations.get(key),p=framePins.get(key),model=controls[id][+slot]
    assert(p&&v&&model,key)
    assert.equal(p.pin,sources.get(group).sim119ActionSHA256)
    assert.equal(sources.get(group).id,id)
    assert.deepEqual([model.selector,model.parent,r.reference,r.refSha256],
      ['-',r.parent,v.reference,v.refSha256])
    assert.equal(r.referenceTrack==='-1',r.refSha256==='-')
    const action=plans.get(group),i=+r.sim119Track
    assert(i>=-1&&i<action.tracks.length)
    if(i===-1)assert.equal(r.sim119Sha256,'-')
    else{
      const b=Buffer.alloc(action.frames*28)
      for(let frame=0;frame<action.frames;frame++)
        action.key(i,frame).forEach((v,j)=>b.writeFloatLE(v,frame*28+4*j))
      assert.equal(digest(b),r.sim119Sha256)
    }
    const kind=r.sim119Sha256===r.refSha256 ? i===-1?'none':'exact':'omitted'
    if(kind==='omitted')assert.equal(i,-1)
    assert.equal(r.comparison,kind)
    assert.equal(p.comparison,kind)
    tally[kind]=(tally[kind]??0)+1
    framePins.delete(key)
  }
  assert.equal(framePins.size,0)
  assert.deepEqual(tally,{exact:102,none:132,omitted:13})
  const original=audit(bytes)
  assert.equal(original.records.filter(t=>t.differing).length,196)
  assert.deepEqual(original.actions.channels,{exact:8101,none:2943,omitted:1468,different:482,extra:18})
  for(const [group,r] of sources){
    const q=original.channelByGroup.get(group)
    assert.equal(q.filter(s=>s==='exact').length,+r.totalExact)
    assert.equal(q.filter(s=>s==='none').length,+r.totalNone)
    assert.equal(q.filter(s=>!['exact','none'].includes(s)).length,+r.remaining)
  }
  const path=actions.get('170').clip
  const control=Buffer.from(bytes(path))
  control[control.length-4]^=1
  const changed=audit(p=>p===path?control:bytes(p))
  assert.equal(changed.channelByGroup.get('170').filter(t=>t==='unobserved').length,16)
  assert.equal(original.channelByGroup.get('170').filter(t=>t==='exact').length,78)
  assert.deepEqual(changed.overview,original.overview)
  assert.deepEqual(changed.requests,original.requests)
})

test('The T613 access evidence reuses 146 T606 recordings without inferring playback',()=>{
  const trials=new Map(fixtures('T606/recordings').map(r=>[r.id,r.replaySHA256]))
  const list=rows('reads')
  assert.equal(list.length,sources.size)
  assert.equal(new Set(list.map(r=>r.group)).size,27)
  let n=0
  const all=new Set()
  for(const r of list){
    const ids=r.recordingIds.split(','),s=sources.get(r.group)
    assert.equal(s.id,r.id)
    assert.equal(s.T606Heads,r.cases)
    assert.equal(new Set(ids).size,+r.cases)
    assert.equal(ids.length,+r.cases)
    n+=ids.length
    const measured=ids.map(id=>{
      assert(trials.has(id))
      all.add(id)
      return id+'\t'+trials.get(id)+'\n'
    })
    assert.equal(digest(measured.join('')),r.orderedReplayHashesSHA256)
  }
  assert.equal(n,182)
  assert.equal(all.size,146)
  assert.equal(sources.get('170').T606Heads,'50')
  const unbound=rows('unbound')
  assert.equal(unbound.length,11)
  assert.deepEqual(unbound.filter(r=>r.group==='170').map(r=>[r.side,r.track]),[['reference','61']])
})
