import assert from 'node:assert/strict'
import test from 'node:test'
import {familyCases,generate} from '../tools/differential/cases.mjs'
import {matchSeed,syrtisKind} from '../tools/differential/actor-lab.mjs'
import {commonDifference,compareEvents} from '../tools/differential/compare.mjs'
import {activation,family} from '../tools/differential/report.mjs'

const jobs=family=>familyCases(family).map(c=>generate(c).job)
const [steady,probe,retry,retryProbe]=jobs('eggPilot')

// Synthetic builder 1 makes egg 7, which produces unit 9. Bot 3 is only a helper.
function trace(job,{blocked=false,duplicate=false,flat=false}={}){
  const [{source,target,product,role}]=job.sites,again=role==='retry'
  const rows=[],site=[708.5,36.9609375,500.5],center=[701,36.9609375,500]
  let t=5
  const mark=(...parts)=>rows.push({tick:String(t),marker:parts.join('|')})
  const pose=(id,xyz,slots)=>{
    mark('pose',id,...xyz,1,0,0,0)
    for(const slot of slots)mark('point',id,slot,...xyz,0,0,1)
  }
  function unit(id,key,fraction,focus,child,xyz,slots){
    mark('subject',id,key,1,fraction,fraction<1,focus===7,focus,id,child,false,...xyz)
    if(!job.probe)return
    pose(id,xyz,slots)
    mark('clock',id,'ready',0,2,0,0)
    if(key===target)mark('slider',id,t>=180?'present':'absent')
  }
  mark('spawn',1,source,1,...center)
  for(;t<=798;t++){
    const created=t>=85,done=t>=172&&!blocked
    const working=created&&!done&&(!again||t<=120||t>=143&&!blocked)
    if(t===5||t%20===0)mark('grant',1000,t===5?1000000:0)
    mark('frame',1+Number(created)+Number(done)*(duplicate?2:1))
    unit(1,source,1,working?7:-1,-1,center,[0,42])
    if(created){
      if(done&&t>=210)mark('discarded',7)
      else unit(7,target,done?1:flat?0.25:working?(t-84)/100:0.35,-1,done?9:-1,site,[0,1,2,3])
    }
    if(done){
      unit(9,product,1,-1,-1,site,[0])
      if(duplicate)unit(10,product,1,-1,-1,site,[0])
    }
    if(job.probe){
      if(working){
        mark('bot',3,1,'ura0001o',1,1,7,7,3)
        pose(3,center,[0,1])
      }
      mark('helper',1,+working,+working,false,-1,'-','-','-')
      if(t===172&&done){
        mark('callback',7,'OnStopBeingBuilt',-1,0)
        mark('finish',7,1,...site)
        mark('birth',7,9,product,1,...site,1,0,0,0)
      }
    }
    if(t===80||again&&t===140)mark('request',1,target,product,true,t===80,...site)
    if(t===120&&again)mark('cancel',1,7)
  }
  mark('end')
  return rows
}

test('T736 shares the same six Syrtis schedules across the pilot and remaining targets',()=>{
  const all=jobs('eggProduction')
  assert.deepEqual(all,[...jobs('eggPilot'),...jobs('eggRest')])
  assert.equal(all.length,12)
  assert.deepEqual(all.filter(c=>!c.probe).map(({sites:[{target,product}]})=>[target,product]),[
    ['xrl0004','url0205'],['xrl0004','url0205'],['xrl0002','url0309'],['drlk005','drlk001'],
    ['xrl0005','url0304'],['xrl0003','xrl0305']
  ])
  for(const job of all)assert.deepEqual([syrtisKind(job.id),matchSeed(job.id),job.cap],['industry',9821,800])
  assert.equal(family(steady),family(probe))
  assert.notEqual(family(steady),family(retry))
  for(const c of familyCases('eggProduction'))assert.throws(()=>generate({...c,probe:!c.probe}))
})

test('T736 requires matching target, output and birth and keeps the original partial egg on retry',()=>{
  for(const [plain,observed,expected]of [[steady,probe,'produced'],[retry,retryProbe,'rejoined']]){
    const rows=trace(observed)
    assert.equal(commonDifference(plain,trace(plain),rows),null)
    const events=compareEvents(observed,rows,rows)
    const r=events.industry.reference
    assert.equal(r.outcome,expected)
    assert.deepEqual(r.subjects.map(s=>s.entity),['1','7','9'])
    assert.deepEqual([r.subjects[1].complete,r.subjects[1].removed,r.births[0].child,r.maxBots],[172,210,'9',1])
    if(plain===retry){
      assert.deepEqual([r.cancel.entity,r.retained.entity,r.cancel.fraction,r.retained.fraction],['7','7',0.36,0.35])
      assert.deepEqual([r.requests[1].valid,r.stopped,r.subjects[1].resumed],[false,121,143])
    }
    const row={job:observed,events}
    assert.deepEqual(activation(row),[])
    assert(activation(row,true).some(r=>r.mechanic==='factory'&&r.id==='xrl0004'&&r.state==='matched'))
  }
})

test('T736 withholds production for blocked work, duplicates and no observed growth',()=>{
  for(const [job,config,result]of [[retry,{blocked:true},'retained'],[retry,{duplicate:true},'duplicate'],[steady,{flat:true},'incomplete']]){
    const rows=trace(job,config)
    const events=compareEvents(job,rows,rows)
    assert.equal(events.industry.reference.outcome,result)
    const exercises=activation({job,events})
    assert.equal(exercises.find(r=>r.mechanic==='factory').state,'unobserved')
    if(job===retry)assert(exercises.some(r=>r.mechanic==='interruption'&&r.state==='matched'))
  }
})

test('T736 rejects altered orders, missing polls and false product identity',()=>{
  const rows=trace(retryProbe)
  function reject(tick,prefix,change){
    const altered=rows.slice()
    const i=rows.findIndex(r=>+r.tick===tick&&r.marker.startsWith(prefix))
    assert(i>=0)
    if(change)altered[i]=change(rows[i])
    else altered.splice(i,1)
    assert.throws(()=>compareEvents(retryProbe,altered,altered))
  }
  reject(80,'request',r=>({...r,tick:'81'}))
  reject(120,'cancel')
  reject(140,'request')
  reject(148,'subject|7|')
  reject(172,'birth')
  reject(172,'birth',r=>({...r,marker:r.marker.replace('url0205','url0309')}))
  reject(172,'subject|9|',r=>({...r,marker:r.marker.replace('url0205|1|1|false','url0205|1|0.5|true')}))
  reject(172,'subject|9|',r=>({...r,marker:r.marker.replace('708.5','708.75')}))
  reject(180,'slider')
  reject(210,'discarded')
  reject(798,'point|9')
  const altered=rows.slice()
  const i=rows.findIndex(r=>r.tick==='180'&&r.marker.startsWith('point|7|3|'))
  altered[i]={...rows[i],marker:rows[i].marker.replace('708.5','708.75')}
  const {different,first}=compareEvents(retryProbe,rows,altered)
  assert.deepEqual(first.input.path,[0,3])
  assert.deepEqual([different,first.tick,first.id,first.slot,first.field,first.input.order],[1,180,'xrl0004',3,'x',[140,1,'build']])
})
