import assert from 'node:assert/strict'
import {edition} from '../../../forms/editions.mjs'

const d=2**-24
const turn=[Math.SQRT1_2,-Math.SQRT1_2]
const lower=[1-d,d]
const middle=[0,1.2761173,0]
const proposalsById={
  S01:['ueb0304',turn],
  S02:['ueb0304',turn,[.000017,.17475,0]],
  S03:['urb4201',[1,0],[1,0]],
  S04:['urb4201',[1,0],lower],
  S05:['xrb2308',[1,d]],
  S06:['xrb2308',lower],
  S07:['xrb2308',[1-d,-d]],
  S08:['xrb2308',[1,-d]],
  S09:['urb4201',lower,[1,0]],
}
const rotation=([w,x])=>[Math.fround(w),Math.fround(x),0,0]

function place(joints,i,angle,local) {
  const joint=joints[i]
  const parent=joints[joint[1]]
  const [u,v,r]=parent?.[2]??[0,0,0]
  const a=parent?.[3]??0
  const c=Math.cos(a),s=Math.sin(a)
  joint[4]=local.map(Math.fround)
  joint[5]=rotation(angle)
  const [x,y,z]=joint[4]
  joint[2]=[u+x,v+c*y-s*z,r+s*y+c*z]
  joint[3]=a+2*Math.atan2(joint[5][1],joint[5][0])
}

function couple(joints,angle,offset) {
  place(joints,0,angle,offset?offset.map(v=>v/.07):joints[0][4])
  const [w,q]=joints[0][5]
  const a=joints[0][3],c=Math.cos(a),s=Math.sin(a)
  for(const [i,j] of joints.entries()){
    if(j[1]!==0)continue
    assert.deepEqual(j[5],[1,0,0,0])
    const [x,y,z]=j[2].map((v,k)=>v-joints[0][2][k])
    place(joints,i,[w,-q],[x,c*y+s*z,c*z-s*y])
  }
}

export function proposals(){
  const {meshes}=edition('sim-30')
  const models={}
  for(const line of meshes.split('\n')){
    const id=line.match(/"path":"\/units\/(ueb0304|urb4201|xrb2308)\/\1_lod0\.scm"/)?.[1]
    if(id)models[id.toUpperCase()]=JSON.parse(line)
  }
  for(const [label,[id,angle,arg]] of Object.entries(proposalsById)){
    const mesh=structuredClone(models[id.toUpperCase()])
    if(id==='urb4201'){
      assert.equal(mesh.joints[1][0],'Turret')
      assert.equal(mesh.joints[3][0],'Turret_Muzzle')
      place(mesh.joints,1,angle,middle.map(v=>v/.1))
      place(mesh.joints,3,arg,[0,0,0])
    } else couple(mesh.joints,angle,arg)
    models[label]=mesh
  }
  return models
}
