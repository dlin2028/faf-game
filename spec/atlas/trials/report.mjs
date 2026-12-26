import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { records } from '../../reference/audit.mjs'
import { checkedFile, freshDirectory } from '../../../tools/files.mjs'
import { summarize } from '../../../tools/atlas-trials.mjs'

const text = (dir,path) => readFileSync(checkedFile(dir,path),'utf8')
const catalog = records(readFileSync(new URL('../catalog.tsv',import.meta.url),'utf8'))
const modes = ['capacity','duel']
const processes = ['server','reader']

export function markers(log) {
  function counts(type) {
    const pattern = new RegExp('^debug: Caching (\\d+) markers of type ' + type + '!$','gm')
    return [...log.matchAll(pattern)].map(m=>Number(m[1]))
  }
  const large = counts('Large Expansion Area')
  const normal = counts('Expansion Area')
  const rally = counts('Rally Point')
  const status = (...groups) => groups.some(a=>!a.length) ? 'unknown' :
    groups.flat().some(n=>n>0) ? 'present' : 'empty'
  const warnings = log.split(/\r?\n/).filter(line=>/^warning:/i.test(line))
  const rallyWarnings = warnings.filter(line => line.includes('Unable to generate rally point markers without expansion markers'))
  return {
    expansion:normal.join(',') || '-', large_expansion:large.join(',') || '-', rally:rally.join(',') || '-',
    expansion_cache:status(normal,large), rally_cache:status(rally),
    warnings:warnings.length, rally_warnings:rallyWarnings.length,
    preference_faults:warnings.filter(line=>line.includes("GetPreference'")).length
  }
}

function load(dir,mode) {
  const summary = JSON.parse(text(dir,'summary.json'))
  const { identity, rows } = summary
  assert(summary.passed && rows.length, 'Require successful native trials for ' + mode)
  assert.equal(identity.mode ?? 'capacity',mode)
  assert.match(identity.manifestSha256,/^[a-f0-9]{64}$/)
  const verified = summarize(rows,mode === 'duel')
  assert(verified.passed)
  for (const [key,value] of Object.entries(verified)) assert.deepEqual(summary[key],value,key)
  assert.deepEqual(identity.cases,rows.map(row=>row.case))
  const index = new Map(rows.map(r=>[r.case,r]))
  assert.equal(index.size,rows.length)
  const cache = []
  for (const row of rows) {
    const id = row.case
    assert.match(id,/^A\d\d$/)
    assert.deepEqual(JSON.parse(text(dir,id+'/verdict.json')),row)
    assert.equal(row.coverage.states,76)
    assert.equal(row.coverage.checks,2)
    assert.equal(row.server.stoppedBy,'--stop-beat')
    assert.equal(row.server.ended,false)
    for (const who of processes) {
      const log = who === 'server' ? 'result/server.log' : 'reader/reader.log'
      const lines = [log,who+'/stdout.txt',who+'/stderr.txt'].map(f=>text(dir,id+'/'+f)).join('\n')
      const item = markers(lines)
      assert.equal(item.warnings,Object.values(row.warnings[who]).reduce((a,b)=>a+b,0),id+' '+who+' warnings')
      cache.push({case:id,mode,process:who,...item})
    }
  }
  return {summary,index,cache}
}

function results(profile,capacity,duel) {
  const {id,source,slots,order} = profile
  const row = {case:profile.case,id,source}
  for (const [mode,trial] of [['capacity',capacity],['duel',duel]]) {
    const n = mode === 'duel' ? 2 : Number(slots)
    assert.equal(trial.scenario,id)
    assert.equal(trial.slots,n)
    assert.deepEqual(trial.stream.order,order.split(',').slice(0,n).map(s=>'ARMY_'+s))
    row[mode+'_seats'] = trial.stream.order.join(',')
    row[mode+'_live_states'] = trial.coverage.states
    row[mode+'_live_checks'] = trial.coverage.checks
    row[mode+'_shutdown_states'] = trial.coverage.extraStates
  }
  assert.equal(duel.t02.source,source)
  for (const key of ['states','checks']) {
    const {expected,actual,matched,first} = duel.t02[key]
    assert.equal(expected,duel.coverage[key])
    assert.equal(actual,expected)
    assert.equal(matched === expected,first === null)
    row[key+'_matching_T02'] = matched
    row[key+'_first_difference_beat'] = first?.index ?? '-'
    row[key+'_first_expected_T02'] = first?.expected ?? '-'
    row[key+'_first_observed'] = first?.actual ?? '-'
  }
  return row
}

function report(label,capacity,duel,cache) {
  const lines = ['# Atlas trials for '+label,'',
    'The '+capacity.scope+' run used manifest SHA-256 \u0060'+capacity.identity.manifestSha256+'\u0060.',
    'The server stopped at beat 75. Each recording ran in a fresh, unfocused reader.',
    'These runs test startup and replay through that beat. They establish no natural winner or peer compatibility.','',
    '## Native replay','',
    '| Mode | Worlds | Seats | Matching states | Matching checks | Shutdown states per replay |',
    '| --- | ---: | ---: | ---: | ---: | ---: |']
  for (const run of [capacity,duel]) {
    const {cases,slots,states,checks} = run.matched
    const extra = run.rows.map(row=>row.coverage.extraStates)
    const range = Math.min(...extra)+' to '+Math.max(...extra)
    const mode = run === capacity ? 'Capacity' : 'Duel'
    lines.push('| '+[mode,cases,slots,states,checks,range].join(' | ')+' |')
  }
  const {t02} = duel
  lines.push('','## Two-seat comparison with T02','',
    t02.identicalCases+' of '+t02.compared+' worlds matched both T02 sequences throughout the live interval.',
    'The [per-world table](handoff.tsv) gives the first differing values.','',
    '| Sequence | Matching samples | Worlds matching throughout | First differing beat and world count |',
    '| --- | ---: | ---: | --- |')
  for (const key of ['states','checks']) {
    const {expected,matched,identicalCases,firstDifferences} = t02[key]
    const counts = Object.entries(firstDifferences).map(([beat,n])=>'Beat '+beat+' on '+n).join(', ') || 'None'
    lines.push('| '+[key,matched+' of '+expected,identicalCases,counts].join(' | ')+' |')
  }
  const list = rows => [...new Set(rows.map(r=>r.case))].sort().join(', ') || 'None'
  lines.push('','## AI marker caches and warnings','',
    'The [marker table](markers.tsv) lists each native process. Counts below include all warning lines.',
    'Rally generation warnings and missing GetPreference calls are subsets of those totals.','',
    '| Mode | Process | Warnings | Rally warnings | GetPreference faults | Empty expansion | Empty rally |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: |')
  for (const mode of modes) for (const who of processes) {
    const rows = cache.filter(r=>r.mode===mode && r.process===who)
    const sum = key => rows.reduce((n,r)=>n+r[key],0)
    const empty = key => rows.filter(r=>r[key]==='empty').length
    lines.push('| '+[mode,who,sum('warnings'),sum('rally_warnings'),sum('preference_faults'),
      empty('expansion_cache'),empty('rally_cache')].join(' | ')+' |')
  }
  lines.push('','Each list includes a world if any tested process reported the condition.','',
    '* Empty expansion cache. '+list(cache.filter(r=>r.expansion_cache==='empty'))+'.',
    '* Empty rally cache. '+list(cache.filter(r=>r.rally_cache==='empty'))+'.',
    '* Missing cache evidence. '+list(cache.filter(r=>[r.rally_cache,r.expansion_cache].includes('unknown')))+'.',
    '* Rally warning. '+list(cache.filter(r=>r.rally_warnings>0))+'.','',
    'See the [trial procedure](../../../changes/2026-12-26-atlas-trials.md) and [column definitions](../README.md).','')
  return lines.join('\n')
}

function tsv(rows) {
  return [Object.keys(rows[0]),...rows.map(r=>Object.values(r))].map(fields=>fields.join('\t')).join('\n')+'\n'
}

if (import.meta.main) {
  const [label,full,pair,...extra] = process.argv.slice(2)
  assert(label && /^[a-z0-9][a-z0-9_-]*$/.test(label) && full && pair && !extra.length,
    'node spec/atlas/trials/report.mjs NEW_LABEL CAPACITY_RUN DUEL_RUN')
  const capacity = load(resolve(full),'capacity')
  const duel = load(resolve(pair),'duel')
  assert.equal(capacity.summary.identity.manifestSha256,duel.summary.identity.manifestSha256)
  assert.deepEqual(capacity.summary.identity.tools,duel.summary.identity.tools)
  assert.deepEqual(new Set(capacity.index.keys()),new Set(duel.index.keys()))
  const rows = catalog.filter(p=>capacity.index.has(p.case)).map(p=>
    results(p,capacity.index.get(p.case),duel.index.get(p.case)))
  assert.equal(rows.length,capacity.index.size)
  const cache = [...capacity.cache,...duel.cache]
  const overview = report(label,capacity.summary,duel.summary,cache)
  const dir = freshDirectory(join(import.meta.dirname,label),[full,pair])
  for (const [name,value] of [['README.md',overview],['handoff.tsv',tsv(rows)],['markers.tsv',tsv(cache)]]) {
    writeFileSync(join(dir,name),value,{flag:'wx'})
  }
  console.log(dir)
}
