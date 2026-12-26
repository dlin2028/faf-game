import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,basename} from 'node:path'
import {createHash} from 'node:crypto'

const root=import.meta.dirname
const raw=file=>readFileSync(file,'utf8').replaceAll('\r\n','\n')
const one=rows=>{assert.equal(rows.length,1);return rows[0]}
const hash=text=>createHash('sha256').update(text).digest('hex')
export function table(path){
 const text=raw(path)
 assert(text.endsWith('\n'))
 const [header,...lines]=text.slice(0,-1).split('\n')
 const keys=header.split('\t')
 assert.equal(new Set(keys).size,keys.length)
 return lines.map(line=>{
   const cells=line.split('\t')
   assert.equal(cells.length,keys.length)
   assert(cells.every(s=>s.length))
   return Object.fromEntries(keys.map((key,i)=>[key,cells[i]]))
 })
}
const baseline={
 A29:{batch:'1',label:'001',limit:'112000',field:'outer_beacon',last:39383,errors:1100,states:39386,checks:788,same:12,models:200,content:311,
 resultBeats:[39353,27465,39353,39301,39353,28973,39353,28333],
 recording:'da44f272dd06bba71a96c7979db359240d21b65900d651e7191c3741eba36527',
 match:'0875c2e9ca96ae1aeb48248e82303c6f8a67586a08b7805b18668ed5634f644b'},
 A52:{batch:'3',label:'001',limit:'28000',field:'saltwind_expanse',last:23655,errors:91,states:23658,checks:474,same:2,models:153,content:234,
 resultBeats:[23625,8605,23625,23573,23625,15973,23625,12997],
 recording:'fd91d511e321b02f511ba5ae9be41713245d099b19bd70c4f1238b17faa495fa',
 match:'57cf25a10f0a627c580f9c93220a9712f9a3ca45a90ff06a9a81acf9c26fb097'},
 A07:{batch:'3',label:'003',limit:'28000',field:'garnet_steps',last:13891,errors:2,states:13894,checks:278,same:7,models:119,content:178,
 resultBeats:[13861,8821,13861,13809,13861,12065],
 recording:'e0be968852570418d9d9fb92a624065c959d4190f6fead817d5abb0981abac3c',
 match:'597208f8d36c78920b6cd3b23d9febabc3883d3a434c3af1932bb62ec192d626'},
 A28:{batch:'7',label:'002',limit:'28000',field:'longswale',last:14343,errors:2,states:14346,checks:287,same:1,models:125,content:197,
 resultBeats:[14313,7961,14313,14261,14313,12145,14313,10033],
 recording:'eca57dc12ee4abaa4a2fa107357ea75c04b51471ebd42a0e946da27ce1001a2b',
 match:'dedeed773fe768eb24998c2c30d1b6d8baa3514f61f327574733b63603a7424e'}
}
export const cases=Object.keys(baseline)
const manifest='8dc8f37c536edccc310f03dde8c78f0783ef52ad655dffad216f737c5b509bab'
const binary={
 server:'d7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b',
 reader:'4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284',
 observer:'9aebfaa5fefe8607bf806097dc89823d3f0348cc7919638478407015a53da36e',
 't16-plain':'91ffbd9ec2d513c7672b6ccd32d9e44e148dd66b8fd70c0dfa4af4d383e3eb9a'
}
const roles=['reader','observer','t16-plain']


export function checkRecording(id,db){
 const {field,last,states,checks,errors,recording,match,same,resultBeats}=baseline[id]
 const trial=one(db.trial)
 assert.deepEqual([trial.case,trial.field,trial.players,trial.seed,trial.focus],[id,field,String(resultBeats.length),'4165','-1'])
 assert.deepEqual([trial.recording_sha256,trial.match_sha256,trial.manifest_sha256,trial.server_sha256],
   [recording,match,manifest,binary.server])
 assert.deepEqual([trial.stopped,trial.verdict,trial.missing],['false','passed','-'])
 assert.equal(+trial.last_beat,last)
 assert.equal(+trial.live_states,last+1)
 assert.equal(+trial.advances,last+1)
 assert.equal(+trial.live_checks,Math.ceil((last+1)/50))
 assert.equal(+trial.reports,checks)
 assert.equal(+trial.reader_tail,states-(last+1))
 assert.equal(+trial.server_selector_errors,errors)
 assert.equal(db.reports.length,checks)
 const reported=db.reports.filter(r=>r.status==='matched')
 assert.equal(reported.length,+trial.reports)
 for(const [i,r] of db.reports.entries()){
   const beat=50*i
   assert.equal(r.beat,String(beat))
   assert.equal(r.status,'matched')
   assert(Number.isInteger(+r.prior_advances)&&+r.prior_advances>=beat&&+r.prior_advances<=beat+127)
   assert(+r.prior_advances<=+trial.advances)
   if(beat===0)assert.equal(r.prior_advances,'0')
 }
 assert.equal(reported.filter(r=>r.beat===r.prior_advances).length,+trial.same_beat)
 assert.equal(+trial.same_beat,same)
 assert.deepEqual(one(db.commands),{case:id,sources:'1',commands:'0',advances:trial.advances,checks:trial.reports,terminal:'true'})
 assert.deepEqual(db.outcomes,resultBeats.map((beat,i)=>({case:id,army:String(i+1),beat:String(beat),
   result:i%2===0?'victory 10':'defeat -10',game_end:String(last),frames:String(states)})))
}

function checkReaders(id,db){
 const ref=baseline[id],trial=one(db.trial)
 assert.deepEqual(db.playback.map(r=>r.role),roles)
 assert.deepEqual(db.warnings.map(r=>r.role),['server',...roles])
 const original=one(db.warnings.filter(w=>w.role==='reader'))
 assert.equal(db.order.length,+original.total)
 const categories=Object.keys(original).filter(k=>!['role','total','startup'].includes(k))
 for(const [i,row] of db.order.entries()){
   assert(categories.includes(row.reader))
   assert.deepEqual(row,{ordinal:String(i+1),reader:row.reader,observer:row.reader,'t16-plain':row.reader})
 }
 for(const key of categories)assert.equal(db.order.filter(r=>r.reader===key).length,+original[key])
 const access=one(db.access.filter(r=>r.role==='reader'))
 assert.deepEqual([+access.models,+access.content],[ref.models,ref.content])
 assert.deepEqual(db.access.map(r=>r.role),roles)
 for(const r of db['access-differences']){
   assert(roles.slice(1).includes(r.role))
   assert(['stat','read','map'].includes(r.operation))
   assert(['content','packages'].includes(r.source))
   assert(/^[a-z0-9.]+$/.test(r.group))
   assert(/^[1-9]\d*$/.test(r.original)&&/^[1-9]\d*$/.test(r.repeated)&&r.original!==r.repeated)
 }
 for(const row of db.access){
   const expected={...access,role:row.role}
   for(const r of db['access-differences'].filter(t=>t.role===row.role)){
     expected[r.operation]=String(Number(expected[r.operation])+Number(r.repeated)-Number(r.original))
   }
   assert.deepEqual(row,expected)
 }
 for(const w of db.warnings){
   const server=w.role==='server'
   const isolated=!server&&w.role!=='reader'
   const values=Object.keys(w).filter(k=>!['role','total'].includes(k)).map(k=>Number(w[k]))
   assert(values.every(n=>Number.isSafeInteger(n)&&n>=0))
   assert.equal(values.reduce((n,v)=>n+v,0),+w.total)
   assert.equal(+w.startup,Number(isolated))
   assert.equal(+w.selector,ref.errors)
   assert.equal(+w.missingMesh,0)
   if(server){
     assert.equal(w.total,trial.server_warnings)
     continue
   }
   if(isolated)assert.deepEqual(w,{...original,role:w.role,startup:'1',total:String(Number(original.total)+1)})
   const p=one(db.playback.filter(r=>r.role===w.role))
   assert.deepEqual([p.case,p.binary_sha256,p.recording_sha256,p.manifest_sha256,p.focus,p.registry],
     [id,binary[w.role],ref.recording,manifest,'-1','5334'])
   assert.deepEqual([+p.states,+p.checks],[ref.states,ref.checks])
   assert.equal(+p.states,Number(trial.live_states)+Number(trial.reader_tail))
   assert.equal(+p.states,ref.last+3)
   assert.deepEqual([p.game_end,p.ended],[String(ref.last),'true'])
   assert.deepEqual([p.mismatches,p.state_differences,p.check_differences,p.selector_errors,p.warnings],
     ['0','0','0',w.selector,w.total])
 }
}

const key=({model,selector})=>model+'\t'+selector
const total=(rows,column)=>rows.reduce((n,r)=>n+Number(r[column]),0)
function checkAttribution(id,db){
 const obs=one(db.observed)
 assert.deepEqual([obs.case,+obs.errors,+obs.invalid,+obs.unresolved],[id,baseline[id].errors,0,0])
 const statuses=new Map(db.statuses.map(row=>[row.status,Number(row.count)]))
 for(const {status,count} of db.statuses){
   assert(['hit','miss','present','absent','callback','special','count','error','invalid'].includes(status))
   assert(/^[1-9]\d*$/.test(count))
 }
 assert.equal(statuses.size,db.statuses.length)
 assert.equal(total(db.statuses,'count'),+obs.rows)
 assert.deepEqual([statuses.get('error'),statuses.get('miss'),statuses.get('invalid')??0],
   [+obs.errors,+obs.ordinary_misses,+obs.invalid])
 assert.equal(total(db.requests,'calls'),+obs.errors)
 assert.equal(total(db.logged,'calls'),+obs.errors)
 assert.equal(db['error-order'].length,+obs.errors)
 const counts=new Map()
 for(const [n,row] of db['error-order'].entries()){
   assert.equal(row.ordinal,String(n+1))
   if(!counts.has(row.group))assert.equal(row.group,String(counts.size+1))
   counts.set(row.group,(counts.get(row.group)??0)+1)
 }
 assert.deepEqual([...counts.values()],db.requests.map(r=>+r.calls))
 const logged=new Map(),models=new Set(),pairs=new Map()
 for(const r of db.requests){
   const owner=one(db.actors.filter(a=>basename(a.model)===basename(r.model)))
   assert.deepEqual([owner.unit,owner.model,owner.test],[r.unit,r.model,r.control])
   assert(r.reported==='-'||r.reported===owner.unit)
   assert(r.log_actor==='-'||r.log_actor===owner.unit)
   assert(r.log_api==='-'||r.log_api===r.api)
   assert.deepEqual([r.case,r.kind,r.status],[id,'string','error'])
   assert(/^[A-Za-z_-]+$/.test(r.rule))
   assert(/^cfunc_[A-Za-z_]+L$/.test(r.api)&&/^[A-Za-z0-9_]+$/.test(r.selector))
   assert(/^[1-9]\d*$/.test(r.calls)&&/^[1-9]\d*$/.test(r.arg))
   const tuple=[r.api,r.selector,r.log_actor,r.log_api].join('\t')
   logged.set(tuple,(logged.get(tuple)??0)+Number(r.calls))
   pairs.set(key(r),r)
   models.add(r.model)
 }
 assert.deepEqual(db.logged.map(r=>[r.api,r.selector,r.reported,r.log_api,r.calls].join('\t')),
   [...logged].map(([tuple,n])=>tuple+'\t'+n))
 assert.equal(db.actors.length,models.size)
 assert.equal(db.reads.length,models.size*roles.length)
 for(const model of models){
   const trace=db.reads.filter(r=>r.model===model)
   assert(trace.length>0&&/^[1-9]\d*$/.test(trace[0].reads))
   assert.deepEqual(trace,roles.map(role=>({role,model,source:'sim-26',reads:trace[0].reads})))
 }
 for(const a of db.actors){
   assert(models.has(a.model)&&a.model==='/units/'+a.unit+'/'+a.unit+'_lod0.scm')
   assert(/^[1-9]\d*$/.test(a.bound)&&/^final[1-4]$/.test(a.test))
   assert(/^[0-9a-f]{64}$/.test(a.recording_sha256))
 }
 return pairs
}

function checkLookups(id,db,pairs){
 const occupied=new Map()
 const prior=new Set()
 function account(row){
   const pair=pairs.get(key(row))
   assert(pair)
   const actor=one(db.actors.filter(a=>a.model===row.model))
   if(row.status==='miss')assert.equal(row.index,'-')
   else{
     assert.equal(row.status,'hit')
     assert(/^(0|[1-9]\d*)$/.test(row.index)&&+row.index<+actor.bound)
     const slot=row.model+'\t'+row.index
     if(occupied.has(slot))assert.equal(occupied.get(slot),row.selector)
     occupied.set(slot,row.selector)
   }
   return pair
 }
 for(const r of db.prior){
   const pair=account(r)
   assert.deepEqual([r.case,r.unit,r.control],[id,pair.unit,pair.control])
   const source=key(r)+'\t'+r.source
   assert(/^T\d+\/[a-z0-9-]*model-queries\.tsv$/.test(r.source))
   assert(!prior.has(source))
   prior.add(source)
   assert(db.prior.filter(row=>key(row)===key(r)).every(row=>row.status===r.status&&row.index===r.index))
 }
 const fresh=[...pairs.values()].filter(row=>!db.prior.some(r=>key(row)===key(r)))
 assert.equal(fresh.length,db['model-queries'].length)
 assert.equal(fresh.length,db.targets.length)
 assert.equal(2*fresh.length,db.lookups.length)
 for(const r of fresh){
   const q=one(db['model-queries'].filter(x=>key(x)===key(r)))
   assert.equal(q.status,'hit','unconfirmed reference control')
   account(q)
   const target=one(db.targets.filter(x=>key(x)===key(r)))
   assert.deepEqual([q.api,q.arg,q.rule,q.kind,q.tests],['cfunc_EntityIsValidBoneL','2','test','string',r.control])
   assert.deepEqual([target.test,target.unit,target.index,target.prior],[r.control,r.unit,q.index,'-'])
   const {tests,...data}=q
   const detail={...data,test:tests,unit:r.unit,calls:'1'}
   const rows=db.lookups.filter(x=>key(x)===key(r))
   assert.deepEqual(rows,[{...detail,provider:'reference',logged:String(q.status==='hit')},
     {...detail,provider:'sim-26',index:'-',status:'miss',logged:'false'}])
 }
 return fresh
}

function checkControls(db,fresh){
 const tests=new Set(fresh.map(r=>r.control))
 assert.equal(db.controls.length,4*tests.size)
 assert.equal(db.runs.length,tests.size)
 assert.equal(db.coverage.length,tests.size)
 assert.equal(db.samples.length,61*tests.size)
 assert.equal(db.counts.length,new Set(fresh.map(r=>r.unit)).size)
 for(const test of tests){
   const byTest=r=>r.test===test
   const run=one(db.runs.filter(byTest))
   const coverage=one(db.coverage.filter(byTest))
   const counts=db.counts.filter(byTest),targets=db.targets.filter(byTest)
   const controls=db.controls.filter(byTest)
   const pin=one([...new Set(db.actors.filter(byTest).map(a=>a.recording_sha256))])
   assert.deepEqual([run.states,run.checks,+run.units,+run.slots],['61','2',counts.length,targets.length])
   assert.deepEqual([coverage.reports,coverage.first_missing],test==='final3'?['1','50']:['2','-'])
   if(coverage.reports==='1')assert.equal(coverage.beat_50_prior_advances,'-')
   else assert(+coverage.beat_50_prior_advances>=50&&+coverage.beat_50_prior_advances<100)
   for(const unit of new Set(targets.map(t=>t.unit))){
     const actor=one(counts.filter(c=>c.unit===unit))
     const seq=targets.filter(t=>t.unit===unit&&t.model===actor.model).map(t=>+t.order)
     assert(seq.length>0)
     assert.deepEqual(seq,Array.from({length:+actor.count},(_,i)=>i+1))
   }
   const samples=db.samples.filter(byTest)
   assert.equal(samples.length,61)
   for(const [beat,s] of samples.entries()){
     assert.equal(+s.beat,beat)
     assert.equal(s.reference_state,'true')
     assert.equal(s.sim_state,'true')
     assert(['true','false'].includes(s.providers_state))
     const checked=beat%50===0
     assert.equal(s.reference_check,checked?'true':'-')
     assert.equal(s.sim_check,s.reference_check)
     assert((checked?['true','false']:['-']).includes(s.providers_check))
   }
   assert.equal(run.first_state_difference,samples.find(s=>s.providers_state==='false')?.beat??'-')
   assert.equal(run.first_check_difference,samples.find(s=>s.providers_check==='false')?.beat??'-')
   for(const provider of ['sim-26','reference']){
     const both=controls.filter(r=>r.provider===provider)
     const plain=one(both.filter(r=>r.observer==='false')),observed=one(both.filter(r=>r.observer==='true'))
     assert.deepEqual([plain.recording_sha256,plain.registry,plain.states,plain.checks,plain.reports],
       [pin,'5334',run.states,run.checks,coverage.reports])
     assert.deepEqual([plain.model_reads,plain.ended,plain.validity],[String(counts.length),'False','-'])
     const missed=samples.filter(r=>r.providers_check==='false'&&+r.beat<50*Number(coverage.reports))
     assert.equal(+plain.mismatches,provider==='reference'?0:missed.length)
     assert.equal(plain.exit,+plain.mismatches===0?'0':'1')
     const valid=new Set(targets.map(t=>String(provider==='reference'&&t.index!=='-')))
     const validity=valid.size===1?Array.from(valid)[0]:'mixed'
     assert.deepEqual(observed,{...plain,observer:'true',validity})
   }
 }
}

function checkLinks(id,db,pairs,fixtures,manifest){
 const actors=table(join(fixtures,'T06/actors.tsv'))
 const runs=table(join(fixtures,'T06/runs.tsv'))
 const limits=table(join(fixtures,'../model-limits.tsv'))
 const registry=table(join(fixtures,'T02/registry.tsv'))
 assert.equal(registry.length,5334)
 const atlas=one(table(join(fixtures,'../../atlas/catalog.tsv')).filter(r=>r.case===id))
 assert.deepEqual([atlas.id,atlas.slots],[baseline[id].field,String(baseline[id].resultBeats.length)])
 for(const a of db.actors){
   const source=one(actors.filter(t=>basename(t.model)===basename(a.model)))
   assert.deepEqual([a.unit,a.test,a.model],[source.unit,source.test,source.model])
   assert.equal(a.recording_sha256,one(runs.filter(t=>t.test===a.test)).replay_sha256)
   const limit=one(limits.filter(t=>t.vpath===a.model))
   assert.deepEqual([limit.bone_count,limit.provider],[a.bound,'units.scd'])
 }
 const earlier=[]
 for(const [file,pin] of Object.entries(manifest.prior)){
   assert(/^T\d+\/[a-z0-9-]*model-queries\.tsv$/.test(file))
   const local=f=>file.startsWith('T59/')?join(root,f.slice(4)):join(fixtures,f)
   assert.equal(hash(raw(local(file))),pin,file)
   const measured=table(local(file))
   for(const q of measured){
     if(q.kind!=='string')continue
     if(!pairs.has(key(q))){
       assert(!db['model-queries'].some(r=>r.model===q.model&&r.status==='hit'&&r.index===q.index))
       continue
     }
     const r=pairs.get(key(q))
     assert.deepEqual([q.api,q.arg,q.rule,q.tests],['cfunc_EntityIsValidBoneL','2','test',r.control])
     const source=table(local(file.replace('model-queries','requests'))).filter(t=>key(t)===key(q))
     assert(source.length>0)
     assert(source.every(t=>t.unit===r.unit&&t.control===r.control&&t.status==='error'))
     const target=one(table(local(file.replace('model-queries','targets'))).filter(t=>key(t)===key(q)))
     assert.deepEqual([target.unit,target.test,target.index,target.prior],[r.unit,r.control,q.index,'-'])
     const arms=table(local(file.replace('model-queries','controls'))).filter(t=>t.test===r.control)
     const reference=arms.filter(a=>a.provider==='reference')
     assert.equal(reference.length,2)
     const pin=one(runs.filter(t=>t.test===r.control)).replay_sha256
     for(const arm of reference){
       assert.deepEqual([arm.recording_sha256,arm.registry,arm.states,arm.checks,arm.mismatches],[pin,'5334','61','2','0'])
       assert(+arm.model_reads>0)
     }
     assert.equal(one(reference.filter(a=>a.observer==='false')).validity,'-')
     assert.equal(one(reference.filter(a=>a.observer==='true')).validity,'true')
     earlier.push({case:id,unit:r.unit,model:r.model,selector:r.selector,control:r.control,
       source:file,source_case:source[0].case,index:q.index,status:q.status})
   }
 }
 const sorted=rows=>rows.map(r=>JSON.stringify(r)).sort()
 assert.deepEqual(sorted(db.prior),sorted(earlier))
}

function checkFrozen(id,db){
 const base=baseline[id],s=one(db.sequence)
 assert.deepEqual([s.case,s.batch,s.label,s.limit,s.speed],[id,base.batch,base.label,base.limit,'10'])
 const names={
   cfunc_CreateTrailL:'CreateTrail',
   cfunc_CreateAttachedEmitterL:'CreateAttachedEmitter',
   cfunc_CreateLightParticleL:'CreateLightParticle',
   cfunc_UnitHideBoneL:'HideBone',
   cfunc_AttachBeamEntityToEntityL:'-'
 }
 assert.equal(db.stack.length,db.requests.length)
 for(const [i,row] of db.stack.entries()){
   const r=db.requests[i]
   assert(Object.hasOwn(names,r.api))
   assert.deepEqual(row,{case:id,group:String(i+1),log_name:names[r.api],native_binding:r.api,calls:r.calls})
   assert.equal(r.log_api,row.log_name.startsWith('Create')?r.api:'-')
   assert.equal(r.rule,row.log_name==='HideBone'?'strict':'extended')
 }
 const rows=db['error-order'].map(({group})=>{
   const {model,reported,api,arg,rule,kind,selector,status}=db.requests[Number(group)-1]
   return [model,reported,api,arg,rule,kind,selector,'-',status].join('\t')
 })
 assert.equal(hash(rows.join('\n')+'\n'),s.errors_sha256)
 const serialized=table=>[Object.keys(table[0]),...table.map(row=>Object.values(row))].map(r=>r.join('\t')+'\n').join('')
 assert.equal(hash(serialized(db.reports)),s.reports_sha256)
 assert.equal(hash(serialized(db.statuses)),s.statuses_sha256)
 assert.deepEqual(db.receipts.map(r=>r.role),['server','reader','t16-plain','observer'])
 const [server,reader]=db.receipts
 for(const row of db.receipts){
   assert.deepEqual([row.case,row.exit,row.first_state,row.first_check,row.first_registry],[id,'0','-','-','-'])
   assert(/^[a-f0-9]{64}$/.test(row.states_sha256))
   assert(/^[a-f0-9]{64}$/.test(row.checks_sha256))
   assert.equal(row.checks_sha256,server.checks_sha256)
   if(row!==server)assert.equal(row.states_sha256,reader.states_sha256)
 }
 assert.notEqual(server.states_sha256,reader.states_sha256)
}

export function validate(id,db){
 checkRecording(id,db)
 checkReaders(id,db)
 const pairs=checkAttribution(id,db)
 checkFrozen(id,db)
 const fresh=checkLookups(id,db,pairs)
 checkControls(db,fresh)
 return pairs
}

export function load(id){
 assert(cases.includes(id))
 const prefix=join(root,id.toLowerCase()+'-')
 const pins=JSON.parse(raw(prefix+'checks.json'))
 const db={}
 for(const [name,pin] of Object.entries(pins.files)){
   assert(/^[a-z-]+$/.test(name))
   const file=prefix+name+'.tsv'
   assert.equal(hash(raw(file)),pin,name)
   db[name]=table(file)
 }
 return {pins,db}
}

export function run(id,fixtures){
 const {db,pins}=load(id)
 const pairs=validate(id,db)
 for(const earlier of cases.slice(0,cases.indexOf(id))){
   const prior=load(earlier).db
   const source='T59/'+earlier.toLowerCase()+'-model-queries.tsv'
   const queries=prior['model-queries']
   assert.equal(pins.prior[source],hash(raw(join(root,source.slice(4)))))
   const shared=queries.filter(q=>pairs.has(key(q)))
   assert.deepEqual(db.prior.filter(r=>r.source===source).map(r=>key(r)).sort(),shared.map(q=>key(q)).sort())
   for(const q of shared){
     const row=one(db.prior.filter(r=>r.source===source&&key(r)===key(q)))
     assert.deepEqual([row.source_case,row.control,row.index,row.status],[earlier,q.tests,q.index,q.status])
   }
   assert(!db['model-queries'].some(q=>prior.requests.some(r=>key(r)===key(q))))
 }
 if(fixtures)checkLinks(id,db,pairs,fixtures,pins)
 const observed=one(db.observed)
 console.log(id,'verified',observed.errors,'errors,',observed.ordinary_misses,'ordinary misses,',pairs.size,
   'pairs,',db.targets.length,'new controls,',db.targets.filter(r=>r.index==='-').length,'reference misses')
}
if(import.meta.main){
 for(const id of cases)run(id,process.argv[2])
}
