import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import test from 'node:test'
import {frame} from '../generators/model/frames.mjs'
import {changesFor} from '../spec/forms/editions.mjs'
import {encodeMesh} from '../spec/forms/reproduction/reproduce.mjs'
import {familyCases,generate,lines,table} from '../tools/differential/cases.mjs'
import {commonDifference,compareEvents} from '../tools/differential/compare.mjs'

const file=(name,n=593)=>new URL('../spec/reference/fixtures/T'+n+'/'+name+'.tsv',import.meta.url)
const read=(name,n)=>table(file(name,n))
const digest=bytes=>hash('sha256',bytes)
const json=value=>digest(JSON.stringify(value,null,2)+'\n')
const decode=words=>words.split(' ').map(word=>Buffer.from(word,'hex').readFloatBE())
const jobs=[familyCases('hoverLoss'),familyCases('hoverLossScouts')]
const controls=read('controls'),calls=read('calls'),timers=read('timers'),poses=read('poses')
const receipts=read('receipts'),files=read('files',595),differences=read('differences',595)
const forId=(rows,id)=>rows.filter(r=>r.id===id)
const sameRead=(a,b)=>a.id===b.id&&a.read===b.read
const model='/units/ual0205/ual0205_lod0.scm'
const sim117='a7a11a41446ce16370b27f7c8543f80483d66ee7912c8d12bc303335f93c6c05'

test('T593 pilot and scout receipts pin separate generated inputs and unchanged native recordings',()=>{
  const sources=read('sources')
  assert.equal(sources.length,30)
  for(const {source,name,rows,sha256} of sources){
    const [header,...data]=lines(file(name))
    const selected=data.filter(s=>name==='controls'||/^hover-593-ual0205-0(?:-[ap])?\t/.test(s)===(source==='pilot'))
    assert.equal(selected.length,+rows,name)
    assert.equal(digest([header,...selected,''].join('\n')),sha256,name)
  }
  const native=read('native'),identities=read('identities'),loads=read('loads'),reports=read('reports')
  assert.deepEqual(jobs.map(group=>group.length),[2,8])
  for(const group of jobs)for(const c of group){
    const {job}=generate(c),id=job.id
    const [receipt]=forId(receipts,id),[record]=forId(native,id),[setup]=forId(identities,id),[load]=forId(loads,id)
    assert.deepEqual([receipt.casesSHA256,receipt.jobSHA256,receipt.scriptSHA256],[json(group),json(job),job.digest])
    assert.deepEqual([record.nativeSHA256,record.scriptSHA256],[receipt.replaySHA256,job.digest])
    assert.deepEqual([setup.engine,+setup.seed,+setup.generatorSeed,+setup.version],
      ['3478e1617c8d20e97d5ec1789c58b70ebf759406',9821,593,3840])
    assert.deepEqual([job.field,job.unit,job.x,job.z,job.at,job.heading,job.cap,job.parents],
      ['flat','ual0205',112,192,10,0,500,controls.map(r=>+r.parent)])
    assert.deepEqual([load.path,+load.reads,load.accessSHA256],[model,1,receipt.accessSHA256])
    assert.deepEqual([+record.writerStates,+record.readerStates,+record.changedStates,+record.changedChecks],
      [501,501+Number(receipt.tailStates),0,0])
    const stored=forId(reports,id)
    assert.equal(stored.length,11)
    for(const [i,r] of stored.entries())assert.deepEqual([r.replaySHA256,+r.tick,r.reader,r.stored],
      [record.nativeSHA256,50*i,r.writer,r.writer])
  }
  for(const patch of [{unit:'uel0205'},{prelude:5},{field:'beach'},{seed:9821},{probe:true},{id:'hover-593-ual0205-5-a'}])
    assert.throws(()=>generate({...jobs[0][0],...patch}))
})

test('T593 matches each actual timer call to its live parent chain and skips the submerged lifetime draw',()=>{
  const draws=read('draws')
  assert.deepEqual([calls.length,timers.length,poses.length,draws.length],[25,20,72,80])
  for(const call of calls){
    const {id,tick,slot,path,draw,measuredXYZ}=call
    const ancestors=poses.filter(r=>sameRead(r,call))
    assert.equal(ancestors.map(r=>r.ancestor).join(','),path)
    assert.equal(ancestors.find(r=>r.sameXYZ==='0')?.ancestor??'-',call.firstRestXYZResidual)
    assert.equal(ancestors.find(r=>r.sameForward==='0')?.ancestor??'-',call.firstRestForwardResidual)
    for(const r of ancestors){
      assert.deepEqual([r.tick,r.slot,r.parent,r.clockTimeRateDuration],[tick,slot,controls[r.ancestor].parent,'- - -'])
      assert.equal(r.bodyXYZ_WXYZ,ancestors[0].bodyXYZ_WXYZ)
    }
    assert.equal(ancestors.at(-1).measuredXYZ,measuredXYZ)
    const timer=timers.find(r=>sameRead(r,call))
    const stream=forId(draws,id),pick=stream[draw-1]
    if(!timer){
      assert.deepEqual([call.consumer,slot,pick.kind],['other','0','GetRandomFloat'])
      continue
    }
    assert.deepEqual([call.consumer,timer.tick,timer.slot,timer.draw,timer.path,timer.measuredXYZ,timer.bodyXYZ_WXYZ],
      ['timer',tick,slot,draw,path,measuredXYZ,ancestors[0].bodyXYZ_WXYZ])
    assert.deepEqual([pick.tick,pick.draw,pick.kind,pick.low,pick.high,pick.result,+pick.markerIndex+1],
      [tick,draw,'GetRandomInt','0','16',slot,+call.markerIndex])
    assert.equal(decode(timer.surfaceMinusY)[0],12-decode(measuredXYZ)[1])
    assert(decode(measuredXYZ)[1]>12)
    assert.deepEqual([timer.surface,timer.branch,timer.lifetimeDraw,timer.lifetime],['41400000','above','-','-'])
    assert.equal(decode(timer.offsetXYZ).length,3)
    for(const [key,n,low,high] of [['scale',1,'3e800000','3f000000'],['wait',2,'3ecccccd','3f800000']]){
      const d=stream[+draw+n-1]
      assert.deepEqual([d.tick,d.kind,d.low,d.high,d.result,d.draw,+d.draw],[tick,'GetRandomFloat',low,high,
        timer[key],timer[key+'Draw'],+draw+n])
    }
  }
  const gaps=controls.filter(c=>c.sim117Parent!==c.parent).map(c=>+c.slot)
  const selected=new Set(timers.map(t=>+t.slot))
  assert.deepEqual(gaps.filter(n=>selected.has(n)),[7,12,15])
  assert.deepEqual(gaps.filter(n=>!selected.has(n)),[4,6])
})

// Work only on copies of the sim-117 independent encoding. Regenerate each
// selected inverse bind from the composed rest, leaving all geometry untouched.
function changeJoint(bytes,mesh,slot){
  const row=controls[slot],parent=+row.parent
  assert.deepEqual(mesh.joints[slot].slice(0,2),['Lug'+slot,0])
  const [,,rest,restRotation]=mesh.joints[parent]
  const local=decode(row.XYZ_WXYZ)
  const result=frame({rest,restRotation},local.slice(0,3),local.slice(3))
  const norm=Math.hypot(...result.restRotation)
  const [w,x,y,z]=result.restRotation.map(v=>v/norm)
  const matrix=[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),0,
    2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),0,
    2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y),0]
  const shift=[0,1,2].map(k=>-result.rest.reduce((sum,v,i)=>sum+v*matrix[4*i+k],0))
  const at=bytes.readUInt32LE(8)+108*slot
  const words=[...matrix,...shift,1,...local]
  words.forEach((v,i)=>bytes.writeFloatLE(v,at+4*i))
  bytes.writeInt32LE(parent,at+96)
}

test('T595 reproduces the isolated 15 and combined 7,12,15 diagnostic model digests',()=>{
  const mesh=JSON.parse(changesFor('sim-117').split('\n').find(line=>line.includes(model)))
  const original=encodeMesh(mesh)
  assert.deepEqual([mesh.path,mesh.joints.length,original.length],[model,17,155624])
  const pin=digest(original)
  for(const [i,c] of controls.entries()){
    assert.deepEqual([c.sim117ModelSHA256,c.scale,+c.slot,c.sim117Label,+c.sim117Parent],
      [pin,'3e000000',i,...mesh.joints[i].slice(0,2)])
    assert.deepEqual(decode(c.scaledXYZ_WXYZ),decode(c.XYZ_WXYZ).map((v,j)=>j<3?v/8:v))
  }
  for(const [profile,slots] of [['one',[15]],['three',[7,12,15]]]){
    const file=files.find(f=>f.profile===profile)
    const bytes=Buffer.from(original)
    for(const n of slots)changeJoint(bytes,mesh,n)
    assert.deepEqual([file.path,+file.bytes,file.sha256],[model,bytes.length,digest(bytes)])
    const start=bytes.readUInt32LE(8),changed=new Set()
    for(const [i,b] of bytes.entries())if(b!==original[i])changed.add(Math.floor((i-start)/108))
    assert.deepEqual([...changed],slots)
  }
})

// Normalize the screened observations for the event comparator. Scout IDs are
// placeholders here. Recording and event byte identities are checked separately.
function events({id,prelude,probe}){
  const [a]=forId(read('activation'),id)
  const rows=[]
  function put(tick,index,...parts){
    assert(!rows[index-1])
    rows[index-1]={tick:String(tick),marker:parts.join('|')}
  }
  put(a.spawn,1,'spawn',a.entity,'ual0205',a.layer,...decode(a.spawnXYZ),...decode(a.surface+' '+a.terrain))
  for(let i=0;i<prelude;i++)put(6,i+2,'prelude',2+i,'uel0101','Land',96+16*i,16,64)
  put(a.kill,prelude+2,'kill',a.entity,a.killLayer,...decode(a.killXYZ))
  if(probe){
    for(const d of forId(read('draws'),id)){
      const args=[d.low,d.high,d.result]
      put(d.tick,d.markerIndex,'random',d.draw,d.kind,...(d.kind==='GetRandomInt'?args:decode(args.join(' '))))
    }
    for(const r of forId(read('stages'),id))put(r.tick,r.markerIndex,'stage',r.stage,r.serial,r.draw)
    for(const p of forId(read('projectiles'),id))put(p.tick,p.markerIndex,'projectile',p.slot,p.entity,...decode(p.XYZ_WXYZ),p.draw)
    for(const c of forId(calls,id)){
      const points=poses.filter(r=>sameRead(c,r)),timer=timers.find(r=>sameRead(c,r))
      put(c.tick,c.markerIndex,'read',c.read,c.slot,...decode(c.measuredXYZ),c.draw)
      put(c.tick,+c.markerIndex+1,'pose',c.read,...decode(points[0].bodyXYZ_WXYZ),'-','-','-')
      for(const p of points)put(c.tick,p.markerIndex,'point',c.read,p.ancestor,...decode(p.measuredXYZ+' '+p.measuredForward))
      if(timer)put(c.tick,+points.at(-1).markerIndex+1,'offset',c.read,...decode(timer.offsetXYZ),c.draw)
    }
  }
  put(a.gone,rows.length+1,'gone',a.entity)
  put(a.end,rows.length+1,'end')
  return rows
}

test('T595 isolates the five altered reads and final points from the offset, draws and live streams',()=>{
  const points=read('points',595),runs=read('exercises',595)
  assert.deepEqual([runs.length,points.length,differences.length],[22,55,10])
  for(const c of jobs.flat()){
    const {job}=generate(c),{id,probe,prelude}=job
    const [receipt]=forId(receipts,id)
    const [live]=forId(read('through-cap'),id.slice(0,-2))
    const [pair]=forId(read('paired'),id.slice(0,-2))
    assert.deepEqual([live.differences,pair.differences,+live.states,+live.checks,+live.views],['-','-',501,11,501])
    const ref=events(job),prior=structuredClone(ref),delta=forId(differences,id)
    for(const d of delta){
      const row=prior[d.row],v=row.marker.split('|')
      assert.deepEqual([row.tick,v[0],v[1],v[2],d.field],[d.tick,d.stage,d.read,d.slot,'x'])
      const point=d.stage==='point'
      const before=point?d.reference+' '+d.refForward:d.reference
      assert.deepEqual(v.slice(3,point?9:6).map(Number),decode(before))
      const xyz=decode(d.observed)
      assert(xyz[1]>12)
      v.splice(3,point?6:3,...xyz,...(point?decode(d.observedForward):[]))
      row.marker=v.join('|')
    }
    const result=compareEvents(job,ref,prior)
    assert.equal(result.different,delta.length)
    if(probe){
      assert.equal(commonDifference(job,events({...job,id:id.slice(0,-1)+'a',probe:false}),ref),null)
      assert.deepEqual(result.waterline.samples.map(r=>r.state),Array(4).fill('matched'))
      assert.equal(result.waterline.bottomContact,'unobserved')
      if(!prelude)assert.deepEqual([result.first.tick,result.first.stage,result.first.field,result.first.slot],[29,'read','x',15])
    }
    const profiles=forId(runs,id)
    assert.deepEqual(profiles.map(r=>r.profile).sort(),prelude?['base','three']:['base','one','three'])
    for(const r of profiles){
      const base=r.profile==='base',changed=base?delta.length:0
      assert.deepEqual([r.script,r.replay,r.manifest,r.reference],
        [job.digest,receipt.replaySHA256,receipt.manifestSHA256,receipt.eventsSHA256])
      assert.deepEqual([r.pin,r.layer,r.provider,+r.reads],[sim117,
        base?'-':files.find(f=>f.profile===r.profile).layer,base?'content':'diagnostic',1])
      assert.deepEqual([r.states,r.checks,r.stored,r.views,r.entries,+r.events],
        [live.states,live.checks,live.checks,live.views,live.entries,ref.length])
      assert.deepEqual([+r.changed,r.observed===r.reference,+r.ordered,+r.live,+r.strict],[changed,!changed,changed?0:1,1,0])
      assert(+r.statesAfter===0&&+r.checksAfter===0&&+r.viewsAfter>0&&+r.entriesAfter>0)
      const samples=forId(points,id).filter(p=>p.profile===r.profile)
      assert.equal(samples.length,probe?5:0)
      for(const [i,p] of samples.entries()){
        const call=forId(calls,id)[i]
        const change=base&&delta.find(d=>d.read===p.read&&d.stage==='read')
        assert.deepEqual([p.tick,p.read,p.slot,p.reference,p.observed,+p.exact],
          [call.tick,call.read,call.slot,call.measuredXYZ,change?change.observed:call.measuredXYZ,change?0:1])
      }
    }
  }
})
