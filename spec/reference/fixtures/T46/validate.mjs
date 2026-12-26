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
 A30:{field:'march_of_terns',last:24483,errors:659,states:24486,checks:490,mesh:162,
 recording:'4adef934266486d9ecc51b05c8240845fd0972e923da25ab2e645d91f255410b',
 match:'260d6c71c474763ba8fd804b1355c98055a638a198753d0f29e9e9ab04c582af'},
 A29:{field:'outer_beacon',last:28000,errors:2246,states:28004,checks:561,mesh:4992,
 recording:'5bb60f0b491f1ac05eee49c0162447660f10edcb6248470e6dacdb814b890e21',
 match:'0875c2e9ca96ae1aeb48248e82303c6f8a67586a08b7805b18668ed5634f644b'}
}
const manifest='4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const binary={
 server:'d7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b',
 reader:'4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284',
 observer:'9aebfaa5fefe8607bf806097dc89823d3f0348cc7919638478407015a53da36e',
 't16-plain':'91ffbd9ec2d513c7672b6ccd32d9e44e148dd66b8fd70c0dfa4af4d383e3eb9a'
}
const roles=['reader','observer','t16-plain']


export function checkRecording(id,db){
 const stopped=id==='A29'
 const {field,last,states,checks,errors,recording,match}=baseline[id]
 const trial=one(db.trial)
 assert.deepEqual([trial.case,trial.field,trial.players,trial.seed,trial.focus],[id,field,'8','4165','-1'])
 assert.deepEqual([trial.recording_sha256,trial.match_sha256,trial.manifest_sha256,trial.server_sha256],
   [recording,match,manifest,binary.server])
 assert.deepEqual([trial.stopped,trial.verdict,trial.missing],[String(stopped),stopped?'absent':'passed',stopped?'28000':'-'])
 assert.equal(+trial.last_beat,last)
 assert.equal(+trial.live_states,last+1)
 assert.equal(+trial.advances,last+1)
 assert.equal(+trial.live_checks,Math.ceil((last+1)/50))
 assert.equal(+trial.reports,checks-Number(stopped))
 assert.equal(+trial.reader_tail,states-(last+1))
 assert.equal(+trial.server_selector_errors,errors)
 assert.equal(db.reports.length,checks)
 const reported=db.reports.filter(r=>r.status==='matched')
 assert.equal(reported.length,+trial.reports)
 for(const [i,r] of db.reports.entries()){
   const beat=50*i
   assert.equal(r.beat,String(beat))
   if(stopped&&beat===last)assert.deepEqual([r.status,r.prior_advances],['missing','-'])
   else{
     assert.equal(r.status,'matched')
     assert(Number.isInteger(+r.prior_advances)&&+r.prior_advances>=beat&&+r.prior_advances<beat+50)
     assert(+r.prior_advances<=+trial.advances)
   }
 }
 assert.equal(reported.filter(r=>r.beat===r.prior_advances).length,+trial.same_beat)
 assert.equal(+trial.same_beat,6)
}

function checkReaders(id,db){
 const ref=baseline[id],trial=one(db.trial)
 const stopped=id==='A29'
 assert.deepEqual(db.playback.map(r=>r.role),roles)
 assert.deepEqual(db.warnings.map(r=>r.role),['server',...roles])
 const original=one(db.warnings.filter(w=>w.role==='reader'))
 for(const w of db.warnings){
   const server=w.role==='server'
   const isolated=!server&&w.role!=='reader'
   const values=Object.keys(w).filter(k=>!['role','total'].includes(k)).map(k=>Number(w[k]))
   assert(values.every(n=>Number.isSafeInteger(n)&&n>=0))
   assert.equal(values.reduce((n,v)=>n+v,0),+w.total)
   assert.equal(+w.startup,Number(isolated))
   assert.equal(+w.selector,ref.errors)
   assert.equal(+w.missingMesh,ref.mesh+Number(stopped&&!server))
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
   assert.equal(+p.states,stopped?Number(trial.advances)+3:ref.last+3)
   assert.deepEqual([p.game_end,p.ended],[stopped?'-':String(ref.last),String(!stopped)])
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
 assert.equal(statuses.size,db.statuses.length)
 assert.equal(total(db.statuses,'count'),+obs.rows)
 assert.deepEqual([statuses.get('error'),statuses.get('miss'),statuses.get('invalid')??0],
   [+obs.errors,+obs.ordinary_misses,+obs.invalid])
 assert.equal(total(db.requests,'calls'),+obs.errors)
 assert.equal(total(db.logged,'calls'),+obs.errors)
 const logged=new Map(),models=new Set(),pairs=new Map()
 for(const r of db.requests){
   const owner=one(db.actors.filter(a=>basename(a.model)===basename(r.model)))
   assert.deepEqual([owner.unit,owner.model,owner.test],[r.unit,r.model,r.control])
   assert(r.reported==='-'||r.reported===owner.unit)
   assert(r.log_actor==='-'||r.log_actor===owner.unit)
   assert(r.log_api==='-'||r.log_api===r.api)
   assert.deepEqual([r.case,r.kind,r.status],[id,'string','error'])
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
   assert.deepEqual(trace,roles.map(role=>({role,model,source:'sim-11',reads:trace[0].reads})))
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
   assert(!prior.has(source))
   prior.add(source)
   assert(db.prior.filter(row=>key(row)===key(r)).every(row=>row.status===r.status&&row.index===r.index))
 }
 const fresh=[...pairs.values()].filter(row=>!db.prior.some(r=>key(row)===key(r)))
 assert.equal(fresh.length,db['model-queries'].length)
 assert.equal(fresh.length,db.targets.length)
 for(const r of fresh){
   const q=one(db['model-queries'].filter(x=>key(x)===key(r)))
   account(q)
   const target=one(db.targets.filter(x=>key(x)===key(r)))
   assert.deepEqual([q.api,q.arg,q.rule,q.kind,q.tests],['cfunc_EntityIsValidBoneL','2','test','string',r.control])
   assert.deepEqual([target.test,target.unit,target.index,target.prior],[r.control,r.unit,q.index,'-'])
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
   for(const provider of ['sim-11','reference']){
     const both=controls.filter(r=>r.provider===provider)
     const plain=one(both.filter(r=>r.observer==='false')),observed=one(both.filter(r=>r.observer==='true'))
     assert.deepEqual([plain.recording_sha256,plain.registry,plain.states,plain.checks,plain.reports],
       [pin,'5334',run.states,run.checks,coverage.reports])
     assert.deepEqual([plain.model_reads,plain.ended,plain.validity],[String(counts.length),'False','-'])
     const missed=samples.filter(r=>r.providers_check==='false'&&+r.beat<50*Number(coverage.reports))
     assert.equal(+plain.mismatches,provider==='reference'?0:missed.length)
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
 assert.deepEqual([atlas.id,atlas.slots],[baseline[id].field,'8'])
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
   const local=f=>file.startsWith('T46/')?join(root,f.slice(4)):join(fixtures,f)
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
     earlier.push({case:id,unit:r.unit,model:r.model,selector:r.selector,control:r.control,
       source:file,source_case:source[0].case,index:q.index,status:q.status})
   }
 }
 const sorted=rows=>rows.map(r=>JSON.stringify(r)).sort()
 assert.deepEqual(sorted(db.prior),sorted(earlier))
}

export function validate(id,db){
 checkRecording(id,db)
 checkReaders(id,db)
 const pairs=checkAttribution(id,db)
 const fresh=checkLookups(id,db,pairs)
 checkControls(db,fresh)
 return pairs
}

export function load(id){
 assert(id==='A30'||id==='A29')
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
 if(fixtures)checkLinks(id,db,pairs,fixtures,pins)
 const observed=one(db.observed)
 console.log(id,'verified',observed.errors,'errors,',observed.ordinary_misses,'ordinary misses,',pairs.size,
   'pairs,',db.targets.length,'new controls,',db.targets.filter(r=>r.index==='-').length,'reference misses')
}
if(import.meta.main){
 for(const id of ['A30','A29'])run(id,process.argv[2])
}
