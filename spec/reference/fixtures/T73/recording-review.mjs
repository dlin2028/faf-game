import assert from 'node:assert/strict'
import { isUtf8 } from 'node:buffer'
import { createHash } from 'node:crypto'
import { readFileSync, openSync, readSync, closeSync } from 'node:fs'
import { join } from 'node:path'

function scr(bytes) {
  let offset = 0
  function value(depth = 0) {
    assert(depth < 256, 'table too deep')
    switch (bytes[offset++]) {
      case 0: {
        const n = bytes.readFloatLE(offset)
        offset += 4
        assert(Number.isFinite(n), 'invalid number')
        return n
      }
      case 1: {
        const end = bytes.indexOf(0,offset)
        const raw = bytes.subarray(offset,end)
        assert(end >= offset && raw.length < 65536 && isUtf8(raw), 'invalid text')
        offset = end+1
        return raw.toString()
      }
      case 2: return null
      case 3: {
        const flag = bytes[offset++]
        assert(flag === 0 || flag === 1, 'invalid flag')
        return flag === 1
      }
      case 4: {
        const table = new Map()
        while (bytes[offset] !== 5) {
          const key = value(depth+1)
          assert(typeof key === 'string' || Number.isSafeInteger(key), 'invalid key')
          const alias = typeof key === 'number' ? String(key) : String(+key) === key ? +key : undefined
          assert(!table.has(key) && !table.has(alias), 'repeated key')
          const item = value(depth+1)
          assert(item !== null, 'nil table item')
          table.set(key,item)
        }
        offset++
        return table
      }
      default: throw new Error('invalid tag or truncated value')
    }
  }
  const result = value()
  assert.equal(offset,bytes.length,'trailing bytes in value')
  return result
}

export function commands(bytes,live) {
  const signature = Buffer.from('Supreme Commander v1.50.3840\0\r\n\0Replay v1.9\r\n'+live.map+'\0\r\n\x1a\0')
  assert(bytes.subarray(0,signature.length).equals(signature),'wrong version or field')
  let offset = signature.length
  function table() {
    const size = bytes.readInt32LE(offset)
    offset += 4
    assert(size > 0 && offset+size <= bytes.length,'header length')
    const result = scr(bytes.subarray(offset,offset+size))
    offset += size
    assert(result instanceof Map,'header table')
    return result
  }
  assert.equal(table().size,0,'unexpected mods')
  assert.equal(table().get('map'),live.map)
  const source = Buffer.from('\x01server\0\xff\xff\xff\xff\0','latin1')
  assert(bytes.subarray(offset,offset+source.length).equals(source),'source or cheats')
  offset += source.length
  assert.equal(bytes[offset++],live.players.length,'seat count')
  for (const player of live.players) {
    const army = table()
    assert.equal(army.get('PlayerName'),player.name)
    assert.equal(army.get('Team'),player.team)
    assert.equal(army.get('Human'),false)
    assert.equal(bytes[offset++],255,'army controller')
  }
  assert.equal(bytes.readInt32LE(offset),4165,'seed')
  return bytes.subarray(offset+4)
}

export function scan(stream,end,server,reader,gated) {
  const count = Math.floor(end/50)+1
  assert.equal(server.length,count,'server coverage')
  assert.equal(reader.length,Math.floor((end+2)/50)+1,'reader coverage')
  assert.deepEqual(reader.slice(0,count),server,'reader value')
  assert.equal(stream.readUInt32LE(),0x401,'initial source')
  const reports = []
  let advances = 0, lastAdvance = false
  for (let i=4; i<stream.length;) {
    lastAdvance = stream[i] === 0
    if (lastAdvance) {
      assert.equal(stream.readUInt16LE(i+1),7,'advance packet')
      assert.equal(stream.readInt32LE(i+3),1,'advance delta')
      advances++
      i += 7
    } else {
      assert.equal(stream[i],3,'unexpected command')
      assert.equal(stream.readUInt16LE(i+1),23,'report packet')
      const beat = stream.readInt32LE(i+19)
      const digest = stream.toString('hex',i+3,i+19)
      assert.equal(beat,reports.length*50,'nonconsecutive report')
      assert(beat <= advances,'early report')
      assert.equal(digest,reader[beat/50],'report value')
      reports.push({beat,priorAdvances:advances,digest})
      i += 23
    }
  }
  assert(lastAdvance && advances > end,'incomplete final advance')
  const missing = server.slice(reports.length).map((_,i)=>(reports.length+i)*50)
  const extra = reports.slice(count).map(x=>x.beat)
  const delays = reports.map(r => r.priorAdvances-r.beat)
  const firstLate = reports.find(r=>r.priorAdvances !== r.beat)?.beat ?? null
  if (gated) {
    assert.equal(reports.length,count,'schedule coverage')
    assert.equal(firstLate,null,'late report')
    assert(advances <= count*50,'overrun')
  }
  return {reports, advances, missing, extra, firstLate,
    late:delays.filter(Boolean).length, maxDelay:Math.max(0,...delays)}
}

function digests(path) {
  const text = readFileSync(path,'utf8')
  assert(text.endsWith('\n'),'incomplete checks')
  return text.trimEnd().split(/\r?\n/).map((line,i)=>{
    const match = /^(\d+) ([a-f0-9]{32})$/.exec(line)
    assert(match && match[1] === String(50*i),'check schedule')
    return match[2]
  })
}

const header = 'beat,new_entities,new_units,entity_updates,unit_updates,delete_ids,erase_ids,army_updates,new_grids,command_new,command_updates,command_removed,command_released,decals_add,decals_remove,cam_shakes,cam_follows,pose_updates,audio_requests,playable_rects,print_lines,extra_unit_data,desyncs,entity_update_bytes,unit_update_bytes,army_update_bytes,lua_sync_bytes'

function* laneRows(fd) {
  const buf = Buffer.alloc(65536)
  let pending = ''
  for (;;) {
    const n = readSync(fd,buf)
    if (!n) break
    const lines = (pending+buf.toString('latin1',0,n)).split('\n')
    pending = lines.pop()
    assert(pending.length <= 1025,'oversize lane')
    for (const line of lines) yield line.replace(/\r$/,'')
  }
  assert.equal(pending,'','torn lane')
}

function* frames(root) {
  const lanes = openSync(join(root,'reader/lanes.csv'),'r')
  try {
    const dump = openSync(join(root,'reader/sync.bin'),'r')
    try {
      const chunk = Buffer.alloc(262144)
      let pos = 0, size = 0
      function take(n) {
        if (pos+n <= size) {
          pos += n
          return chunk.subarray(pos-n,pos)
        }
        const out = Buffer.alloc(n)
        let have = 0
        while (have < n) {
          if (pos === size) {
            size = readSync(dump,chunk)
            pos = 0
            assert(size > 0,'torn dump')
          }
          const copied = chunk.copy(out,have,pos,Math.min(size,pos+n-have))
          pos += copied
          have += copied
        }
        return out
      }
      let beat = -1
      for (const line of laneRows(lanes)) {
        if (beat === -1) {
          assert.equal(line,header,'lane header')
        } else {
          const cols = line.split(',')
          assert(line.length <= 1024 && cols.length === 27 && cols[0] === String(beat) &&
            cols[22] === '0' && cols.every(x => /^(0|[1-9]\d*)$/.test(x) && Number.isSafeInteger(+x)),
            'invalid lane or desync at '+beat)
          const n = +cols[26]
          if (n) {
            assert(n <= 16777216,'oversize sync')
            const packet = take(8)
            assert(packet.readUInt32LE() === beat && packet.readUInt32LE(4) === n,'dump framing at '+beat)
          }
          yield take(n)
        }
        beat++
      }
      assert(pos === size && !readSync(dump,chunk),'extra dump bytes')
    } finally { closeSync(dump) }
  } finally { closeSync(lanes) }
}

export function outcomes(live,frames) {
  const {lastBeat,players} = live
  assert(live.ended === true && live.error === '' && live.stoppedBy === '' && live.beats === lastBeat+1 &&
    Number.isSafeInteger(lastBeat) && lastBeat >= 0,'server did not finish')
  const expected = new Map(players.map(p => [p.army,p.result]))
  assert(expected.size === players.length && players.length >= 2 && players.every(
    p => Number.isInteger(p.army) && p.army > 0 && typeof p.result === 'string' && p.result.trim()
  ), 'invalid army')
  const final = new Map(), updates = []
  let readerBeats = 0, frameCount = 0, syncBytes = 0, marker
  for (const raw of frames) {
    const beat = readerBeats++
    if (!raw.length) continue
    frameCount++
    syncBytes += raw.length
    const value = scr(raw)
    if (value === null) continue
    assert(value instanceof Map,'bad packet')
    if (value.has('GameEnded') && value.get('GameEnded') !== false) marker ??= beat
    if (!value.has('GameResult')) continue
    const results = value.get('GameResult')
    assert(results instanceof Map,'bad result table')
    const seen = new Set()
    for (const row of results.values()) {
      assert(row instanceof Map,'bad result entry')
      const army = row.get(1), result = row.get(2)
      assert(expected.has(army) && !seen.has(army) && typeof result === 'string' && result.trim(),'bad army update')
      seen.add(army)
      const update = {army,result,beat}
      if (beat <= lastBeat) final.set(army,update)
      else assert.equal(final.get(army)?.result,result,'post-end result')
      updates.push(update)
    }
  }
  assert.equal(marker,lastBeat,'first GameEnded')
  assert.equal(readerBeats,lastBeat+3,'reader coverage')
  for (const [army,result] of expected) assert.equal(final.get(army)?.result,result,'final outcome')
  return {updates, lastBeat,readerBeats,frames:frameCount,syncBytes,players:[...final.values()].sort((a,b)=>a.army-b.army)}
}

export function verify(root,live,gated) {
  const json = name => JSON.parse(readFileSync(join(root,name+'.json')))
  const replay = readFileSync(join(root,'server/game.scfareplay'))
  const sha256 = createHash('sha256').update(replay).digest('hex')
  assert.deepEqual(json('capture'),{bytes:replay.length,sha256})
  const server = digests(join(root,'server/digests.txt'))
  const reader = digests(join(root,'reader/digests.txt'))
  const {reports,...timing} = scan(commands(replay,live),live.lastBeat,server,reader,gated)
  const diagnostic = json('diagnostic').reports
  assert.equal(diagnostic.total,reports.length)
  assert.deepEqual(diagnostic.missing,timing.missing)
  assert.deepEqual(diagnostic.extra,timing.extra)
  if (gated) {
    const check = json('placement')
    assert.deepEqual(check.reports,reports)
    assert.equal(check.advances,timing.advances)
  }
  const {updates,...actual} = outcomes(live,frames(root))
  const stored = json('outcomes')
  assert.equal(stored.passed,true)
  for (const key of Object.keys(actual)) assert.deepEqual(actual[key],stored[key],key)
  return {server,updates,actual,timing:{...timing,reports:reports.length}}
}
