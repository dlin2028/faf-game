import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readReplayResults, verifyReplayOutcomes } from '../tools/replay/outcomes.mjs'

const folder = mkdtempSync(join(import.meta.dirname, 'outcomes-test-'))
const sync = join(folder, 'sync.bin')
const lanes = join(folder, 'lanes.csv')
after(() => {
  unlinkSync(sync)
  unlinkSync(lanes)
  rmdirSync(folder)
})

const header = 'beat,new_entities,new_units,entity_updates,unit_updates,delete_ids,erase_ids,army_updates,new_grids,' +
  'command_new,command_updates,command_removed,command_released,decals_add,decals_remove,cam_shakes,' +
  'cam_follows,pose_updates,audio_requests,playable_rects,print_lines,extra_unit_data,desyncs,' +
  'entity_update_bytes,unit_update_bytes,army_update_bytes,lua_sync_bytes'
const victory = 'victory 10'
const defeat = 'defeat -10'

function scr(value) {
  if (Buffer.isBuffer(value)) return value
  if (value === null) return Buffer.of(2)
  if (typeof value === 'boolean') return Buffer.of(3, Number(value))
  if (typeof value === 'string') return Buffer.concat([Buffer.of(1), Buffer.from(value), Buffer.of(0)])
  if (typeof value === 'number') {
    const data = Buffer.alloc(5)
    data.writeFloatLE(value, 1)
    return data
  }
  const entries = Array.isArray(value) ? value.map((v, i) => [i + 1, v]) : Object.entries(value)
  return Buffer.concat([Buffer.of(4), ...entries.flatMap(([k, v]) => [scr(k), scr(v)]), Buffer.of(5)])
}

function game() {
  return {
    live: { error:'', stoppedBy:'', ended:true, beats:4, lastBeat:3,
      players:[{army:2, result:defeat}, {army:1, result:victory}] },
    packets: [
      {GameEnded:false, Other:{GameEnded:true}, text:'GameEnded'},
      {GameResult:[[2, defeat], [1, 'draw 0']]},
      null,
      {GameResult:[[1, victory]], GameEnded:0},
      undefined,
      {}
    ]
  }
}

function encode(packets) {
  const rows = [header]
  const frames = []
  for (const [beat, packet] of packets.entries()) {
    const data = packet === undefined ? null : scr(packet)
    const fields = Array(27).fill(0)
    fields[0] = beat
    fields[1] = 12
    fields[26] = data?.length ?? 0
    rows.push(fields.join(','))
    if (data) {
      const head = Buffer.alloc(8)
      head.writeUInt32LE(beat)
      head.writeUInt32LE(data.length, 4)
      frames.push(Buffer.concat([head, data]))
    }
  }
  return {csv:rows.join('\r\n') + '\r\n', dump:Buffer.concat(frames)}
}

function run(edit = () => {}, corrupt = () => {}) {
  const input = game()
  edit(input)
  const bytes = encode(input.packets)
  corrupt(bytes)
  writeFileSync(sync, bytes.dump)
  writeFileSync(lanes, bytes.csv)
  return verifyReplayOutcomes(sync, lanes, input.live)
}

test('takes the last result through E for each army and checks both shutdown rows', async () => {
  const result = await run()
  assert.deepEqual(result, {
    lastBeat:3, readerBeats:6, frames:5, syncBytes:encode(game().packets).dump.length - 40,
    players:[{army:1, result:victory, beat:3}, {army:2, result:defeat, beat:1}]
  })
})

test('checks a long payload, LF rows across input chunks and repeated terminal observations', async () => {
  const result = await run(({packets, live}) => {
    packets[0] = {x:'a'.repeat(40000), y:'b'.repeat(40000)}
    packets[3].GameEnded = true
    packets[5] = {GameResult:[[1, victory]], GameEnded:true}
    packets.unshift(...Array(1500).fill({}))
    live.beats += 1500
    live.lastBeat += 1500
  }, b => { b.csv = b.csv.replaceAll('\r\n', '\n') })
  assert.equal(result.lastBeat, 1503)
  assert.equal(result.players[0].beat, 1503)
  assert.equal(result.readerBeats, 1506)
})

for (const [name, edit, reason] of [
  ['nonterminal', ({live}) => live.ended=false, /live/i],
  ['forced stop', ({live}) => live.stoppedBy='--stop-beat', /live/i],
  ['server error', ({live}) => live.error='failed', /live/i],
  ['bad beat count', ({live}) => live.beats++, /live/i],
  ['duplicate army', ({live}) => live.players.push(live.players[0]), /army/i],
  ['null army', ({live}) => live.players[1]=null, /Invalid live army/],
  ['invalid index', ({live}) => live.players[0].army=0, /army/i],
  ['unresolved player', ({live}) => live.players[0].result='', /army/i],
  ['early end', ({packets}) => packets[0].GameEnded='yes', /GameEnded/],
  ['false end', ({packets}) => packets[3].GameEnded=false, /GameEnded/],
  ['late end', ({packets}) => {delete packets[3].GameEnded; packets[5].GameEnded=true}, /GameEnded/],
  ['missing outcome', ({packets}) => packets[1]={}, /army/i],
  ['changed outcome', ({packets}) => packets[3].GameResult=[[1,defeat]], /army/i],
  ['conflicting tail', ({packets}) => packets[4]={GameResult:[[2,victory]]}, /army/i],
  ['tail only', ({packets}) => {packets[1]={}; packets[5]={GameResult:[[2,defeat]]}}, /army/i],
  ['unknown army', ({packets}) => packets[1].GameResult.push([3,defeat]), /army/i],
  ['duplicate update', ({packets}) => packets[1].GameResult.push([2,victory]), /army/i],
  ['string keys', ({packets}) => packets[3].GameResult=[{1:1,2:victory}], /GameResult/],
  ['string army', ({packets}) => packets[1].GameResult=[['2',defeat]], /army/i],
  ['fractional army', ({packets}) => packets[3].GameResult=[[1.5,victory]], /army/i],
  ['wrong result type', ({packets}) => packets[3].GameResult=[[1,10]], /GameResult/],
  ['wrong list type', ({packets}) => packets[3].GameResult=true, /GameResult/],
  ['non-table', ({packets}) => packets[2]='GameEnded', /Sync/],
  ['trailing bytes', ({packets}) => packets[5]=Buffer.of(4,5,0), /TRAILING/],
  ['duplicate key', ({packets}) => packets[0]=Buffer.of(4,1,97,0,3,0,1,97,0,3,1,5), /DUPLICATE/],
  ['bad tag', ({packets}) => packets[2]=Buffer.of(255), /TAG/],
  ['invalid UTF-8', ({packets}) => packets[2]=Buffer.of(4,1,255,0,0,0,0,0,0,5), /beat 2.*UTF8/],
  ['invalid boolean', ({packets}) => packets[2]=Buffer.of(4,1,97,0,3,2,5), /beat 2.*FLAG/],
  ['nested too deeply', ({packets}) => packets[2]=Buffer.concat(Array(257).fill(Buffer.of(4,1,97,0))), /DEPTH/],
  ['torn value', ({packets}) => packets[5]=Buffer.of(4,3), /TRUNCATED/],
  ['missing tail', ({packets}) => packets.pop(), /lane/i],
  ['extra tail', ({packets}) => packets.push({}), /lane/i]
]) test('rejects ' + name, async () => assert.rejects(run(edit), reason))

for (const [name, corrupt] of [
  ['incorrect header', b => b.csv=b.csv.replace('lua_sync_bytes','sync')],
  ['shifted beat', b => b.csv=b.csv.replace('\n2,','\n3,')],
  ['negative count', b => b.csv=b.csv.replace(',12,',',-1,')],
  ['unsafe integer', b => b.csv=b.csv.replace(',12,',',9007199254740992,')],
  ['too few columns', b => b.csv=b.csv.replace(',12,',',')],
  ['unterminated CSV', b => b.csv=b.csv.trimEnd()],
  ['oversized line', b => b.csv=b.csv.replace(',12,',','+'9'.repeat(2048)+',')],
  ['desync', b => b.csv=b.csv.replace(/,0,0,0,0,(\d+)\r\n/, ',1,0,0,0,$1\r\n')],
  ['oversized Sync', b => b.csv=b.csv.replace(/,\d+\r\n/, ',16777217\r\n')],
  ['reordered dump', b => b.dump.writeUInt32LE(1)],
  ['missing first frame', b => b.dump=b.dump.subarray(8+b.dump.readUInt32LE(4))],
  ['length mismatch', b => b.dump.writeUInt32LE(0, 4)],
  ['truncated header', b => b.dump=b.dump.subarray(0,7)],
  ['truncated body', b => b.dump=b.dump.subarray(0,-1)],
  ['trailing data', b => b.dump=Buffer.concat([b.dump,Buffer.of(0)])]
]) test('rejects ' + name, async () => assert.rejects(run(undefined, corrupt), /lane|sync|dump/i))

const measure = end => readReplayResults(sync,lanes,{armies:[1,2],readerBeats:6,end})

test('keeps wire order and per-lane counts even when the strict verifier refuses a desync', async () => {
  await assert.rejects(run(undefined, b => {
    b.csv=b.csv.replace(/,0,0,0,0,(\d+)\r\n/, ',2,0,0,0,$1\r\n')
  }),/desync|lane/i)
  const facts = await measure(3)
  assert.deepEqual(facts.desyncs,[{beat:0,count:2}])
  assert.equal(facts.totalDesyncs,2)
  assert.deepEqual(facts.events,[
    {beat:1,army:2,result:defeat}, {beat:1,army:1,result:'draw 0'}, {beat:3,army:1,result:victory}
  ])
  assert.deepEqual(facts.players,[facts.events[2],facts.events[0]])
  assert.deepEqual(facts.missing,[])
  await assert.rejects(measure(null),/GameEnded/)
})

test('partial outcome data never implies a complete result', async () => {
  await assert.rejects(run(({packets})=>{ packets[1]={} }),/army/i)
  const partial = await measure(3)
  assert.deepEqual(partial.missing,[2])
  await assert.rejects(run(({packets})=>{ delete packets[3].GameEnded }),/GameEnded/)
  const stop = await measure(null)
  assert.equal(stop.lastBeat,null)
  assert.deepEqual(stop.players,[])
  assert.deepEqual(stop.missing,[1,2])
  assert.equal(stop.events.length,3)
  for (const armies of [[1,1],[0,1],[1.5,2],[1]]) {
    await assert.rejects(readReplayResults(sync,lanes,{armies,readerBeats:6,end:null}),/roster/i)
  }
})
