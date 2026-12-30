import test from 'node:test'
import assert from 'node:assert/strict'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'

const data=path=>table(new URL('../spec/reference/fixtures/T448/'+path+'.tsv',import.meta.url))
const jobs=data('trials'), samples=data('samples')
const pilot=familyCases('plantPilot'), funded=familyCases('plantFunded')

test('T448 binds both installed arms to unchanged construction scripts and native recordings',()=>{
  assert.deepEqual([jobs.length,samples.length],[8,8])
  assert.deepEqual(data('blocked').map(r=>[r.status,r.markers]),[
    ['script-parse-error','0'],['script-parse-error','0'],['not-launched','-']
  ])
  for(const [at,requests] of [['pilot',pilot],['funded',funded]]){
    const through=data(at+'/through-cap')[0]
    assert.deepEqual([through.states,through.checks,through.differences],['1001','21','-'])
    assert.deepEqual(requests.map(r=>r.probe),[false,true])
    for(const r of requests){
      const {job}=generate(r)
      const native=data(at+'/native').find(v=>v.id===job.id)
      const trial=data(at+'/trial').find(v=>v.id===job.id)
      assert.equal(job.digest,native.scriptSHA256)
      assert.equal(trial.complete,at==='pilot'?'-':'632')
      const arms=jobs.filter(v=>v.id===job.id)
      assert.deepEqual(arms.map(v=>v.arm),['sim-98','sim-99'])
      for(const v of arms){
        const s=samples.find(x=>x.id===job.id&&x.arm===v.arm)
        assert.deepEqual([v.native,v.script,v.manifest],[native.nativeSHA256,job.digest,trial.manifestSHA256])
        assert.deepEqual([v.layer,v.states,v.checks,v.entries,v.reports,v.badChecks,v.missing],
          ['-',through.states,through.checks,through.entries,'21','0','0'])
        assert.deepEqual([s.activationReads,s.walkReads,s.pairNeutral],['1',at==='pilot'?'0':'1','1'])
        const failed=at==='funded'&&v.arm==='sim-98'
        assert.deepEqual([v.live,v.ordered,v.firstState,+v.badEntries,+v.badStates],
          failed?['0','0','635',2,2]:['1','1','-',0,0])
        if(at==='funded'){
          assert.deepEqual([s.created,s.removed,s.entryKey],['571',failed?'635':'641','2ff00000'])
          if(failed)assert.deepEqual([v.firstEvent,v.stage,v.field,v.slot],
            job.probe?['601','point','forwardX','4']:['636','census','count','-'])
          if(job.probe)assert.deepEqual([s.first40,s.near40,s.callbacks],[s.removed,s.removed,failed?'64':'69'])
        }else assert.deepEqual([s.points,s.callbacks,s.removed],['0','0','-'])
      }
    }
  }
})

test('T448 collision samples agree with the subsequent observer phase where both were sampled',()=>{
  const {job}=generate(funded[1])
  const points=data('funded/points'),contacts=data('funded/contacts'),timing=data('funded/timing')
  assert.deepEqual([points.length,contacts.length],[2300,69])
  assert.deepEqual([...new Set(contacts.map(r=>+r.slot))].sort(),[38,39,40,41,42,43])
  const index=new Map()
  for(const [i,p] of points.entries()){
    const c=job.controls[i%job.controls.length]
    assert.deepEqual([+p.tick,+p.slot,+p.parent],[601+Math.floor(i/25),c.slot,c.parent])
    index.set(p.tick+'/'+p.slot,p)
  }
  const observed=timing.filter(r=>r.nextPointXYZ!=='-')
  assert.equal(observed.length,30)
  for(const row of observed){
    const before=index.get(row.tick+'/'+row.slot)
    const after=index.get((+row.tick+1)+'/'+row.slot)
    assert.notEqual(row.contactSampleXYZ,before.worldXYZ)
    assert.equal(row.contactSampleXYZ,contacts[row.index].sampledXYZ)
    assert.equal(row.contactSampleXYZ,after.worldXYZ)
    assert.equal(row.nextForwardXYZ,after.forwardXYZ)
  }
})

test('T448 distinguishes callback coordinates and ordered controls without granting a stalled case travel credit',()=>{
  const {job}=generate(pilot[1])
  const at=(tick,marker)=>({tick:String(tick),marker})
  const setup=job.helpers.map(([x,z],i)=>at(5,['spawn',i+1,job.builder,112.5+x,16,112.5+z].join('|')))
  setup.push(at(10,'build|1|url0402|true|true'),...job.helpers.slice(1).map((_,i)=>at(12,'guard|'+(i+2)+'|1')),
    at(13,'walker|9|url0402|112.5|16|112.5'))
  const end=at(999,'end')
  const partial=[...setup,at(13,'progress|9|112.5|16|112.5|0|true'),end]
  const row={job,events:compareEvents(job,partial,partial)}
  assert.deepEqual(activation(row,true).map(x=>x.mechanic),['construction'])
  const rows=[...setup,at(40,'progress|9|112.5|16|112.5|1|false'),at(40,'body|9|1|2|3|1|0|0|0'),
    ...job.controls.map(c=>at(40,'point|9|'+c.slot+'|1|2|3|0|0|1|16')),
    at(41,'contact|9|Left_Footfall_01|40|1|2|3|4|5|6|16'),end]
  const changed=rows.with(-2,at(41,'contact|9|Left_Footfall_01|40|1|2|3|4|0|6|16'))
  const events=compareEvents(job,rows,changed)
  assert.deepEqual([events.first.stage,events.first.field,events.first.entity,events.first.slot],['contact','y','9',40])
  assert.deepEqual(events.first.path,[0,6,15,22,40])
  assert.deepEqual(activation({job,events}),[])
  assert.equal(activation({job,events},true).find(r=>r.mechanic==='collision').state,'different')
  assert.throws(()=>compareEvents(job,rows,rows.toSpliced(-3,1)))
  assert.throws(()=>compareEvents({...job,probe:false},rows,rows))
})
