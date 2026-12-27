import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {base,expected,headings,origin} from './fixture.mjs'

const {diagnostics} = await import(pathToFileURL(resolve(base,'diagnostics.mjs')))
const sentinel = [67,67+2**-17,19,19+2**-19,92,92+2**-17]
const decimal = n => String(Number(n.toPrecision(9)))
const entity = Symbol('entity')

function matches(raw, value) {
  if (value === entity) return /^(0|[1-9]\d*)$/.test(raw) && Number(raw) <= 0xffffffff
  if (typeof value === 'string') return raw === value
  return (raw === decimal(value) || (value === 0 && raw === '-0')) && Math.fround(Number(raw)) === value
}

export function checkLog(text, phase, control = null) {
  const points = expected(phase)
  const q = headings[phase]
  if (control && /D[12]V\d+\|/.test(control)) throw Error('Need an unrelated control')
  const records = []
  for (const [n,line] of text.split(/\r?\n/).entries()) {
    const start = line.search(/D[12]V\d+\|/)
    if (start === -1) continue
    const [tag,...fields] = line.slice(start).trimEnd().split('|')
    records.push({line:n+1,tag,fields})
  }

  let index = 0
  function fail(row, wanted) {
    const where = row ? 'line ' + row.line : 'EOF'
    const actual = row ? [row.tag,...row.fields].join('|') : 'end of log'
    throw Error('First D1 discrepancy at ' + where + '. Expected ' + wanted + '. Observed ' + actual)
  }
  function expect(tick,event,...fields) {
    const row = records[index++]
    const wanted = [String(tick),phase,event,...fields]
    if (row?.tag !== 'D1V1' || row.fields.length !== wanted.length ||
        wanted.some((field, i) => !matches(row.fields[i],field))) {
      fail(row, 'D1V1|' + wanted.map(x => typeof x === 'number' ? decimal(x) : String(x)).join('|'))
    }
    return row.fields.slice(3)
  }
  function owner(tick,event,id) {
    const sign = Number(records[index]?.fields[9]) < 0 ? -1 : 1
    return expect(tick,event,'zbv9000',id,1,...origin,...q.map(x => sign*x))[1]
  }

  expect(5,'begin',1)
  expect(5,'precision',...sentinel)
  expect(5,'spawn','zbv9000',...origin,...q)
  const id = owner(5,'born',entity)
  for (let tick=8; tick<=12; tick++) {
    owner(tick,'owner',id)
    for (const {slot,name,xyz} of points) expect(tick,'point',slot,name,...xyz,...xyz)
  }
  expect(12,'end',1)
  if (records[index]) fail(records[index],'no extra D1 or D2 rows')

  // V2 recognizes its own marker as the cutoff for a startup exception.
  const diagnostic = diagnostics(text.replaceAll('D1V1|','D2V2|'),control)
  return {phase, rows:index, entity:id, observations:'tagged rows as predicted', ...diagnostic}
}
