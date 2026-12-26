import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
function rows(name,dir=import.meta.dirname){
  const [header,...data]=readFileSync(join(dir,name+'.tsv'),'utf8').trimEnd().split(/\r?\n/)
  const columns=header.split('\t')
  assert.equal(columns.length,new Set(columns).size)
  return data.map(line=>{
    const cells=line.split('\t')
    assert.equal(cells.length,columns.length)
    return Object.fromEntries(columns.map((c,i)=>[c,cells[i]]))
  })
}
const catalog=rows('../../atlas/catalog',fixtures)
assert.equal(catalog.length,54)
assert.equal(catalog[10].case,'A11')
assert.equal(catalog[10].id,'albatross_cut')
assert.equal(catalog[10].slots,'8')
const registry=String(rows('T02/registry',fixtures).length)
assert.equal(registry,'5334')
const manifest_sha256='4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const recording_sha256='0735ac66e370fbc17d3c8ffd716e304287354a7efb6680f7402d2d93626396e4'
assert.deepEqual(rows('a11-trial'),[{
  case:'A11',series_cases:'54',live_states:'16560',live_checks:'332',reports:'332',missing_report_beat:'-',
  reader_tail:'2',failed:'false',server_warnings:'272',server_selector_errors:'5',server_mesh_warnings:'160',
}])
assert.deepEqual(rows('a11-playback'),['reader','observer','t16-plain'].map(role=>({
  case:'A11',role,recording_sha256,manifest_sha256,registry,states:'16562',checks:'332',game_end:'16559',
  mismatches:'0',selector_errors:'5',mesh_warnings:'160',warnings:'270',
})))
assert.deepEqual(rows('a11-observed'),[{
  case:'A11',rows:'2874031',errors:'5',invalid:'0',ordinary_misses:'1014',
}])
const records=[
  ['dra0202','B02','cfunc_CreateTrailL','1','final3'],
  ['drl0204','Turret_Muzzle_02','cfunc_CreateAttachedEmitterL','1','final3'],
  ['xsa0203','B01','cfunc_CreateTrailL','2','final4'],
  ['uaa0204','Contrail_R','cfunc_CreateTrailL','1','final2'],
]
const requests=records.map(([unit,selector,api,calls,control])=>({
  case:'A11',unit,reported:unit,model:'/units/'+unit+'/'+unit+'_lod0.scm',api,arg:'2',rule:'extended',
  kind:'string',selector,status:'error',calls,control,
}))
assert.deepEqual(rows('a11-requests'),requests)
assert.equal(requests.reduce((n,r)=>n+Number(r.calls),0),5)
assert.deepEqual(rows('a11-reads'),requests.map(r=>({case:'A11',model:r.model,reader:'1',observer:'1',t16_plain:'1'})))
const actors=rows('T06/actors',fixtures)
const bounds=rows('../model-limits',fixtures)
const controls=rows('T06/runs',fixtures)
const prior=['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32']
  .flatMap(k=>rows(k+'/model-queries',fixtures)).filter(r=>r.kind==='string')
const byUnit=(a,b)=>a.unit.localeCompare(b.unit)
const byModel=(a,b)=>a.model.localeCompare(b.model)
const queries=[],counts=[],targets=[]
const measured={dra0202:'4',drl0204:'21',xsa0203:'1',uaa0204:'3'}
for(const {unit,model,selector,control:test} of requests){
  const owners=actors.filter(a=>a.model===model)
  assert.equal(owners.length,1)
  assert.equal(owners[0].unit,unit)
  assert.equal(owners[0].test,test)
  const limit=bounds.find(r=>r.vpath===model)
  assert.equal(limit.provider,'units.scd')
  const index=measured[unit]
  const hit=index!=='-'
  if(hit)assert(Number.isInteger(+index)&&+index>=0&&+index<+limit.bone_count)
  assert(!prior.some(r=>r.model===model&&(r.selector===selector||(hit&&r.index===index))))
  counts.push({test,unit,model,count:'1'})
  targets.push({test,unit,model,order:'1',selector,index,prior:'-'})
  queries.push({model,api:'cfunc_EntityIsValidBoneL',arg:'2',rule:'test',kind:'string',selector,index,status:hit?'hit':'miss',tests:test})
}
assert.deepEqual(rows('a11-counts').sort(byUnit),counts.sort(byUnit))
assert.deepEqual(rows('a11-targets').sort(byUnit),targets.sort(byUnit))
assert.deepEqual(rows('a11-model-queries').sort(byModel),queries.sort(byModel))
const arms=[],runs=[],validity=[],coverage=[]
for(const test of ['final2','final3','final4']){
  const input=controls.find(t=>t.test===test)
  const batch=requests.filter(r=>r.control===test)
  const states=String(+input.last_beat+1),checks=input.live_checks
  const gap=test==='final3'
  coverage.push({test,reports:gap?'1':'2',first_missing:gap?'50':'-',beat_50_prior_advances:gap?'-':'64'})
  runs.push({test,units:String(batch.length),slots:String(batch.length),states,checks,
    first_state_difference:gap?'1':'5',first_check_difference:'50'})
  for(const provider of ['sim-11','reference']){
    const reference=provider==='reference'
    for(const observer of ['false','true']){
      arms.push({test,provider,observer,recording_sha256:input.replay_sha256,registry,states,checks,
        warnings:reference||gap?'7':'8',mismatches:reference||gap?'0':'1',ended:'False'})
      for(const {unit,model,selector} of batch){
        validity.push({test,provider,observer,unit,model,model_reads:'1',selector,
          validity:observer==='true'?String(reference&&measured[unit]!=='-'):'-'})
      }
    }
  }
}
assert.deepEqual(rows('a11-controls'),arms)
assert.deepEqual(rows('a11-runs'),runs)
assert.deepEqual(rows('a11-validity'),validity)
assert.deepEqual(rows('a11-coverage'),coverage)
console.log('T35 verified A11, four requested pairs, and three sets of validity controls.')
