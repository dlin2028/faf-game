import assert from 'node:assert/strict'
import {edition} from '../../../forms/editions.mjs'
import {encodeClip} from '../../../forms/reproduction/reproduce.mjs'

const tracks={
  D:['uel0401','aactivate',432,14.366666793823242],
  E:['ues0401','aopen',91,3],
  F:['ues0401','aopen02',93,3.066666603088379]
}

export function diagnostic(){
  const source=edition('sim-32').clips.split('\n')
  const result={}
  for(const [letter,[actor,name,frames,duration]] of Object.entries(tracks)){
    const path='/units/'+actor+'/'+actor+'_'+name+'.sca'
    const matches=source.filter(line=>line.includes('"'+path+'"'))
    assert.equal(matches.length,1)
    const clip=JSON.parse(matches[0])
    const label=actor.toUpperCase()
    assert.equal(clip.path,path)
    assert.equal(clip.frames,frames)
    assert.equal(clip.duration,duration)
    assert.deepEqual(clip.tracks.map(t=>t[0]),[label])
    const previous=encodeClip(clip)
    const zero=[0,0,0,1,0,0,0]
    const variant=encodeClip({...clip,tracks:[[label,Array(frames).fill(zero)]]})
    const start=previous.readUInt32LE(28)+28
    assert.equal(previous.length,start+36*frames)
    assert.equal(variant.length,previous.length)
    assert.ok(previous.subarray(0,start).equals(variant.subarray(0,start)))
    assert.ok(!previous.equals(variant))
    for(let i=0;i<frames;i++){
      const pos=start+36*i
      assert.ok(previous.subarray(pos,pos+8).equals(variant.subarray(pos,pos+8)))
      for(const [j,x] of zero.entries())assert.equal(variant.readFloatLE(pos+8+4*j),x)
    }
    result[letter]={path,previous,variant}
  }
  return result
}
