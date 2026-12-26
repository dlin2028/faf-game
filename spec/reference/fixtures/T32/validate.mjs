import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const fixtures=process.argv[2]||join(import.meta.dirname,'..')
function rows(name,dir=import.meta.dirname){
  const [header,...lines]=readFileSync(join(dir,name+'.tsv'),'utf8').trimEnd().split(/\r?\n/)
  const keys=header.split('\t')
  assert.equal(new Set(keys).size,keys.length)
  return lines.map(line=>{
    const cells=line.split('\t')
    assert.equal(cells.length,keys.length)
    return Object.fromEntries(keys.map((key,i)=>[key,cells[i]]))
  })
}

const unit='uel0303'
const model='/units/uel0303/uel0303_lod0.scm'
const selector='Barrel_L'
const index='20'
const test='final1'
const actor=rows('T06/actors',fixtures).filter(r=>r.model===model)
assert.equal(actor.length,1)
assert.equal(actor[0].unit,unit)
assert.equal(actor[0].test,test)
const bounds=rows('../model-limits',fixtures).find(r=>r.vpath===model)
assert.equal(bounds.provider,'units.scd')
assert(+index>=0&&+index<+bounds.bone_count)
for(const id of ['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26']){
  const earlier=rows(id+'/model-queries',fixtures).filter(r=>r.model===model&&r.kind==='string')
  assert(!earlier.some(r=>r.selector===selector||r.index===index),'earlier request or slot collision')
}
assert.deepEqual(rows('requests'),[{
  case:'006',unit,reported:'-',model,api:'cfunc_CreateSliderL',arg:'2',rule:'actor',kind:'string',
  selector,status:'error',calls:'1',control:test,
}])
assert.deepEqual(rows('model-queries'),[{
  model,api:'cfunc_EntityIsValidBoneL',arg:'2',rule:'test',kind:'string',selector,index,status:'hit',tests:test,
}])
assert.deepEqual(rows('counts'),[{test,unit,model,count:'1'}])
assert.deepEqual(rows('targets'),[{test,unit,model,order:'1',selector,index,prior:'-'}])
assert.deepEqual(rows('runs'),[{
  test,units:'1',slots:'1',states:'61',checks:'2',first_state_difference:'5',first_check_difference:'50',
}])

const registry=String(rows('T02/registry',fixtures).length)
assert.equal(registry,'5334')
const control=rows('T06/runs',fixtures).find(r=>r.test===test)
assert.equal(control.replay_sha256,'776693a96096c22607a35d052123f1d796c94768700fc9a0ada37b0d74e5dcce')
const arms=[]
for(const provider of ['sim-10','reference']){
  const reference=provider==='reference'
  for(const observer of ['false','true']){
    arms.push({test,provider,observer,recording_sha256:control.replay_sha256,registry,
      states:String(+control.last_beat+1),checks:control.live_checks,model_reads:'1',
      warnings:reference?'7':'8',mismatches:reference?'0':'1',ended:'False',
      validity:observer==='true'?String(reference):'-'})
  }
}
assert.deepEqual(rows('controls'),arms)
assert.deepEqual(rows('trial'),[{
  case:'006',live_states:'11052',live_checks:'222',reports:'221',missing_report_beat:'11050',
  reader_tail:'2',failed:'true',server_warnings:'16',server_slider_errors:'1',
}])
const [trial]=rows('trial')
assert.equal(+trial.live_checks,Math.ceil(+trial.live_states/50))
assert.equal(+trial.reports+1,+trial.live_checks)
assert.equal(+trial.missing_report_beat,+trial.reports*50)
assert.deepEqual(rows('playback'),['reader','observer','t16-plain'].map(role=>({
  case:trial.case,role,recording_sha256:'f738dd1a8fac434f9115d61404e21d65c2a4b5c60c19dc8d1fc5e6ce69348f67',
  manifest_sha256:'cceeeb1903fc0cebb5657464167bb20a2dc82f6f57ef2773436a4455afeac73d',
  registry,states:String(+trial.live_states + +trial.reader_tail),checks:trial.live_checks,
  mismatches:'0',model_reads:'1',slider_errors:trial.server_slider_errors,warnings:'18',
})))
console.log('T32 verified the failed slider on sim-10 and the isolated final1 validity test.')
