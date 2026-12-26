import assert from 'node:assert/strict'
import test from 'node:test'
import {auditFrames, auditVariantFrames, laneHeader} from '../L22/observation.mjs'
import {splitSearches, normalizeTrace, checkSummary} from './audit.mjs'

const roots=['platoontemplates','aibuilders','aibasetemplates']
const sizes=[5,12,23]
const lists=roots.flatMap((root,i)=>['list /lua/ai/'+root+'/ *.lua recursive',
  ...Array.from({length:sizes[i]},(_,j)=>'listed /lua/ai/'+root+'/unit'+j+'.lua')])

test('separate the three precise AI searches without discarding a real read',()=>{
  const mapped='map root/gamedata/lua.scd/lua/ai/aibuilders/unit1.lua'
  assert.deepEqual(splitSearches([mapped,...lists],true),{other:[mapped],counts:sizes})
  assert.deepEqual(splitSearches([mapped],false),{other:[mapped],counts:[0,0,0]})
  for(const change of [
    lists.slice(1), lists.slice(0,-1), lists.with(1,lists[2]), lists.with(1,lists[8]),
    lists.with(2,lists[2].replace('unit1','../unit1')), lists.with(1,lists[1].replace('.lua','.bp')),
    lists.concat(lists[0]), lists.concat('listed /lua/elsewhere/nothing.lua')
  ])assert.throws(()=>splitSearches(change,true))
  assert.throws(()=>splitSearches(lists,false))
})

test('only the three local inputs lose their root during comparison',()=>{
  const local='lab/a'
  const suffixes=['map lab/a/stock.lua','open lab/a/input.scfareplay','read lab/a/scfa-lua.nx2/manifest.txt']
  const other=['map game/lab/a/stock.lua','map lab/a/stock.lua.bak','stat lab/a/stock.lua']
  assert.deepEqual(normalizeTrace([...suffixes,...other],local),[
    'map @/stock.lua','open @/input.scfareplay','read @/scfa-lua.nx2/manifest.txt',...other
  ])
  assert.throws(()=>normalizeTrace(suffixes.slice(1),local))
  assert.throws(()=>normalizeTrace(suffixes.concat(suffixes[1]),local))
})

test('the original observation still requires 586 states, the variants retain their measured span',()=>{
  const lanes=n=>[laneHeader,...Array.from({length:n},(_,i)=>String(i)+',0'.repeat(26)),''].join('\n')
  const empty=Buffer.alloc(0)
  assert.throws(()=>auditFrames(lanes(583),empty))
  assert.equal(auditVariantFrames(lanes(583),empty,583).beats,583)
  assert.throws(()=>auditVariantFrames(lanes(583),empty,586))
  assert.throws(()=>auditVariantFrames(lanes(583),empty,582))
  assert.throws(()=>auditVariantFrames(lanes(587),empty,587))
})

test('the native EOF indicator cannot turn a mismatch, crash or incomplete sample grid into agreement',()=>{
  const stdout=[
    '[headless] beats=583 last-beat=582 game-over=True desync-reports=0 digests=12 load=1.0s play=1.1s',
    '[headless] VERDICT ended=False mismatches=0 crash=False'
  ]
  const receipt={observedStates:583,lastState:582,stored:12,computed:12,equal:12,missing:[],extra:[],
    withoutState:[],different:[],startup:'equal',absentStates:3,firstAbsentState:583}
  checkSummary(stdout,receipt,0,true)
  for(const patch of [{observedStates:586},{equal:11},{different:[50]},{missing:[550]},{extra:[600]},
    {startup:'missing'},{lastState:583},{firstAbsentState:402},{withoutState:[0]},{computed:11}])
    assert.throws(()=>checkSummary(stdout,{...receipt,...patch},0,true))
  for(const [before,change] of [['ended=False','ended=True'],['mismatches=0','mismatches=1'],['crash=False','crash=True']])
    assert.throws(()=>checkSummary([stdout[0],stdout[1].replace(before,change)],receipt,0,true))
  assert.throws(()=>checkSummary(stdout,receipt,1,true))
})
