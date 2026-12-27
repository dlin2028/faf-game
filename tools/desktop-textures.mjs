import { compile } from '../spec/inventory/catalog.mjs'
import { requireFact } from './files.mjs'
export { draw } from '../spec/paint/d11/tidewatch.mjs'

// Bind the production reader to the independently compiled observation catalog.
export function check(rows) {
  const files = compile(undefined,'sim-33').files.filter(row => row.family === 'dds')
  requireFact(rows.size === files.length,'Wrong sim-33 texture count')
  for (const {vpath,role,source,width,height,mip_count,format} of files) {
    const row = rows.get(vpath)
    requireFact(row?.path === vpath && row.role === role && row.source === source &&
      row.w === width && row.h === height && row.levels === mip_count && row.format === format,
      'Texture inventory disagrees at '+vpath)
  }
}
