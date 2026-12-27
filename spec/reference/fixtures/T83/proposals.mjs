import assert from 'node:assert/strict'
import {edition} from '../../../forms/editions.mjs'
import {encodeMesh} from '../../../forms/reproduction/reproduce.mjs'
import {controls,world} from '../T82/frame.mjs'

export const terminals=[14,15,17,18]
const scale=.085
const normalize=q=>q.map(v=>v/Math.hypot(...q))

// Add the common operating pitch only for gameplay predictions.
export function operating(bytes,slot,pitch){
  const chain=controls(bytes,slot)
  for(const node of chain.slice(0,-1))assert.deepEqual(node.rotation,[1,0,0,0])
  chain.at(-2).rotation=pitch
  return chain
}

function design(bytes,slot,ship,pitch,target){
  const parent=operating(bytes,slot,pitch).slice(0,-1)
  const pivot=world(parent,ship,scale)
  const [x,y,z]=target.slice(0,3).map((v,i)=>v-pivot[i])
  const [a,b]=normalize(pitch)
  const c=a*a-b*b,s=-2*a*b
  const local=[x,c*y-s*z,s*y+c*z].map(t=>Math.fround(t/scale))
  const [w,i,j,k]=normalize(target.slice(3))
  const rotation=[a*w+b*i,a*i-b*w,a*j+b*k,a*k-b*j].map(Math.fround)
  return {local,rotation}
}

export function proposals(ship,pitch,targets){
  assert.deepEqual(ship.slice(3),[1,0,0,0])
  assert.deepEqual(pitch.slice(2),[0,0])
  assert.equal(targets.length,4)
  const needle='"/units/xes0307/xes0307_lod0.scm"'
  const lines=edition('sim-31').meshes.split('\n').filter(line=>line.includes(needle))
  assert.equal(lines.length,1)
  const original=JSON.parse(lines[0])
  const S31=encodeMesh(original)
  const vertices=S31.readUInt32LE(16)
  const count=S31.readUInt32LE(24)
  for(let i=0;i<count;i++)assert.ok(!terminals.includes(S31[vertices+i*68+64]))
  const choices=terminals.map((slot,i)=>design(S31,slot,ship,pitch,targets[i]))
  function subset(indices){
    const mesh=structuredClone(original)
    for(const i of indices){
      const slot=terminals[i]
      const joint=mesh.joints[slot],parent=mesh.joints[joint[1]]
      assert.equal(joint[1],i<2?4:6)
      assert.equal(parent[3],0)
      assert.ok(!mesh.joints.some(j=>j[1]===slot))
      const {local,rotation}=choices[i]
      joint[4]=local
      joint[5]=rotation
      joint[2]=parent[2].map((v,k)=>v+local[k])
      joint[3]=rotation
    }
    return encodeMesh(mesh)
  }
  return {S31,Q01:subset([0,1]),Q02:subset([2,3]),Q03:subset([0,1,2,3])}
}
