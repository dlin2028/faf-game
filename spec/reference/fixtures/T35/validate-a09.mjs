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
const trial=catalog[8]
assert.equal(trial.case,'A09')
assert.equal(trial.id,'lacuna_basin')
assert.equal(trial.slots,'8')
const registry=String(rows('T02/registry',fixtures).length)
assert.equal(registry,'5334')
const manifest_sha256='4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const recording_sha256='23742d65b71e26d56654b2561a0091b5bf06917fc738534b3abf5aa012e779ea'
assert.deepEqual(rows('a09-trial'),[{
  case:trial.case,series_cases:'54',live_states:'13536',live_checks:'271',reports:'271',
  missing_report_beat:'-',reader_tail:'2',failed:'false',server_warnings:'42',server_selector_errors:'4',
}])
assert.deepEqual(rows('a09-playback'),['reader','observer','t16-plain'].map(role=>({
  case:trial.case,role,recording_sha256,manifest_sha256,registry,states:'13538',checks:'271',game_end:'13535',
  mismatches:'0',selector_errors:'4',warnings:'44',
})))
assert.deepEqual(rows('a09-observed'),[{case:trial.case,rows:'2929561',errors:'4',invalid:'0',ordinary_misses:'1167'}])
const trail=rows('a06-requests',initial).find(r=>r.api==='cfunc_CreateTrailL')
assert.equal(trail.unit,'xaa0202')
assert.equal(trail.selector,'Contrail_Left')
assert.equal(trail.control,'final2')
const [hit]=rows('a06-model-queries',initial)
assert.equal(hit.model,trail.model)
assert.equal(hit.selector,trail.selector)
assert.equal(hit.index,'14')
assert.equal(hit.status,'hit')
const unit='ueb2304',selector='Turret_Muzzle_Left01',model='/units/ueb2304/ueb2304_lod0.scm',test='final1'
const requests=rows('a09-requests')
assert.deepEqual(requests,[{case:trial.case,unit,reported:unit,model,api:'cfunc_CreateAttachedEmitterL',arg:'2',rule:'extended',
  kind:'string',selector,status:'error',calls:'1',control:test},{...trail,case:trial.case,calls:'3'}])
assert.deepEqual(rows('a09-reads'),requests.map(r=>({case:trial.case,model:r.model,reader:r.calls,observer:r.calls,t16_plain:r.calls})))
const actors=rows('T06/actors',fixtures)
for(const r of requests){
  const owner=actors.filter(a=>a.model===r.model)
  assert.equal(owner.length,1)
  assert.equal(owner[0].unit,r.unit)
  assert.equal(owner[0].test,r.control)
}
const control=rows('T06/runs',fixtures).find(r=>r.test===test)
assert.equal(control.replay_sha256,'776693a96096c22607a35d052123f1d796c94768700fc9a0ada37b0d74e5dcce')
const bounds=rows('../model-limits',fixtures).find(r=>r.vpath===model)
assert.equal(bounds.provider,'units.scd')
assert.equal(bounds.bone_count,'10')
const index='6'
assert(+index>=0&&+index<+bounds.bone_count)
for(const id of ['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32']){
  const prior=rows(id+'/model-queries',fixtures).filter(r=>r.model===model&&r.kind==='string')
  assert(!prior.some(r=>r.selector===selector||r.index===index),'prior query or occupied slot')
}
assert.deepEqual(rows('a09-model-queries'),[{
  model,api:'cfunc_EntityIsValidBoneL',arg:'2',rule:'test',kind:'string',selector,index,status:'hit',tests:test,
}])
assert.deepEqual(rows('a09-targets'),[{test,unit,model,order:'1',selector,index,prior:'-'}])
assert.deepEqual(rows('a09-counts'),[{test,unit,model,count:'1'}])
assert.deepEqual(rows('a09-runs'),[{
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
assert.deepEqual(rows('a09-controls'),arms)
console.log('T35 verified A09 playback, attribution and the final1 emitter lookup.')
