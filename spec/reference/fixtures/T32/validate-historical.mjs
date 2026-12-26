import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const t32=process.argv[2]||import.meta.dirname
function rows(name,dir=import.meta.dirname){
  const [header,...lines]=readFileSync(join(dir,name+'.tsv'),'utf8').trimEnd().split(/\r?\n/)
  const names=header.split('\t')
  assert.equal(new Set(names).size,names.length)
  return lines.map(line=>{
    const fields=line.split('\t')
    assert.equal(fields.length,names.length)
    return Object.fromEntries(names.map((name,i)=>[name,fields[i]]))
  })
}
const [trial]=rows('trial',t32)
const [reader]=rows('playback',t32)
const [binding]=rows('model-queries',t32)
const [request]=rows('requests',t32)
assert.equal(trial.failed,'true')
assert.equal(trial.missing_report_beat,'11050')
assert.equal(reader.recording_sha256,'f738dd1a8fac434f9115d61404e21d65c2a4b5c60c19dc8d1fc5e6ce69348f67')
assert.equal(reader.manifest_sha256,'cceeeb1903fc0cebb5657464167bb20a2dc82f6f57ef2773436a4455afeac73d')
assert.equal(binding.index,'20')
assert.equal(binding.selector,'Barrel_L')
assert.equal(binding.model,request.model)
assert.equal(request.api,'cfunc_CreateSliderL')
const manifests={
  'sim-10':reader.manifest_sha256,
  'sim-11':'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7',
  'sim-12':'c400983c0e20fa6be94854658094bd9bc552a30b85e5b9d2c32943b7c51df25d',
  overlay:reader.manifest_sha256,
}
const historical=rows('historical')
const reports=rows('reports')
const warnings=rows('historical-warnings')
const sliders=rows('sliders')
const intervals=rows('intervals')
const identity=({provider,role})=>provider+' '+role
const ids=['sim-10 plain','sim-10 observer','sim-11 plain','sim-12 plain','sim-12 observer','overlay plain','overlay observer']
assert.deepEqual(historical.map(identity),ids)
assert.deepEqual(reports.map(identity),ids)
assert.deepEqual(warnings.map(identity),['sim-10 server','sim-10 reader',...ids])
assert.deepEqual(sliders.map(r=>r.provider),['sim-10','sim-12','overlay'])
const newer=r=>r.provider==='sim-11'||r.provider==='sim-12'
const replaySummary={
  'sim-10':['11054','11051','True','0','-','1','18'],
  'sim-11':['11055','-','False','178','100','0','200'],
  'sim-12':['11055','-','False','178','100','0','200'],
  overlay:['10910','10907','True','8','10550','0','22'],
}
for(const [i,r] of historical.entries()){
  assert.equal(r.case,trial.case)
  assert.equal(r.registry,reader.registry)
  assert.equal(r.recording_sha256,reader.recording_sha256)
  assert.equal(r.manifest_sha256,manifests[r.provider])
  assert.equal(r.overlay_sha256,r.provider==='overlay'?manifests['sim-12']:'-')
  assert.equal(r.crash,'False')
  assert.equal(r.failure,'-')
  assert.equal(r.model_reads,'1')
  assert.equal(r.exit,+r.mismatches?'1':'0')
  assert.equal(+r.checks,Math.ceil(+r.states/50))
  if(r.ended==='True')assert.equal(+r.game_end+3,+r.states)
  else assert.equal(r.game_end,'-')
  const q=reports[i]
  assert.equal(q.reports,trial.reports)
  assert.equal(+q.reports,+q.compared + +q.outside)
  assert.equal(+r.checks,+q.compared + +q.absent)
  assert.equal(q.different,r.mismatches)
  assert.deepEqual([r.states,r.game_end,r.ended,r.mismatches,q.first_difference,r.slider_errors,r.warnings],replaySummary[r.provider])
  const gaps=r.provider==='overlay'?['2','10950','11000','0','-','-']:['0','-','-','1',trial.missing_report_beat,trial.missing_report_beat]
  assert.deepEqual([q.outside,q.first_outside,q.last_outside,q.absent,q.first_absent,q.last_absent],gaps)
  const warning=warnings[i+2]
  assert.equal(warning.total,r.warnings)
  assert.equal(warning.checksum,r.mismatches)
  assert.equal(warning.slider_errors,r.slider_errors)
  assert.equal(warning.first_checksum_warning,q.first_difference)
  if(r.role==='observer'){
    assert.deepEqual({...r,role:'plain'},historical[i-1])
    assert.deepEqual({...q,role:'plain'},reports[i-1])
    assert.deepEqual({...warning,role:'plain'},warnings[i+1])
  }
}
assert.equal(warnings[0].total,trial.server_warnings)
assert.equal(warnings[1].total,reader.warnings)
for(const w of warnings){
  const counts=[w.checksum,w.discardedObject,w.locationLookup,w.otherFault,w.otherWarning,w.preferences,w.selector].map(Number)
  assert.equal(counts.reduce((sum,n)=>sum+n,0),+w.total)
  assert.equal(w.selector,w.slider_errors)
  assert.equal(w.first_new_category,+w.checksum?'checksum':'-')
  const expectedCounts=newer(w)?[178,13,1,1,6,1,0]:w.provider==='overlay'?[8,4,1,1,7,1,0]:[0,6,2,1,w.role==='server'?5:7,1,1]
  assert.deepEqual(counts,expectedCounts)
}
for(const row of sliders){
  for(const attr of ['unit','model','api','arg','rule','kind','selector'])assert.equal(row[attr],request[attr])
  assert.equal(row.errors,historical.find(r=>r.provider===row.provider&&r.role==='observer').slider_errors)
  assert.equal(row.index,+row.hits?binding.index:'-')
  assert.equal(row.other_errors,'0')
  assert.equal(row.invalid,'0')
}
assert.deepEqual(sliders.map(r=>[+r.hits,+r.errors,+r.ordinary_misses,+r.rows]),[
  [0,1,607,901143],
  [0,0,592,893597],
  [45,0,592,879107],
])

const sizes=new Map([['server',+trial.live_states],['reader',+reader.states]])
const expected=[]
for(const r of historical){
  for (const [versus,count] of sizes){
    const key=[r.provider,r.role,versus]
    const common=Math.min(+r.states,count)
    let changes=['0','-','0','-']
    if(newer(r)&&['server','reader','sim-10'].includes(versus)){
      changes=[versus==='server'?'8906':'8908','62','179','100']
    }
    if(r.provider==='overlay'&&versus!=='overlay'){
      changes=['sim-11','sim-12'].includes(versus)?['8764','62','176','100']:['378','10532','8','10550']
    }
    expected.push([...key,String(common),...changes.slice(0,2),String(Math.ceil(common/50)),...changes.slice(2)])
  }
  if(r.role==='plain')sizes.set(r.provider,+r.states)
}
assert.deepEqual(intervals.map(r=>[r.provider,r.role,r.versus,r.states_compared,r.states_different,r.first_state_difference,
  r.checks_compared,r.checks_different,r.first_check_difference]),expected)
console.log('T32 checked reader intervals, native verdicts, verification reports, warning totals and slider observations.')
