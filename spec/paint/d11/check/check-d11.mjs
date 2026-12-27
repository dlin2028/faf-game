import assert from 'node:assert/strict'
import { challengeD11, parseD11, promotionsD11 } from './d11-rows.mjs'
import { inspectDDS, challengeDDS, sha256 } from './d11-dds.mjs'
import { probeSet } from './d11-probes.mjs'

// Supply the public drawing, a spec Raster and an in-memory lookup by virtual path.
// The ledger and DDS buffers must come from separate sources.
export function checkD11({ extra, promotions, inventory, draw, Raster, readDDS, ledger }) {
  const entries = parseD11(extra)
  const pairs = promotionsD11(promotions, inventory)
  const controls = challengeD11(extra, entries, pairs, draw)
  const lines = ledger.split('\n')
  assert.equal(lines.length, entries.length + 2)
  assert.equal(lines[0], 'path\tbytes\tsha256')
  assert.equal(lines.at(-1), '')
  const hashes = entries.map(({ row, bytes }, i) => {
    const digest = lines[i+1].split('\t')[2]
    assert.match(digest, /^[0-9a-f]{64}$/)
    assert.equal(lines[i+1], [row.path, bytes, digest].join('\t'))
    assert(!inventory.some(r => r.path === row.path))
    return digest
  })

  const raw = probeSet('resolved'), decoded = probeSet('decoded')
  const unique = new Set()
  let bytes = 0, levels = 0
  for (const [i, entry] of entries.entries()) {
    const { row } = entry
    try {
      const surface = draw(row, Raster)
      assert.equal(surface.scale, 1)
      raw.check(row, surface)
      const file = readDDS(row.path)
      assert(Buffer.isBuffer(file), 'missing DDS')
      const chain = inspectDDS(file, entry, hashes[i], (image, level) => {
        if (level === 0) decoded.check(row, image)
      })
      const payload = sha256(file.subarray(128))
      assert(!unique.has(payload), 'duplicate DDS payload')
      unique.add(payload)
      bytes += file.length
      levels += chain.length
      challengeDDS(file, entry)
      if (row.name === 'background-paint05_bmp') {
        const flat = new Uint32Array(row.w * row.h).fill(0xff111111)
        const erased = surface.pixels.slice()
        erased[200 * row.w + 907] = 0xff111111
        for (const [pixels, reason] of [[flat, /flat sky/], [erased, /crescent/]]) {
          const image = { w: row.w, h: row.h, pixels }
          assert.throws(() => probeSet('resolved').check(row, image), reason)
        }
      }
    } catch (cause) {
      throw new Error(row.path + ' failed D11 verification', { cause })
    }
  }
  raw.finish()
  decoded.finish()
  assert.equal(bytes, 3160248)
  assert.equal(levels, 72)
  return { files: unique.size, bytes, levels, controls }
}
