import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../../audit.mjs'

const from = (url,name) => records(readFileSync(new URL(name+'.tsv',url),'utf8'),name)
const table = name => from(import.meta.url,name)
const atlas = new Map(table('../../../atlas/catalog').map(row=>[row.case,row]))
const original = '4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const digest = /^[0-9a-f]{64}$/
const key = r => [r.case,r.scope]
const steps = beats => Math.ceil(beats/50)

export function loadHistory(url) {
  const read = name => from(url,name)
  return {history:read('history'), reads:read('reads'), differences:read('differences'), notices:read('notices'),
    builds:read('builds'),historyWarnings:read('history-warnings')}
}

export function load(url) {
  return {...loadHistory(url),fresh:from(url,'fresh'),freshWarnings:from(url,'fresh-warnings')}
}

function count(token) {
  assert.match(token,/^(0|[1-9]\d*)$/)
  assert.ok(Number.isSafeInteger(+token))
  return +token
}

function validateWarning(row) {
  const columns = ['preferences','missingMesh','selector','checksum','aiFault','locationLookup',
    'discardedObject','otherFault','otherWarning']
  assert.equal(count(row.total),columns.reduce((n,k)=>n+count(row[k]),0))
}

function beats(token) {
  if(token==='-') return []
  const values = token.split(',').map(count)
  for(const [i,value] of values.entries()) {
    assert.equal(value%50,0)
    if(i) assert.ok(value>values[i-1])
  }
  return values
}

export function validateFresh(fresh,warnings,cases,outerLimit=28000,boundaries=[]) {
  assert.ok([28000,56000,112000].includes(outerLimit))
  assert.deepEqual(fresh.map(r=>r.case),cases)
  assert.equal(new Set(cases).size,cases.length)
  assert.deepEqual(fresh.filter(r=>r.verdict==='boundary').map(r=>r.case),boundaries)
  assert.equal(new Set(fresh.map(r=>r.replay_sha256)).size,fresh.length)
  assert.deepEqual(warnings.map(r=>[r.case,r.role]),cases.flatMap(k=>[[k,'server'],[k,'reader']]))
  for(const row of warnings) {
    validateWarning(row)
    assert.equal(row.checksum,'0')
  }
  for(const r of fresh) {
    const field = atlas.get(r.case)
    assert.deepEqual([r.field,r.seats,r.order],[field.id,field.slots,field.order])
    assert.match(r.match_sha256,digest)
    assert.match(r.replay_sha256,digest)
    const built = r.built.split(',').map(count)
    assert.equal(built.length,+r.seats)
    assert.ok(built.filter(n=>n>1).length>=2)
    assert.ok(['2','3'].includes(r.winner))
    const n = count(r.last)+1
    assert.ok(n<=(r.case==='A29'?outerLimit:28000))
    assert.equal(count(r.live_states),n)
    const short=boundaries.includes(r.case)
    if(short)assert.ok(n>1 && (n-1)%50!==0 && count(r.advances)===n-1)
    else assert.ok(count(r.advances)>=n && +r.advances<=n+98)
    assert.equal(count(r.tail_states),2)
    const expected = steps(n)
    assert.equal(count(r.live_checks),expected)
    assert.equal(count(r.tail_checks),steps(n+2)-expected)
    assert.deepEqual([r.first_state,r.first_check,r.changed_states,r.changed_checks],['-','-','0','0'])
    for(const name of ['duplicate','outOfOrder','different','wrongSource','badTiming']) assert.equal(r[name],'-')
    const missing = beats(r.missing), extra = beats(r.extra)
    assert.ok(missing.every(x=>x<n))
    assert.ok(extra.every(x=>x>=n && x<=+r.advances))
    assert.equal(count(r.covered),expected-missing.length)
    assert.equal(count(r.reports),+r.covered+extra.length)
    assert.equal(r.verdict,missing.length||extra.length?'incomplete':short?'boundary':'pass')
  }
}

export function validateStop(stops,warnings,{id,manifest,limit,defeated}) {
  assert.equal(stops.length,1)
  const [r]=stops
  assert.ok(['A29','A30'].includes(id))
  const [baseline]=table('../T46/'+id.toLowerCase()+'-trial')
  assert.equal(baseline.case,id)
  assert.equal(r.case,id)
  assert.equal(r.match_sha256,baseline.match_sha256)
  assert.equal(r.manifest_sha256,manifest)
  assert.match(r.replay_sha256,digest)
  assert.notEqual(r.replay_sha256,baseline.recording_sha256)
  assert.ok([28000,56000,112000].includes(limit))
  assert.equal(r.reason,'--stop-beat')
  assert.deepEqual([r.limit,r.last].map(count),[limit,limit])
  assert.equal(count(baseline.players),8)
  const seats=Array.from({length:count(baseline.players)},(_,i)=>i+1)
  assert.deepEqual(r.defeated.split(',').map(count),defeated)
  assert.deepEqual(r.active.split(',').map(count),seats.filter(x=>!defeated.includes(x)))
  assert.ok(new Set(defeated).size===defeated.length && defeated.every(n=>seats.includes(n)))
  assert.deepEqual([r.advances,r.live_states,r.live_checks,r.tail_states,r.tail_checks].map(count),
    [limit+1,limit+1,limit/50+1,3,0])
  assert.deepEqual([r.first_state,r.first_check,r.changed_states,r.changed_checks],['-','-','0','0'])
  assert.deepEqual([r.reports,r.covered].map(count),[limit/50,limit/50])
  assert.deepEqual(beats(r.missing),[limit])
  for (const name of ['extra','duplicate','outOfOrder','different','wrongSource','badTiming']) assert.equal(r[name],'-')
  assert.deepEqual(warnings.map(w=>[w.case,w.role]),[[id,'server'],[id,'reader']])
  for(const w of warnings) {
    validateWarning(w)
    assert.equal(w.checksum,'0')
  }
}

function checkIntervals(row, expected, actual, stride) {
  assert.equal(count(row.expected),expected)
  assert.equal(count(row.actual),actual)
  assert.equal(count(row.missing),Math.max(0,expected-actual))
  assert.equal(count(row.extra),Math.max(0,actual-expected))
  const spans = row.intervals==='-' ? [] : row.intervals.split(',')
  let total=0, first='-', previous=-2*stride
  for(const interval of spans) {
    const parts = interval.split('-').map(count)
    assert.ok(parts.length===1 || parts.length===2 && parts[1]>parts[0])
    const a=parts[0], b=parts.at(-1)
    assert.ok(a>previous+stride && a%stride===0 && b%stride===0)
    assert.ok(b<Math.min(expected,actual)*stride)
    if(!total) first=String(a)
    previous=b
    total+=1+(b-a)/stride
  }
  assert.equal(count(row.different),total)
  assert.equal(row.first,first)
}

export function validate(data,edition) {
  validateFresh(data.fresh,data.freshWarnings,edition.cases,edition.outerLimit)
  validateHistory(data,edition)
}

function baseline(id) {
  const later=id==='A29'||id==='A30'
  const prefix='../'+(later?'T46/':'T35/')+(id==='A02'?'':id.toLowerCase()+'-')
  const reader=table(prefix+'playback').find(r=>r.role==='reader')
  if(!later) return {reader,last:reader.game_end}
  const [trial]=table(prefix+'trial')
  assert.equal(reader.recording_sha256,trial.recording_sha256)
  assert.equal(reader.manifest_sha256,trial.manifest_sha256)
  assert.equal(count(reader.states),count(trial.live_states)+count(trial.reader_tail))
  assert.equal(count(reader.checks),steps(count(reader.states)))
  const stopped=id==='A29'
  assert.equal(trial.stopped,String(stopped))
  assert.equal(trial.last_beat,stopped?'28000':'24483')
  assert.equal(trial.missing,stopped?'28000':'-')
  assert.equal(reader.ended,String(!stopped))
  assert.equal(reader.game_end,stopped?'-':trial.last_beat)
  return {reader,last:trial.last_beat,unreported:stopped?count(trial.missing):undefined}
}

export function validateHistory(data,edition) {
  const {cases,donor,fresh,paths}=edition
  assert.deepEqual(data.builds.map(r=>[r.type,r.tag,r.manifest_sha256]),
    [['original','sim-11',original],['replacement',...donor],['fresh',...fresh]])
  const tests = cases.flatMap(id=>[[id,'overlay'],[id,'all']])
  assert.deepEqual(data.history.map(key),tests)
  assert.deepEqual(data.historyWarnings.map(key),tests)
  assert.deepEqual(data.notices.map(key),tests)
  const models = data.reads.slice(0,paths).map(r=>r.model)
  assert.equal(new Set(models).size,paths)
  for(const model of models) assert.match(model,/^\/(units|projectiles)\/\w+\/\w+_lod[0-2]\.scm$/)
  assert.deepEqual(data.reads.map(r=>[...key(r),r.model]),tests.flatMap(pair=>models.map(model=>[...pair,model])))
  for(const r of data.reads) count(r.operations)
  const lanes=['state','digests'].flatMap(lane=>['server','reader'].map(role=>[role,lane]))
  assert.deepEqual(data.differences.map(r=>[...key(r),r.baseline,r.lane]),
    tests.flatMap(pair=>lanes.map(lane=>[...pair,...lane])))
  for(const [i,h] of data.history.entries()) {
    const {reader:source,last,unreported}=baseline(h.case)
    const w = data.historyWarnings[i]
    validateWarning(w)
    assert.equal(h.recording_sha256,source.recording_sha256)
    assert.equal(source.manifest_sha256,original)
    assert.equal(h.old_end,last)
    assert.equal(h.registry,'5334')
    assert.equal(w.checksum,h.mismatches)
    assert.equal(h.status,+h.mismatches?'1':'0')
    assert.equal(count(h.checks),steps(count(h.states)))
    if(h.end!=='-') assert.equal(count(h.end)+3,+h.states)
    else if(unreported!==undefined) assert.equal(h.states,source.states)
    for(const row of data.differences.slice(4*i,4*i+4)) {
      const server = row.baseline==='server'
      const length = server ? +h.old_end+1 : +source.states
      if(row.lane==='state') checkIntervals(row,length,+h.states,1)
      else {
        checkIntervals(row,steps(length),+h.checks,50)
        if(server) {
          const absent = beats(data.notices[i].missing_warnings)
          const advances = data.notices[i].prior_advances
          const after = advances==='-' ? [] : advances.split(',')
          assert.equal(after.length,absent.length)
          assert.equal(+row.different,+h.mismatches+absent.length)
          for(const [j,t] of absent.entries()) {
            if(t===unreported) assert.equal(after[j],'absent')
            else {
              const prior=count(after[j])
              assert.ok(prior>=t && prior-t<=127 && (t!==0 || prior===0))
            }
            assert.ok(row.intervals.split(',').some(span=>{
              const ends = span.split('-').map(count)
              return t>=ends[0] && t<=ends.at(-1)
            }))
          }
        }
      }
    }
  }
}
