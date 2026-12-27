import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'

const ops = ['read', 'map', 'open', 'stat', 'list', 'listed']

function log(text, batch) {
  assert(text.endsWith('\n'), 'unfinished log')
  let localized = 0
  const counts = Object.fromEntries(ops.map(op => [op,0]))
  const prefix = batch + '\\'
  const sequence = text.slice(0,-1).split('\n').map(raw => {
    const line = raw.endsWith('\r') ? raw.slice(0,-1) : raw
    const i = line.indexOf(' ')
    const op = line.slice(0,i)
    let path = line.slice(i+1)
    assert(ops.includes(op) && path.length && !path.includes('\r') && !path.startsWith('@'), 'bad access')
    counts[op]++
    if (path.startsWith(prefix)) {
      localized++
      path = '@' + path.slice(batch.length)
    }
    return op + ' ' + path
  })
  return {sequence, localized, counts}
}

const operand = key => key.slice(key.indexOf(' ') + 1)
const operation = key => key?.split(' ',1)[0] ?? 'EOF'

function first(a, b) {
  for (let i=0; i<Math.max(a.length,b.length); i++) {
    if (a[i] !== b[i]) return i+1
  }
  return null
}

function frequencies(seq, key = x => x) {
  const counts = new Map()
  for (const line of seq) {
    const k = key(line)
    counts.set(k,(counts.get(k) ?? 0)+1)
  }
  return counts
}

function kind(path) {
  const file = path.toLowerCase()
  const origin = file.includes('\\content\\') ? 'content' :
    file.includes('\\packages\\') ? 'package' : 'other'
  const type = file.endsWith('.bp') ? 'bp' : file.endsWith('.scm') ? 'scm' :
    file.endsWith('.lua') ? 'lua' : 'other'
  return origin + '-' + type
}

function initialStats(lines) {
  const seen = new Set()
  return lines.filter(line => !line.startsWith('stat ') || (!seen.has(line) && seen.add(line)))
}

export function compareAccess(textA, batchA, textB, batchB, ids = new Map()) {
  const a = log(textA, batchA)
  const b = log(textB, batchB)
  const x = frequencies(a.sequence)
  const y = frequencies(b.sequence)
  const changes = []
  const ordered = {}
  for (const op of ops) {
    const include = key => key.startsWith(op + ' ')
    const l = a.sequence.filter(include)
    const r = b.sequence.filter(include)
    ordered[op] = {first:first(l,r), distinct:first([...new Set(l)],[...new Set(r)])}
  }
  for (const key of new Set([...x.keys(), ...y.keys()])) {
    const before = x.get(key) ?? 0
    const after = y.get(key) ?? 0
    if (before === after) continue
    const path = operand(key)
    if (!ids.has(path)) ids.set(path,ids.size+1)
    changes.push({id:ids.get(path), op:operation(key), type:kind(path), before, after})
  }
  const left = frequencies(a.sequence,operand)
  const right = frequencies(b.sequence,operand)
  const paths = {lost:0, gained:0, changed:0}
  for (const [path,n] of left) {
    if (!right.has(path)) paths.lost++
    else if (right.get(path) !== n) paths.changed++
  }
  for (const path of right.keys()) if (!left.has(path)) paths.gained++
  const nonStat = key => !key.startsWith('stat ')
  const equalCounts = key => x.get(key) === y.get(key)
  const pos = first(a.sequence,b.sequence)
  return {
    before:a.counts, after:b.counts, localized:[a.localized,b.localized],
    keys:[x.size,y.size], operands:[left.size,right.size], changes, paths,
    first:pos, ops:pos && [operation(a.sequence[pos-1]),operation(b.sequence[pos-1])],
    firstWithoutStats:first(a.sequence.filter(nonStat),b.sequence.filter(nonStat)),
    firstWithInitialStats:first(initialStats(a.sequence),initialStats(b.sequence)),
    firstWithEqualCounts:first(a.sequence.filter(equalCounts),b.sequence.filter(equalCounts)),
    firstDistinct:first([...x.keys()],[...y.keys()]),
    firstOperand:first(a.sequence.map(operand),b.sequence.map(operand)),
    firstDistinctOperand:first([...left.keys()],[...right.keys()]), ordered,
  }
}

export function accessPair(dirs, ids) {
  const [a,b] = dirs
  const text = root => readFileSync(join(root,'reader/access.txt'),'utf8')
  const batch = root => resolve(root,'..').toLowerCase()
  const pair = compareAccess(text(a),batch(a),text(b),batch(b),ids)
  for (const [index,root] of dirs.entries()) {
    const {access} = JSON.parse(readFileSync(join(root,'verdict.json')))
    if (access) assert.deepEqual(index ? pair.after : pair.before,access.operations)
    assert(pair.localized[index] > 0, 'batch prefix absent')
  }
  return pair
}
