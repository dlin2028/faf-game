import assert from 'node:assert/strict'
import test from 'node:test'
import { scan, outcomes } from './recording-review.mjs'

const source = '01040000', advance = '00070001000000'
const hex = 'ab'.repeat(16), check = '031700'+hex+'00000000'
const packet = seq => Buffer.from(source+seq,'hex')
const run = (seq,gated = true) => scan(packet(seq),1,[hex],[hex],gated)

test('source, placement and end are independent', () => {
  assert.equal(run(check+advance.repeat(2)).advances,2)
  assert.equal(run(advance+check+advance,false).late,1)
  assert.throws(() => run(advance+check+advance),/late report/)
  assert.throws(() => run(advance.repeat(2)),/schedule coverage/)
  assert.throws(() => run(check+check+advance.repeat(2)),/nonconsecutive/)
  assert.throws(() => run(check.replace('ab','ac')+advance.repeat(2)),/report value/)
  assert.throws(() => run(check+advance.repeat(2)+source),/unexpected command/)
  assert.throws(() => run(check+advance+'00070002000000'),/advance delta/)
  assert.throws(() => run(check+advance),/incomplete final/)
  assert.throws(() => run(check+advance.repeat(51)),/overrun/)
  assert.throws(() => run(check+advance+'00'),RangeError)
  assert.throws(() => run(check+advance+'03'),RangeError)
  assert.throws(() => scan(packet(check+advance),0,[hex],['cd'.repeat(16)],true),/reader value/)
})

test('a report matching a shutdown digest is still extra', () => {
  const stream = packet(check+advance.repeat(50)+check.slice(0,-8)+'32000000'+advance)
  const args = [stream,49,[hex],[hex,hex]]
  assert.deepEqual(scan(...args,false).extra,[50])
  assert.throws(() => scan(...args,true),/schedule coverage/)
})

const live = {lastBeat:1, beats:2, ended:true, error:'', stoppedBy:'',
  players:[{army:1,result:'lost'},{army:2,result:'won'}]}
const buf = (...items) => Buffer.concat(items.map(x=>typeof x==='number'?Buffer.from([x]):x))
const number = n => {const v=Buffer.alloc(5);v.writeFloatLE(n,1);return v}
const str = v => buf(1,Buffer.from(v),0)
const table = (...pairs) => buf(4,...pairs,5)
const result = (id,outcome) => table(number(1),number(id),number(2),str(outcome))
const end = str('GameEnded'), field = str('GameResult')
const nil = buf(2)
const start = table(end,buf(3,0),field,table(number(1),result(1,'early')))
const finish = table(end,number(0),field,table(number(1),result(2,'won'),number(2),result(1,'lost')))
test('report revisions and numeric zero use the live boundary', () => {
  const out = outcomes(live,[start,finish,nil,nil])
  assert.deepEqual(out.players,[{army:1,result:'lost',beat:1},{army:2,result:'won',beat:1}])
  assert.equal(out.updates.length,3)
  assert.throws(()=>outcomes(live,[start,finish,nil]),/reader coverage/)
  assert.throws(()=>outcomes(live,[start,finish,nil,start]),/post-end/)
  assert.throws(()=>outcomes(live,[nil,table(end,number(0)),finish,nil]),/post-end/)
  assert.throws(()=>outcomes(live,[start,table(str('x'),finish),nil,nil]),/first GameEnded/)
  assert.throws(()=>outcomes(live,[start,table(end,number(0)),nil,nil]),/final outcome/)
  assert.throws(()=>outcomes(live,[finish,finish,nil,nil]),/first GameEnded/)
  assert.throws(()=>outcomes(live,[start,finish,nil,buf(nil,0)]),/trailing bytes/)
  assert.throws(()=>outcomes(live,[start,finish,nil,finish.subarray(0,-1)]),/invalid tag/)
  assert.throws(()=>outcomes(live,[start,finish,nil,table(field,table(number(1),result(1,'lost'),number(2),result(1,'lost')))]),/bad army/)
})
