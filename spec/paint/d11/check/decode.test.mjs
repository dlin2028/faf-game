import assert from 'node:assert/strict'
import { decodeLevel } from './d11-dds.mjs'

function decode(format, hex) {
  const { pixels, end } = decodeLevel(Buffer.from(hex.replaceAll(' ', ''), 'hex'), 0, format, 4, 4)
  assert.equal(end, format === 'DXT1' ? 8 : 16)
  return Array.from(pixels)
}

const chroma = '00f8 1f00 e4e4e4e4'
assert.deepEqual(decode('DXT1',chroma).slice(0,4), [0xffff0000,0xff0000ff,0xffaa0055,0xff5500aa])
assert.deepEqual(decode('DXT1','1f00 00f8 e4e4e4e4').slice(0,4), [0xff0000ff,0xffff0000,0xff7f007f,0])
assert.deepEqual(decode('DXT3','1032547698badcfe ' + chroma).map(c => c >>> 24),
  Array.from({length:16}, (_,i) => i * 17))
for (const [ends, expected] of [
  ['ff00',[255,0,218,182,145,109,72,36]],
  ['00ff',[0,255,51,102,153,204,0,255]],
]) {
  const alpha = decode('DXT5',ends + ' 88c6fa 88c6fa ' + chroma).map(c => c >>> 24)
  assert.deepEqual(alpha, [...expected,...expected])
}
