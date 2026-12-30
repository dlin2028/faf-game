import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { inspectFerry } from '../tools/differential/ferry-observations.mjs'
import { activation } from '../tools/differential/report.mjs'
import { checkLayerPaths } from '../tools/differential/candidate.mjs'
import { rig } from '../generators/model/rig.mjs'
import { surface } from '../generators/model/surface.mjs'
import { writeSCM } from '../generators/model/format.mjs'

const pilot=familyCases('ferryPilot')
test('T445 pairs every ferry carrier with its verified seat routes in a fixed order',()=>{
  const carriers=[]
  for(const [name,digest] of [
    ['ferryPilot','b31e9da63930c85c0662ea1b1c5100d536f5ac9ee37656a02978526b697e6a0b'],
    ['ferryRoster','a3f5c2f76ef37d7b31d74ebbef743338cbf441eebf1e9c59751e36dec3d8f25a']
  ]){
    const cases=familyCases(name)
    const jobs=cases.map(c=>generate(c).job)
    assert.equal(hash('sha256',JSON.stringify(jobs.map(j=>[j.id,j.digest]))),digest)
    for(let i=0;i<jobs.length;i+=2){
      const {id,digest,probe,...a}=jobs[i]
      const {id:other,digest:bDigest,probe:observed,...b}=jobs[i+1]
      assert.equal(id.slice(0,-1)+'p',other)
      assert.notEqual(digest,bDigest)
      assert.deepEqual([probe,observed],[false,true])
      assert.deepEqual(a,b)
      assert.deepEqual([a.rider,a.load,a.dispatch,a.clear,a.cap],['uel0101',10,100,550,600])
      carriers.push([a.carrier,a.routes.length])
      for(const r of a.routes)assert.equal(r.chain[0],0)
    }
  }
  assert.deepEqual(carriers,[['ura0104',16],['uea0203',1],['uaa0104',21],['uaa0107',10],
    ['uea0104',23],['uea0107',9],['ura0107',9],['xea0306',64],['xsa0104',28],['xsa0107',13]])
  for(const change of [{carrier:'uel0101'},{id:'invented'},{seed:0},{dispatch:99},{probe:true}]){
    assert.throws(()=>generate({...pilot[0],...change}))
  }
})

const job=generate(pilot[1]).job
const seat='Right_Attachpoint05'
function example({issue='issued',type=17,release=156,stop=160,returnAt=181}={}){
  const rows=[]
  function add(t,marker){rows.push({tick:String(t),marker})}
  add(5,'spawn|1|ura0104|112|25|80')
  add(5,'spawn|2|uel0101|112|16|84')
  for(let t=5;t<599;t++){
    if(t===41)add(t,'attach|2|'+seat+'|1')
    if(t===release)add(t,'detach|2|'+seat+'|1')
    const live=t>=41&&t<release
    const x=t<110||t>=returnAt?112:stop
    const z=x===112?80:96
    const order=t>100&&t<=550&&issue==='issued'
    const rider=live?[x,19,z]:t<41?[112,16,84]:[stop,16,96]
    add(t,['frame',1,x,20,z,+order,order?type:-1,+live,live,live?1:2,live,
      t>=release&&t<170?'Air':'Land',...rider].join('|'))
    if(live){
      add(t,['body',1,x,20,z,1,0,0,0].join('|'))
      add(t,['body',2,...rider,1,0,0,0].join('|'))
      for(const n of [0,3,7,47])add(t,['socket',1,seat,n,...rider,0,0,1].join('|'))
    }
    if(t===10)add(t,'order|2|load|issued')
    if(t===100)add(t,'order|1|ferry|'+issue)
    if(t===550)add(t,'order|1|clear|issued')
  }
  add(599,'end')
  return rows
}
const inspect=opts=>{
  const rows=example(opts)
  return inspectFerry(job,rows,rows).summary.reference
}

test('T445 loaded departure, release, landing, delivery and return have separate boundaries',()=>{
  const a=inspect({stop:152})
  assert.deepEqual([a.loaded,a.seat,a.samples,a.points,a.queue,a.moved,a.arrived,a.released,
    a.landed,a.delivered,a.returned,a.emptyQueue],
    [true,seat,115,460,{tick:101,first:'17'},110,110,156,170,170,181,551])
  const b=inspect({stop:151.99})
  assert.deepEqual([b.moved,b.arrived,b.released,b.landed,b.delivered,b.returned],
    [110,null,156,170,null,null])
  assert.equal(inspect({returnAt:550}).returned,null)
  assert.equal(inspect({release:550}).released,null)
  for(const opts of [{issue:'missing'},{issue:'failed'},{issue:'rejected'},{type:12},{stop:112},{release:90}]){
    const r=inspect(opts)
    assert.deepEqual([r.moved,r.released,r.delivered,r.returned],[null,null,null,null])
  }
})

test('T445 malformed route, callback, frame and order sequences fail and an unpaired probe earns no credit',()=>{
  const rows=example(),i=rows.findIndex(r=>r.marker.includes(seat+'|47|'))
  const {summary,describe}=inspectFerry(job,rows,rows)
  assert.deepEqual(describe(i).path,[0,3,7,47])
  const events={ferry:summary,byStage:{socket:{rows:460,different:1}}}
  assert.deepEqual(activation({job,events}),[])
  assert.equal(activation({job,events},true).find(r=>r.mechanic==='attachment').state,'different')
  for(const [from,to] of [['|47|','|46|'],['detach|2|'+seat,'detach|2|Unknown'],
      ['attach|2|','attach|1|'],['order|1|ferry','order|1|clear'],['frame|1|','frame|2|']]){
    const copy=structuredClone(rows)
    const row=copy.find(r=>r.marker.includes(from))
    row.marker=row.marker.replace(from,to)
    assert.throws(()=>inspectFerry(job,rows,copy))
  }
  assert.throws(()=>inspectFerry(job,rows.slice(0,-1),rows))
})

test('T445 the new independent marker has a single signed root and a scoped diagnostic read',()=>{
  const path='/meshes/game/ferry_lod0.scm'
  const design=rig(path,'ferry',1)
  assert.equal(design.bones.length,1)
  const [{name,parent,local,rotation}]=design.bones
  assert.deepEqual([name,parent,local,rotation],['Ferry',-1,[0,0,0],[1-2**-24,2**-24,0,0]])
  const model=writeSCM(design,surface(design,0,1),1)
  const row=[path,model.length,hash('sha256',model)]
  checkLayerPaths([row],new Set(),[{job}])
  assert.throws(()=>rig(path,'ferry',2))
  assert.throws(()=>checkLayerPaths([row],new Set(),[{job:{kind:'dive'}}]))
  assert.throws(()=>checkLayerPaths([row],new Set(['content'+path]),[{job}]))
  for(const bad of [[path,model.length+1,row[2]],[path,row[1],'0'.repeat(64)],['/meshes/game/rally_lod0.scm',...row.slice(1)]]){
    assert.throws(()=>checkLayerPaths([bad],new Set(),[{job}]))
  }
})
