import assert from 'node:assert/strict'

const source = 'fixtures/D11/textures-extra.tsv'
const ui = '/textures/ui/common/'
const menu = ui + 'scx_menu/'
const specs = [
  ['/env/common/splats/scorch_010_albedo', 128, 128, 8, 'DXT5', 22000],
  [ui + 'faction_icon-lg/cybran_ico', 60, 60, 1, 'DXT5', 3728],
  [ui + 'menus02/background-paint02_bmp', 1024, 768, 11, 'DXT5', 1048752],
  [ui + 'menus02/background-paint04_bmp', 1024, 768, 1, 'DXT5', 786560],
  [ui + 'menus02/background-paint05_bmp', 1024, 768, 1, 'DXT5', 786560],
  [menu + 'gameselect/map-panel-glow_bmp', 260, 260, 1, 'DXT5', 67728],
]
for (const effect of ['glow-', '']) {
  for (const side of ['ll', 'lr', 'ul', 'ur']) {
    specs.push([menu + 'panel-brackets/bracket-' + effect + side + '_bmp', 120, 180, 1, 'DXT5', 21728])
  }
}
specs.push(['/units/urb5101/urb5101_lod1_albedo', 64, 64, 7, 'DXT1', 2872],
  ['/units/urb5101/urb5101_lod1_specteam', 64, 64, 7, 'DXT3', 5616])
for (const key of ['urc1101', 'urc1301', 'urc1401']) {
  specs.push(['/units/' + key + '/' + key + '_lod1_specteam', 256, 256, 9, 'DXT3', 87536])
}

const header = 'vpath\trole\twidth\theight\tmip_count\tformat'
export function parseD11(input) {
  const lines = input.replaceAll('\r\n', '\n').split('\n')
  assert.equal(lines.length, specs.length + 2, 'D11 row count')
  assert.equal(lines[0], header, 'D11 header')
  assert.equal(lines.at(-1), '', 'D11 trailing LF')
  return specs.map(([stem, w, h, levels, format, bytes], i) => {
    const path = stem + '.dds'
    const name = stem.split('/').at(-1)
    const role = 'load'
    assert.equal(lines[i + 1], [path, role, w, h, levels, format].join('\t'), 'D11 line ' + (i + 2))
    return { bytes, row: Object.freeze({ path, name, source, role, w, h, levels, format }) }
  })
}

export function promotionsD11(input, inventory) {
  const lines = ['vpath\tprevious_role\trole\tseats']
  const pairs = []
  for (const [suffix, w, levels, format] of [['albedo', 256, 9, 'DXT1'], ['normalsts', 512, 10, 'DXT5']]) {
    const name = 'urb5101_' + suffix
    const path = '/units/urb5101/' + name + '.dds'
    lines.push(path + '\tstat\tload\t1,2')
    const before = { path, name, source: 'texture-dimensions.tsv', role: 'stat', w, h: w, levels, format }
    assert.deepEqual(inventory.filter(row => row.path === path), [before])
    pairs.push({ before, after: { ...before, role: 'load' } })
  }
  assert.equal(input.replaceAll('\r\n', '\n'), lines.join('\n') + '\n', 'D11 promotions')
  return pairs
}

export function challengeD11(input, entries, pairs, draw) {
  const lines = input.replaceAll('\r\n', '\n').split('\n')
  const broken = [
    lines.toSpliced(1, 1), lines.toSpliced(1, 0, lines[1]), lines.with(1, lines[2]).with(2, lines[1]),
    lines.toSpliced(-1, 0, lines[1]), lines.slice(0,-1), [...lines, ''],
    lines.with(0, ' ' + lines[0]), lines.with(1, lines[1] + '\textra'),
    lines.with(1, lines[1].replace('128', '0128')), lines.with(1, lines[1].replace('/env', '//env')),
    lines.with(1, lines[1] + ' '), lines.with(1, lines[1].replace('load', 'stat')),
    lines.with(3, lines[3].replace('\t11\t', '\t1\t')).with(4, lines[4].replace('\t1\t', '\t11\t')),
  ]
  for (const bad of broken) assert.throws(() => parseD11(bad.join('\n')), assert.AssertionError)
  let allocations = 0, refusals = 0
  class Trap {
    constructor() {
      allocations++
      throw new Error('Unexpected Raster construction')
    }
  }
  function refuse(row) {
    assert.throws(() => draw(row, Trap), /Unmeasured D11 texture or layout/)
    assert.equal(allocations, 0)
    refusals++
  }
  for (const { row } of entries) {
    const wrong = { path: row.path + '.dds', name: row.name + '_', source: 'texture-dimensions.tsv',
      role: 'stat', w: row.w + 1, h: row.h + 1, levels: row.levels === 1 ? 2 : 1,
      format: row.format === 'DXT1' ? 'DXT3' : 'DXT1' }
    for (const [field, value] of Object.entries(wrong)) refuse({ ...row, [field]: value })
  }
  for (const [index, from, to] of [[3, 'common', 'cybran'], [3, 'paint04', 'paint03'],
    [0, '010', '009'], [16, 'specteam', 'albedo']]) {
    const { row } = entries[index]
    refuse({ ...row, name: row.name.replace(from, to), path: row.path.replace(from, to) })
  }
  for (const { after } of pairs) {
    refuse(after)
    refuse({ ...after, source })
  }
  for (const [a,b] of [[2,3],[3,2]]) refuse({ ...entries[a].row, levels: entries[b].row.levels })
  return { malformedTables: broken.length, refusals, allocations }
}
