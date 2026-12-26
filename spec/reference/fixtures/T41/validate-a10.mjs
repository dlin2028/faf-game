import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,basename} from 'node:path'
import {createHash} from 'node:crypto'
const fixtures=process.argv[2]||join(import.meta.dirname,'..')
const text=(name,dir=import.meta.dirname)=>readFileSync(join(dir,name+'.tsv'),'utf8').replaceAll('\r\n','\n')
function table(name,dir=import.meta.dirname){
  const [header,...lines]=text(name,dir).trimEnd().split('\n')
  const keys=header.split('\t')
  assert.equal(new Set(keys).size,keys.length)
  return lines.map(line=>{
    const fields=line.split('\t')
    assert.equal(keys.length,fields.length)
    assert(fields.every(s=>s.length>0))
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const one=list=>{assert.equal(list.length,1);return list[0]}
const sha=s=>createHash('sha256').update(s).digest('hex')
const catalog=table('../../atlas/catalog',fixtures)
assert.equal(catalog.length,54)
assert.deepEqual([catalog[9].case,catalog[9].id,catalog[9].slots],['A10','amber_scallop','5'])
const past=table('T35/a10-playback',fixtures)
const prior=table('T35/a10-requests',fixtures)
const old=one(table('T35/a10-model-queries',fixtures))
assert.deepEqual([old.selector,old.index,old.status],['Turret_Muzzle01','4','hit'])
const actors=table('T06/actors',fixtures)
const registry=String(table('T02/registry',fixtures).length)
assert.equal(registry,'5334')
const source=table('T06/runs',fixtures)
const inputs={case:'A10',recording_sha256:'101f44748b4357f1f0f414a7d1c4be1c5bfc6d6edafb1a1d1ea876332e48baf0',
  base_sha256:'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7',
  donor_sha256:'1538fddb33f6c4ca05b07d7d9f793093399503b9587f4e1372c76917d0dc6701',overlay_files:'5'}
for(const row of past){
  assert.equal(row.recording_sha256,inputs.recording_sha256)
  assert.equal(row.manifest_sha256,inputs.base_sha256)
}
const names=['original','overlay','observer','plain']
const published={
  "inputs": "7f9f35d3042fbfe6e1ceb35b04f0fe66b5e86cfaba14b2832d89f655442fa926",
  "playback": "489359e48096b0ccf040ddb56558c51b3593bcb08b1db3c20f5c8d42ef4d6db6",
  "intervals": "c747cd00fe0fe9488736c5102db9dbd28c82137b0bd06bf2dd12ad00aec2e1ed",
  "warnings": "cd31e5cd5e797f378fc43a8cfc236ee55717b149203e63773d4b197d8d235422",
  "observed": "6ffdfb2a956ae437a428616a1910e3e7d3a59477aa7bc80b1a84e25064d5a84b",
  "requests": "6e186a5eacb048af43b03794c58840122d081db90ece0eccab2809fefe635b36",
  "reads": "b92dfa069374ea780ab0bf2a6596bfaabb3bbc854aa52971d905f374d14d93bd",
  "controls": "740f31ebcfa53845a0d1280a0905016c4a1b2fc34a015a587482601bd55a8210",
  "counts": "681f414b765253c1dd2c70d128f9c5ec5117844a78bc424f732ad7507ab69a99",
  "targets": "9ca03872646fd49048044844c0bbb301721c69cfd8fc6d16cebc4ac91277fc8e",
  "runs": "2cdf974e1d60da7c6b9429fee9d62b1ef8def12a6808dcac1128f9b66ebe2eb7",
  "model-queries": "d656a39c2156a845645fa9b162ec3900776c1578a07780448f1a208e8d14546f"
}
const data=Object.fromEntries(Object.keys(published).map(n=>[n,table('a10-'+n)]))
const earlier=['T01','T02','T03','T04','T06','T07','T14','T15','T16','T23','T26','T32','T35']
  .flatMap(k=>table(k+'/model-queries',fixtures)).concat(...['a06','a09','a10','a11','a14'].map(k=>table('T35/'+k+'-model-queries',fixtures)))
function verify(db){
  assert.deepEqual(db.inputs,[inputs])
  assert.deepEqual(db.playback.map(r=>r.role),names)
  assert.deepEqual(db.warnings.map(r=>r.role),names)
  for(const p of db.playback){
    const original=p.role==='original'
    const isolated=['observer','plain'].includes(p.role)
    const w=one(db.warnings.filter(r=>r.role===p.role))
    assert.deepEqual([p.registry,p.checks,p.reports,p.crash],[registry,'246','246','False'])
    assert.deepEqual([p.states,p.game_end,p.ended,p.exit,p.mismatches,p.first_mismatch],original?
      ['12294','12291','True','0','0','-']:['12295','-','False','1','105','7050'])
    assert.deepEqual([p.muzzle01_errors,p.muzzle02_errors,p.projectile_errors],original?['1','0','0']:['0','1','1'])
    assert.equal(w.startup,isolated?'1':'0')
    assert.equal(w.selector,original?'1':'2')
    assert.equal(w.checksum,p.mismatches)
    assert.equal(w.total,p.warnings)
    assert.equal(+w.total,Object.keys(w).filter(k=>!['role','total'].includes(k)).reduce((n,k)=>n+Number(w[k]),0))
    assert.equal(+p.warnings,(original?27:151)+Number(w.startup))
    if(!original)assert.deepEqual([w.ai_fault,w.discarded,w.preferences,w.location,w.other],['0','36','1','1','6'])
  }
  const intervals=[]
  for(const role of names.slice(1))for(const versus of ['server','reader','overlay']){
    if(role===versus)continue
    const server=versus==='server',overlay=versus==='overlay'
    const n=server?12292:overlay?12295:12294
    intervals.push({role,versus,states_compared:String(n),states_different:overlay?'0':String(n-7016),
      first_state:overlay?'-':'7016',missing_states:'0',extra_states:String(12295-n),checks_compared:'246',
      checks_different:overlay?'0':'105',first_check:overlay?'-':'7050',missing_checks:'0',extra_checks:'0'})
  }
  assert.deepEqual(db.intervals,intervals)
  const obs=one(db.observed)
  assert.deepEqual(obs,{"case":"A10","rows":"1160345","errors":"2","invalid":"0","ordinary_misses":"849","muzzle01_hits":"3","muzzle01_index":"4"})
  assert.equal(obs.muzzle01_index,old.index)
  assert.equal(obs.errors,'2')
  assert.equal(obs.invalid,'0')
  assert.equal(db.requests.length,2)
  const muzzle=one(db.requests.filter(r=>r.selector==='Turret_Muzzle02'))
  const projectile=one(db.requests.filter(r=>r.selector==='Back_Turret02_Projectile01'))
  assert.deepEqual([muzzle.unit,muzzle.reported,muzzle.model,muzzle.control],['xsb2104','xsb2104',old.model,'final4'])
  assert.deepEqual([projectile.unit,projectile.reported,projectile.control],['ues0202','ues0202','final1'])
  assert.deepEqual([one(prior).model,one(prior).selector],[muzzle.model,old.selector])
  assert.deepEqual(new Set(db.requests.map(r=>r.selector)),new Set(['Turret_Muzzle02','Back_Turret02_Projectile01']))
  const modelNames=new Set([old.model])
  const expectedQueries=[{"model":"/units/ues0202/ues0202_lod0.scm","api":"cfunc_EntityIsValidBoneL","arg":"2","rule":"test","kind":"string","selector":"Back_Turret02_Projectile01","index":"26","status":"hit","tests":"final1"},{"model":"/units/xsb2104/xsb2104_lod0.scm","api":"cfunc_EntityIsValidBoneL","arg":"2","rule":"test","kind":"string","selector":"Turret_Muzzle02","index":"5","status":"hit","tests":"final4"}]
  assert.deepEqual(db['model-queries'],expectedQueries)
  assert.equal(db.targets.length,2)
  assert.equal(expectedQueries.length,2)
  for(const r of db.requests){
    const owner=one(actors.filter(a=>basename(a.model)===basename(r.model)))
    assert.deepEqual([owner.model,owner.unit,owner.test],[r.model,r.unit,r.control])
    assert(r.reported==='-'||r.reported===r.unit)
    assert.deepEqual([r.case,r.api,r.arg,r.kind,r.rule,r.status,r.calls],
      ['A10','cfunc_CreateAttachedEmitterL','2','string','extended','error','1'])
    modelNames.add(r.model)
    const {model,selector,control:test,unit}=r
    assert(!earlier.some(p=>p.model===model&&p.kind==='string'&&p.selector===selector))
    const q=one(db['model-queries'].filter(x=>x.model===model&&x.selector===selector))
    assert.deepEqual([q.api,q.arg,q.rule,q.kind,q.tests],['cfunc_EntityIsValidBoneL','2','test','string',test])
    const target=one(db.targets.filter(t=>t.model===model&&t.selector===selector))
    assert.deepEqual([target.test,target.unit,target.index,target.prior],[test,unit,q.index,'-'])
    const bounds=one(table('../model-limits',fixtures).filter(r=>r.vpath===model))
    assert.equal(bounds.provider,'units.scd')
    if(q.status==='hit'){
      assert(/^\d+$/.test(q.index)&&+q.index<+bounds.bone_count)
      assert(!earlier.some(p=>p.model===model&&p.kind==='string'&&p.index===q.index))
    }else assert.deepEqual([q.status,q.index],['miss','-'])
  }
  for(const model of modelNames){
    const expected=names.map(role=>({role,model,source:role==='original'||model!==old.model?'sim-11':'sim-16',reads:'1'}))
    assert.deepEqual(db.reads.filter(a=>a.model===model),expected)
  }
  assert.equal(db.reads.length,names.length*modelNames.size)
  const tests=new Set(db.requests.map(r=>r.control))
  assert.deepEqual(db.runs,[{"test":"final1","units":"1","slots":"1","states":"61","checks":"2","first_state_difference":"5","first_check_difference":"50"},{"test":"final4","units":"1","slots":"1","states":"61","checks":"2","first_state_difference":"5","first_check_difference":"50"}])
  assert.equal(db.runs.length,tests.size)
  assert.equal(db.counts.length,new Set(db.requests.map(r=>r.unit)).size)
  assert.equal(db.controls.length,4*tests.size)
  for(const test of tests){
    const result=one(db.runs.filter(t=>t.test===test))
    const actors=db.counts.filter(r=>r.test===test)
    const targets=db.targets.filter(r=>r.test===test)
    assert.deepEqual([+result.units,+result.slots,result.states,result.checks],[actors.length,targets.length,'61','2'])
    for(const actor of actors){
      const seq=targets.filter(t=>t.unit===actor.unit&&t.model===actor.model).map(t=>+t.order)
      assert.deepEqual(seq,Array.from({length:+actor.count},(_,i)=>i+1))
    }
    const recorded=one(source.filter(r=>r.test===test))
    for(const provider of ['overlay','reference']){
      const both=db.controls.filter(r=>r.test===test&&r.provider===provider)
      const plain=one(both.filter(r=>r.observer==='false'))
      const observed=one(both.filter(r=>r.observer==='true'))
      assert.deepEqual([plain.recording_sha256,plain.registry,plain.states,plain.checks],[recorded.replay_sha256,registry,'61','2'])
      assert.deepEqual([plain.model_reads,plain.ended,plain.validity],[String(actors.length),'False','-'])
      assert.deepEqual([plain.reports,plain.mismatches,plain.warnings],provider==='reference'?['2','0','8']:['2','1','9'])
      const valid=new Set(targets.map(t=>String(provider==='reference'&&t.index!=='-')))
      const validity=valid.size>1?'mixed':Array.from(valid)[0]
      assert.deepEqual(observed,{...plain,observer:'true',validity})
    }
  }
}
verify(data)
for(const [name,digest] of Object.entries(published))assert.equal(sha(text('a10-'+name)),digest)
const negatives=[
  d=>{d.inputs[0].donor_sha256=d.inputs[0].base_sha256},
  d=>{d.playback[2].states='12294'},
  d=>{d.playback[3].game_end='12291'},
  d=>{d.playback[1].reports='245'},
  d=>{d.playback[1].mismatches='0'},
  d=>{d.intervals[0].states_different='0'},
  d=>{d.intervals[1].first_check='-'},
  d=>{d.intervals.at(-1).first_state='7016'},
  d=>{d.observed[0].muzzle01_hits='0'},
  d=>{d.reads[0].reads='0'},
  d=>{d.requests[0].unit='no_actor'},
  d=>{d.requests[1].calls='0'},
  d=>{d['model-queries'][0].index='9999'},
  d=>{d.targets[0].prior='0'},
  d=>{d.controls[0].mismatches='0'},
  d=>{d.controls.pop()},
  d=>{d.controls[1].validity='-'},
  d=>{d.warnings[2].startup='0'}
]
for(const change of negatives){
  const copy=structuredClone(data)
  change(copy)
  assert.throws(()=>verify(copy),{name:'AssertionError'})
}
console.log('T41 A10 verified both emitter failures, historical divergence, targeted controls and',negatives.length,'negative checks.')
