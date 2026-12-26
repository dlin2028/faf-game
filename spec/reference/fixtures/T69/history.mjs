import assert from 'node:assert/strict'
import { join,resolve,dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFileSync,writeFileSync,existsSync } from 'node:fs'
import { analyze,scan,hash,tsv } from './checks.mjs'

const argv=process.argv.slice(2)
assert.equal(argv.length,4,'history.mjs PROJECT ATLAS52 SIM26_METADATA_DIRECTORY NEW_LAB_SUBDIR')
const [project,runs,root,out]=argv.map(p=>resolve(p))
assert.equal(dirname(out),resolve(import.meta.dirname,'..'))
const load=path=>import(pathToFileURL(join(project,path)))
const {checkedFile,fileMatches,freshDirectory}=await load('tools/files.mjs')
const {matchPlan}=await load('tools/match.mjs')
const {scenarios}=await load('generators/maps.mjs')
const {atlasTrialPlan,batchPasses,outcomeReceipt}=await load('tools/atlas-batch.mjs')
const {notices}=await load('tools/trial.mjs')
const {auditAccess,auditRegistry}=await load('tools/access.mjs')
const {readReplay}=await load('tools/replay.mjs')
const {validateTrial,diagnosePlayback}=await load('tools/evidence.mjs')
const {samples}=await load('tools/construction-evidence.mjs')
const {readTable}=await load('tools/runtime.mjs')
const text=(dir,file)=>readFileSync(checkedFile(dir,file),'utf8')
const json=(dir,file)=>JSON.parse(text(dir,file))
const pins=json(project,'spec/reproduction/pins.json').tools
const rawManifest=readFileSync(checkedFile(root,'manifest.json'))
const manifestSha256=hash(rawManifest)
assert.equal(manifestSha256,'8dc8f37c536edccc310f03dde8c78f0783ef52ad655dffad216f737c5b509bab')
const manifest=JSON.parse(rawManifest)
freshDirectory(out,[project,root,runs])
const cases=[]
const prior=new Map()

function launch(base,toolDir,role,args,elapsed){
  const dir=join(base,role)
  const exe=join(toolDir,role==='server'?'server_x64.exe':'headless_x64.exe')
  args.push('/init',join(root,'init.lua'),'/prefs',join(dir,'empty.prefs'),'/log',join(dir,'game.log'),
    '/nosound','/notelemetry','/nobugreport','/nosteam','--digests',join(dir,'digests.txt'),
    '--state-digests',join(dir,'state.txt'))
  assert.deepEqual(json(dir,'launch.json'),{exe,args,local:join(dir,'local'),vault:join(dir,'vault')})
  const p=json(dir,'process.json')
  assert.deepEqual(p,{status:0,signal:null,elapsedMs:+elapsed})
  return {...p,stdout:text(dir,'stdout.txt'),stderr:text(dir,'stderr.txt'),
    states:text(dir,'state.txt'),digests:text(dir,'digests.txt')}
}

for(const set of ['T52','T60']){
  const table=name=>readTable('fixtures/'+set+'/'+name)
  const ledger=table('runs')
  const fresh=table('fresh'),outcomes=table('outcome'),arms=table('armies'),warnings=table('fresh-warnings')
  const repeat=set==='T60'
  assert.equal(ledger.length,repeat?12:54)
  const labels=repeat?['lead1','lead2']:Array.from({length:8},(_,i)=>String(i+1))
  for(const [g,key] of labels.entries()){
    const dir=join(runs,(repeat?'t60-':'batch')+key),tools=join(dir,'tools')
    const {plan,timeoutSeconds,leadMs}=atlasTrialPlan(key)
    const requests=matchPlan(plan,scenarios)
    assert.deepEqual(json(dir,'timing.json'),{timeoutSeconds,...(repeat?{leadMs}: {})})
    assert.deepEqual(json(dir,'plan.json'),plan)
    assert.deepEqual(json(dir,'tools.json'),pins)
    for(const pin of pins)fileMatches(checkedFile(tools,pin.name),pin)
    const verdicts=[],observations=[]
    for(const [i,{request,match}] of requests.entries()){
      const label=String(i+1).padStart(3,'0')
      const base=join(dir,label),server=join(base,'server'),reader=join(base,'reader')
      const k=ledger.find(r=>+r.group===g+1&&r.label===label)
      const id=k.case
      const t=fresh.find(r=>r.case===id),e=outcomes.find(r=>r.case===id)
      assert.equal(t.field,plan[i].scenario)
      assert.equal(t.match_sha256,request.matchSha256)
      assert.equal(+k.limit,request.limit)
      assert.equal(+k.watchdog,timeoutSeconds)
      assert.equal(request.seed,4165)
      assert.deepEqual(json(base,'input.json'),{...request,manifestSha256})
      assert(match.equals(readFileSync(checkedFile(base,'match.lua'))))
      const capture=json(base,'capture.json')
      assert.deepEqual(capture,{bytes:+e.capture_bytes,sha256:t.replay_sha256})
      assert.equal(capture.sha256,e.capture_sha256)
      const identity={...request,manifestSha256,replaySha256:capture.sha256}
      assert.deepEqual(json(base,'request.json'),identity)
      const replay=checkedFile(server,'game.scfareplay')
      fileMatches(replay,capture)
      const raw=readFileSync(replay)
      const stream=readReplay(raw,{profile:'advance-eof'})
      const parsed=scan(raw,stream.records[0].offset)
      assert.deepEqual(parsed.reports,stream.reports.map(({beat,priorAdvances,digest})=>({beat,priorAdvances,digest})))
      assert.equal(parsed.n,stream.counts.Advance)
      const result=json(server,'result.json')
      assert.equal(result.lastBeat,+t.last)
      const live={request:identity,result,...launch(base,tools,'server',['--match',join(base,'match.lua'),'--out',server,
        '--speed','10','--stop-beat',String(request.limit),...(repeat?['--lead-ms','25']:[])],k.server_ms)}
      const playback={request:identity,...launch(base,tools,'reader',['--replay',replay,'--focus','-1',
        '--disk-trace',join(reader,'access.txt'),'--blueprint-order',join(reader,'registry.txt'),
        '--sync-dump',join(reader,'sync.bin'),'--lane-sizes',join(reader,'lanes.csv')],k.reader_ms)}
      const n=result.beats
      const states=samples(live.states,n,1)
      const checks=samples(live.digests,n,50)
      const playbackStates=samples(playback.states,n+2,1)
      const playbackChecks=samples(playback.digests,n+2,50)
      assert.deepEqual(states,playbackStates.slice(0,n))
      const pos=analyze(parsed,result.lastBeat,checks,playbackChecks)
      assert.deepEqual([pos.advances,pos.live,pos.reports,pos.covered,pos.prior,pos.max_lag,pos.same],
        [t.advances,t.live_checks,t.reports,t.covered,k.last_report_after,k.report_lag_max,k.same_beat_reports].map(Number))
      assert.equal(t.missing,pos.status==='missing'?String(pos.issue):'-')
      assert.equal(t.extra,pos.status==='extra'?String(pos.issue):'-')
      const logs={server:notices(text(server,'game.log')),reader:notices(text(reader,'game.log'))}
      for(const role of ['server','reader']){
        const row=warnings.find(r=>r.case===id&&r.role===role)
        const groups=Object.fromEntries(Object.entries(row).filter(([key,value])=>!['case','role','total'].includes(key)&&Number(value)>0).map(([key,value])=>[key,+value]))
        assert.deepEqual(logs[role],groups,id+' '+role+' warnings')
      }
      const diagnostic=diagnosePlayback(live,playback,stream)
      assert.deepEqual(json(base,'diagnostic.json'),{manifestSha256,replaySha256:capture.sha256,...diagnostic,logs})
      const access=auditAccess(text(reader,'access.txt'),{root,manifest,replay,toolDir:tools,local:join(reader,'local'),map:request.map})
      const registry=auditRegistry(text(reader,'registry.txt'))
      const passed=pos.status==='pass'
      const verdict=json(base,'verdict.json')
      if(passed){
        assert.deepEqual(verdict,{label,scenario:request.map,passed,...validateTrial(identity,live,playback,stream),
          ...registry,access,logs,replaySha256:capture.sha256})
      } else {
        const error=pos.status==='missing'?'Missing or differing VerifyChecksum at beat '+pos.issue:'Extra live digest or VerifyChecksum'
        assert.throws(()=>validateTrial(identity,live,playback,stream),e=>e.message===error)
        assert.deepEqual(verdict,{label,scenario:request.map,passed,error})
      }
      assert(!existsSync(join(base,'boundary.json'))&&k.boundary==='-')
      assert.equal(String(passed),e.strict)
      assert.equal(String(passed),e.combined)
      const receipt={label,passed:true,...await outcomeReceipt(base,request,manifestSha256)}
      assert.deepEqual(json(base,'outcomes.json'),receipt)
      assert.deepEqual(receipt.players,arms.filter(a=>a.case===id).map(a=>({army:+a.army,result:a.result,beat:+a.beat})))
      assert.equal(receipt.lanes.sha256,e.lanes_sha256)
      assert.equal(receipt.dump.sha256,e.dump_sha256)
      assert.equal(receipt.lastBeat,pos.end)
      fileMatches(replay,capture)
      verdicts.push(verdict)
      observations.push(receipt)
      const comparison={state:hash(live.states),checks:hash(live.digests),readerState:hash(playback.states),
        readerChecks:hash(playback.digests),match:request.matchSha256,players:receipt.players,dump:receipt.dump,lanes:receipt.lanes}
      if(repeat)assert.deepEqual(comparison,prior.get(id),id+' repeated samples')
      else prior.set(id,comparison)
      cases.push({set,field:id,...pos,state_sha256:comparison.state,checks_sha256:comparison.checks,recording_sha256:capture.sha256})
    }
    assert.deepEqual(json(dir,'summary.json'),{manifestSha256,records:verdicts,outcomes:observations,passed:batchPasses(verdicts,observations)})
    console.log(set,key,verdicts.length,verdicts.filter(r=>!r.passed).length)
  }
}
const output=tsv(cases)
writeFileSync(join(out,'positions.tsv'),output,{flag:'wx'})
console.log(cases.length,hash(output))
