import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {arms,checkFiles,create,diagnostics,inputs,project,u,v2,verifyClock} from './fixture.mjs'

const names = ['root','yoke','rail','arm','tip','dock','plain','spur']
const values = {
  base:  [99,97,101,99,95,93],
  spare: [99,97,99,95,95,93],
  load:  [97,93,101,99,93,89],
  fine:  [99,97-u,101,99,95,93-u],
}

export function positions(arm,t) {
  const [r1,r2,s1,s2,c1,c2] = values[arm]
  const rail = t === 8 ? 103 : t === 9 ? r1 : t <= 13 ? r2 : 101
  const spur = t === 8 ? 103 : t === 9 ? s1 : s2
  const xs = [104,106,rail,rail-1,rail-3,rail-4,rail-4-u,spur]
  const cargo = t === 8 ? [120,16,80] : [t === 9 ? c1 : c2,16,76]
  return {points:xs.map((x,i) => [x,16,i ? 76 : 80]),cargo}
}

const decimal = n => String(Number(n.toPrecision(9)))
export function checkLog(text,arm,control=null) {
  assert.ok(Object.hasOwn(arms,arm),'Unknown arm')
  if (control && /D[123]V\d+\|/.test(control)) throw Error('Need an unrelated control')
  const rows = []
  for (const [i,line] of text.split(/\r?\n/).entries()) {
    const at = line.search(/D[123]V\d+\|/)
    if (at !== -1) rows.push({line:i+1,fields:line.slice(at).trimEnd().split('|')})
  }
  let index=0, wake=false, last=0
  const entity = Symbol('entity'), sign = Symbol('sign')
  function matches(actual,expected) {
    if (expected === entity) return /^(?:0|[1-9]\d*)$/.test(actual) && Number(actual) <= 0xffffffff
    if (expected === sign) return actual === '1' || actual === '-1'
    if (typeof expected === 'number') return (decimal(expected) === actual ||
      expected === 0 && actual === '-0') && Math.fround(Number(actual)) === expected
    return actual === expected
  }
  function fail(row,expected) {
    const at = row ? 'line '+row.line : 'EOF'
    throw Error('First T96 discrepancy at '+at+'. Expected '+expected+
      '. Observed '+(row?.fields.join('|') ?? 'end of log'))
  }
  function expect(t,event,...fields) {
    let row = rows[index++]
    if (!wake && last <= 10 && t >= 10 && row?.fields.join('|') === 'D3V1|10|wake') {
      wake = true
      row = rows[index++]
    }
    if (!wake && t > 10) fail(row,'wake at 10')
    const wanted = ['D3V1',t,event,...fields]
    if (row?.fields.length !== wanted.length || wanted.some((x,i) => !matches(row.fields[i],x)))
      fail(row,wanted.map(x => typeof x === 'number' ? decimal(x) : String(x)).join('|'))
    last = t
    return row.fields
  }
  function birth(id,x) {
    expect(5,'spawn',id,x,16,80,1,0,0,0)
    return expect(5,'born',id,entity,1,x,16,80,sign,0,0,0)[4]
  }
  expect(5,'begin',1)
  expect(5,'precision',93,93-u,93-2*u,99,99-u)
  const owner = birth('zkt9601',104)
  const parcel = birth('zkt9602',120)
  if (owner === parcel) fail(rows[index-1],'different entity IDs')
  for (let t=8;t<=15;t++) {
    const {points,cargo} = positions(arm,t)
    if (t > 8) expect(t,'clock',t===9 ? .5 : 1,t===9 ? .5 : 1,1)
    expect(t,'owner','zkt9601',owner,1,104,16,80,sign,0,0,0)
    points.forEach((xyz,i) => expect(t,'point',i,names[i],...xyz,...xyz))
    expect(t,'cargo',parcel,t >= 9 && t <= 12 ? 'owner' : 'self',...cargo)
    if (t === 8) expect(t,'armed',2,1,2,5)
    if (t === 12) expect(t,'release','true')
    if (t === 13) expect(t,'mask','rail')
  }
  expect(15,'end',1)
  if (rows[index]) fail(rows[index],'no further events')
  assert.equal(index,98)
  const diagnostic = diagnostics(text.replaceAll('D3V1|','D2V2|'),control)
  const events = v2.sha256(rows.map(row => row.fields.join('|')).join('\n'))
  return {rows:index,owner,parcel,events,...diagnostic}
}

export async function observe(receipt,log,clockDir,clockLog,control=null) {
  const read = path => readFileSync(path,'utf8')
  const external = control ? read(control) : null
  assert.ok(!/D[13]V\d+\|/.test(read(clockLog)),'Mixed clock log')
  const clock = await verifyClock(project,clockDir,clockLog,{control})
  assert.ok(clock.phase === 'clock' && clock.variant === 'U' && clock.setupWait === 4 &&
    clock.receipt === receipt.clockReceipt,'Need the same-kit T90 clock U')
  const raw = readFileSync(log)
  return {...checkLog(raw.toString('utf8'),receipt.variant,external),log:v2.sha256(raw),
    clock,observations:'tagged rows as predicted'}
}

if (import.meta.main) {
  const [action,arm,root,kit,...logs] = process.argv.slice(2)
  assert.ok(root && kit && (action === 'generate' && !logs.length ||
    action === 'verify' && [0,3,4].includes(logs.length)),
    'node study.mjs generate|verify ARM DIRECTORY KIT [LOG CLOCK_DIR CLOCK_LOG [CONTROL]]')
  const files = await inputs(arm,kit)
  if (action === 'generate') create(root,kit,files)
  checkFiles(root,files)
  const bytes = files.get('receipt.json')
  const result = {arm,files:files.size,receipt:v2.sha256(bytes),observations:'untested',
    scope:'input bytes and tagged rows only'}
  if (logs.length) Object.assign(result,await observe(JSON.parse(bytes),...logs))
  console.log(JSON.stringify(result))
}
