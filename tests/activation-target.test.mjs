import test from 'node:test'
import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import {familyCases,generate,table} from '../tools/differential/cases.mjs'
import {edition} from '../spec/forms/editions.mjs'
import {encodeClip} from '../spec/forms/reproduction/reproduce.mjs'

const read=(name,set=594)=>table(new URL('../spec/reference/fixtures/T'+set+'/'+name+'.tsv',import.meta.url))
const stages=read('stages'),locks=read('locks'),births=read('births')
const receipts=read('receipts'),exercises=read('exercises',597),wrong=read('differences',597)
const pin='a7a11a41446ce16370b27f7c8543f80483d66ee7912c8d12bc303335f93c6c05'
const sha=b=>hash('sha256',b)

test('T594 identifies the generated pair and every scheduled report independently of storage timing',()=>{
  const jobs=familyCases('plantLocks').map(o=>generate(o).job)
  assert.equal(jobs.length,2)
  for(const [i,r]of receipts.entries()){
    assert.deepEqual([r.id,r.scriptSHA256],[jobs[i].id,jobs[i].digest])
    const reports=read('reports').filter(x=>x.id===r.id)
    assert.equal(reports.length,15)
    for(const [n,x] of reports.entries()){
      assert.deepEqual([+x.tick,x.replaySHA256,x.reader,x.stored],[50*n,r.replaySHA256,x.writer,x.writer])
    }
    assert.equal(+reports[1].priorAdvances,i?54:51)
  }
  const [a,b]=read('commands')
  assert.equal(a.throughCapSHA256,b.throughCapSHA256)
  const [x,y]=read('activation')
  assert.equal(x.orderSHA256,y.orderSHA256)
  assert.equal(x.resultSHA256,y.resultSHA256)
  assert.deepEqual([x.walker,x.complete,x.attack,y.binds],['9','632','18','18'])
})

test('T594 matches targets to the sampled actor and point before and after creation',()=>{
  assert.deepEqual(read('selection').map(r=>+r.slot),[0,10,3,2,5,8,27,29,26,28,33,31])
  assert.deepEqual([stages.length,locks.length,births.length],[191,1330,124])
  const paths=read('paths')
  const right=read('right')
  assert.equal(right.length,stages.length)
  const bySample=Map.groupBy(locks,r=>r.sample)
  assert.equal(bySample.size,stages.length)
  let unavailable=0,active=0
  for(const [i,s] of stages.entries()){
    assert.equal(+s.sample,i+1)
    if(s.timeRateDurationFraction!=='-')active++
    const selected=bySample.get(s.sample)
    assert.equal(selected.length,s.stage==='poll'?18:1)
    assert.equal(new Set(selected.map(r=>r.shooter)).size,selected.length)
    const poses=[...paths.slice(i*3,i*3+3),right[i]]
    assert.deepEqual(poses.map(p=>+p.slot),[0,33,31,27])
    for(const p of poses)assert.deepEqual([p.sample,p.tick],[s.sample,s.tick])
    for(const r of selected){
      assert.deepEqual([r.tick,r.stage,r.shot],[s.tick,s.stage,s.shot])
      if(r.uniqueSlot==='no-actor'){
        assert(+s.tick<634&&r.target==='-1'&&r.targetXYZ==='-')
        unavailable++
      }else{
        assert.equal(r.target,'9')
        const point=poses.find(p=>p.slot===r.uniqueSlot)
        if(point)assert.equal(r.targetXYZ,point.measuredXYZ)
      }
    }
    if(s.stage==='launch'){
      const b=births[+s.shot-1],r=selected[0]
      assert.deepEqual([b.shooter,b.sample,b.shot,b.uniqueSlot,b.projectileMatch,b.weaponXYZ,b.projectileTargetXYZ],
        [s.shooter,s.sample,s.shot,r.uniqueSlot,r.uniqueSlot,r.targetXYZ,r.targetXYZ])
    }
  }
  assert.deepEqual([unavailable,active],[36,116])
  assert.deepEqual(right.filter(r=>r.tick==='675').map(r=>[r.shot,r.clockTRDF==='-',r.projectedPhase]),
    [['0',false,'129'],['73',true,'129'],['74',true,'129']])
})

test('T597 rebuilds the isolated and joint changes in the independent activation encoder',()=>{
  const inputs=read('265-inputs',597),values=read('265-values',597)
  assert.deepEqual(inputs.map(r=>[r.slot,r.parent,r.selector]),[['27','0','Right_Projectile01'],['33','0','Exhaust05']])
  const clip=JSON.parse(edition('sim-117').clips.split('\n').find(s=>s.includes(inputs[0].clip)))
  assert.deepEqual([clip.tracks.length,clip.frames],[38,131])
  const tracks=inputs.map((r,i)=>{
    const row=values[i]
    const lanes=['X','Y','Z','QW','QX','QY','QZ'].map(k=>row[k].split(','))
    assert.equal(row.refSha256,r.refSha256)
    assert(lanes.every(l=>l.length===1||l.length===clip.frames))
    const bytes=Buffer.alloc(28*clip.frames)
    const keys=Array.from({length:clip.frames},(_,frame)=>lanes.map((lane,col)=>{
      const word=lane.length===1?lane[0]:lane[frame]
      const p=28*frame+4*col
      bytes.writeUInt32LE(parseInt(word,16),p)
      return bytes.readFloatLE(p)
    }))
    assert.equal(sha(bytes),r.refSha256)
    return [r.selector,keys]
  })
  const picks={right:[0],exhaust:[1],both:[0,1]}
  const files=read('files',597)
  assert.equal(files.length,3)
  for(const file of files){
    const blob=encodeClip({...clip,tracks:clip.tracks.concat(picks[file.profile].map(i=>tracks[i]))})
    assert.deepEqual([file.path,+file.bytes,file.sha256],[clip.path,blob.length,sha(blob)])
    assert.equal(file.layer,sha(JSON.stringify([[file.path,blob.length,file.sha256]])+'\n'))
  }
})

test('T597 isolates tick 656 on both inputs and keeps post-cap differences separate',()=>{
  const s=stages[64],b=births[39]
  assert.deepEqual([s.tick,s.shot,s.timeRateDurationFraction],['656','40','40199999 3f800000 408aaaab 3f0dc8dc'])
  assert.deepEqual([b.shooter,b.projectile,b.uniqueSlot,b.weaponXYZ],['1048589','269484071','33','42e1058e 41901950 42dcf921'])
  const affected=read('paths').filter(r=>r.slot==='33'&&r.equalWithout==='0')
  assert.deepEqual(affected.map(r=>+r.sample),[63,64,65,66])
  assert(affected.every(r=>r.omitThisChannelXYZ==='42e1058e 4190194f 42dcf921'))
  const rows=read('streams',597)
  const activation=new Map(read('files',597).map(r=>[r.profile,r.layer]))
  const expected={base:38,exhaust:29,right:9,both:0}
  assert.deepEqual([rows.length,exercises.length,wrong.length],[48,8,76])
  for(const [profile,n]of Object.entries(expected)){
    const failure=profile==='base'||profile==='right'
    const obs=wrong.filter(r=>r.profile===profile)
    assert.equal(obs.length,n)
    const launch=obs.filter(r=>r.kind==='birth')
    assert.equal(launch.length,Number(failure))
    if(failure){
      assert.equal(launch[0].projectile,b.projectile)
      assert.equal(launch[0].reference,[b.XYZ_WXYZ,b.velocity,b.weaponXYZ].join(' '))
      assert(launch[0].observed.endsWith(affected[0].omitThisChannelXYZ))
    }
    for(const [i,r]of receipts.entries()){
      const match=x=>x.profile===profile&&x.id===r.id
      const v=exercises.find(match)
      assert.deepEqual([v.pin,v.layer,v.script,v.replay,v.manifest,v.reference],
        [pin,activation.get(profile)??'-',r.scriptSHA256,r.replaySHA256,r.manifestSHA256,r.eventsSHA256])
      assert.deepEqual([+v.states,+v.views,+v.entries,+v.checks,+v.stored,+v.events,+v.changed],
        [701,701,55883,15,15,i?5276:939,i?n:0])
      assert.deepEqual([+v.live,+v.checkDiff,+v.strict,v.reference===v.observed],[+!failure,0,0,!i||!n])
      for(const [kind,key]of [['state','stateDiff'],['views','viewDiff'],['entries','entryDiff']]){
        const lines=rows.filter(x=>match(x)&&x.kind===kind)
        assert.equal(+v[key],lines.length)
        assert.deepEqual(lines.map(x=>+x.tick),failure?[656,657,658,659]:[])
        for(const line of lines){
          assert.notEqual(line.reference,line.observed)
          if(kind==='entries')for(const value of [line.reference,line.observed])
            assert.equal(value.split(' ')[1],Number(b.projectile).toString(16))
        }
      }
    }
  }
})
