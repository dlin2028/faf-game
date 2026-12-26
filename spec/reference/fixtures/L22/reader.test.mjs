import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { join,resolve } from 'node:path'
import { args,digest } from './invoke.mjs'
import { compare,inWindow,profile,timing } from './reader-check.mjs'

const project=resolve(process.argv[2]||join(import.meta.dirname,'../../../..'))
const read=file=>readFileSync(file,'utf8')
const local=name=>join(import.meta.dirname,name)
const reference=JSON.parse(read(join(project,'spec/reference/fixtures/L08/observation.json')))
const samples=reference.stream.checks.map(({beat,offset},i)=>({beat,offset,digest:(i+1).toString(16).padStart(32,'0')}))
const line=({beat,digest})=>beat+' '+digest+'\r\n'
const checks=samples.map(line).join('')
const states=Array.from({length:586},(_,i)=>i+' '+'a'.repeat(16)+'\n').join('')

test('screened L08 identity, ordinary refusals and exact observations are mandatory',()=>{
  profile(reference)
  for(const change of [
    r=>{r.version='v1.60.  6'},
    r=>{r.playbackAuthorized=true},
    r=>{delete r.rejection},
    r=>{r.skirmishCommandRejection.offset++},
    r=>{r.header.controlledArmies=2},
    r=>{r.header.sources=2},
    r=>{r.header.sameTimeout=true},
    r=>{r.header.distinctParticipantStarts=true},
    r=>{r.header.scenarioFilename='exact'},
    r=>{r.header.commandOffset++},
    r=>{r.stream.ending='end-game'},
    r=>{r.stream.lastOffset--},
    r=>{r.stream.commands.reverse()},
    r=>{r.stream.commands[0].priorAdvances++},
    r=>{r.stream.checks.reverse()},
    r=>{r.stream.checks[0].priorAdvances++},
    r=>{r.stream.checks.pop()},
    r=>{r.stream.sameSelection=false},
    r=>{r.sha256='0'.repeat(64)}
  ]) {
    const changed=structuredClone(reference)
    change(changed)
    assert.throws(()=>profile(changed),/unexpected observation/)
  }
})
test('clock arithmetic at the first, oldest and future beats',()=>{
  assert.deepEqual(timing(),{reports:12,outsideAtAdvance:12,outsideAtNext:0,beforeFirstAdvance:1})
  assert.equal(inWindow(0,0),false)
  assert.equal(inWindow(0,1),true)
  assert.equal(inWindow(50,178),true)
  assert.equal(inWindow(50,179),false)
  assert.equal(inWindow(50,50),false)
})
test('all synthetic values are paired at their recorded beat including startup',()=>{
  assert.deepEqual(compare(samples,checks,states),{
    stored:12,computed:12,equal:12,different:[],missing:[],extra:[],withoutState:[],firstDifference:null,
    startup:'equal',observedStates:586,lastState:585,absentStates:0,firstAbsentState:null,
    exactCheckCoverage:true,allChecksEqual:true,expectedStateSpan:true
  })
})
test('a changed opening value counts even if a native comparison may omit it',()=>{
  const result=compare(samples,checks.replace(samples[0].digest,'f'.repeat(32)),states)
  assert.deepEqual(result.different,[0])
  assert.equal(result.firstDifference,0)
  assert.equal(result.startup,'different')
  assert.equal(result.allChecksEqual,false)
})
test('missing, additional and changed observations remain distinct',()=>{
  const edited=samples.filter(s=>s.beat!==0&&s.beat!==50)
  edited.push({beat:551,digest:'b'.repeat(32)})
  const result=compare(samples,edited.map(line).join('').replace(samples[2].digest,'e'.repeat(32)),
    states.replace('100 '+'a'.repeat(16)+'\n',''))
  assert.deepEqual(result.different,[100])
  assert.deepEqual(result.withoutState,[100])
  assert.deepEqual(result.missing,[0,50])
  assert.equal(result.startup,'missing')
  assert.deepEqual(result.extra,[551])
  assert.equal(result.expectedStateSpan,false)
  assert.equal(result.firstAbsentState,100)
  assert.equal(result.exactCheckCoverage,false)
  assert.equal(result.allChecksEqual,false)
  assert.equal(compare(samples,'','').missing.length,12)
})
test('ill-formed states or checks and a reordered source fail closed',()=>{
  for(const bad of [checks+line(samples.at(-1)),checks.slice(0,-2),checks+'\n',checks.replace('50 ','049 '),
      checks.replace('50 ','500 '),checks.replace(samples[0].digest,'0'.repeat(32)),checks.replace('550 ','586 ')])
    assert.throws(()=>compare(samples,bad,states))
  for(const bad of [states.slice(1),states.replace('50 ','49 '),states.replace('585 ','586 ')])
    assert.throws(()=>compare(samples,checks,bad))
  assert.throws(()=>compare(samples.toReversed(),checks,states))
  assert.throws(()=>compare(samples.slice(1),checks,states))
})
test('executable profile and screened synthetic probes agree with their receipts',()=>{
  const build=JSON.parse(read(local('reader-build.json')))
  const negative=JSON.parse(read(local('reader-negative.json')))
  assert.equal(build.binary,negative.binary)
  for(const [file,hash] of Object.entries(build.profile))assert.equal(digest(read(local(file)).replaceAll('\r\n','\n')),hash)
  assert.equal(negative.probes.length,19)
  assert.equal(new Set(negative.probes.map(s=>s.id)).size,19)
  assert(negative.probes.every(s=>s.status===64&&s.unchanged===true))
  for(const [stage,n] of [['arguments',9],['output',2],['recording',8]])
    assert.equal(negative.probes.filter(s=>s.stage===stage).length,n)
  const flags=args(project)
  assert.equal(flags.length,28)
  assert.equal(flags[1],join(project,'input.scfareplay'))
  assert.equal(flags[19],join(project,'stock.lua'))
})
