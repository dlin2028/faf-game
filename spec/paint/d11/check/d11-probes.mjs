import assert from 'node:assert/strict'

const red = c => c >>> 16 & 255
const green = c => c >>> 8 & 255
const alpha = c => c >>> 24
const luma = c => (red(c) + 2 * green(c) + (c & 255)) / 4

function scene(name, pixels, at) {
  const bad = pixels.findIndex(c => alpha(c) !== 255)
  assert.equal(bad, -1, 'scene alpha at pixel ' + bad)
  for (let y = 178; y < 590; y++) {
    for (let x = 322; x < 702; x++) {
      if (luma(at(x,y)) >= 100) assert.fail('quiet field at ' + x + ',' + y)
    }
  }
  for (const [x,y] of [[240,80],[488,112]]) {
    const tones = new Set()
    for (let j = y; j < y + 16; j++) {
      for (let i = x; i < x + 64; i++) tones.add(green(at(i,j)))
    }
    assert(tones.size >= 4, 'flat sky at ' + x + ',' + y)
  }
  if (name === 'background-paint02_bmp') {
    assert(luma(at(164,163)) > 180 && luma(at(231,137)) > 180, 'moons')
    assert(red(at(914,242)) > 180 && red(at(776,383)) > 180, 'lamp and cabin')
    assert(luma(at(914,490)) < 100, 'gantry')
  } else if (name === 'background-paint04_bmp') {
    assert(luma(at(170,195)) < 85, 'eclipse')
    assert(red(at(247,195)) > 200 && red(at(824,241)) > 200, 'annulus and receiver')
  } else {
    assert.equal(name, 'background-paint05_bmp')
    assert(red(at(907,200)) > 200 && red(at(128,234)) > 200, 'crescent and tower')
  }
}

function panel({ w, h, format }, pixels) {
  if (format === 'DXT1') {
    assert(pixels.every(c => alpha(c) === 255), 'transparent panel')
    assert(pixels.some(c => c !== pixels[0]), 'uniform panel')
    return
  }
  let mask = false, blue = false
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = pixels[y * w + x]
      if (x < w/2 && y < h/2) mask ||= alpha(c) > 180
      else if (alpha(c) !== 0) assert.fail('mask outside quadrant at ' + x + ',' + y)
      if (x >= w/2 && y >= h/2 && (c & 255) > 90) blue = true
    }
  }
  assert(mask, 'missing mask')
  assert(blue, 'missing blue under zero alpha')
}

function ground(pixels, at) {
  assert(alpha(at(64,64)) > 80, 'ground mark center')
  for (const x of [0,127]) for (const y of [0,127]) assert.equal(alpha(at(x,y)), 0)
  assert(pixels.some((c,i) => {
    const radius = Math.hypot((i % 128) - 63.5, (i >> 7) - 63.5)
    return 20 <= radius && radius <= 50 && alpha(c) > 0 && alpha(c) < 255
  }), 'ground mark annulus')
}

function inset({ w, h, pixels }) {
  const result = new Uint32Array((w - 2) * (h - 2))
  for (let j = 1; j < h - 1; j++) {
    result.set(pixels.subarray(j * w + 1, (j + 1) * w - 1), (j - 1) * (w - 2))
  }
  return result
}

function tile(name, w, h, pad, at) {
  if (name === 'cybran_ico') {
    for (let y = pad; y < h - pad; y++) {
      for (let x = pad; x < w - pad; x++) {
        const d = Math.hypot(x - 29.5, y - 29.5), a = alpha(at(x,y))
        if ((d > 28 && a !== 0) || (d <= 20 && a !== 255)) assert.fail('disk alpha at ' + x + ',' + y)
      }
    }
    for (const [x,y] of [[20,16],[16,27],[16,37]]) assert(red(at(x,y)) > 180, 'sun or ribbon')
    assert(luma(at(16,33)) < 95, 'ribbon gap')
    return
  }
  const map = name === 'map-panel-glow_bmp'
  const start = map ? 23 : 32
  for (let y = start; y < (map ? 237 : h-pad); y++) {
    for (let x = start; x < (map ? 237 : w-pad); x++) {
      if (alpha(at(x,y)) !== 0) assert.fail('obstructed at ' + x + ',' + y)
    }
  }
  const probes = map ? [[9,130],[130,9],[250,130],[130,250]] : [[11,83],[68,11],[23,23]]
  for (const [x,y] of probes) assert(alpha(at(x,y)) >= 150, 'weak edge at ' + x + ',' + y)
  if (!map) {
    assert.equal(alpha(at(2,2)), 0)
    if (!name.includes('glow')) assert(red(at(23,23)) > 175, 'clasp')
  }
}

// Keep only one reflected reference per rail type, so input order is immaterial.
export function probeSet(stage) {
  const references = new Map(), coverage = new Map()
  const seen = new Set()
  function check(row, image) {
    const { name, path, w, h } = row
    assert(!seen.has(path), 'duplicate probe ' + path)
    seen.add(path)
    assert.equal(image.w, w)
    assert.equal(image.h, h)
    assert.equal(image.pixels.length, w * h)
    if (path.startsWith('/units/')) return panel(row, image.pixels)
    if (name === 'scorch_010_albedo') return ground(image.pixels, (x,y) => image.pixels[y*w+x])
    const background = name.startsWith('background-paint')
    const rail = /^bracket-(glow-)?([lu])([lr])_bmp$/.exec(name)
    if (!background) {
      for (let i = 0; i < image.pixels.length; i++) {
        if ((i < w || i >= w*(h-1) || i%w === 0 || i%w === w-1) && alpha(image.pixels[i])) {
          assert.fail('nonzero border at ' + i)
        }
      }
    }
    for (const pad of [0,1]) {
      const pixels = pad ? inset(image) : image.pixels
      function at(x, y) {
        if (rail?.[3] === 'r') x = w - 1 - x
        if (rail?.[2] === 'l') y = h - 1 - y
        return pixels[(y - pad) * (w - 2 * pad) + x - pad]
      }
      if (background) scene(name, pixels, at)
      else tile(name, w, h, pad, at)
      if (!rail) continue
      const type = rail[1] ? 'glow' : 'solid'
      const key = rail[2] + rail[3] + pad
      const pair = coverage.get(key) ?? {}
      pair[type] = pixels.reduce((sum,c) => sum + (alpha(c) !== 0), 0)
      coverage.set(key, pair)
      if (pad || stage !== 'resolved') continue
      const ref = references.get(type)
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (ref && ref(x,y) !== at(x,y)) assert.fail('reflection at ' + x + ',' + y)
        }
      }
      if (!ref) references.set(type, at)
    }
  }
  function finish() {
    assert.equal(seen.size, 19)
    assert.equal(coverage.size, 8)
    for (const [key, { glow, solid }] of coverage) assert(glow > solid, 'rail coverage ' + key)
  }
  return { check, finish }
}
