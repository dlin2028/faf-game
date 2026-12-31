import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sha256 } from '../tools/files.mjs'
import { decodeLevel } from '../spec/paint/d11/check/d11-dds.mjs'
import { dds } from '../generators/texture/dds.mjs'
import { Raster } from '../generators/texture/paint.mjs'
import { guestScorch } from '../spec/paint/neroxis/player.mjs'
import { encodeDDS, Raster as IndependentRaster } from '../spec/paint/reproduction/reproduce.mjs'
import { table } from '../tools/differential/tables.mjs'

test('T529 supplies the observed guest impact with the zero-count single-level header', () => {
  const impact = [...guestScorch(dds, Raster)]
  assert.deepEqual(impact, [...guestScorch(encodeDDS, IndependentRaster)])
  assert.equal(impact.length, 1)
  const [[file, bytes]] = impact
  assert.equal(file, '/env/common/splats/scorch_003_albedo.dds')
  const receipt = table(new URL('../spec/reference/fixtures/T526/m03-requests.tsv', import.meta.url))
  assert.deepEqual(receipt.filter(r => r.vpath === file).map(r => [r.run, +r.row, r.op, r.stage]), [
    ['guest',581,'load-failed','after-destruction'],
    ['cross-x64',515,'load-failed','after-destruction']
  ])
  assert.equal(bytes.length, 16512)
  assert.deepEqual([8,12,16,20,28,84,108,112].map(n => bytes.readUInt32LE(n)),
    [0x81007,128,128,16384,0,0x35545844,0x1000,0])
  const { pixels } = decodeLevel(bytes, 128, 'DXT5', 128, 128)
  for (const i of [0,127,16256,16383]) assert.equal(pixels[i] >>> 24, 0)
  assert((pixels[64*128+64] >>> 24) > 160)
  assert.equal(sha256(bytes), '8d504c89b1c600c0c5546ea72749c2e322dfba1c47ff5126a980a480352b3174')
})
