import { requireFact as check } from './tables.mjs'

const formats = {
  DXT1: { block: 8, dxgi: [71, 72] },
  DXT3: { block: 16, dxgi: [74, 75] },
  DXT5: { block: 16, dxgi: [77, 78] },
  B8G8R8A8: { pixel: 4, dxgi: [87, 91], flags: 0x41, masks: [0xff0000, 0xff00, 0xff, 0xff000000] },
  B8G8R8: { pixel: 3, dxgi: [], flags: 0x40, masks: [0xff0000, 0xff00, 0xff, 0] },
  A8: { pixel: 1, dxgi: [65], flags: 0x02, masks: [0, 0, 0, 0xff] },
}

export function checkDds(entry, b, size = b.length) {
  const u = p => b.readUInt32LE(p)
  check(b.length >= 128 && b.toString('latin1', 0, 4) === 'DDS ', 'DDS signature or short header')
  check(u(4) === 124, 'DDS header size')
  check(u(76) === 32, 'DDS pixel format size')
  const flags = u(8)
  check((flags & 0x1007) === 0x1007 && (u(108) & 0x1000), 'DDS flags')
  let w = u(16), h = u(12)
  check(w === entry.width, `DDS width ${w}, expected ${entry.width}`)
  check(h === entry.height, `DDS height ${h}, expected ${entry.height}`)
  const levels = u(28) || 1
  check(levels === entry.mip_count, 'DDS mip count')

  const { block, pixel, dxgi, masks, flags: pixelFlags } = formats[entry.format]
  const fourCC = b.toString('latin1', 84, 88)
  const encoding = u(80) & 0x20247
  const caps = u(112)
  let cube = !!(caps & 0x200)
  let volume = !!(caps & 0x200000)
  let layers = 1
  let header = 128
  if (encoding === 4 && fourCC === 'DX10') {
    header = 148
    check(b.length >= header && dxgi.includes(u(128)), 'DDS DX10 encoding')
    const dim = u(132)
    layers = u(140)
    check(layers && (dim === 3 || dim === 4 || (dim === 2 && h === 1)), 'DDS DX10 dimension or array')
    check(!cube || (u(136) & 4), 'DDS contradictory cube flags')
    check(!volume || dim === 4, 'DDS contradictory volume flags')
    cube = !!(u(136) & 4)
    volume = dim === 4
    check(!cube || dim === 3, 'DDS cube dimension')
  } else if (block) {
    check((encoding & ~1) === 4 && fourCC === entry.format, `expected ${entry.format} encoding`)
  } else {
    check(encoding === pixelFlags && u(88) === 8 * pixel, `expected ${entry.format} encoding`)
    check(masks.every((m, i) => u(92 + 4*i) === m), 'DDS channel and alpha masks')
  }
  if (entry.vpath.startsWith('/textures/ui/common/game/cursors/')) {
    check(!cube && !volume && layers === 1 && (header === 128 || u(132) === 3), 'cursor requires a single 2D image')
  }
  if (header === 128) check((caps & 0xfc00) === (cube ? 0xfc00 : 0), 'DDS cube face flags')
  check(!cube || (w === h && !volume), 'DDS cube shape')
  let depth = volume ? u(24) : 1
  check(volume ? depth && layers === 1 : u(24) <= 1, 'DDS depth')
  if (cube) layers *= 6

  let payload = 0
  for (let mip = 0; mip < levels; mip++) {
    let pitch = block ? Math.ceil(w / 4) * block : w * pixel
    const rows = block ? Math.ceil(h / 4) : h
    if (mip === 0 && (flags & 8)) {
      check(u(20) >= pitch && !(flags & 0x80000), 'DDS row pitch')
      pitch = u(20)
    }
    if (mip === 0 && (flags & 0x80000)) {
      check(u(20) >= pitch * rows && u(20) <= size - header, 'DDS linear size')
    }
    payload += pitch * rows * depth * layers
    w = Math.max(1, Math.floor(w / 2))
    h = Math.max(1, Math.floor(h / 2))
    depth = Math.max(1, Math.floor(depth / 2))
  }
  check(Number.isSafeInteger(payload) && size - header >= payload, 'short DDS payload')
}
