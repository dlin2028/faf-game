import assert from 'node:assert/strict'
import {edition} from '../../../forms/editions.mjs'
import {encodeMesh} from '../../../forms/reproduction/reproduce.mjs'

function matrix([w,x,y,z],position) {
  const norm=Math.hypot(w,x,y,z)
  const [a,b,c,d]=[w,x,y,z].map(v=>v/norm)
  const rows=[
    [1-2*(c*c+d*d),2*(b*c-a*d),2*(b*d+a*c)],
    [2*(b*c+a*d),1-2*(b*b+d*d),2*(c*d-a*b)],
    [2*(b*d-a*c),2*(c*d+a*b),1-2*(b*b+c*c)],
  ]
  const inverse=[0,1,2].map(i=>-rows.reduce((s,r,k)=>s+r[i]*position[k],0))
  return [...rows.flatMap(r=>[...r,0]),...inverse,1]
}

function encode(mesh) {
  const bytes=encodeMesh(mesh)
  for(const i of [13,15]){
    const [,parent,rest,,,q]=mesh.joints[i]
    if(q[2]===0 && q[3]===0)continue
    const half=mesh.joints[parent][3]/2
    const u=Math.cos(half),v=Math.sin(half),[a,b,c,d]=q
    const world=[u*a-v*b,u*b+v*a,u*c-v*d,u*d+v*c]
    const at=bytes.readUInt32LE(8)+108*i
    matrix(world,rest).forEach((n,k)=>bytes.writeFloatLE(n,at+4*k))
  }
  return bytes
}

function set(mesh,slot,position,q){
  const joint=mesh.joints[slot]
  assert.equal(joint[0],slot===13?'Center_Muzzle':'Attachpoint01')
  assert.equal(joint[1],0)
  assert.ok(!mesh.joints.some(t=>t[1]===slot))
  joint[2]=joint[4]=position.map(v=>Math.fround(v/.04))
  if(q){
    const length=Math.hypot(...q)
    joint[5]=q.map(v=>Math.fround(v/length))
  }
  joint[3]=2*Math.atan2(joint[5][1],joint[5][0])
}

function share(mesh,i,[x,y,z]){
  const joint=mesh.joints[i],parent=mesh.joints[4]
  assert.deepEqual(parent[2],[0,0,0])
  const norm=Math.hypot(...parent[5])
  const [u,v]=parent[5].map(n=>n/norm)
  const c=u*u-v*v,s=2*u*v
  joint[1]=4
  joint[4]=[x,c*y+s*z,c*z-s*y].map(n=>Math.fround(n/.04))
  const [a,b,d,e]=joint[5],len=Math.hypot(...joint[5])
  joint[5]=[u*a+v*b,u*b-v*a,u*d+v*e,u*e-v*d].map(n=>Math.fround(n/len))
  derive(mesh,i)
}

function derive(mesh,i){
  const joint=mesh.joints[i],parent=mesh.joints[joint[1]]
  const [h,k,m]=joint[4],angle=parent[3],C=Math.cos(angle),S=Math.sin(angle)
  joint[2]=[h,C*k-S*m,S*k+C*m]
  joint[3]=angle+2*Math.atan2(joint[5][1],joint[5][0])
}

export function proposals(){
  const {meshes}=edition('sim-31')
  const base=JSON.parse(meshes.split('\n').find(line=>line.startsWith('{"path":"/units/uaa0310/uaa0310_lod0.scm"')))
  assert.deepEqual(base.joints[0].slice(2),[[0,0,0],0,[0,0,0],[1,0,0,0]])
  const [a,b,c,d]=Array.from({length:4},()=>structuredClone(base))
  for(const model of [a,c])set(model,13,[0,1.2241,0])
  const aft=[0,.205219,-9.228081]
  for(const model of [b,c])set(model,15,aft,[0,0,1,0])
  set(d,13,[0,1.2241006,0],[.707107008,.707106590,1.15202269e-7,-1.15202347e-7])
  set(d,15,aft,[2.38418551e-7,1.94707269e-7,1,2.79000943e-7])
  const e=structuredClone(d)
  share(e,13,[0,1.2241006,0])
  share(e,15,aft)
  const f=structuredClone(e)
  f.joints[13][5][3]+=2**-47
  f.joints[15][5][0]-=2**-46
  f.joints[15][5][1]-=2**-46
  f.joints[15][4][2]+=2**-16
  for(const slot of [13,15])derive(f,slot)
  const g=structuredClone(f)
  g.joints[15][4][2]+=2**-15
  derive(g,15)
  return {S31:encode(base),K01:encode(a),K02:encode(b),K03:encode(c),K04:encode(d),
    K05:encode(e),K06:encode(f),K07:encode(g)}
}
