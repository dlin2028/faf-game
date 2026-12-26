import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
const initial=process.argv[3]||import.meta.dirname
function rows(name,dir=import.meta.dirname){
  const [header,...lines]=readFileSync(join(dir,name+'.tsv'),'utf8').trimEnd().split(/\r?\n/)
  const fields=header.split('\t')
  assert.equal(new Set(fields).size,fields.length)
  return lines.map(line=>{
    const cells=line.split('\t')
    assert.equal(fields.length,cells.length)
    return Object.fromEntries(fields.map((f,i)=>[f,cells[i]]))
  })
}
const catalog=rows('../../atlas/catalog',fixtures)
assert.equal(catalog.length,54)
const trial=catalog[9]
assert.equal(trial.case,'A10')
assert.equal(trial.id,'amber_scallop')
assert.equal(trial.slots,'5')
const registry=String(rows('T02/registry',fixtures).length)
assert.equal(registry,'5334')
const manifest_sha256='4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const recording_sha256='101f44748b4357f1f0f414a7d1c4be1c5bfc6d6edafb1a1d1ea876332e48baf0'
assert.deepEqual(rows('a10-trial'),[{
  case:trial.case,series_cases:'54',live_states:'12292',live_checks:'246',reports:'246',
  missing_report_beat:'-',reader_tail:'2',failed:'false',server_warnings:'25',server_selector_errors:'1',
}])
assert.deepEqual(rows('a10-playback'),['reader','observer','t16-plain'].map(role=>({
  case:trial.case,role,recording_sha256,manifest_sha256,registry,states:'12294',checks:'246',game_end:'12291',
  mismatches:'0',selector_errors:'1',warnings:'27',
})))
assert.deepEqual(rows('a10-observed'),[{case:trial.case,rows:'1098281',errors:'1',invalid:'0',ordinary_misses:'801'}])

const unit='xsb2104',selector='Turret_Muzzle01',model='/units/xsb2104/xsb2104_lod0.scm',test='final4'
const requests=rows('a10-requests')
assert.deepEqual(requests,[{case:trial.case,unit,reported:unit,model,api:'cfunc_CreateAttachedEmitterL',arg:'2',rule:'extended',
  kind:'string',selector,status:'error',calls:'1',control:test}])
assert.deepEqual(rows('a10-reads'),requests.map(r=>({case:trial.case,model:r.model,reader:r.calls,observer:r.calls,t16_plain:r.calls})))
const actors=rows('T06/actors',fixtures)
for(const r of requests){
  const owner=actors.filter(a=>a.model===r.model)
  assert.equal(owner.length,1)
  assert.equal(owner[0].unit,r.unit)
  assert.equal(owner[0].test,r.control)
}
const control=rows('T06/runs',fixtures).find(r=>r.test===test)
assert.equal(control.replay_sha256,'8a9d1cd62b84d85a5a1ed4d3b637df7f142924bbf6b170336d4e1ed7aeb5da42')
const bounds=rows('../model-limits',fixtures).find(r=>r.vpath===model)
assert.equal(bounds.provider,'units.scd')
assert.equal(bounds.bone_count,'7')
const index='4'
assert(+index>=0&&+index<+bounds.bone_count)
for(const id of ['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32']){
  const prior=rows(id+'/model-queries',fixtures).filter(r=>r.model===model&&r.kind==='string')
  assert(!prior.some(r=>r.selector===selector||r.index===index),'prior query or occupied slot')
}
assert.deepEqual(rows('a10-model-queries'),[{
  model,api:'cfunc_EntityIsValidBoneL',arg:'2',rule:'test',kind:'string',selector,index,status:'hit',tests:test,
}])
assert.deepEqual(rows('a10-targets'),[{test,unit,model,order:'1',selector,index,prior:'-'}])
assert.deepEqual(rows('a10-counts'),[{test,unit,model,count:'1'}])
assert.deepEqual(rows('a10-runs'),[{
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
assert.deepEqual(rows('a10-controls'),arms)
console.log('T35 verified A10 playback, attribution and the final4 emitter lookup.')
