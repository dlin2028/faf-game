import { closeSync, createReadStream, openSync, readSync } from 'node:fs'
import { Reader, scrKeys } from './binary.mjs'

const header = 'beat,new_entities,new_units,entity_updates,unit_updates,delete_ids,erase_ids,army_updates,new_grids,' +
  'command_new,command_updates,command_removed,command_released,decals_add,decals_remove,cam_shakes,' +
  'cam_follows,pose_updates,audio_requests,playable_rects,print_lines,extra_unit_data,desyncs,' +
  'entity_update_bytes,unit_update_bytes,army_update_bytes,lua_sync_bytes'
const columns = header.split(',')
const desyncs = columns.indexOf('desyncs')
const maxPayload = 16 * 1024 * 1024
const decimal = field => /^(?:0|[1-9]\d*)$/.test(field) && Number.isSafeInteger(Number(field))
const table = value => value !== null && typeof value === 'object'

function expectedResults(live) {
  if (live?.error !== '' || live.stoppedBy !== '' || live.ended !== true ||
      !Number.isInteger(live.lastBeat) || live.lastBeat < 0 || live.lastBeat > 2147483644 ||
      live.beats !== live.lastBeat + 1 || !Array.isArray(live.players) || live.players.length < 2) {
    throw new Error('Invalid terminal live result')
  }
  const expected = new Map()
  for (const player of live.players) {
    const {army, result} = player ?? {}
    if (!Number.isSafeInteger(army) || army <= 0 || expected.has(army) ||
        typeof result !== 'string' || !result.trim()) throw new Error('Invalid live army result')
    expected.set(army, result)
  }
  return expected
}

async function* laneSizes(path, count) {
  let pending = ''
  let beat = -1
  for await (const chunk of createReadStream(path, {encoding:'latin1'})) {
    const lines = (pending + chunk).split('\n')
    pending = lines.pop()
    for (const line of lines) {
      const row = line.endsWith('\r') ? line.slice(0,-1) : line
      if (beat < 0) {
        if (row !== header) throw new Error('Invalid lane header')
      } else {
        const fields = row.split(',')
        if (beat >= count || row.length > 1024 || fields.length !== columns.length ||
            fields[0] !== String(beat) || !fields.every(decimal) || fields[desyncs] !== '0') {
          throw new Error('Invalid lane row at beat ' + beat)
        }
        const bytes = Number(fields.at(-1))
        if (bytes > maxPayload) throw new Error('Oversized Sync payload at beat ' + beat)
        yield bytes
      }
      beat++
    }
    if (pending.length > 1025) throw new Error('Oversized lane row')
  }
  if (pending || beat !== count) throw new Error('Incomplete lane coverage')
}

function readExactly(fd, bytes, beat) {
  let offset = 0
  while (offset < bytes.length) {
    const n = readSync(fd, bytes, offset, bytes.length - offset)
    if (!n) throw new Error('Truncated Sync dump at beat ' + beat)
    offset += n
  }
}

function readFrame(fd, beat, length) {
  const head = Buffer.allocUnsafe(8)
  readExactly(fd, head, beat)
  if (head.readUInt32LE() !== beat || head.readUInt32LE(4) !== length) {
    throw new Error('Sync frame differs from lane row at beat ' + beat)
  }
  const bytes = Buffer.allocUnsafe(length)
  readExactly(fd, bytes, beat)
  const reader = new Reader(bytes)
  try {
    const sync = reader.scr()
    reader.finish()
    if (sync !== null && !table(sync)) throw new Error('Expected a table or nil')
    return sync
  } catch (cause) {
    throw new Error('Invalid Sync at beat ' + beat + ' (' + cause.message + ')', {cause})
  }
}

function recordResults(list, beat, end, expected, seen) {
  if (!table(list)) throw new Error('Invalid GameResult at beat ' + beat)
  const updated = new Set()
  for (const key of scrKeys(list)) {
    const entry = list[key]
    const keys = table(entry) && scrKeys(entry)
    if (!keys || !keys.includes(1) || !keys.includes(2) || typeof entry[2] !== 'string' || !entry[2].trim()) {
      throw new Error('Invalid GameResult entry at beat ' + beat)
    }
    const army = entry[1]
    const result = entry[2]
    if (!expected.has(army) || updated.has(army)) throw new Error('Invalid or repeated army at beat ' + beat)
    updated.add(army)
    if (beat <= end) seen.set(army, {army, result, beat})
    else if (seen.get(army)?.result !== result) throw new Error('Late change for army ' + army)
  }
}

export async function verifyReplayOutcomes(syncPath, lanesPath, liveResult) {
  const expected = expectedResults(liveResult)
  const end = liveResult.lastBeat
  const seen = new Map()
  let lastBeat
  let readerBeats = 0
  let frames = 0
  let syncBytes = 0
  const fd = openSync(syncPath, 'r')
  try {
    for await (const length of laneSizes(lanesPath, end + 3)) {
      const beat = readerBeats++
      if (!length) continue
      const sync = readFrame(fd, beat, length)
      frames++
      syncBytes += length
      if (!Number.isSafeInteger(syncBytes)) throw new Error('Sync byte count exceeds safe range')
      const marker = sync?.GameEnded
      if (marker !== undefined && marker !== null && marker !== false) lastBeat ??= beat
      if (sync?.GameResult !== undefined) recordResults(sync.GameResult, beat, end, expected, seen)
    }
    if (readSync(fd, Buffer.alloc(1))) throw new Error('Trailing Sync dump bytes')
  } finally {
    closeSync(fd)
  }
  if (lastBeat !== end) throw new Error('Expected GameEnded at ' + end + ', saw ' + (lastBeat ?? 'none'))
  for (const [army, result] of expected) {
    if (seen.get(army)?.result !== result) throw new Error('Missing or differing result for army ' + army)
  }
  const players = [...seen.values()].sort((a,b) => a.army - b.army)
  return {lastBeat, readerBeats, frames, syncBytes, players}
}
