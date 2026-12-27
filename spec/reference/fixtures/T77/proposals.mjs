import assert from 'node:assert/strict'
import {edition} from '../../../forms/editions.mjs'

const directZ=[1.43849,1.43852,.01058,.01062,-1.42824,-1.4282]
const front=[1.062671,1.062672,1.062671]
const rightZ=[1.438492,.010585,-1.428241]
const leftZ=[.738528,-.689377,-.728203]

function change(mesh,i,parent,offset) {
  const joint=mesh.joints[i]
  assert.equal(joint[1],0)
  assert.equal(joint[3],0)
  assert.deepEqual(joint[5],[1,0,0,0])
  assert.ok(!mesh.joints.some(j=>j[1]===i))
  assert.ok(parent<i)
  joint[1]=parent
  joint[4]=offset.map(v=>Math.fround(v/.07))
  joint[2]=joint[4].map((v,k)=>mesh.joints[parent][2][k]+v)
}

export function proposals() {
  const path='/units/urb0304/urb0304_lod0.scm'
  const line=edition('sim-30').meshes.split('\n').find(l=>l.startsWith('{"path":"'+path+'"'))
  const base=JSON.parse(line)
  const [p1,p2,p3,p4]=Array.from({length:4},()=>structuredClone(base))
  for(const mesh of [p3,p4]){
    change(mesh,2,0,[-.84,1.5,.7])
    change(mesh,3,0,[-.84,1.5,-.7])
  }
  change(p4,4,0,[.875,1.5,0])
  for(let i=0;i<6;i++){
    const slot=25+i,pair=i>>1,left=i%2===1
    const expected='Gate0'+(pair+1)+(left?'_Left_FX':'_Right_FX')
    assert.equal(base.joints[slot][0],expected)
    change(p1,slot,0,[left?-.75:.75,1.5+.125*pair,1-pair])
    change(p2,slot,0,[left?-.997643:1.062672,1.686644,directZ[i]])
    if(left) {
      for(const mesh of [p3,p4])
        change(mesh,slot,pair===2?3:2,[-.157642,.186644,leftZ[pair]])
    } else {
      change(p3,slot,0,[front[pair],1.686644,rightZ[pair]])
      change(p4,slot,4,[front[pair]-.875,.186644,rightZ[pair]])
    }
  }
  return {S30:base,P1:p1,P2:p2,P3:p3,P4:p4}
}
