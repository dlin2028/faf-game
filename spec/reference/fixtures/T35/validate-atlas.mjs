import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const fixtures=process.argv[2]||join(import.meta.dirname,'..')
function rows(name,dir=import.meta.dirname){
  const [header,...lines]=readFileSync(join(dir,name+'.tsv'),'utf8').trimEnd().split(/\r?\n/)
  const columns=header.split('\t')
  assert.equal(new Set(columns).size,columns.length)
  return lines.map(line=>{
    const values=line.split('\t')
    assert.equal(values.length,columns.length)
    return Object.fromEntries(columns.map((key,i)=>[key,values[i]]))
  })
}

const catalog=rows('../../atlas/catalog',fixtures)
assert.equal(catalog.length,54)
assert.equal(catalog[1].case,'A02')
assert.equal(catalog[1].id,'glasswater_narrows')
assert.equal(catalog[1].slots,'8')
const registry=String(rows('T02/registry',fixtures).length)
assert.equal(registry,'5334')
const manifest_sha256='4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const recording_sha256='72dfe5998a4eeabd02e31f66369663ba49260819d6f222b87dd9f57cc5df8852'
assert.deepEqual(rows('trial'),[{
  case:'A02',series_cases:String(catalog.length),live_states:'15612',live_checks:'313',reports:'313',
  missing_report_beat:'-',reader_tail:'2',failed:'false',server_warnings:'98',server_slider_errors:'2',
}])
const [trial]=rows('trial')
assert.equal(+trial.live_checks,Math.ceil(+trial.live_states/50))
assert.equal(trial.reports,trial.live_checks)
assert.deepEqual(rows('playback'),['reader','observer','t16-plain'].map(role=>({
  case:trial.case,role,recording_sha256,manifest_sha256,registry,states:String(+trial.live_states + +trial.reader_tail),
  checks:trial.live_checks,game_end:String(+trial.live_states-1),mismatches:'0',model_reads:'1',
  slider_errors:trial.server_slider_errors,warnings:'100',
})))
assert.deepEqual(rows('observed'),[{
  case:'A02',rows:'2867501',errors:'2',invalid:'0',ordinary_misses:'1168',
}])
const unit='uel0205'
const model='/units/uel0205/uel0205_lod0.scm'
const selector='Turret_Recoil_Left'
const test='final1'
const actors=rows('T06/actors',fixtures).filter(a=>a.model===model)
assert.equal(actors.length,1)
assert.equal(actors[0].unit,unit)
assert.equal(actors[0].test,test)
assert.deepEqual(rows('requests'),[{
  case:'A02',unit,reported:'-',model,api:'cfunc_CreateSliderL',arg:'2',rule:'actor',kind:'string',
  selector,status:'error',calls:'2',control:test,
}])
assert.deepEqual(rows('counts'),[{test,unit,model,count:'1'}])
const control=rows('T06/runs',fixtures).find(r=>r.test===test)
assert.equal(control.replay_sha256,'776693a96096c22607a35d052123f1d796c94768700fc9a0ada37b0d74e5dcce')
const bounds=rows('../model-limits',fixtures).find(r=>r.vpath===model)
assert.equal(bounds.provider,'units.scd')
assert.equal(bounds.bone_count,'10')
const index=rows('model-queries')[0].index
const hit=index!=='-'
if(hit)assert(Number.isInteger(+index)&&+index>=0&&+index<+bounds.bone_count)
const prior=['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32']
for(const id of prior){
  const named=rows(id+'/model-queries',fixtures).filter(r=>r.model===model&&r.kind==='string')
  assert(!named.some(r=>r.selector===selector||(hit&&r.index===index)),'prior query or occupied slot')
}
assert.deepEqual(rows('model-queries'),[{
  model,api:'cfunc_EntityIsValidBoneL',arg:'2',rule:'test',kind:'string',selector,index,status:hit?'hit':'miss',tests:test,
}])
assert.deepEqual(rows('targets'),[{test,unit,model,order:'1',selector,index,prior:'-'}])
assert.equal(index,'3')
assert.deepEqual(rows('runs'),[{
  test,units:'1',slots:'1',states:'61',checks:'2',first_state_difference:'5',first_check_difference:'50',
}])
const arms=[]
for(const provider of ['sim-11','reference']){
  const reference=provider==='reference'
  for(const observer of ['false','true']){
    arms.push({test,provider,observer,recording_sha256:control.replay_sha256,registry,
      states:String(+control.last_beat+1),checks:control.live_checks,model_reads:'1',
      warnings:reference?'7':'8',mismatches:reference?'0':'1',ended:'False',
      validity:observer==='true'?String(reference):'-'})
  }
}
assert.deepEqual(rows('controls'),arms)
console.log('T35 verified the A02 case, UEL0205 slider calls and final1 validity controls.')
