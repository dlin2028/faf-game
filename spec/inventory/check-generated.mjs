import { closeSync, lstatSync, openSync, readFileSync, readSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { compile } from './catalog.mjs'
import { selection } from './edition.mjs'
import { checkedPath, requireFact as check } from './tables.mjs'
import { checkDds } from './generated-dds.mjs'
import { checkSca, checkScm } from './generated-models.mjs'
import { checkProp } from './generated-prop.mjs'

const readers = { scm: checkScm, sca: checkSca, bp: checkProp }

function ddsHeader(path) {
  const b = Buffer.alloc(148)
  const fd = openSync(path, 'r')
  try {
    check(readSync(fd, b, 0, 128, 0) === 128, 'short DDS header')
    if (b.toString('latin1', 84, 88) === 'DX10') {
      check(readSync(fd, b, 128, 20, 128) === 20, 'short DDS DX10 header')
    }
    return b
  } finally {
    closeSync(fd)
  }
}

function reason(error) {
  return error.code ?? error.message
}

export function checkGenerated(root, { files, retained }, exclude = [], edition) {
  const expected = new Map()
  const dirs = new Set()
  for (const entry of files) {
    const key = checkedPath(entry.vpath, 'catalog')
    check(!expected.has(key), `duplicate catalog path ${key}`)
    expected.set(key, entry)
    for (let i = key.lastIndexOf('/'); i > 0; i = key.lastIndexOf('/', i - 1)) dirs.add(key.slice(0, i))
  }
  const excluded = []
  const skip = new Set()
  for (const id of exclude) {
    const dir = '/' + id
    check(/^[a-z0-9_-]+$/.test(id) && !skip.has(dir) && !dirs.has(dir) &&
      !retained.some(f => f.vpath.startsWith(dir + '/')), 'cannot exclude this root')
    skip.add(dir)
  }

  const issues = []
  const checked = { dds: 0, scm: 0, sca: 0, bp: 0 }
  const found = new Map()
  function visit(path, key) {
    const stat = lstatSync(path)
    if (stat.isSymbolicLink()) {
      issues.push(`link at ${key || '/'}`)
    } else if (expected.has(key)) {
      if (!stat.isFile()) issues.push(`expected regular file at ${key}`)
      else if (stat.nlink !== 1) issues.push(`hard-link alias at ${key}`)
      else found.set(key, { path, size: stat.size })
    } else if (!stat.isDirectory()) {
      issues.push(`expected directory at ${key || '/'}`)
    } else if (skip.has(key)) {
      excluded.push(key.slice(1))
    } else {
      for (const part of readdirSync(path).sort()) {
        const child = key + '/' + part
        if (expected.has(child) || dirs.has(child) || skip.has(child)) visit(join(path, part), child)
        else issues.push(`unexpected entry ${JSON.stringify(child)}`)
      }
    }
  }
  visit(resolve(root), '')
  for (const key of expected.keys()) if (!found.has(key)) issues.push(`missing file ${key}`)
  if (!issues.length) {
    for (const [key, { path, size }] of found) {
      const entry = expected.get(key)
      try {
        if (entry.family === 'dds') checkDds(entry, ddsHeader(path), size)
        else readers[entry.family](entry, readFileSync(path), edition)
        checked[entry.family]++
      } catch (error) {
        issues.push(`${key}  ${reason(error)}`)
      }
    }
  }
  return { checked, excluded, issues }
}

if (import.meta.main) {
  try {
    const { edition, args: [root, ...args] } = selection(process.argv.slice(2))
    const usage = 'Usage: node check-generated.mjs [--edition sim-32|sim-33|sim-34|sim-35|sim-36|sim-37|sim-38|sim-39|sim-40|sim-41|sim-42|sim-43|sim-44|sim-45|sim-46|sim-47|sim-48|sim-49|sim-50|sim-51|sim-52|sim-53|sim-54|sim-55|sim-56|sim-57|sim-58|sim-59|sim-60|sim-61|sim-62|sim-63|sim-64|sim-65|sim-66|sim-67|sim-68|sim-69|sim-70|sim-71|sim-72|sim-73|sim-74|sim-75|sim-76|sim-77|sim-78|sim-79|sim-80|sim-81|sim-82|sim-83|sim-84|sim-85|sim-86|sim-87|sim-88|sim-89|sim-90|sim-91|sim-92|sim-93|sim-94|sim-95|sim-96|sim-97|sim-98|sim-99|sim-100|sim-101|sim-102|sim-103|sim-104|sim-105|sim-106|sim-107|sim-108|sim-109|sim-110|sim-111|sim-112|sim-113|sim-114|sim-115|sim-116|sim-117|sim-118|sim-119|sim-120|sim-121|sim-122|sim-123|sim-124|sim-125|sim-126|sim-127|sim-128|sim-129|sim-130|sim-131|sim-132] CONTENT [--exclude-root NAME]...'
    check(root && !root.startsWith('--') && args.length % 2 === 0, usage)
    const exclude = []
    for (let i = 0; i < args.length; i += 2) {
      check(args[i] === '--exclude-root', usage)
      exclude.push(args[i + 1])
    }
    const result = checkGenerated(root, compile(undefined, edition), exclude, edition)
    console.log(JSON.stringify(result, null, 2))
    if (result.issues.length) process.exitCode = 1
  } catch (error) {
    console.error(`generated inventory check failed  ${reason(error)}`)
    process.exitCode = 1
  }
}
