import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { join, rotate } from '../spec/v2/evaluate.mjs'

const path=file=>new URL('../spec/reference/fixtures/T584/'+file,import.meta.url)
const rows=label=>table(path(label+'.tsv'))
const plans=familyCases('carrierSelection')
const receipts=rows('receipts')
const total=(rs,k)=>rs.reduce((n,r)=>n+Number(r[k]),0)

test('T584 changes only the carrier on the third ordinary input',()=>{
  assert.equal(plans.length,6)
  assert.equal(receipts.length,6)
  const prior=rows('ordinary')
  assert.deepEqual(plans.filter(p=>!p.probe).map(p=>[p.carrier,p.unit,p.prelude]),[
    ['ura0104','url0106',0],['ura0104','url0303',1],['uea0104','xsl0101',0]
  ])
  for(const [i,p] of plans.entries()){
    const {script,job}=generate(p)
    const {id,digest,probe,...parameters}=job
    const entry=receipts.find(r=>r.id===id)
    assert.equal(digest,entry.scriptSHA256)
    assert.deepEqual([job.at,job.cap,job.field,job.seed,job.carrierParents.length],[250,500,'flat',584,i<4?59:76])
    if(probe){
      const {id:before,digest:sha,probe:plain,...ordinary}=generate(plans[i-1]).job
      assert.equal(before,id.slice(0,-1)+'a')
      assert(!plain)
      assert.notEqual(sha,digest)
      assert.deepEqual(ordinary,parameters)
    }else{
      const row=prior.find(r=>r.id===id)
      const priorHash=hash('sha256',script.replaceAll('uea0104','ura0104'))
      assert.deepEqual([row.priorScriptSHA256,row.normalizedSHA256,row.scriptSHA256],[priorHash,priorHash,digest])
      assert.equal(row.replaySHA256,entry.replaySHA256)
      assert.deepEqual([row.sameWriterStates,row.sameWriterChecks],i<4?['1','1']:['0','0'])
    }
  }
  for(const patch of [{carrier:'uea0104'},{unit:'xsl0101'},{prelude:1},{probe:true},
    {field:'beach'},{seed:444},{id:plans[1].id}])assert.throws(()=>generate({...plans[0],...patch}))
})

test('The six native controls preserve every stored report and each paired live prefix',()=>{
  const native=rows('native'),pairs=rows('paired'),reports=rows('reports')
  assert.equal(native.length,6)
  assert.equal(pairs.length,3)
  assert.equal(reports.length,66)
  for(const receipt of receipts){
    const item=native.find(r=>r.id===receipt.id)
    assert.equal(item.nativeSHA256,receipt.replaySHA256)
    assert.equal(item.scriptSHA256,receipt.scriptSHA256)
    const identity=rows('identities').find(r=>r.id===item.id)
    assert.deepEqual([identity.seed,identity.engine,identity.field,identity.replaySHA256],
      ['9821','3478e1617c8d20e97d5ec1789c58b70ebf759406','flat',receipt.replaySHA256])
    assert.deepEqual([item.changedStates,item.changedChecks,item.missing,item.wrong,item.writerFaults,item.readerFaults],
      ['0','0','-','0','1','1'])
    const checks=reports.filter(r=>r.id===item.id)
    assert.deepEqual(checks.map(r=>+r.tick),Array.from({length:11},(_,i)=>i*50))
    for(const r of checks)assert.deepEqual([r.reader,r.stored,r.replaySHA256],[r.writer,r.writer,receipt.replaySHA256])
    const pair=pairs.find(r=>r.id===item.id.slice(0,-2))
    assert.deepEqual([item.writerStates,item.writerChecks,pair.differences],[pair.states,pair.checks,'-'])
  }
  assert.deepEqual(['states','checks','views','entries','events'].map(k=>total(pairs,k)),[1503,33,1503,14252,34])
})

test('Carrier loss selects the predicted slot through the actual water timer and draw',()=>{
  const timers=rows('timer-order'),selection=rows('activation')
  assert.equal(timers.length,12)
  assert(timers.every(r=>r.side==='above'))
  assert.deepEqual(selection.map(r=>[+r.predictedSlot,+r.predictedTick,+r.predictedDraw,r.path]),[
    [36,274,26,'0/6/21/29/36'],[40,265,12,'0/2/40'],[38,265,14,'0/4/26/38']
  ])
  const stages=rows('stages').filter(r=>r.role==='timer')
  assert.equal(stages.length,45)
  assert.deepEqual(stages.filter(r=>r.exact==='0').map(r=>[+r.tick,+r.ancestor]),[
    [273,17],[273,25],[273,57],[295,24]
  ])
  const focus=timers.filter(r=>selection.some(s=>s.id===r.id&&s.predictedSlot===r.slot))
  assert.equal(focus.length,4)
  for(const expected of selection){
    const r=focus.find(t=>t.id===expected.id&&t.tick===expected.predictedTick)
    assert.deepEqual([r.serial,r.draw,r.path,r.slot,expected.confirmed],
      [expected.serial,expected.predictedDraw,expected.path,expected.slotAtPrediction,'1'])
  }
  for(const t of focus){
    const chain=stages.filter(r=>r.id===t.id&&r.serial===t.serial)
    assert.equal(chain.map(r=>r.ancestor).join('/'),t.path)
    assert(chain.every(r=>r.exact==='1'))
    assert.deepEqual([chain.at(-1).measuredXYZ,chain.at(-1).measuredForward],[t.worldXYZ,t.forwardXYZ])
  }
  const outcomes=rows('trial')
  assert(outcomes.every(r=>r.loadedWaterLoss==='1'&&r.kill==='250'&&r.detach==='250'))
  assert.deepEqual(outcomes.filter(r=>r.probe==='1').map(r=>[+r.attach,+r.timerHits]),[[43,4],[41,4],[48,4]])
})

test('The screened carrier tables retain the measured binary32 words',()=>{
  const inventory=rows('screened-hashes')
  assert.equal(inventory.length,27)
  for(const {file,rows,sha256} of inventory){
    const source=readFileSync(path(file),'utf8').replaceAll('\r\n','\n')
    assert.equal(hash('sha256',source),sha256,file)
    assert.equal(table(path(file)).length,+rows,file)
  }
  let samples=0
  for(const [clip,slots] of [['uea0104-120',[26,38]],['ura0104-191',[36]],['ura0104-192',[36,40]]]){
    const inputs=rows(clip+'-timer-inputs'),values=rows(clip+'-timer-values')
    assert.deepEqual(inputs.map(r=>+r.slot),slots)
    assert.equal(values.length,slots.length)
    for(const key of inputs){
      const v=values.find(r=>r.refSha256===key.refSha256)
      const fields=['X','Y','Z','QW','QX','QY','QZ'].map(k=>v[k].split(','))
      const b=Buffer.alloc(28*Number(v.frames))
      for(const [j,axis] of fields.entries()){
        assert(axis.length===1||axis.length===+v.frames)
        for(let i=0;i<+v.frames;i++)b.writeUInt32LE(parseInt(axis.length===1?axis[0]:axis[i],16),28*i+4*j)
      }
      assert.equal(hash('sha256',b),key.refSha256)
      samples+=+v.frames
    }
  }
  assert.equal(samples,342)
})

test('Two prior turret rotations compose after animation and explain all four residuals',()=>{
  const [control]=rows('aim-controls')
  const frame=table(path('../T463/pair/frames.tsv')).find(r=>r.case===control.case&&r.provider==='reference'&&r.frame===control.frame)
  assert.deepEqual([control.case,control.frame,frame.frameSHA256],['rear463','9',control.frameSHA256])
  const decode=words=>words.split(' ').map(s=>Buffer.from(s,'hex').readFloatBE())
  const calls=rows('timer-order'),before=rows('stages'),after=rows('aim-stages')
  assert.equal(after.length,8)
  const touched=[]
  for(const tick of ['273','295']){
    const parts=after.filter(r=>r.tick===tick)
    const call=calls.find(r=>r.id===parts[0].id&&r.tick===tick)
    assert.equal(parts.map(r=>r.slot).join('/'),call.path)
    const worlds=new Map([['-1',decode(call.bodyXYZ_WXYZ)]])
    for(const part of parts){
      const b=before.find(r=>r.id===part.id&&r.tick===tick&&r.ancestor===part.slot)
      assert.deepEqual([b.parent,b.serial,b.draw,b.slot,b.scaledRest,b.afterFirst,b.afterSecond,b.exact],
        [part.parent,part.serial,part.draw,part.selectedSlot,part.scaledRest,part.after192,part.after191,part.matchedBeforeAim])
      const local=decode(part.after191)
      const saved=control['slot'+part.slot+'SavedLocalXYZ_WXYZ']
      if(saved){
        touched.push([tick,part.slot,part.equivalentPitchRad])
        local.splice(3,4,...decode(saved).slice(3))
      }
      assert.deepEqual(local,decode(part.finalLocalXYZ_WXYZ))
      const world=join(local,worlds.get(part.parent))
      worlds.set(part.slot,world)
      const direction=rotate([0,0,1],world.slice(3))
      assert.deepEqual(world,decode(part.projectedWorldXYZ_WXYZ))
      assert.deepEqual(direction,decode(part.projectedForwardXYZ))
      assert.deepEqual([...world.slice(0,3),...direction],decode(b.measuredXYZ+' '+b.measuredForward))
      assert.equal(part.matchedAfterAim,'1')
    }
  }
  assert.deepEqual(touched,[['273','17','388dc000'],['295','24','36f40000']])
})
