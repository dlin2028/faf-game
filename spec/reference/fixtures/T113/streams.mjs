import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {records} from '../../audit.mjs'

export const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
export const rows = file => records(read(file+'.tsv'),file)
export const sha = text => createHash('sha256').update(text).digest('hex')
export const digest = value => assert.match(value,/^[a-f0-9]{64}$/)
export const sum = (items,key) => items.reduce((total,r)=>total+Number(r[key]),0)
export const roles = ['server','clean','sampled','observer','focused','dump']

export function fields(row,expected) {
  assert(row,'missing row for '+JSON.stringify(expected))
  for (const [key,value] of Object.entries(expected))
    assert.equal(row[key],String(value),[row.trial??row.test,row.role??row.name,key].join(' '))
}

export function byTrial(runs,prefix,files) {
  const cases = Object.fromEntries(runs.map(r=>[r.trial,{run:r}]))
  assert.equal(Object.keys(cases).length,runs.length)
  for (const name of files.split(' ')) {
    for (const group of Object.values(cases)) group[name] = []
    for (const r of rows(prefix+name)) {
      const key = r.trial??r.test
      assert(Object.hasOwn(cases,key),name+' '+key)
      cases[key][name].push(r)
    }
  }
  return cases
}

export function checkReports(run,reports) {
  const n = 1+Math.floor(+run.cap/50)
  assert.equal(reports.length,n)
  fields(run,{reports:n,miss:'-',bytes:(run.trial.includes('-relay-')?2019:1887)+7*run.advances+23*n})
  assert(Number.isInteger(+run.advances) && +run.advances>+run.cap)
  digest(run.recording)
  let checks = '', previous = 0
  for (const [i,r] of reports.entries()) {
    const beat = 50*i, prior = +r.prior
    assert.equal(r.t??r.beat,String(beat))
    assert(Number.isInteger(prior) && prior>=previous && prior<+run.advances)
    assert(prior>=beat && prior<=beat+(i?127:0))
    fields(r,{inside:Number(prior>beat)})
    assert.match(r.digest,/^[a-f0-9]{32}$/)
    checks += beat+' '+r.digest+'\r\n'
    previous = prior
  }
  assert.equal(run.checks,sha(checks))
}

export const reads = r => +r.read + +r.map + +r.open

export function checkReaders(run,readers,tails,operations) {
  const names = readers.map(r=>r.role??r.name)
  assert.deepEqual(names,roles.slice(0,+run.roles))
  const [server,,sampled,,focused] = readers
  fields(server,{statesDigest:run.states,states:+run.cap+1,registry:'-'})
  for (const [i,r] of readers.entries()) {
    digest(r.statesDigest)
    fields(r,{checks:run.reports,checksDigest:run.checks})
    if (i) fields(r,{states:+run.advances+3,registry:5334,statesDigest:(i<4?sampled:focused).statesDigest})
    if (i>0 && i<4) assert(+r.packets>=+r.states && +r.entries>=+r.packets)
    else fields(r,{packets:'-',entries:'-'})
  }
  let n = 0
  function compare(from,to,stream,left,right) {
    const shared = Math.min(left,right)
    const row = tails[n++]
    fields(row,{from,to,stream,shared,left:left-shared,right:right-shared})
    if (stream!=='readOrder') fields(row,{first:'-',last:'-',count:0})
    else assert(+row.first>=0 && +row.count>0 && +row.last<shared && +row.last- +row.first+1>=+row.count)
  }
  for (const name of ['sampled','clean','observer'])
    compare('server',name,'states',+server.states,+sampled.states)
  for (const [a,b] of [[1,2],[2,3],[4,5]]) {
    if (!readers[b]) continue
    const l = readers[a], r = readers[b]
    if (l.packets!==r.packets)
      for (const key of ['views','entries']) compare(names[a],names[b],key,+l.packets,+r.packets)
    else assert.equal(l.entries,r.entries)
    compare(names[a],names[b],'readOrder',operations,operations)
  }
  assert.equal(tails.length,n)
}

export function checkTail(row,left,right,live,first) {
  const end = Math.min(left,right)
  assert(end>=live)
  if ('sharedTail' in row) fields(row,{live,sharedTail:end-live,extra:left-end,missing:right-end})
  else fields(row,{shared:live,left:0,right:0,tailShared:end-live,tailLeft:left-end,tailRight:right-end})
  if (first>=end) fields(row,{tailFirst:'-',tailDiff:0})
  else {
    fields(row,{tailFirst:first})
    assert(+row.tailDiff>0 && +row.tailDiff<=end-first)
  }
}
