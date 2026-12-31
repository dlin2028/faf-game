import { ground, sky, water } from './landscape.mjs'
import { foliage } from './foliage.mjs'

// T525 available layouts intersected with T526 Player fallbacks.
function group(directory, kind, format, size, names) {
  const single = kind === 'background' || kind === 'water'
  return names.split(' ').map(name => Object.freeze({
    path: directory + '/' + name + '.dds', name, kind, role: 'load', format,
    w: size, h: kind === 'water' ? 4 : size, levels: single ? 1 : 1 + Math.floor(Math.log2(size))
  }))
}

const common = '/env/common/decals'
const vents = '/env/geothermal/decals'
const barrens = '/env/red barrens/layers'
const trees = '/env/redrocks/props/trees'
const engine = '/textures/engine'

export const surfaces = Object.freeze([
  ...group(common, 'decal', 'DXT5', 1024, 'erosion000_normals erosion002_normals erosion005_normals'),
  ...group(common, 'decal', 'DXT5', 512, 'erosion008_normals erosion_normals'),
  ...group(common, 'decal', 'DXT5', 512, 'rock009_normals rock011_normals rock012_normals rock013_normals'),
  ...group(vents, 'decal', 'DXT5', 512, 'crater04_normals crater06_normals crater07_normals'),
  ...group(vents, 'decal', 'DXT5', 256, 'crater09_normals'),
  ...group(vents, 'decal', 'DXT5', 512, 'crater_01_normals crater_02_normals gt_noise02_normals'),
  ...group(vents, 'decal', 'DXT5', 1024, 'gt_noise01_normals'),
  ...group(barrens, 'layer', 'DXT1', 512, 'rb_cracked_albedo rb_cracked_normal rb_redmud_albedo rb_redmud_normal'),
  ...group(barrens, 'layer', 'B8G8R8A8', 1024, 'rb_rock02_albedo'),
  ...group(barrens, 'layer', 'DXT1', 512, 'rb_rock06_normal rb_sand_normal rb_sandwet rb_sandwet_albedo rb_sandwet_normal'),
  ...group('/env/tundra/layers', 'layer', 'DXT1', 512, 'tund_sandlight_normal'),
  ...group(trees, 'tree', 'DXT5', 512, 'carotenoid01_s1_albedo redtree01_s1_albedo'),
  ...group(trees + '/groups', 'tree', 'DXT5', 512, 'carotenoid01_group1_lod2_albedo carotenoid01_group2_lod2_albedo'),
  ...group(trees + '/groups', 'tree', 'DXT5', 512, 'redtree01_group1_lod2_albedo'),
  ...group(trees + '/groups', 'tree', 'DXT5', 588, 'redtree01_group2_lod2_albedo'),
  ...group(engine, 'water', 'DXT5', 256, 'waterramp_redrock01'),
  ...group(engine, 'wave', 'DXT3', 256, 'waves000 waves001'),
  ...group('/textures/environment', 'background', 'DXT5', 1024, 'defaultbackground')
].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0))

export function draw(row) {
  if (!surfaces.includes(row)) throw Error('Unknown Neroxis surface')
  const { w, h, kind } = row
  const paint = kind === 'tree' ? foliage : kind === 'background' ? sky
    : kind === 'wave' || kind === 'water' ? water : ground
  return { w, h, pixels: paint(row) }
}

export function* neroxisSurfaces(dds) {
  for (const row of surfaces) {
    const file = dds(row, draw(row))
    // Retain the observed legacy header conventions only on these surfaces.
    if (row.levels === 1) file.writeUInt32LE(0, 28)
    if (row.format === 'B8G8R8A8') {
      file.writeUInt32LE(0xa1007, 8)
      file.writeUInt32LE(4 * row.w * row.h, 20)
    }
    yield [row.path, file]
  }
}
