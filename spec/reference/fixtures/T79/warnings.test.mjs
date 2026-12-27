import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
const table = name => records(read(name+'.tsv'),name)
const t71 = name => table('../T71/'+name).filter(r=>r.case==='A29')
const sha = text => createHash('sha256').update(text).digest('hex')

test('the sim-30 recording has a different horizon from the prior Outer Beacon game',()=>{
  const [current] = t71('fresh')
  const [prior] = t71('compare')
  const [result] = t71('outcome')
  const [run] = t71('runs')
  const [old] = table('../T59/a29-trial')
  const edition = JSON.parse(read('../../../forms/sim-30/edition.json'))
  assert.deepEqual([result.group,result.label,current.field,current.seats,run.limit],['1','001','outer_beacon','8','112000'])
  assert.equal(result.manifest_sha256,edition.manifest_sha256)
  assert.equal(result.capture_sha256,'9d92761117da3b8eca19e6eafb7f1ddec05db975a6e02f9ddbcc648ed3a2bc23')
  assert.equal(current.replay_sha256,result.capture_sha256)
  assert.equal(old.recording_sha256,prior.prior_replay)
  assert.notEqual(old.recording_sha256,current.replay_sha256)
  assert.equal(old.match_sha256,current.match_sha256)
  assert.deepEqual([prior.old_end,prior.new_end,prior.first_state,prior.first_check],['39383','45127','14399','14400'])
  assert.deepEqual([current.last,current.live_states,current.tail_states,result.reader_beats,current.advances],
    ['45127','45128','2','45130','45143'])
  assert.deepEqual([current.live_checks,current.tail_checks,current.reports,current.covered,run.same_beat_reports],
    ['903','0','903','903','7'])
  assert.deepEqual([current.verdict,result.result_checks,result.strict,result.combined],['pass','true','true','true'])
  const armies = t71('armies')
  assert.equal(armies.length,8)
  assert.deepEqual(armies.filter(r=>r.result==='victory 10').map(r=>[r.army,r.team]),[['4','3']])
})

test('one ordered sequence accounts for all 60 warnings on each side',()=>{
  const sides = t71('fresh-warnings')
  assert.deepEqual(sides.map(r=>[r.role,r.total,r.selector]),[['server','311','60'],['reader','313','60']])
  assert(t71('fresh-warnings').every(r=>r.missingMesh==='0'&&r.checksum==='0'))
  assert(table('../T71/fresh-warnings').filter(r=>r.case!=='A29').every(r=>r.selector==='0'))
  const sequence = []
  for(const {first,last,selector,log_actor,method,caller} of table('warnings')){
    assert.equal(+first,sequence.length+1)
    assert(Number.isInteger(+last)&&+last>=+first&&+last<=60)
    while (sequence.length<+last) sequence.push([selector,log_actor,method,caller])
  }
  assert.equal(sequence.length,60)
  assert.equal(sha(sequence.map(row=>row.join('\t')+'\n').join('')),'00a831f9d168f40ae00bcbff729244dffcfa65fe16d8b675254d62e4efb1d952')
  assert.equal(sequence.filter(r=>r[1]==='-').length,38)
  assert.equal(sequence.filter(r=>r[2]==='CreateAttachedEmitter').length,57)
  const counts = Object.groupBy(sequence,r=>r[0])
  assert.deepEqual(Object.entries(counts).map(([k,v])=>[k,v.length]),[
    ['Turret_Muzzle04',32],['AA_Barrel_L01',1],['Back_Turret02_Projectile03',2],['Char02',3],['Exhaust_Center',22]
  ])
})

test('the named actor and earlier selector hits have distinct T06 model identities',()=>{
  const units = table('../T06/actors')
  const access = table('../T06/access')
  const model = id => '/units/'+id+'/'+id+'_lod0.scm'
  for(const [unit,wave,provider] of [
    ['xsl0303','final4','units.scd'],['xaa0305','final2','units.scd'],
    ['uea0104','final1','units.scd'],['ura0107','final3','units.nx2']
  ]){
    assert.deepEqual(units.filter(r=>r.model===model(unit)).map(r=>[r.unit,r.test]),[[unit,wave]])
    const reads = access.filter(r=>r.vpath===model(unit)&&r.operations.split(',').includes('read'))
    assert.deepEqual(reads.map(r=>[r.provider,r.data_on]),[[provider,wave]])
  }
  const observed = table('warnings')
  assert.deepEqual(observed.filter(r=>r.log_actor!=='-').map(r=>[r.log_actor,r.selector]),[['xsl0303','Exhaust_Center']])
  const hits = name => table(name).filter(r=>r.kind==='string'&&observed.some(w=>w.selector===r.selector))
    .map(r=>[r.model,r.selector,r.api,r.index,r.status])
  assert.deepEqual(hits('../T46/a29-model-queries'),[[model('xaa0305'),'Turret_Muzzle04','cfunc_EntityIsValidBoneL','10','hit']])
  assert.deepEqual(hits('../T06/model-queries'),[[model('uea0104'),'Char02','cfunc_CreateSliderL','3','hit']])
  assert.deepEqual(hits('../T16/model-queries'),[
    [model('uea0104'),'Char02','cfunc_CreateSliderL','3','hit'],
    [model('ura0107'),'Char02','cfunc_CreateEmitterAtBoneL','4','hit'],
    [model('ura0107'),'Char02','cfunc_CreateLightParticleL','4','hit']
  ])
  assert(table('../T59/a29-requests').every(r=>!observed.some(w=>w.selector===r.selector)))
})

test('the four T06 recordings distinguish computed checks from stored reports',()=>{
  const runs = table('../T06/runs')
  const samples = table('../T06/samples')
  const coverage = table('../T59/a29-coverage')
  const previous = t71('coverage')
  assert.deepEqual(previous.map(r=>r.control),['final1','final2','final3','final4'])
  for (const prior of previous) {
    const test = prior.control
    const sparse = test==='final3'
    const run = runs.find(r=>r.test===test)
    const saved = coverage.find(r=>r.test===test)
    const live = samples.filter(r=>r.test===test)
    assert.deepEqual([run.last_beat,run.reader_beats,run.live_checks,run.reader_checks],
      ['60',sparse?'64':'73','2','2'])
    assert.deepEqual(live.map(r=>+r.beat),Array.from({length:61},(_,i)=>i))
    assert.deepEqual(live.filter(r=>r.native!=='-').map(r=>+r.beat),[0,50])
    assert.deepEqual([saved.reports,saved.first_missing,saved.beat_50_prior_advances],
      sparse?['1','50','-']:['2','-','64'])
    assert.deepEqual([prior.reported_beats,prior.missing_beats,prior.native_mismatches],
      sparse?['0','50','0']:['0,50','-','1'])
    assert.deepEqual([prior.altered_states,prior.first_state,prior.last_state,prior.changed_checks,prior.first_check],
      ['56','5','60','1','50'])
  }
})
