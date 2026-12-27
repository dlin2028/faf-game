import test from 'node:test'
import assert from 'node:assert/strict'
import { readProjection } from './wire.mjs'
import { callback } from './interfaces.mjs'

// Hand-written synthetic bytes. Never read a stream or write a game command.
const hex = s => Buffer.from(s.replaceAll(' ',''),'hex')
const idle = hex('09000000 47616d655374617465 01000000 01 04000000 49646c65')
const create = hex('0b000000 4372656174654c6f626279 05000000 00 00000000 00 d1840000 01 05000000 4e6f727468 00 65000000 00 01000000')
const ended = hex('09000000 47616d65456e646564 00000000')
const joined = Buffer.concat([idle,create,ended])
const expected = [['GameState','T',['Idle']],['CreateLobby','IITII',[0,34001,'North',101,1]],['GameEnded','',[]]]
const testHeader = hex('04000000 54657374')
const parts = bytes => Array.from(bytes, (_b,i)=>bytes.subarray(i,i+1))

test('coalesced, byte-at-a-time, and every two-part split give identical typed observations', () => {
  assert.deepEqual(readProjection([]),[])
  for (let i=0; i<=joined.length; i++) {
    assert.deepEqual(readProjection([joined.subarray(0,i),joined.subarray(i)]),expected)
  }
  const rows = readProjection(parts(joined))
  assert.deepEqual(rows,expected)
  assert.deepEqual(callback(...rows[1]), ['CreateLobby',false,'UDP',34001,'North','101','<traversal>',1])
})

test('text length is bytes, int32 is signed, opaque bytes are not interpreted', () => {
  const fields = hex('04000000 00 ffffffff 01 04000000 f09f8c8d 02 03000000 ff00aa 00 00000080')
  const [row] = readProjection(parts(Buffer.concat([testHeader,fields])))
  assert.deepEqual(row,['Test','ITDI',[-1,'🌍',hex('ff00aa'),-2147483648]])
})

test('no partial success after truncated or malformed input, even between good frames', () => {
  for (let n=1; n<create.length; n++) {
    assert.throws(()=>readProjection([idle,create.subarray(0,n)]),/truncated/)
  }
  for (const bytes of [
    '11000000','01000000 03','01000000 01 01004000','01000000 02 ffffffff',
    '01000000 01 01000000 ff','01000000 01 01000000 00','01000000 01 02000000 c080'
  ]) assert.throws(()=>readProjection([idle,testHeader,hex(bytes),ended]))
  for (const bytes of ['00000000','41000000','ffffffff','01000000 ff 00000000','01000000 7a 00000000']) {
    assert.throws(()=>readProjection([hex(bytes),idle]))
  }
})

test('budget errors are detected from declarations, before consuming a second large body', () => {
  const span = hex('02 00004000')
  const body = Buffer.alloc(4*1024*1024)
  const [row] = readProjection([testHeader,hex('01000000'),span,body])
  assert.equal(row[2][0].length,body.length)
  assert.throws(()=>readProjection([testHeader,hex('02000000'),span,body,span]),/frame budget/)
  // This single synthetic chunk must fail the cap before any field is parsed.
  assert.throws(()=>readProjection([Buffer.alloc(32*1024*1024+1)]),/pending budget/)
})
