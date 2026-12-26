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
assert.deepEqual([catalog[5].case,catalog[5].id,catalog[5].slots],['A06','juniper_fault','4'])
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
    "T42/c11-model-queries.tsv",
    "T45/a09-model-queries.tsv",
    "T45/b09-model-queries.tsv"
  ]
const earlier=history.flatMap(file=>spec(file).map(q=>({file,q})))
const input={
  case:'B06',
  recording_sha256:'21475f097fe895fbed4fb43e8f43203f1f1fdc0dc976bda16a8200cee1224147',
  base_sha256:'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7',
  donor_sha256:'db9d8164fe6b35af3476fad67785e5467517fa64519afdcff2051ef4b7fd2a56',
  overlay_files:'6'
}
for(const r of spec('T35/a06-playback.tsv')){
  assert.deepEqual([r.case,r.recording_sha256,r.manifest_sha256],['A06',input.recording_sha256,input.base_sha256])
}
const oldInput=one(spec('T41/a06-inputs.tsv'))
assert.equal(oldInput.recording_sha256,input.recording_sha256)
assert.equal(oldInput.base_sha256,input.base_sha256)
assert.notEqual(oldInput.donor_sha256,input.donor_sha256)
const roles=['original','overlay','observer','plain']
const published={
  "inputs": "260b8ece3757f4ae6a7669b1bd1247e4cdbd90fa126ee6ce1307c88a77ab9280",
  "intervals": "215b47916377b579e57960a256b0d6cde7b6b323aaa8acb16821d23541d4acda",
  "earlier": "6568592d6350d2e8c9a562c34dac6a42191a5388cde36e9b1d4cd03715f99f57",
  "playback": "b2f8e6964f8789a85c047ab71a9cbf1d8259eeb8661470c86f75ffbef6adc597",
  "warnings": "a2e3ef77db0c797900efac1f1ce2203b2d650c7e00606bc7e40003f180ce8c35",
  "observed": "6a5377b55a219e3d985fa21c1ae45d3c96477bc6404ef9435f19238ee0124f9b",
  "logged": "cad3e7be8f587affbb4c598070090f643bd356c58f2605785e481de72f39768b",
  "requests": "60eb814b8d955d7bc7586317121fa40b880c5daca1a33d80416f3b58cea33963",
  "reads": "1e8788ddb31dd87ca81cab76771bc0860b983f875b991614e260fcedf1e34f07",
  "prior": "1c9eec1801a2cc3ff866a873a35868044c8d04b54727e27f096b4c9d8ad8dd25"
}
const data=Object.fromEntries(Object.keys(published).map(n=>[n,table('b06-'+n+'.tsv')]))
const fieldKey=(model,selector)=>model+' '+selector
function verify(db){
  assert.deepEqual(db.inputs,[input])
  assert.deepEqual(db.playback.map(r=>r.role),roles)
  assert.deepEqual(db.warnings.map(r=>r.role),roles)
  for(const p of db.playback){
    const original=p.role==='original'
    const isolated=['observer','plain'].includes(p.role)
    const w=one(db.warnings.filter(r=>r.role===p.role))
    assert.deepEqual([p.registry,p.checks,p.reports,p.crash],[registry,'285','285','False'])
    assert.deepEqual([p.states,p.game_end,p.ended,p.exit,p.mismatches,p.first_mismatch],original?
      ['14230','14227','True','0','0','-']:['14231','-','False','1','94','9550'])
    assert.equal(w.startup,isolated?'1':'0')
    assert.equal(w.selector,original?'3':'2')
    assert.equal(p.selector_errors,w.selector)
    assert.equal(w.checksum,p.mismatches)
    assert.equal(w.total,p.warnings)
    assert.equal(+w.total,Object.keys(w).filter(k=>!['role','total'].includes(k)).reduce((n,k)=>n+Number(w[k]),0))
    assert.equal(+p.warnings,(original?39:127)+Number(w.startup))
    assert.deepEqual([w.ai_fault,w.discarded,w.preferences,w.location,w.other],
      ['1',original?'25':'21','1',original?'2':'1','7'])
  }
  const intervals=[]
  for(const role of roles.slice(1))for(const versus of ['server','reader','overlay']){
    if(role===versus)continue
    const overlay=versus==='overlay'
    const n=versus==='server'?14228:overlay?14231:14230
    intervals.push({role,versus,states_compared:String(n),states_different:overlay?'0':String(n-9526),
      first_state:overlay?'-':'9526',missing_states:'0',extra_states:String(14231-n),checks_compared:'285',
      checks_different:overlay?'0':'94',first_check:overlay?'-':'9550',missing_checks:'0',extra_checks:'0'})
  }
  assert.deepEqual(db.intervals,intervals)
  const observed=one(db.observed)
  assert.deepEqual(observed,{"case":"B06","rows":"2038080","errors":"2","invalid":"0","ordinary_misses":"631"})
  assert.equal(observed.errors,'2')
  assert.equal(observed.invalid,'0')
  assert.equal(db.requests.reduce((n,r)=>n+Number(r.calls),0),+observed.errors)
  assert.deepEqual(db.logged,[
    {"selector":"Turret_Recoil_Right","api":"cfunc_CreateSliderL","reported":"-","calls":"2"}
  ])
  assert.equal(db.logged.length,1)
  for(const warning of db.logged){
    const request=one(db.requests.filter(r=>r.api===warning.api&&r.selector===warning.selector))
    assert.equal(request.calls,warning.calls)
    assert.equal(request.calls,'2')
    if(warning.reported!=='-')assert.equal(request.reported,warning.reported)
  }
  const pairs=new Map()
  const models=new Set()
  for(const r of db.requests){
    const owner=one(actors.filter(a=>basename(a.model)===basename(r.model)))
    assert.deepEqual([owner.unit,owner.model,owner.test],[r.unit,r.model,r.control])
    assert(r.reported==='-'||r.reported===r.unit)
    assert.deepEqual([r.case,r.arg,r.rule,r.kind,r.status],['B06','2','actor','string','error'])
    pairs.set(fieldKey(r.model,r.selector),r)
    models.add(r.model)
  }
  assert.deepEqual(db.requests,[
    {"case":"B06","unit":"uel0205","reported":"-","model":"/units/uel0205/uel0205_lod0.scm","api":"cfunc_CreateSliderL","arg":"2","rule":"actor","kind":"string","selector":"Turret_Recoil_Right","status":"error","calls":"2","control":"final1"}
  ])
  assert.deepEqual(db.earlier,[
    {"suite":"T35","unit":"uel0205","model":"/units/uel0205/uel0205_lod0.scm","selector":"Turret_Recoil_Left","source":"T35/model-queries.tsv","index":"3","hits":"2"},
    {"suite":"T35","unit":"xaa0202","model":"/units/xaa0202/xaa0202_lod0.scm","selector":"Contrail_Left","source":"T35/a06-model-queries.tsv","index":"14","hits":"0"},
    {"suite":"T41","unit":"uel0205","model":"/units/uel0205/uel0205_lod0.scm","selector":"Turret_Muzzle_Right","source":"T41/model-queries.tsv","index":"9","hits":"8"},
    {"suite":"T41","unit":"xaa0202","model":"/units/xaa0202/xaa0202_lod0.scm","selector":"Contrail_Right","source":"T41/a06-model-queries.tsv","index":"15","hits":"0"}
  ])
  assert.equal(db.earlier.length,4)
  assert.deepEqual(db.earlier.map(r=>[r.unit,r.selector,r.index,r.hits]),[
    ['uel0205','Turret_Recoil_Left','3','2'],
    ['xaa0202','Contrail_Left','14','0'],
    ['uel0205','Turret_Muzzle_Right','9','8'],
    ['xaa0202','Contrail_Right','15','0']
  ])
  for(const item of db.earlier){
    const old=one(spec(item.suite+'/a06-requests.tsv').filter(r=>r.model===item.model&&r.selector===item.selector))
    assert.equal(old.unit,item.unit)
    const q=one(earlier.filter(p=>p.file===item.source&&p.q.model===item.model&&p.q.selector===item.selector)).q
    assert.deepEqual([q.tests,q.index,q.status],[old.control,item.index,'hit'])
    assert(/^\d+$/.test(item.hits))
    models.add(item.model)
  }
  assert.deepEqual(db.reads,[
    {"role":"original","model":"/units/uel0205/uel0205_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"overlay","model":"/units/uel0205/uel0205_lod0.scm","source":"sim-19","reads":"1"},
    {"role":"observer","model":"/units/uel0205/uel0205_lod0.scm","source":"sim-19","reads":"1"},
    {"role":"plain","model":"/units/uel0205/uel0205_lod0.scm","source":"sim-19","reads":"1"},
    {"role":"original","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-11","reads":"1"},
    {"role":"overlay","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-19","reads":"2"},
    {"role":"observer","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-19","reads":"2"},
    {"role":"plain","model":"/units/xaa0202/xaa0202_lod0.scm","source":"sim-19","reads":"2"}
  ])
  assert.equal(db.reads.length,models.size*roles.length)
  for(const model of models){
    const original=one(db.reads.filter(r=>r.model===model&&r.role==='original'))
    const overlay=one(db.reads.filter(r=>r.model===model&&r.role==='overlay'))
    assert.equal(original.source,original.reads==='0'?'-':'sim-11')
    assert(+overlay.reads>0)
    assert.equal(overlay.source,db.earlier.some(t=>t.model===model)?'sim-19':'sim-11')
    for(const role of ['observer','plain']){
      const r=one(db.reads.filter(t=>t.role===role&&t.model===model))
      assert.deepEqual(r,{...overlay,role})
    }
  }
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
      prior.push({case:'B06',unit,model,selector,control,source:file,source_case:source.case,index:q.index,status:q.status})
    }
  }
  assert.deepEqual(db.prior,prior)
  assert.equal(fresh.length,0)
  const hit=one(prior)
  const request=one(db.requests)
  const earlierRequest=one(spec('T45/a09-requests.tsv'))
  assert.deepEqual(request,{...earlierRequest,case:'B06',calls:'2'})
  assert.deepEqual([request.api,request.rule,request.reported],['cfunc_CreateSliderL','actor','-'])
  const read=one(db.reads.filter(r=>r.role==='observer'&&r.model===request.model))
  assert.deepEqual([read.reads,read.source],['1','sim-19'])
  assert.deepEqual([hit.unit,hit.selector,hit.source,hit.source_case,hit.index,hit.status,hit.control],
    ['uel0205','Turret_Recoil_Right','T45/a09-model-queries.tsv','A09','4','hit','final1'])
  const limits=one(bounds.filter(r=>r.vpath===hit.model))
  assert.equal(limits.provider,'units.scd')
  assert(+hit.index<+limits.bone_count)
  const target=one(spec('T45/a09-targets.tsv'))
  assert.deepEqual([target.test,target.unit,target.model,target.selector,target.index,target.prior],
    [hit.control,hit.unit,hit.model,hit.selector,hit.index,'-'])
  const recordingPin=one(sources.filter(r=>r.test===hit.control)).replay_sha256
  const controls=spec('T45/a09-controls.tsv')
  assert.equal(controls.length,4)
  for(const provider of ['sim-19','reference']){
    const pair=controls.filter(r=>r.provider===provider)
    const plain=one(pair.filter(r=>r.observer==='false'))
    const observed=one(pair.filter(r=>r.observer==='true'))
    assert.deepEqual([plain.test,plain.recording_sha256,plain.registry,plain.states,plain.checks,plain.reports,plain.model_reads],
      [hit.control,recordingPin,registry,'61','2','2','1'])
    assert.deepEqual(observed,{...plain,observer:'true',validity:String(provider==='reference')})
    assert.equal(plain.mismatches,provider==='reference'?'0':'1')
  }
  assert(!Object.hasOwn(db,'model-queries'))
}
verify(data)
for(const [name,pin] of Object.entries(published))assert.equal(digest(raw('b06-'+name+'.tsv')),pin)
const negatives=[
  d=>{d.inputs[0].donor_sha256=oldInput.donor_sha256},
  d=>{d.playback[2].states='14230'},
  d=>{d.playback[3].game_end='14227'},
  d=>{d.playback[1].mismatches='0'},
  d=>{d.intervals[0].states_different='0'},
  d=>{d.intervals[1].first_check='-'},
  d=>{d.intervals.at(-1).first_state='9526'},
  d=>{d.earlier.pop()},
  d=>{d.earlier[1].hits='1'},
  d=>{d.requests[0].reported='uel0205'},
  d=>{d.warnings[2].startup='0'},
  d=>{d.warnings[1].checksum='0'},
  d=>{d.logged[0].reported='invalid'},
  d=>{d.observed[0].errors='0'},
  d=>{d.reads[1].reads='0'},
  d=>{d.requests[0].unit='no_actor'},
  d=>{d.requests[0].calls='1'},
  d=>{d.prior[0].source='T35/unknown.tsv'},
  d=>{d.prior.pop()},
  d=>{d.prior[0].index='9999'},
  d=>{d.prior[0].control='final0'},
  d=>{d['model-queries']=[d.prior[0]]}
]
for(const change of negatives){
  const copy=structuredClone(data)
  change(copy)
  assert.throws(()=>verify(copy),{name:'AssertionError'})
}
console.log('T45 B06 verified two slider failures, one earlier control and',negatives.length,'negative checks.')
