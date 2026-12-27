import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import { pairs } from './pairs.mjs'
import { verify } from './recording-review.mjs'
import { accessPair } from './access-review.mjs'

const [mode,project,ordinary,gated] = process.argv.slice(2)
assert(['access','recording'].includes(mode) && gated && process.argv.length === 6,
  'Expected access or recording, then project, T71 series and T73 series')
const ids = new Map(), rows = []
for (const {label,dirs,live} of pairs(project,ordinary,gated)) {
  if (mode === 'access') {
    rows.push({label,...accessPair(dirs,ids)})
    continue
  }
  const left = verify(dirs[0],live[0],false)
  const right = verify(dirs[1],live[1],true)
  assert.deepEqual(left.server,right.server,label+' live checks')
  assert.deepEqual(left.actual.players,right.actual.players,label+' army outcomes')
  assert.equal(left.actual.lastBeat,right.actual.lastBeat,label+' end beat')
  const {lastBeat,players} = left.actual
  const pair = [left,right]
  const updates = pair.map(side=>side.updates.length)
  const firstUpdateDifference = isDeepStrictEqual(left.updates,right.updates) ? null :
    Array.from({length:Math.max(...updates)},(_,i)=>i).find(i=>!isDeepStrictEqual(left.updates[i],right.updates[i]))+1
  rows.push({label,lastBeat,seats:players.length,checks:left.server.length,updates,firstUpdateDifference,
    frames:pair.map(side=>side.actual.frames),tailUpdates:pair.map(side=>side.updates.filter(u=>u.beat>lastBeat).length),
    t71:left.timing,t73:right.timing})
}
console.log(JSON.stringify(rows,null,2))
