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
assert.equal(catalog[5].case,'A06')
assert.equal(catalog[5].id,'juniper_fault')
assert.equal(catalog[5].slots,'4')
const registry=String(rows('T02/registry',fixtures).length)
assert.equal(registry,'5334')
const manifest_sha256='4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const recording_sha256='21475f097fe895fbed4fb43e8f43203f1f1fdc0dc976bda16a8200cee1224147'
assert.deepEqual(rows('a06-trial'),[{
  case:'A06',series_cases:'54',live_states:'14228',live_checks:'285',reports:'285',
  missing_report_beat:'-',reader_tail:'2',failed:'false',server_warnings:'37',server_selector_errors:'3',
}])
assert.deepEqual(rows('a06-playback'),['reader','observer','t16-plain'].map(role=>({
  case:'A06',role,recording_sha256,manifest_sha256,registry,states:'14230',checks:'285',game_end:'14227',
  mismatches:'0',selector_errors:'3',warnings:'39',
})))
assert.deepEqual(rows('a06-observed'),[{
  case:'A06',rows:'2026751',errors:'3',invalid:'0',ordinary_misses:'639',
}])
const [slider]=rows('requests',initial)
assert.equal(slider.unit,'uel0205')
assert.equal(slider.selector,'Turret_Recoil_Left')
assert.equal(slider.control,'final1')
const [hit]=rows('model-queries',initial)
assert.equal(hit.model,slider.model)
assert.equal(hit.selector,slider.selector)
assert.equal(hit.index,'3')
assert.equal(hit.status,'hit')
const unit='xaa0202',selector='Contrail_Left',model='/units/xaa0202/xaa0202_lod0.scm',test='final2'
const requests=rows('a06-requests')
assert.deepEqual(requests,[{...slider,case:'A06'},{
  case:'A06',unit,reported:unit,model,api:'cfunc_CreateTrailL',arg:'2',rule:'extended',
  kind:'string',selector,status:'error',calls:'1',control:test,
}])
assert.equal(requests.reduce((sum,r)=>sum+Number(r.calls),0),3)
assert.deepEqual(rows('a06-reads'),requests.map(r=>({case:'A06',model:r.model,reader:'1',observer:'1',t16_plain:'1'})))
const actors=rows('T06/actors',fixtures)
for(const r of requests){
  const owner=actors.filter(a=>a.model===r.model)
  assert.equal(owner.length,1)
  assert.equal(owner[0].unit,r.unit)
  assert.equal(owner[0].test,r.control)
}
const control=rows('T06/runs',fixtures).find(r=>r.test===test)
assert.equal(control.replay_sha256,'7f2f962170923b447073359551b49325502fb389310e39fd5debfd8153137b52')
const bounds=rows('../model-limits',fixtures).find(r=>r.vpath===model)
assert.equal(bounds.provider,'units.scd')
assert.equal(bounds.bone_count,'17')
const index='14'
assert(+index>=0&&+index<+bounds.bone_count)
for(const id of ['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32']){
  const prior=rows(id+'/model-queries',fixtures).filter(r=>r.model===model&&r.kind==='string')
  assert(!prior.some(r=>r.selector===selector||r.index===index),'prior query or occupied slot')
}
assert.deepEqual(rows('a06-model-queries'),[{
  model,api:'cfunc_EntityIsValidBoneL',arg:'2',rule:'test',kind:'string',selector,index,status:'hit',tests:test,
}])
assert.deepEqual(rows('a06-targets'),[{test,unit,model,order:'1',selector,index,prior:'-'}])
assert.deepEqual(rows('a06-counts'),[{test,unit,model,count:'1'}])
assert.deepEqual(rows('a06-runs'),[{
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
assert.deepEqual(rows('a06-controls'),arms)
console.log('T35 verified A06, the matching A02 request and the final2 trail lookup.')
