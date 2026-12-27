import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { dds } from './texture/dds.mjs'
import { paint, Raster } from './texture/paint.mjs'

function records(reference, source, header) {
  const [first, ...lines] = readFileSync(join(reference, source), 'utf8').trimEnd().split(/\r?\n/)
  if (first !== header) throw new Error('Unexpected texture table header in ' + source)
  return lines.map(line => line.split('\t'))
}

function additions(reference, source, rows) {
  const columns = 'vpath\trole\twidth\theight\tmip_count\tformat'
  for (const [path, role, width, height, mips, format] of records(reference, source, columns)) {
    const w = Number(width), h = Number(height), levels = Number(mips || 0) || 1
    if (rows.has(path)) throw new Error('Repeated texture path ' + path)
    if (!path.startsWith('/') || !path.endsWith('.dds') || !['stat', 'load'].includes(role) ||
        !Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 ||
        !/^\d*$/.test(mips) || levels > 1 + Math.floor(Math.log2(Math.max(w, h))) ||
        !['DXT1', 'DXT3', 'DXT5', 'A8', 'B8G8R8', 'B8G8R8A8'].includes(format)) {
      throw new Error('Invalid texture record in ' + source + ' for ' + path)
    }
    if (path.includes('/cursors/') && (format !== 'B8G8R8A8' || w !== 32 || h !== 32 || levels !== 1)) {
      throw new Error('Unsafe Windows cursor dimensions or format for ' + path)
    }
    rows.set(path, { path, name: path.split('/').at(-1).slice(0, -4), role, w, h, levels, format, source })
  }
}

// Supplements extend the frozen inventory in observation order. A promotion never changes image data.
export function textureInventory(reference, ids = []) {
  if (!Array.isArray(ids)) throw new TypeError('Expected an ordered array of DDS fixture IDs')
  const rows = new Map()
  additions(reference, 'texture-dimensions.tsv', rows)
  let previous = 3
  for (const id of ids) {
    if (typeof id !== 'string' || !/^D(?:\d{2}|[1-9]\d{2,})$/.test(id) || Number(id.slice(1)) <= previous) {
      throw new Error('Expected strictly increasing DDS fixture IDs starting at D04 or later')
    }
    previous = Number(id.slice(1))
    const base = 'fixtures/' + id + '/'
    const promotions = records(reference, base + 'textures-promotions.tsv', 'vpath\tprevious_role\trole\tseats')
    for (const [path, from, to] of promotions) {
      const row = rows.get(path)
      if (row?.role !== 'stat' || from !== 'stat' || to !== 'load') {
        throw new Error('Invalid texture promotion in ' + id + ' for ' + path)
      }
      row.role = to
    }
    additions(reference, base + 'textures-extra.tsv', rows)
  }
  return rows
}

export function* textures(reference, ids = [], supplement) {
  const rows = textureInventory(reference, ids)
  if (ids.includes('D11')) {
    if (!supplement) throw new Error('D11 requires a checked drawing program')
    supplement.check(rows)
  }
  for (const [path, row] of rows) {
    const image = row.source === 'fixtures/D11/textures-extra.tsv' ? supplement.draw(row,Raster) : paint(row)
    yield [path, dds(row, image)]
  }
}
