import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { clip } from '../../spec/v2/evaluate.mjs'
import { decode } from './weapon-models.mjs'

export function checkActionChanges(before,now,plan,actions,renames=new Map()) {
  for(const [path,bindings] of Map.groupBy(plan.bindings,r=>r.clip)){
    const c=clip(now.bytes(path))
    const group=plan.sources.get(path), action=actions.get(group)
    assert.equal(c.frames,+action.frames)
    assert.equal(c.seconds,decode(action.secondsBits)[0])
    const prev=before.bytes(path)
    const old=prev ? clip(prev) : null
    const byName=new Map(bindings.map(b=>[b.name,b.sha256]))
    const order=(old?.tracks??[]).map(name=>renames.get(group+'/'+name)??name)
    assert.deepEqual(c.tracks,[...order,...bindings.map(r=>r.name).filter(n=>!order.includes(n))],path)
    for(const [index,name] of c.tracks.entries()){
      const samples=Buffer.alloc(c.frames*28)
      for(let i=0;i<c.frames;i++){
        const row=c.key(index,i)
        if(!byName.has(name))assert.deepEqual(row,old.key(index,i))
        row.forEach((x,k)=>samples.writeFloatLE(x,i*28+k*4))
      }
      if(byName.has(name))assert.equal(hash('sha256',samples),byName.get(name),path+' '+name)
    }
  }
}
