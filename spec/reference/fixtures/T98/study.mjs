import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isAbsolute} from 'node:path'
import {inputs,plan,planHash,positions,project,sha256,t96,treatment} from './fixture.mjs'

const names = ['root','yoke','rail','arm','tip','dock','plain','spur']
const queries = new Set(['born','owner','point','cargo','clock'])
const marker = /D\d+V\d+\|/
const decimal = n => String(Number(n.toPrecision(9)))
const identity = Symbol('identity')
const entity = Symbol('uint32')
export const validId = s => typeof s === 'string' && /^(?:0|[1-9]\d{0,9})$/.test(s) && +s <= 0xffffffff

function matches(s,x) {
  if (x === identity) return s === '1' || s === '-1'
  if (x === entity) return validId(s)
  if (typeof x !== 'number') return s === x
  return Math.fround(Number(s)) === x && (s === decimal(x) || x === 0 && s === '-0')
}

export function checkLog(text,arm,mode,control=null) {
  const casePlan = treatment(arm,mode)
  if (control && marker.test(control)) throw Error('Need an unrelated control')
  const sampled = mode === 'sampled'
  const rows = []
  for (const [i,line] of text.split(/\r?\n/).entries()) {
    const start = line.search(marker)
    if (start >= 0) {
      const raw = line.slice(start).trimEnd()
      rows.push({line:i+1,raw,fields:raw.split('|')})
    }
  }
  let index = 0
  function fail(expected) {
    const row = rows[index]
    throw Error('First T98 discrepancy at '+(row ? 'line '+row.line : 'EOF')+
      '. Expected '+expected+'. Observed '+(row?.raw ?? 'end of log'))
  }
  let woke = false
  function expect(t,event,...fields) {
    if (sampled && t === 10 && event !== 'wake' && !woke && rows[index]?.raw === 'D3V1|10|wake') {
      index++
      woke = true
    }
    const wanted = ['D3V1',t,event,...fields]
    const actual = rows[index]?.fields
    if (actual?.length !== wanted.length || wanted.some((x,i) => !matches(actual[i],x)))
      fail(wanted.map(x => typeof x === 'number' ? decimal(x) : String(x)).join('|'))
    index++
    return actual
  }
  function spawn(id,x) {
    expect(5,'spawn',id,x,16,80,1,0,0,0)
    return sampled ? expect(5,'born',id,entity,1,x,16,80,identity,0,0,0)[4] : null
  }
  const u = plan.stepWorld
  expect(5,'begin',1)
  expect(5,'precision',93,93-u,93-2*u,99,99-u)
  const owner = spawn('zkt9601',104)
  const parcel = spawn('zkt9602',120)
  if (sampled) assert.notEqual(parcel,owner,'Duplicate entity ID at line '+rows[index-1].line)
  for (const [i,t] of plan.ticks.entries()) {
    if (sampled) {
      const {points} = positions(casePlan.motion,t)
      assert.equal(points[2][0],plan.railBaseX[i]+u*casePlan.railStepsFromBase[i])
      const x = plan.cargoBaseX[i]+u*casePlan.cargoStepsFromBase[i]
      const time = t === 9 ? .5 : 1
      if (t > 8) expect(t,'clock',time,time,1)
      expect(t,'owner','zkt9601',owner,1,104,16,80,identity,0,0,0)
      points.forEach((p,n) => expect(t,'point',n,names[n],...p,...p))
      expect(t,'cargo',parcel,plan.parent[i],x,plan.cargoY,plan.cargoZ[i])
    }
    if (t === 8) expect(t,'armed',2,1,2,5)
    if (t === 10 && !woke) expect(t,'wake')
    if (t === 12) expect(t,'release','true')
    if (t === 13) expect(t,'mask','rail')
  }
  expect(15,'end',1)
  if (rows[index]) fail('no further events')
  assert.equal(index,sampled ? 98 : 9)
  const projected = rows.filter(row => !queries.has(row.fields[2]))
  assert.equal(projected.length,9)
  const digest = list => sha256(list.map(row => row.raw).join('\n'))
  const diagnostic = t96.diagnostics(text.replaceAll('D3V1|','D2V2|'),control)
  return {rows:index,owner,parcel,events:digest(rows),projection:digest(projected),...diagnostic}
}

export async function observe(receipt,log,clockDir,clockLog,control=null) {
  const external = control ? readFileSync(control,'utf8') : null
  assert.doesNotMatch(readFileSync(clockLog,'utf8'),/D(?!2V2\|)\d+V\d+\|/,'Mixed clock log')
  const clock = await t96.verifyClock(project,clockDir,clockLog,{control})
  assert.ok(clock.phase === 'clock' && clock.variant === 'U' && clock.rows === 33 &&
    clock.setupWait === 4 && clock.receipt === receipt.clockReceipt,'Need same-kit T90 clock U')
  const raw = readFileSync(log)
  return {...checkLog(raw.toString('utf8'),receipt.variant,receipt.mode,external),
    log:sha256(raw),clock,observations:'tagged rows as predicted'}
}

if (import.meta.main) {
  const [action,arm,mode,root,kit,...logs] = process.argv.slice(2)
  assert.ok(root && kit && isAbsolute(root) && (action === 'generate' && !logs.length ||
    action === 'verify' && [0,3,4].includes(logs.length)),
    'node study.mjs generate|verify CASE MODE DIRECTORY KIT [LOG CLOCK_DIR CLOCK_LOG [CONTROL]]')
  const files = await inputs(arm,mode,kit)
  if (action === 'generate') t96.create(root,kit,files)
  t96.checkFiles(root,files)
  const bytes = files.get('receipt.json')
  const receipt = JSON.parse(bytes)
  const result = {study:plan.study,plan:planHash,arm,mode,files:files.size,receipt:sha256(bytes),
    t96Receipt:receipt.t96Receipt,observations:'untested',scope:'input bytes and tagged rows only'}
  if (logs.length) Object.assign(result,await observe(receipt,...logs))
  console.log(JSON.stringify(result))
}
