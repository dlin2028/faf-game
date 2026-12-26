import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {records} from '../../audit.mjs'

const read = file => readFileSync(new URL(file+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
const rows = file => records(read(file),file)
const pins = [
  [7,'39292691e531e77757306fad8874e50558f1211ebc17eaf6a82883a5b4e5dbb5',14,614,214,5079,102],
  [8,'751f6343b056bb66c4eb778309afa5edd90b27cb25f2d436626a733c43bb2951',18,512,217,3612,72],
  [9,'3161163f926e84eef7c15f4080e857229451fd70fbf3d379b4c864ac21d0f095',19,486,217,3612,72],
  [10,'fa076182d09ec393ed0915af79cf4e6882f2cc386a061f86bb0e0a88bbeaa90b',19,486,223,3120,63],
  [11,'9d37adc73a69a1e35014b8882034d8eab95e98b0e7568fa874ccfe9c74a3e45a',19,486,223,2940,60],
  [13,'fd4c494194a058ac14aa0216c9ffa234a7e1b53e406a94bc928b124c133b6c80',19,486,226,1467,30],
  [14,'8449e907cdf1a64f9649bde6b9e3cd8a68a67bd4621b0628799f1bd1528e9005',19,486,228,152,4],
  [28,'8449e907cdf1a64f9649bde6b9e3cd8a68a67bd4621b0628799f1bd1528e9005',19,486,228,152,4],
]
const expected = new Map([
  ...rows('../T02/starts').map(r=>['m-'+r.scenario.toLowerCase(),['T02',r.scenario.toLowerCase(),r.replay_sha256,+r.server_packets]]),
  ['completea',['T03','scmp_012',rows('../T03/pins').at(-1).sha256,10816]],
  ...rows('../T04/runs').map(r=>[r.test,['T04',r.map,r.replay_sha256,+r.last_beat+1]]),
  ['duel-observation',['T07','relay_plain',rows('../T07/pins').at(-1).sha256,6428]],
])

function interval(r,key,step) {
  const live=+r['live_'+(step===1?'beats':'checks')]
  const samples=+r['reader_'+(step===1?'beats':'checks')]
  const first=r['first_'+key], value=r['observed_'+key]
  const missing=+r['missing_'+key+'s'], changes=+r['different_'+key+'s']
  assert.equal(missing,Math.max(0,live-samples))
  assert.ok(Number.isInteger(changes)&&changes>=0&&changes+missing<=live)
  if (!changes) return assert.deepEqual([first,value],['-','-'])
  assert.match(first,/^(0|[1-9]\d*)$/)
  assert.equal(+first%step,0)
  assert.ok(+first/step+changes<=Math.min(live,samples))
  assert.match(value,step===1?/^[0-9a-f]{16}$/:/^[0-9a-f]{32}$/)
}

function verify(data) {
  assert.equal(data.length,285)
  assert.equal(new Set(data.map(x=>x.trial)).size,expected.size)
  for (const row of data) {
    const {trial,fixture,live_end,reader_end}=row
    assert.deepEqual([fixture,row.scenario,row.replay_sha256,+row.live_beats],expected.get(trial),trial)
    assert.equal(row.registry,'true')
    assert.equal(row.map_read,'true')
    assert.equal(live_end,['T03','T07'].includes(fixture)?String(+row.live_beats-1):'-')
    if (reader_end!=='-') assert.equal(+reader_end+3,+row.reader_beats)
    else assert.notEqual(fixture,'T03')
    assert.equal(+row.live_checks,Math.ceil(+row.live_beats/50))
    assert.equal(+row.reader_checks,Math.ceil(+row.reader_beats/50))
    assert.equal(row.exit,+row.native_mismatches?'1':'0')
    assert.ok(+row.native_mismatches<=+row.different_checks)
    interval(row,'state',1)
    interval(row,'check',50)
  }
}

const sum = (list,key) => list.reduce((a,v)=>a+Number(v[key]),0)
const exact = list => list.filter(r=>r.first_state==='-'&&r.first_check==='-'&&
   r.missing_checks==='0'&&r.missing_states==='0'&&r.live_end===r.reader_end).length

for (const [n,pin,mapPass,mapDiff,aiPass,aiDiff,checks] of pins) {
  test('sim-'+n+' accounts for all 285 private controls and all measured differences',()=>{
    const file='sim-'+n, data=rows(file)
    assert.equal(createHash('sha256').update(read(file)).digest('hex'),pin)
    verify(data)
    const maps=data.filter(r=>r.fixture==='T02')
    const setup=data.filter(r=>r.fixture==='T04')
    assert.equal(exact(maps),mapPass)
    assert.equal(exact(setup),aiPass)
    assert.equal(sum(maps,'different_states'),mapDiff)
    assert.equal(sum(maps,'different_checks')+sum(maps,'missing_checks'),0)
    assert.equal(sum(setup,'different_states'),aiDiff)
    assert.equal(sum(setup,'different_checks'),checks)
    const silent=data.filter(r=>r.exit==='0'&&r.different_checks!=='0').map(r=>r.trial).sort()
    assert.deepEqual(silent,n<10?[3,4,5,6,7,8].map(i=>'matrix-n'+i):[])
    const matches=data.filter(r=>r.live_end!=='-')
    assert.equal(exact(matches),0)
    assert.deepEqual(matches.map(x=>x.reader_end),[n<10?'5747':n<13?'5851':'6423','-'])
  })
}

test('the survey rejects invented outcomes before the digest check',()=>{
  const data=rows('sim-11')
  for (const [name,change] of [
    ['completea',{reader_end:'10815'}],['completea',{missing_states:'0'}],
    ['completea',{different_checks:'215'}],['completea',{first_check:'62'}],
    ['duel-observation',{trial:'completea'}],['duel-observation',{registry:'false'}],
    ['matrix-ai-medium',{replay_sha256:'a'.repeat(64)}],['matrix-ai-medium',{observed_check:'-'}],
    ['m-scmp_001',{map_read:'false'}],['m-scmp_001',{scenario:'scmp_002'}]
  ]) {
    const changed=data.map(x=>x.trial===name?{...x,...change}:x)
    assert.throws(()=>verify(changed),assert.AssertionError)
  }
})
