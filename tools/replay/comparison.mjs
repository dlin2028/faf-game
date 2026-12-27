import { isDeepStrictEqual as equal } from 'node:util'
import { requireFact } from '../files.mjs'

const loadPattern = /^\[headless\] loaded in \d+(?:\.\d+)?s: (\d+) armies, focus -1$/
const summaryPattern = /^\[headless\] beats=(\d+) last-beat=(\d+) game-over=True desync-reports=(\d+) digests=(\d+) load=\d+(?:\.\d+)?s play=\d+(?:\.\d+)?s$/
const verdictPattern = /^\[headless\] VERDICT ended=(True|False) mismatches=(\d+) crash=False$/
const integer = field => /^(?:0|[1-9]\d*)$/.test(field) && Number.isSafeInteger(+field)

export function isNativeCounterLine(line) {
  return summaryPattern.test(line) || verdictPattern.test(line)
}

export function nativeSummary(stdout, exit, armies, advances) {
  const logs = stdout.split(/\r?\n/).filter(line =>
    /^\s*\[headless\]\s*(?:loaded in\b|GAME-ENDED\b|beats\s*=|VERDICT\b)/i.test(line))
  const load = loadPattern.exec(logs.shift())
  requireFact(load?.[1] === String(armies), 'Unexpected replay roster or focus')
  const verdict = verdictPattern.exec(logs.pop())
  const summary = summaryPattern.exec(logs.pop())
  requireFact(verdict && integer(verdict[2]) && summary && summary.slice(1).every(integer),
    'Invalid replay summary or verdict')
  const ended = verdict[1] === 'True'
  const mismatches = +verdict[2]
  const [beats,last,desyncs,digests] = summary.slice(1).map(Number)
  requireFact(beats >= 3 && beats <= 2147483647 && last === beats-1 && digests === Math.ceil(beats/50),
    'Invalid replay sample counts')
  const end = ended ? beats-3 : null
  requireFact(ended ? end <= advances && equal(logs,['[headless] GAME-ENDED beat '+end]) : !logs.length && beats === advances+3,
    'Missing, repeated or inconsistent native end evidence')
  requireFact(exit === (mismatches ? 1 : 0) && desyncs === mismatches, 'Inconsistent native desync verdict')
  return {end,beats,digests,desyncs,mismatches}
}

export function samples(text, step, beats) {
  requireFact(step === 1 || step === 50, 'Invalid sample interval')
  const pattern = step === 1 ? /^(\d+) ([0-9a-f]{16})$/ : /^(\d+) ([0-9a-f]{32})$/
  const lines = text.split(/\r?\n/)
  const incomplete = lines.pop()
  const values = []
  const expected = Math.ceil(beats/step)
  for (const line of lines) {
    const match = pattern.exec(line)
    if (!match || match[1] !== String(values.length*step) || values.length >= expected) {
      return {values,complete:false}
    }
    values.push(match[2])
  }
  return {values,complete:!incomplete && values.length === expected}
}

function position(beat, prior) {
  if (prior === beat) return 'same'
  if (beat && Number.isSafeInteger(prior) && prior > beat && prior-beat < 128) return 'later'
  return 'invalid'
}

export function coverage(reports, sources, end, checks, bounded=false) {
  const seen = new Set()
  const previous = Array(sources).fill(-1)
  const result = {bounded,through:end,same:0,later:0,invalid:0,unordered:0,extra:0,different:0,unknown:0,covered:0,missing:[],rows:[]}
  let firstFailure = null
  let firstUnverified = null
  function mark(beat, failure) {
    if (failure) firstFailure = Math.min(firstFailure ?? beat,beat)
    else firstUnverified = Math.min(firstUnverified ?? beat,beat)
  }
  for (const {beat,source,priorAdvances,digest} of reports) {
    const timing = position(beat,priorAdvances)
    result[timing]++
    const valid = Number.isInteger(source) && source >= 0 && source < sources &&
      Number.isSafeInteger(beat) && beat >= 0 && beat % 50 === 0
    const ordered = valid && previous[source] < beat
    if (!ordered) result.unordered++
    if (valid) {
      previous[source] = Math.max(previous[source],beat)
      seen.add(source+'/'+beat)
    }
    const extra = beat > end
    const computed = valid && !extra ? checks[beat/50] ?? null : null
    if (extra) result.extra++
    else if (!computed) result.unknown++
    else if (digest !== computed) result.different++
    else if (ordered && timing !== 'invalid') result.covered++
    if (!ordered || timing === 'invalid' || extra || (computed && digest !== computed)) mark(beat,true)
    if (!computed && !extra) mark(beat,false)
    result.rows.push({source,beat,priorAdvances,position:timing,ordered,extra,digest,computed})
  }
  for (let source=0;source<sources;source++) {
    for (let beat=0;beat<=end;beat+=50) {
      if (seen.has(source+'/'+beat)) continue
      result.missing.push({source,beat})
      mark(beat,!bounded)
    }
  }
  result.firstFailure = firstFailure
  result.firstUnverified = firstUnverified
  result.failed = firstFailure !== null
  result.complete = !bounded && !result.failed && !result.unknown
  return result
}

function history(side, lane, step) {
  const data = side[lane]
  if (!data || !side.native) return null
  const end = side.native.end ?? side.native.beats-3
  const live = Math.floor(end/step)+1
  const values = data.values.slice(0,live)
  const tail = data.values.slice(live).map((value,i)=>({beat:(i+live)*step,value}))
  return {values,tail,complete:data.complete && data.values.length === Math.ceil(side.native.beats/step)}
}

function differences(sides, lane, step) {
  const [a,b] = sides.map(side=>history(side,lane,step))
  if (!a || !b) return null
  const overlap = Math.min(a.values.length,b.values.length)
  const only = [a.values.length-overlap,b.values.length-overlap]
  let first = null
  let last = null
  let different = 0
  for (let i=0;i<overlap;i++) {
    if (a.values[i] === b.values[i]) continue
    const beat = i*step
    first ??= {beat,first:a.values[i],second:b.values[i]}
    last = beat
    different++
  }
  const tails = [a.tail,b.tail]
  const complete = a.complete && b.complete
  let firstTail = null
  for (const row of a.tail) {
    const other = b.tail.find(sample=>sample.beat===row.beat)
    if (other && other.value!==row.value) {
      firstTail = {beat:row.beat,first:row.value,second:other.value}
      break
    }
  }
  const sameBoundary = sides[0].native.beats===sides[1].native.beats
  const tailsEqual = firstTail ? false : complete && sameBoundary ? true : null
  return {overlap,only,first,last,different,complete,tails,tailsEqual,firstTail}
}

function outcomes(side) {
  const {native,results} = side
  if (!results || !Number.isInteger(native?.end) || results.lastBeat !== native.end || results.missing.length) return null
  const known = ['victory 10','defeat -10','draw 0']
  if (!results.players.every(p=>known.includes(p.result))) return null
  return results.players.map(({army,result})=>({army,result}))
}

function both(items) {
  if (items.some(item=>item===null || item===undefined)) return null
  return equal(items[0],items[1])
}

export function compareReadings(first,second) {
  const sides = [first,second]
  const states = differences(sides,'states',1)
  const checks = differences(sides,'checks',50)
  const fieldsEqual = both(sides.map(s=>s.field))
  const bounds = sides.map(s=>s.native?.beats ? s.native.beats-3 : null)
  const endsEqual = both(sides.map(s=>s.native?.end))
  const tailStatus = [states?.tailsEqual,checks?.tailsEqual]
  const tailsEqual = tailStatus.includes(false) ? false : tailStatus.every(Boolean) ? true : null
  const results = sides.map(outcomes)
  const outcomesEqual = both(results)
  const eventsEqual = outcomesEqual === null ? null : both(sides.map(s=>s.results.events))
  const equality = {fieldsEqual,endsEqual,tailsEqual,eventsEqual,outcomesEqual}
  const differs = Object.values(equality).includes(false) || states?.different || checks?.different ||
    sides.some(s=>s.native?.desyncs || s.native?.mismatches || s.results?.totalDesyncs || s.reports?.failed)
  const complete = Object.values(equality).every(x=>x !== null) && states?.complete === true &&
    checks?.complete === true && sides.every(s=>!s.issues.length && s.reports?.complete)
  const exit = differs ? 2 : complete ? 0 : 1
  const verdict = ['Local replay match','Incomplete comparison','Replay or report difference'][exit]
  return {exit,verdict,complete,bounds,states,checks,...equality,results}
}
