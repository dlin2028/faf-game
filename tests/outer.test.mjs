import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {edition,changesBetween} from '../spec/forms/editions.mjs'
import {records} from '../spec/reference/audit.mjs'
import {forge} from '../generators/model/forge.mjs'

const f=Math.fround
const prior=edition('sim-25')
const next=edition('sim-26')
const targets=records(readFileSync(new URL('../spec/reference/fixtures/T46/a29-targets.tsv',import.meta.url),'utf8'),'Outer Beacon')
const rows=text=>text.trimEnd().split('\n').filter(Boolean).map(line=>JSON.parse(line))
const previous=new Map(rows(prior.meshes).map(m=>[m.path,m]))
const changes=rows(changesBetween(prior,next))
const markers={
  uaa0203:{8:[0,.188,.152,4]},
  uaa0303:{4:[-.48,0,-.28]},
  uas0202:{13:[.066,.338,.469,5],14:[-.066,.338,.469,5]},
  uas0302:{7:[0,.338,-.2197,4,14],8:[0,.338,.4123,5,15],9:[0,.338,.0163,6,16]},
  uas0304:{7:[0,.25,.46]},
  uea0305:{20:[0,.188,.152,8]},
  ues0302:{45:[.297,.338,.333,20],47:[-.297,.338,.333,21],49:[-.297,.338,-.007,25],51:[.297,.338,-.007,26]},
  ura0203:{1:[0,.005,-.41]},
  ura0302:{4:[-.48,0,-.28]},
  ura0304:{5:[0,-.09,.46],10:[.297,.188,.152,3],11:[.297,.188,.152,3]},
  url0208:{7:[.31,.002,.32]},
  url0309:{8:[.31,.002,.32]},
  xaa0305:{10:[0,.188,.152,4]},
  xaa0306:{2:[-.48,0,-.28]},
  xra0305:{7:[0,.005,-.41],9:[0,.188,.152,4]},
  xsa0302:{3:[.31,.005,-.41]},
  xsl0303:{7:[0,.65,.2366,2,15]}
}

test('only the measured slots, their muzzle parents, fixed panels and specified deck and bores change',()=>{
  assert.equal(targets.length,26)
  const paths=Object.keys(markers).flatMap(id=>[0,...(['uas0302','ura0203'].includes(id)?[1]:[])]
    .map(level=>'/units/'+id+'/'+id+'_lod'+level+'.scm'))
  assert.deepEqual(changes.map(m=>m.path),paths)
  const released={}
  for (const mesh of changes) {
    const {path,scale,detail}=mesh,id=path.split('/')[2]
    const {joints,parts}=previous.get(path)
    const expect=structuredClone(previous.get(path))
    const owner={beam:6,block:4,round:5,plate:5}
    for(const [i,[x,y,z,p=0,tip]] of Object.entries(markers[id])) {
      const name=targets.find(t=>t.unit===id&&t.index===i).selector
      assert.equal(joints[i][0],'Lug'+i)
      const rest=[x,y,z].map((v,k)=>f(v*scale[k]))
      const local=rest.map((v,k)=>f(v-joints[p][2][k]))
      expect.joints[i]=[name,p,rest,0,local,[1,0,0,0]]
      for (const part of expect.parts) {
        const at=owner[part[0]]
        assert.ok(at)
        if (part[at]===+i) {
          released[id]=(released[id]??0)+1
          part[at]=0
        }
      }
      if (!tip) continue
      const muzzle=expect.joints[tip]
      if (muzzle) {
        assert.equal(muzzle[1],p)
        muzzle[1]=+i
        muzzle[4]=muzzle[4].map((v,k)=>f(v-local[k]))
        assert.deepEqual(muzzle[4].map((v,k)=>f(f(joints[p][2][k]+local[k])+v)),
          joints[tip][4].map((v,k)=>f(joints[p][2][k]+v)))
      }
      const rounds=expect.parts.filter(part=>part[0]==='round'&&part[5]===p&&part[1][1]===part[2][1])
      assert.equal(rounds.length,detail?1:3)
      for (const part of rounds) part[5]=+i
      assert.equal(parts.filter(part=>part[0]==='beam'&&part[6]===p).length,1)
    }
    if (id==='uas0302') {
      expect.parts.splice(3,1,...[-1,1].map(s=>['block',[s*.162,.274,-.04],[.196,.202,.405],0,0,.742,.19,[-s*.041796,-.04],0]))
    }
    assert.deepEqual(mesh,expect,path)
  }
  assert.deepEqual(released,{uaa0303:6,uas0302:4,ura0203:7,ura0302:4,ura0304:4,xaa0306:6,xra0305:4})
})

function geometry(mesh) {
  const {scale:dims,joints,detail,parts}=mesh
  const bones=joints.map(([name,parent,rest,,local])=>({name,parent,rest,local}))
  const g=forge({dims,bones,id:mesh.path.split('/')[2],seed:0},detail,bones.length)
  for(const [op,...args] of parts) g[op==='round'?'cylinder':op](...args)
  return g.finish()
}

function visible(mesh, geom, slot, travel, fromAft=0) {
  const {vertices:v,indices:ii}=geom, [sx,sy,sz]=mesh.scale
  const triangles=[]
  for(let i=0;i<ii.length;i+=3) {
    const y0=mesh.path.includes('uas0302')?.338:.65
    const points=ii.slice(i,i+3).map(n=>[v[17*n]/sx,v[17*n+1]/sy,v[17*n+2]/sz+(v[17*n+16]===slot?travel:0)+fromAft*(v[17*n+1]-sy*y0)/sz])
    const [a,b,c]=points
    const z=points.map(p=>p[2]),x=points.map(p=>p[0])
    if(Math.min(...x)>.004 || Math.max(...x)<.004) continue
    const det=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2])
    if(Math.abs(det)>1e-12) triangles.push({a,b,c,det,skin:v[17*ii[i]+16],lo:Math.min(...z),hi:Math.max(...z)})
  }
  const hits=[]
  const targets=triangles.filter(t=>t.skin===slot)
  const start=Math.floor(Math.min(...targets.map(t=>t.lo))*1e4)
  const end=Math.ceil(Math.max(...targets.map(t=>t.hi))*1e4)
  for(let k=start;k<=end;k++) {
    const z=k*.0001
    let depth=-Infinity,owner
    for(const {a,b,c,det,skin,lo,hi} of triangles) {
      if(z<lo || z>hi) continue
      const u=((.004-a[0])*(c[2]-a[2])-(c[0]-a[0])*(z-a[2]))/det
      const w=((b[0]-a[0])*(z-a[2])-(.004-a[0])*(b[2]-a[2]))/det
      if(u<0 || w<0 || u+w>1) continue
      const y=a[1]+u*(b[1]-a[1])+w*(c[1]-a[1])
      if(y>depth) { depth=y; owner=skin }
    }
    if(owner===slot) hits.push(k)
  }
  return hits.length ? [hits[0]/1e4,hits.at(-1)/1e4] : []
}

test('each moving bore is visible from above and recedes independently from the rear',()=>{
  assert.equal(changes.filter(m=>/\/(uas0302|xsl0303)\//.test(m.path)).length,3)
  for (const mesh of changes) {
    const id=mesh.path.split('/')[2]
    if (!['uas0302','xsl0303'].includes(id)) continue
    const geom=geometry(mesh)
    const slots=Object.keys(markers[id]).map(Number)
    for(const slot of slots) {
      const hits=(travel,view=0)=>visible(mesh,geom,slot,travel,view)
      assert.ok(hits(0).length&&hits(-.01).length)
      assert.ok(Math.abs(hits(0,1)[1]-hits(-.01,1)[1]-.01)<.0002)
      const offset=i=>i<0?0:offset(mesh.joints[i][1])+(i===slot?-.01:0)
      for(const s of slots) {
        const [,,,p,t]=markers[id][s]
        assert.equal(offset(p),0)
        if(t<mesh.joints.length) assert.equal(offset(t),s===slot?-.01:0)
      }
    }
  }
})
