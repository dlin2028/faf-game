import assert from 'node:assert/strict'
import {edition} from '../../../forms/editions.mjs'

const d=2**-24
const I=[1,0], S=[1-d,0], P=[1,d], N=[1,-d]
const coupling=[1-d,Math.SQRT2*d]
const first=[[0,.925,-.04],[.37738,.155,.29],[0,0,.113482]]
const split=[[0,.925,0],[.25,.155,.2509825],[.1273801,0,.1125]]
const shifted=[[-.28,.925,.233],[.2922,.155,.01718221],[.36518007,0,.1133]]
const centered=[[0,.925,-.000008],[.33830997,.154987,.06184562],[.0390701,0,.30164474]]
const trim=[I,S,N,P]
const trials=[
  ['C01',[1-d,-Math.SQRT2*d]],
  ['C02',coupling],
  ['C03',[1,Math.SQRT2*d]],
  ['C06',coupling,first,[I,I,I,I]],
  ['C07',coupling,first,[I,I,I,S]],
  ['C08',coupling,first,[S,I,I,I]],
  ['C09',coupling,split,trim],
  ['C12',coupling,shifted,[P,S,N,I]],
  ['C20',null,centered,trim],
  ['C32',coupling,centered,trim]
]

function recalculate({joints}){
  for (const joint of joints){
    const [,parent,,,[x,y,z],[w,q]]=joint
    const [u,v,r]=joints[parent]?.[2]??[0,0,0]
    const a=joints[parent]?.[3]??0
    const c=Math.cos(a),s=Math.sin(a)
    joint[2]=[u+x,v+c*y-s*z,r+s*y+c*z]
    joint[3]=a+2*Math.atan2(q,w)
  }
}

const rotation=([w,x])=>[Math.fround(w),Math.fround(x),0,0]

export function proposals(){
  const {meshes}=edition('sim-30')
  const base={}
  for (const line of meshes.trimEnd().split('\n')){
    const id=line.match(/"path":"\/units\/(uea0001|xsb2301)\/\1_lod0\.scm"/)?.[1]
    if(id) base[id]=JSON.parse(line)
  }
  assert.equal(base.uea0001.joints.length,2)
  assert.equal(base.xsb2301.joints.length,5)
  const records=new Map([['S30',base]])
  for (const [name,helper,points,angles] of trials){
    const trial=structuredClone(base)
    if(helper){
      trial.uea0001.joints[0][5]=rotation(helper)
      recalculate(trial.uea0001)
    }
    if(points){
      const {joints}=trial.xsb2301
      for (const [i,j] of [0,1,3,4].entries()){
        if(i) joints[j][4]=points[i-1].map(n=>Math.fround(n/.06))
        joints[j][5]=rotation(angles[i])
      }
      recalculate(trial.xsb2301)
    }
    records.set(name,trial)
  }
  return records
}
