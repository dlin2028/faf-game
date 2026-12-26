import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,basename} from 'node:path'
import {createHash} from 'node:crypto'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
const raw=(name,dir=import.meta.dirname)=>readFileSync(join(dir,name),'utf8').replaceAll('\r\n','\n')
const digest=text=>createHash('sha256').update(text).digest('hex')
function table(file,dir=import.meta.dirname){
  const [header,...lines]=raw(file,dir).trimEnd().split('\n')
  const keys=header.split('\t')
  assert.equal(new Set(keys).size,keys.length)
  return lines.map(s=>{
    const fields=s.split('\t')
    assert.equal(fields.length,keys.length)
    assert(fields.every(v=>v.length>0))
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const spec=f=>table(f,fixtures)
const one=rows=>{assert.equal(rows.length,1);return rows[0]}
const catalog=spec('../../atlas/catalog.tsv')
assert.equal(catalog.length,54)
assert.deepEqual([catalog[13].case,catalog[13].id,catalog[13].slots],['A14','whelk_shoals','8'])
const actors=spec('T06/actors.tsv')
const sources=spec('T06/runs.tsv')
const bounds=spec('../model-limits.tsv')
const registry=String(spec('T02/registry.tsv').length)
assert.equal(registry,'5334')
const history=[
    "T01/model-queries.tsv",
    "T02/model-queries.tsv",
    "T03/model-queries.tsv",
    "T04/model-queries.tsv",
    "T06/model-queries.tsv",
    "T07/model-queries.tsv",
    "T14/model-queries.tsv",
    "T15/model-queries.tsv",
    "T16/model-queries.tsv",
    "T23/model-queries.tsv",
    "T26/model-queries.tsv",
    "T32/model-queries.tsv",
    "T35/model-queries.tsv",
    "T41/model-queries.tsv",
    "T35/a06-model-queries.tsv",
    "T35/a09-model-queries.tsv",
    "T35/a10-model-queries.tsv",
    "T35/a11-model-queries.tsv",
    "T35/a14-model-queries.tsv",
    "T41/a06-model-queries.tsv",
    "T41/a09-model-queries.tsv",
    "T41/a10-model-queries.tsv",
    "T42/a11-model-queries.tsv",
    "T42/b11-model-queries.tsv",
    "T42/c11-model-queries.tsv"
  ]
const earlier=history.flatMap(file=>spec(file).map(q=>({file,q})))
const recording='d96bddebd73f74759de65968ad904d2f694742ff864a8b8ae6a2670e63a00721'
const manifest='7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f'
for(const row of spec('T35/a14-playback.tsv')){
  assert.equal(row.case,'A14')
  assert.notEqual(row.recording_sha256,recording)
  assert.notEqual(row.manifest_sha256,manifest)
}
const roles=['reader','observer','t16-plain']
const published={
  "trial": "98119cb585a09412f2714edfc9ec72f9515dd7614339e3def37d31cd4c5e8d49",
  "playback": "248281a2513ae2da65f08e1608d1d821f15a98eb5094d9b748d96a63c07d1f0a",
  "warnings": "a6ce810a049b0331e93317cc8946cdb9c6934f9a113c299022e1f654e8eac6d0",
  "observed": "6d2ee428a0c9db1f264d98ee3bca24bad850237071cc60fdc6e4678dec08e8a5",
  "logged": "7a7c42c162f9f58a852dfcc69e5fdf75684947a8b797e53a6231127e13df85c7",
  "requests": "73bd32505cc681f80c8047d5e1048a63632a0b5b411089a51a79c0fe7067fc14",
  "reads": "670d45e46c8878553632c076a0f352f4314bc636e32348bfe6873c14b67dac6d",
  "prior": "7c4ca97e2bc5935e09b7651a4e790da3bdeadaf981166f8a7e205ea307140367"
}
const data=Object.fromEntries(Object.keys(published).map(n=>[n,table('c14-'+n+'.tsv')]))
const fieldKey=(model,selector)=>model+' '+selector
function verify(db){
  const trial=one(db.trial)
  assert.deepEqual(trial,{case:'C14',field:'whelk_shoals',players:'8',seed:'4165',focus:'-1',live_states:'16820',
    live_checks:'337',reports:'337',missing_reports:'0',same_beat_reports:'4',reader_tail:'2',failed:'false',
    server_warnings:'96',server_selector_errors:'1'})
  assert.equal(Math.ceil(+trial.live_states/50),+trial.live_checks)
  assert.equal(+trial.reports+Number(trial.missing_reports),+trial.live_checks)
  assert.deepEqual(db.playback.map(r=>r.role),roles)
  assert.deepEqual(db.warnings.map(r=>r.role),['server',...roles])
  for(const w of db.warnings){
    const server=w.role==='server',isolated=['observer','t16-plain'].includes(w.role)
    assert.deepEqual([w.selector,w.discarded,w.preferences,w.location,w.ai_fault,w.other_fault,w.other,w.startup],
      ['1','76','1','3','1','1',server?'13':'14',isolated?'1':'0'])
    assert.equal(+w.total,Object.keys(w).filter(k=>!['role','total'].includes(k)).reduce((n,k)=>n+Number(w[k]),0))
    if(server){assert.equal(w.total,trial.server_warnings);continue}
    const p=one(db.playback.filter(r=>r.role===w.role))
    assert.deepEqual([p.case,p.recording_sha256,p.manifest_sha256,p.registry,p.checks],['C14',recording,manifest,registry,trial.live_checks])
    assert.equal(+p.states,+trial.live_states+Number(trial.reader_tail))
    assert.equal(+p.game_end,+trial.live_states-1)
    assert.deepEqual([p.mismatches,p.selector_errors,p.warnings],['0',w.selector,w.total])
  }
  const observed=one(db.observed)
  assert.deepEqual(observed,{"case":"C14","rows":"2808569","errors":"1","invalid":"0","ordinary_misses":"1156"})
  assert.equal(observed.errors,trial.server_selector_errors)
  assert.equal(db.requests.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.equal(db.logged.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.deepEqual(db.logged,[
    {"api":"cfunc_CreateAttachedEmitterL","selector":"Turret_Muzzle_Right","reported":"-","calls":"1"}
  ])
  for(const warning of db.logged){
    const matching=db.requests.filter(r=>r.api===warning.api&&r.selector===warning.selector)
    assert.equal(matching.reduce((n,r)=>n+Number(r.calls),0),+warning.calls)
    if(warning.reported!=='-')assert(matching.every(r=>r.reported===warning.reported))
  }
  const pairs=new Map()
  const models=new Set()
  for(const r of db.requests){
    const owner=one(actors.filter(a=>basename(a.model)===basename(r.model)))
    assert.deepEqual([owner.unit,owner.model,owner.test],[r.unit,r.model,r.control])
    assert(r.reported==='-'||r.reported===r.unit)
    assert.deepEqual([r.case,r.arg,r.rule,r.kind,r.status],['C14','2','extended','string','error'])
    assert(/^[1-9]\d*$/.test(r.calls))
    const key=fieldKey(r.model,r.selector)
    pairs.set(key,r)
    models.add(r.model)
  }
  assert.deepEqual(db.requests,[
    {"case":"C14","unit":"uel0205","reported":"uel0205","model":"/units/uel0205/uel0205_lod0.scm","api":"cfunc_CreateAttachedEmitterL","arg":"2","rule":"extended","kind":"string","selector":"Turret_Muzzle_Right","status":"error","calls":"1","control":"final1"}
  ])
  for(const model of models){
    const expected=roles.map(role=>({role,model,source:'sim-18',reads:'1'}))
    assert.deepEqual(db.reads.filter(r=>r.model===model),expected)
  }
  assert.equal(db.reads.length,models.size*roles.length)
  const prior=[],fresh=[]
  for(const r of pairs.values()){
    const {unit,model,selector,control}=r
    const matches=earlier.filter(({q})=>q.model===model&&q.kind==='string'&&q.selector===selector)
    if(!matches.length){fresh.push(r);continue}
    for(const {file,q} of matches){
      assert.deepEqual(q,matches[0].q)
      const source=one(spec(file.replace('model-queries','requests')).filter(t=>t.model===model&&t.selector===selector))
      assert.deepEqual([source.unit,source.api,source.arg,source.rule,source.kind,source.control],
        [unit,r.api,r.arg,r.rule,r.kind,control])
      assert.deepEqual([q.api,q.arg,q.rule,q.kind,q.tests],['cfunc_EntityIsValidBoneL','2','test','string',control])
      assert.equal(q.index==='-',q.status==='miss')
      prior.push({case:'C14',unit,model,selector,control,source:file,source_case:source.case,index:q.index,status:q.status})
    }
  }
  assert.deepEqual(db.prior,prior)
  assert.equal(fresh.length,0)
  assert.equal(prior.length,1)
  const hit=one(prior)
  assert.deepEqual([hit.source,hit.source_case,hit.index,hit.status,hit.control],
    ['T41/model-queries.tsv','A02','9','hit','final1'])
  const target=one(spec('T41/targets.tsv'))
  assert.deepEqual([target.test,target.unit,target.model,target.selector,target.index,target.prior],
    [hit.control,hit.unit,hit.model,hit.selector,hit.index,'-'])
  const recordingPin=one(sources.filter(r=>r.test===hit.control)).replay_sha256
  const controls=spec('T41/controls.tsv')
  assert.equal(controls.length,4)
  for(const provider of ['overlay','reference']){
    const pair=controls.filter(r=>r.provider===provider)
    const plain=one(pair.filter(r=>r.observer==='false'))
    const observed=one(pair.filter(r=>r.observer==='true'))
    assert.deepEqual([plain.test,plain.recording_sha256,plain.registry,plain.states,plain.checks,plain.reports,plain.model_reads],
      [hit.control,recordingPin,registry,'61','2','2','1'])
    assert.deepEqual(observed,{...plain,observer:'true',validity:String(provider==='reference')})
  }
  const limits=one(bounds.filter(r=>r.vpath===hit.model))
  assert.equal(limits.provider,'units.scd')
  assert(/^\d+$/.test(hit.index)&&+hit.index<+limits.bone_count)
  assert(!Object.hasOwn(db,'model-queries'))
}
verify(data)
for(const [name,pin] of Object.entries(published))assert.equal(digest(raw('c14-'+name+'.tsv')),pin)
const negatives=[
  d=>{d.trial[0].reports='336'},
  d=>{d.trial[0].focus='1'},
  d=>{d.playback[2].states='16820'},
  d=>{d.playback[1].recording_sha256=manifest},
  d=>{d.playback[1].mismatches='1'},
  d=>{d.warnings[2].startup='0'},
  d=>{d.warnings[1].ai_fault='0'},
  d=>{d.logged[0].reported='invalid'},
  d=>{d.observed[0].errors='0'},
  d=>{d.reads[0].reads='0'},
  d=>{d.requests[0].unit='no_actor'},
  d=>{d.requests[0].calls='0'},
  d=>{d.prior[0].source='T35/unknown.tsv'},
  d=>{d.prior.pop()},
  d=>{d.prior[0].index='9999'},
  d=>{d['model-queries']=[d.prior[0]]},
  d=>{d.prior[0].control='final0'},
  d=>{d.prior[0].selector='other'},
  d=>{d.prior[0].model='other'}
]
for(const change of negatives){
  const copy=structuredClone(data)
  change(copy)
  assert.throws(()=>verify(copy),{name:'AssertionError'})
}
console.log('T42 C14 verified one failed emitter, its earlier control and',negatives.length,'negative checks.')
