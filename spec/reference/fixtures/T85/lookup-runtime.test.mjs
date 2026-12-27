import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'
import edition from '../../../forms/sim-32/edition.json' with {type:'json'}

const table = name => records(readFileSync(new URL(name+'.tsv',import.meta.url),'utf8'),name)
const sha = text => createHash('sha256').update(text).digest('hex')
const one = rows => {
  assert.equal(rows.length,1)
  return rows[0]
}
const same = assert.deepEqual
const fields = ['final1','final2','final3','final4']
const profiles = ['N1','F2','N3','R4']
const runs = table('../T06/runs')
const actors = table('../T06/actors')
const samples = table('../T06/samples')
const recorded = table('../T79/short-reports')
const measured = table('../T79/short-lookups')
const queries = table('../T79/a29-model-queries')
const baseWarnings = table('../T79/short-notices').filter(r=>r.provider==='reference'&&r.role==='plain')
const registry = sha(table('../T02/registry').map(r=>r.ordinal+' '+r.identifier+'\r\n').join(''))
const ordinary = Object.fromEntries(table('ordinary-inputs').map(r=>[r.item,r.sha256]))
const states = {'F2':table('ordinary-states'),previous:table('../T80/states')}
const streams = [...table('ordinary-streams'),...table('../T80/streams')]
const data = {
  tools:table('lookup-tools'), readers:table('lookup-readers'), notices:table('lookup-notices'),
  reports:table('lookup-reports'), results:table('lookup-results'), comparison:table('lookup-comparison'),
  passes:table('ordinary-readers').filter(r=>r.role==='F'), operations:table('ordinary-operations'),
  models:table('ordinary-models')
}

function checkTools({tools}) {
  const prior = table('../T79/readers')
  const binary = role => one(prior.filter(r=>r.role===role)).binary_sha256
  const current = one(table('../T80/inputs').filter(r=>r.item==='reader')).sha256
  same([ordinary.reader,current],[binary('reader'),binary('reader')])
  same([edition.name,ordinary.sim32],['sim-32',edition.manifest_sha256])
  same(tools,[
    {role:'ordinary',source:'T80/inputs.tsv',source_role:'reader',passes:'8',binary_sha256:current},
    {role:'plain',source:'T79/readers.tsv',source_role:'plain',passes:'4',binary_sha256:binary('plain')},
    {role:'observed',source:'T79/readers.tsv',source_role:'observer',passes:'4',binary_sha256:binary('observer')}
  ])
  const t59 = table('../T59/a29-playback')
  same(tools.map(r=>r.binary_sha256),['reader','t16-plain','observer'].map(role=>one(t59.filter(r=>r.role===role)).binary_sha256))
  assert.equal(new Set(tools.map(r=>r.binary_sha256)).size,3)
}

function checkSlots({results,models,operations}){
  same([results.length,measured.length,queries.length],[5,5,5])
  for(const [i,r] of measured.entries()){
    const {test,unit,model,selector,reference_index} = r
    same([r.reference,r.generated_index,r.generated,r.classification],['hit','-','miss','measured'])
    const {seq} = one(actors.filter(a=>a.test===test&&a.unit===unit&&a.model===model))
    const native = {api:'cfunc_EntityIsValidBoneL',arg:'2',rule:'test',kind:'string',index:reference_index,status:'hit'}
    same(queries[i],{model,...native,selector,tests:test})
    same(results[i],{test,seq,unit,model,selector,...native,reference_index,
      logged:'true',native_calls:'1',plain_reads:'1',observed_reads:'1'})
    const id = unit.toUpperCase()
    const changed = one(models.filter(m=>m.model===id&&m.level==='0'))
    assert.notEqual(changed.sim31_sha256,changed.sim32_sha256)
    same(changed.reads.split(','),fields.map(f=>f===test?'1':'0'))
    assert.ok(one(operations.filter(p=>p.wave===test)).selected_models.split(',').includes(id+'_L0'))
  }
}

function checkPlayback({results,readers,notices,reports,comparison,passes,operations}) {
  same([readers.length,notices.length,reports.length,comparison.length,passes.length,operations.length],[8,16,7,4,8,4])
  const counts = [[24068,24068],[23978,23980],[24172,24171],[24002,24002]]
  const calls = ['2331','1657','2330','2123']
  for(const [i,id] of fields.entries()){
    const run = one(runs.filter(r=>r.test===id))
    const profile = profiles[i]
    const stream = one(streams.filter(r=>r.profile===profile))
    const sequence = (states[profile]??states.previous).filter(r=>r[profile]!=='-')
    const stateFile = sequence.map(r=>r.beat+' '+r[profile]+'\r\n').join('')
    const checkFile = '0 '+stream.check0+'\r\n50 '+stream.check50+'\r\n'
    const statesHash = sha(stateFile)
    const checksHash = sha(checkFile)
    same(sequence.map(r=>+r.beat),Array.from({length:+run.reader_beats},(_,k)=>k))
    same([stream.states,stream.states_sha256,stream.checks_sha256,stream.registry_sha256],
      [run.reader_beats,statesHash,checksHash,registry])

    const scheduled = samples.filter(r=>r.test===id&&r.native!=='-')
    same(scheduled.map(r=>r.beat),['0','50'])
    const different = scheduled.filter(r=>r.native!==stream['check'+r.beat]).map(r=>r.beat)
    same(different,i===3?[]:['50'])
    const saved = recorded.filter(r=>r.test===id)
    const source = one(operations.filter(r=>r.wave===id))
    same([source.recording_sha256,source.reports],[run.replay_sha256,saved.map(r=>r.beat).join(',')])
    const rows = saved.map(r=>{
      const computed = stream['check'+r.beat]
      return {...r,computed,matches:String(computed===r.digest)}
    })
    same(reports.filter(r=>r.test===id),rows)
    const mismatches = rows.filter(r=>r.matches==='false').length
    assert.equal(mismatches,i<2?1:0)
    const warningNames = one(baseWarnings.filter(r=>r.test===id)).order.split(',')
    if(mismatches)warningNames.push('checksum')
    const warningHash = sha(warningNames.join('\n')+'\n')
    const roles = ['plain','observed','ordinary1','ordinary2']
    same(notices.filter(r=>r.test===id),roles.map(role=>({test:id,role,order:warningNames.join(',')})))

    const outcome = {mismatches:String(mismatches),exit:String(mismatches)}
    const hashes = {registry_sha256:registry,states_sha256:statesHash,digests_sha256:checksHash,notice_order_sha256:warningHash}
    const requests = results.filter(r=>r.test===id).length
    same(comparison[i],{test:id,ordinary_passes:'2',requests:String(requests),check0:stream.check0,
      check50:stream.check50,missing_reports:i===2?'50':'-',different_checks:different.join(',')||'-',...outcome,...hashes})
    for(const j of [0,1]){
      const p = passes[2*i+j]
      same([p.wave,p.series,p.comparison,p.profile,p.boundary,p.changed_files,p.live_equal],
        [id,j?'82':'81',j?'repeat':'first',profile,'same','-','1'])
      same([p.mismatches,p.exit,p.ended,p.crash,p.warnings,p.checksum_warnings,p.errors,p.original_ops],
        [outcome.mismatches,outcome.exit,'False','False',String(warningNames.length),String(mismatches),'0','0'])
      same(readers[2*i+j],{test:id,provider:'sim-32',role:roles[j],recording_sha256:run.replay_sha256,
        live:'61',later:String(+run.reader_beats-61),checks:'2',reports:String(rows.length),...outcome,
        ended:'False',crash:'False',warnings:p.warnings,operations:String(counts[i][j]),
        events:j?String(2*requests):'0',calls:j?calls[i]:'0',...hashes})
    }
  }
}

test('ordinary, plain and observed readers retain three distinct published identities',()=>checkTools(data))
test('each T79 miss now has a direct read and one positive test at its reference slot',()=>checkSlots(data))
test('both controls agree with two ordinary passes through shutdown, including sparse report coverage',()=>checkPlayback(data))

for(const [label,change] of [
  ['ordinary reader assigned the plain pin',r=>r.tools[0].binary_sha256=r.tools[1].binary_sha256],
  ['incorrect slot',r=>r.results[2].index='5'],
  ['missing observed read',r=>r.results[1].observed_reads='0'],
  ['script disagrees',r=>r.results[3].logged='false'],
  ['duplicate native call',r=>r.results[0].native_calls='2'],
  ['plain pass claims a selector capture',r=>r.readers[0].calls='1'],
  ['lost ordinary repeat',r=>r.passes.pop()],
  ['different ordinary stream',r=>r.passes[2].profile='N2'],
  ['altered observer state file',r=>r.readers[3].states_sha256=r.readers[1].states_sha256],
  ['invented final3 report',r=>r.reports.push({...r.reports[1],test:'final3'})],
  ['false final3 agreement',r=>r.comparison[2].different_checks='-'],
  ['changed warning order',r=>r.notices[2].order=r.notices[2].order.split(',').reverse().join(',')]
]){
  test('reject '+label,()=>{
    const altered = structuredClone(data)
    change(altered)
    assert.throws(()=>{
      checkTools(altered)
      checkSlots(altered)
      checkPlayback(altered)
    },assert.AssertionError)
  })
}
