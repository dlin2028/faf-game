import assert from 'node:assert/strict'
import { createHash, hash } from 'node:crypto'
import { lstatSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { compareSyrtisCombat, compareSyrtisLaunch } from './peer-control.mjs'
import { readLocalFile } from './replay.mjs'

const names = ['host', 'guest', 'host-reader', 'guest-reader']

function inventory(root, index, identities) {
  assert(!/^[\\/]{2}|^[a-z][a-z\d+.-]+:/i.test(root) && !/^[\\/]{2}/.test(resolve(root)), 'Expected local directory')
  const files = new Map()
  function claim(path, directory) {
    const s = lstatSync(path, { bigint: true })
    assert(directory ? s.isDirectory() : s.isFile() && s.nlink === 1n, 'Expected independent logs')
    const key = s.dev + '/' + s.ino
    assert(!identities.has(key), 'Repeated log identity')
    identities.add(key)
  }
  claim(root, true)
  for (const file of readdirSync(root)) {
    const match = /^beat(\d{5})\.log$/.exec(file)
    assert(match, 'Unexpected log name')
    const beat = Number(match[1])
    const path = join(root, file)
    assert(!files.has(beat), 'Duplicate beat')
    claim(path, false)
    files.set(beat, path)
  }
  const report = { seat: names[index], files: files.size, bytes: 0, checks: 0, beforeHeader: [], missing: [],
    invalid: [], unequal: 0, first: null, tail: { files: 0, missing: [], unequal: 0, first: null } }
  return { files, report, live: createHash('sha256') }
}

function verify(raw, beat, expected, report) {
  const text = raw.toString('latin1')
  const headers = [...text.matchAll(/^\*{10} beat (\d+) \*{10}\r?$/gm)]
  const ticks = [...text.matchAll(/^  tick number (\d+)\r?$/gm)]
  const sums = [...text.matchAll(/^beat (\d+) final checksum: ([a-f0-9]{32})\r?$/gm)]
  const fields = []
  if (headers.length !== 1 || +headers[0][1] !== beat) fields.push('header')
  else if (headers[0].index > 0) report.beforeHeader.push(beat)
  if (ticks.length !== (beat ? 1 : 0) || (beat && +ticks[0][1] !== beat)) fields.push('tick')
  if (sums.length !== 1 || +sums[0][1] !== beat || sums[0][2] !== expected) fields.push('checksum')
  else if (!(beat % 50)) report.checks++
  if (fields.length) report.invalid.push({ beat, fields })
}

function location(bytes, offset) {
  const head = bytes.subarray(0, offset).toString('latin1')
  const line = head.split('\n').length
  const start = head.lastIndexOf('\n') + 1
  const body = bytes.subarray(start, start + 512).toString('latin1').split('\n', 1)[0]
  // Report categories and numeric identifiers without disclosing arbitrary log text.
  const operation = /motion tick|MoveTo\(|AdjustHealth\(|final checksum|tick number|queued for delete/.exec(body)?.[0]
  const entity = /^ *(0x[0-9a-fA-F]{8})\b/.exec(body)?.[1]
  return { line, column: offset - start + 1, operation, entity }
}

function difference(beat, base, actual) {
  if (!base || !actual) return { beat, absent: base ? 'compared' : 'host' }
  let offset = 0
  while (offset < Math.min(base.length, actual.length) && base[offset] === actual[offset]) offset++
  return { beat, offset, host: location(base, offset), compared: location(actual, offset) }
}

export function recountBeats({ end, reports }, roots) {
  assert(Number.isSafeInteger(end) && end > 0 && end < 100000, 'Invalid terminal beat')
  assert.equal(reports.length, 1 + Math.floor(end / 50))
  for (const [i, row] of reports.entries()) {
    assert.equal(row.beat, 50 * i)
    assert.match(row.digest, /^[a-f0-9]{32}$/)
  }
  assert.equal(roots.length, names.length)
  const identities = new Set()
  const streams = roots.map((root, i) => inventory(root, i, identities))
  let last = end
  for (const { files } of streams) for (const n of files.keys()) last = Math.max(last, n)
  for (let beat = 0; beat <= last; beat++) {
    const live = beat <= end
    let host
    for (const [i, { files, report, live: digest }] of streams.entries()) {
      const target = live ? report : report.tail
      const file = files.get(beat)
      const bytes = file && readLocalFile(file)
      if (!i) host = bytes
      if (!bytes) target.missing.push(beat)
      else if (live) {
        digest.update(hash('sha256', bytes, 'buffer'))
        report.bytes += bytes.length
        verify(bytes, beat, beat % 50 ? '0'.repeat(32) : reports[beat / 50].digest, report)
      } else target.files++
      if (i && (bytes ? !host || !host.equals(bytes) : host)) {
        target.unequal++
        target.first ??= difference(beat, host, bytes)
      }
    }
  }
  const rows = streams.map(({ report, live }) => ({
    ...report, sequence: report.missing.length ? null : live.digest('hex'),
  }))
  const ok = rows.every(r => !r.missing.length && !r.invalid.length && !r.unequal && r.checks === reports.length)
  return { ok, end, rows }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const combat = args[0] === '--combat'
  const [host, guest, beat, role, ...roots] = combat ? args.slice(1) : args
  assert(roots.length === 4 && /^[1-9]\d{0,4}$/.test(beat),
    'Use node tools/peer-beats.mjs [--combat] HOST GUEST END ROLE LIVE_HOST LIVE_GUEST HOST_READER GUEST_READER')
  const compare = combat ? compareSyrtisCombat : compareSyrtisLaunch
  const pair = compare(readLocalFile(host), readLocalFile(guest), Number(beat), role)
  const result = recountBeats(pair, roots)
  console.log(JSON.stringify({ commandsSha256: pair.commandsSha256, ...result }))
  if (!result.ok) process.exitCode = 1
}
