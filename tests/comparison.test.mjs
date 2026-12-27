import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describe } from '../tools/compare-replay.mjs'
import {
  nativeSummary, samples, coverage, compareReadings
} from '../tools/replay/comparison.mjs'

const clean = [
  '[headless] loaded in 1.2s: 2 armies, focus -1',
  '[headless] GAME-ENDED beat 49',
  '[headless] beats=52 last-beat=51 game-over=True desync-reports=0 digests=2 load=1.1s play=13.3s',
  '[headless] VERDICT ended=True mismatches=0 crash=False'
]
const parse = (lines=clean, exit=0, advances=55) => nativeSummary(lines.join('\r\n'),exit,2,advances)

test('native summary distinguishes a real end, a stopped game and measured desyncs', () => {
  assert.deepEqual(parse(),{end:49,beats:52,digests:2,desyncs:0,mismatches:0})
  const stopped = clean.toSpliced(1,1)
  stopped[2]=stopped[2].replace('ended=True','ended=False')
  assert.equal(parse(stopped,0,49).end,null)
  assert.throws(()=>parse(stopped))
  const desync = clean.map(row=>row.replace('reports=0','reports=290').replace('mismatches=0','mismatches=290'))
  assert.equal(parse(desync,1).mismatches,290)
  assert.throws(()=>parse(desync))
  for (const row of clean) assert.throws(()=>parse([...clean,row]))
  for (const token of ['2 armies','focus -1','beat 49','beats=52','last-beat=51','digests=2','crash=False']) {
    assert.throws(()=>parse(clean.map(row=>row.replace(token,'changed'))))
  }
  assert.throws(()=>parse(clean,1))
})

const check = i => i.toString(16).padStart(32,'0')
const state = i => i.toString(16).padStart(16,'0')
const report = (source,beat,priorAdvances=beat) => ({source,beat,priorAdvances,digest:check(beat)})
const history = (n,step=1) => Array.from({length:Math.ceil(n/step)},(_,i)=>(step===1?state:check)(step*i))

test('coverage validates positions per source and leaves post-end reports separate', () => {
  const checks=history(151,50)
  const input = [report(1,0),report(0,0),report(1,50,51),report(0,50,177)]
  const valid=coverage(input,2,50,checks)
  assert.equal(valid.complete,true)
  assert.deepEqual(valid.rows.map(r=>r.position),['same','same','later','later'])
  assert.deepEqual(valid.rows.map(r=>r.priorAdvances),[0,0,51,177])
  for(const changed of [input.slice(1),input.toReversed(),input.with(3,report(0,50,178)),
    input.with(0,report(1,0,1)),input.with(2,report(1,50,49)),input.with(2,report(2,50)),
    input.with(3,report(0,51)),input.with(2,{...input[2],digest:check(3)}),input.concat(input[0])]){
    assert.equal(coverage(changed,2,50,checks).failed,true)
  }
  const extra=coverage(input.concat(report(1,100)),2,50,checks)
  assert.equal(extra.extra,1)
  assert.equal(extra.failed,true)
  assert.equal(extra.different,0)
  assert.deepEqual(extra.missing,[])
  const absent=coverage(input.slice(0,3),2,50,checks)
  assert.deepEqual(absent.missing,[{source:0,beat:50}])
  assert.equal(coverage(input,2,50,[]).failed,false)
  assert.equal(coverage(input,2,50,[]).complete,false)
})

function measured(n, step) {
  return samples(history(n,step).map((x,i)=>i*step+' '+x+'\n').join(''),step,n)
}

function side(end=49) {
  const players=[{army:1,result:'victory 10',beat:47},{army:2,result:'defeat -10',beat:17}]
  return {
    field:{id:'x'},issues:[],
    native:{end,beats:end+3,desyncs:0,mismatches:0},
    results:{lastBeat:end,players,events:players.toReversed(),missing:[],totalDesyncs:0},
    reports:{complete:true,failed:false},states:measured(end+3,1),checks:measured(end+3,50)
  }
}

test('compares interior beats, even when every scheduled check and the final outcome agree', () => {
  const b=side()
  assert.equal(compareReadings(side(),b).exit,0)
  b.states.values[24]=state(500)
  b.states.values[28]=state(501)
  const changed=compareReadings(side(),b)
  assert.equal(changed.exit,2)
  assert.deepEqual(changed.states.first,{beat:24,first:state(24),second:state(500)})
  assert.equal(changed.states.last,28)
  assert.equal(changed.states.different,2)
  assert.equal(changed.checks.different,0)
  assert.equal(changed.outcomesEqual,true)
  b.states.values.pop()
  b.states.complete=false
  assert.equal(compareReadings(side(),b).exit,2)
})

test('separates equal prefixes of unequal length, missing evidence and changed tails', () => {
  const earlier=side(48)
  const changed=compareReadings(side(),earlier)
  assert.equal(changed.exit,2)
  assert.equal(changed.states.different,0)
  assert.deepEqual(changed.states.only,[1,0])
  assert.equal(changed.endsEqual,false)
  const tail=side()
  tail.checks.values[1]=check(51)
  const diff=compareReadings(side(),tail)
  assert.equal(diff.checks.different,0)
  assert.equal(diff.tailsEqual,false)
  assert.equal(diff.exit,2)
  for (const override of [{issues:['failed']},{states:measured(2,1)}, {native:null}, {results:null},
    {results:{...side().results,missing:[2]}},{reports:{failed:false,complete:false}}]) {
    const partial={...side(),...override}
    assert.equal(compareReadings(side(),partial).exit,1)
    assert.equal(compareReadings(partial,partial).exit,1)
  }
  assert.equal(compareReadings(side(),{...side(),reports:{failed:true}}).exit,2)
})

test('preserves changed outcomes, event order and independently measured failures', () => {
  for (const change of [r=>r.results.players[0].result='draw 0',r=>r.results.events.reverse(),
    r=>r.native.mismatches=1,r=>r.field.id='y',r=>r.results.totalDesyncs++]) {
    const b=side()
    change(b)
    assert.equal(compareReadings(side(),b).exit,2)
  }
  const u=side()
  u.results.players[0].result='unknown'
  const result=compareReadings(side(),u)
  assert.equal(result.outcomesEqual,null)
  assert.equal(result.exit,1)
})

test('truncation preserves the verified prefix and never passes', () => {
  const start='0 '+state(0)+'\r\n'
  for (const suffix of ['','1 '+state(1),'2 '+state(2)+'\n','1 1234\n','1 '+state(15).toUpperCase()+'\n']) {
    const read=samples(start+suffix,1,2)
    assert.equal(read.complete,false)
    assert.deepEqual(read.values,[state(0)])
  }
  assert.equal(samples('0 '+check(0)+'\n50 '+check(50)+'\n',50,50).complete,false)
})

test('one missing shutdown state cannot erase an unequal earlier tail in either lane', () => {
  for (const lane of [null,'states','checks']) {
    const b=side()
    b.states.values.pop()
    b.states.complete=false
    if (lane==='states') b.states.values[50]=state(30)
    if (lane==='checks') b.checks.values[1]=check(30)
    const result=compareReadings(side(),b)
    assert.equal(result.tailsEqual,lane===null?null:false)
    assert.equal(result.exit,lane===null?1:2)
    if (lane) assert.equal(result[lane].firstTail.beat,50)
  }
})

test('a natural end needs at least as many Advances as transitions', () => {
  assert.equal(parse(clean,0,49).end,49)
  assert.throws(()=>parse(clean,0,48))
})

test('stopped readings retain their measured prefix and reports without inferring a live end', () => {
  const stop=()=>{
    const item=side(50)
    item.native.end=null
    item.results.lastBeat=null
    item.reports=coverage([report(0,0)],1,50,item.checks.values,true)
    return item
  }
  const a=stop()
  assert.equal(a.reports.complete,false)
  assert.equal(a.reports.failed,false)
  assert.deepEqual(a.reports.missing,[{source:0,beat:50}])
  assert.equal(compareReadings(a,stop()).exit,1)
  const b=stop()
  b.states.values[0]=state(20)
  const changed=compareReadings(a,b)
  assert.equal(changed.exit,2)
  assert.equal(changed.states.first.beat,0)
  assert.equal(changed.endsEqual,null)
  assert.equal(changed.outcomesEqual,null)
  const c=stop()
  c.reports=coverage([{...report(0,0),digest:check(1)}],1,50,c.checks.values,true)
  assert.equal(c.reports.different,1)
  assert.equal(c.reports.rows[0].beat,0)
  assert.equal(compareReadings(a,c).exit,2)
})

test('a longer stopped prefix without unequal values never proves a different end', () => {
  const b=side(60)
  b.native.end=null
  b.results.lastBeat=null
  const result=compareReadings(side(),b)
  assert.deepEqual(result.bounds,[49,60])
  assert.equal(result.tailsEqual,null)
  assert.equal(result.exit,1)
})

test('later states must share a beat to prove a difference', () => {
  const a=side()
  for (const end of [50,51,100]) {
    const b=side(end)
    const result=compareReadings(a,b)
    assert.equal(result.exit,2)
    assert.equal(result.tailsEqual,null)
    assert.equal(result.states.firstTail,null)
    assert.equal(result.checks.tailsEqual,null)
  }
  const b=side(50)
  b.states.values[51]=state(144)
  const changed=compareReadings(a,b)
  assert.equal(changed.states.firstTail.beat,51)
  assert.equal(changed.tailsEqual,false)
})

test('the console names the first changed stopped report even when both readers agree', () => {
  for (const beat of [0,50]) {
    const stopped=role=>{
      const read=side(50)
      read.native.end=null
      read.results.lastBeat=null
      const reports=[report(0,0),report(0,50)]
      reports[beat/50].digest=check(2)
      read.reports=coverage(reports,1,50,read.checks.values,true)
      return {...read,role,installation:{build:'sim-34',launcher:'Local'}}
    }
    const first=stopped('first')
    const second=stopped('second')
    const comparison=compareReadings(first,second)
    assert.equal(comparison.exit,2)
    assert.equal(comparison.checks.different,0)
    assert.equal(first.reports.firstFailure,beat)
    const lines=describe({first,second,comparison}).split('\n')
    assert.equal(lines.filter(line=>line.includes('first report failure '+beat)).length,2)
  }
})

test('report failures and incomplete coverage have independent earliest beats', () => {
  const checks=history(151,50)
  const assess=(input,limit=50,values=checks,stop=false)=>coverage(input,1,limit,values,stop)
  const a=report(0,0), b=report(0,50), c=report(0,100)
  for (const input of [[a],[a,report(0,50,49)],[a,b,b],[a,c,b]]) {
    assert.equal(assess(input).firstFailure,50)
  }
  assert.equal(assess([a,b,c]).firstFailure,100)
  assert.equal(assess([b,a]).firstFailure,0)
  assert.equal(assess([c]).firstFailure,0)
  for (const r of [assess([a],50,checks,true),assess([a,b],50,[check(0)])]) {
    assert.equal(r.firstFailure,null)
    assert.equal(r.firstUnverified,50)
  }
  const both=assess([a,report(0,100,99)],100,checks,true)
  assert.equal(both.firstUnverified,50)
  assert.equal(both.firstFailure,100)
})
