import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash} from 'node:crypto'
import {read} from '../T33/revision.mjs'
import {proposals} from './proposals.mjs'

const pins=read(import.meta.url,'models')
const models=proposals()
const base=models.S31
const start=base.readUInt32LE(8)
const vertex=base.readUInt32LE(16)
const joint=(bytes,i)=>bytes.subarray(start+i*108,start+i*108+108)

test('sim-31 and all seven alternatives reproduce the screened model identities',()=>{
  assert.deepEqual(pins.map(p=>p.label),['S31','K01','K02','K03','K04','K05','K06','K07'])
  assert.deepEqual(Object.keys(models),pins.map(p=>p.label))
  for(const {label,sha256} of pins)
    assert.equal(createHash('sha256').update(models[label]).digest('hex'),sha256,label)
})

test('only the two independent unweighted controls change',()=>{
  const allowed={S31:[],K01:[13],K02:[15],K03:[13,15],K04:[13,15],K05:[13,15],K06:[13,15],K07:[13,15]}
  for(let i=0;i<base.readUInt32LE(24);i++)assert.ok(![13,15].includes(base[vertex+68*i+64]))
  for(const [label,b] of Object.entries(models)){
    assert.deepEqual(b.subarray(0,start),base.subarray(0,start))
    assert.deepEqual(b.subarray(vertex),base.subarray(vertex))
    const changed=[]
    for(let i=0;i<(vertex-start)/108;i++){
      const a=joint(b,i),old=joint(base,i)
      if(!a.equals(old))changed.push(i)
      assert.equal(a.readUInt32LE(92),old.readUInt32LE(92))
      assert.equal(a.readInt32LE(96),['K05','K06','K07'].includes(label)&&[13,15].includes(i)?4:old.readInt32LE(96))
    }
    assert.deepEqual(changed,allowed[label])
  }
  assert.deepEqual(joint(models.K03,13),joint(models.K01,13))
  assert.deepEqual(joint(models.K03,15),joint(models.K02,15))
})

function rotate(q,v) {
  const [w,...u]=q.map(x=>x/Math.hypot(...q))
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
  const r=cross(u,v),s=cross(u,r)
  return v.map((x,i)=>x+2*(w*r[i]+s[i]))
}

function project(bytes,i,v) {
  if(i===-1)return v
  const b=joint(bytes,i)
  const local=Array.from({length:7},(_,j)=>b.readFloatLE(64+j*4))
  const next=rotate(local.slice(3),v).map((x,j)=>x+local[j])
  return project(bytes,b.readInt32LE(96),next)
}

test('the bind inverts the complete control chain on a frame and its origin',()=>{
  for(const b of Object.values(models))for(const i of [13,15]){
    const control=joint(b,i)
    for(const input of [[0,0,0],[1,0,0],[0,1,0],[0,0,1]]){
      const world=[...project(b,i,input),1]
      for(const [axis,expected] of [...input,1].entries()){
        const recovered=world.reduce((sum,x,j)=>sum+x*control.readFloatLE(16*j+4*axis),0)
        assert.ok(Math.abs(recovered-expected)<.00004,axis+' '+recovered)
      }
    }
  }
})
