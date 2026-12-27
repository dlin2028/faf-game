import { compile } from '../spec/inventory/catalog.mjs'
import { requireFact } from './files.mjs'
export { draw } from '../spec/paint/d11/tidewatch.mjs'

// Bind the production reader to the independently compiled observation catalog.
export function check(rows, edition = 'sim-33') {
  const files = compile(undefined,edition).files.filter(row => row.family === 'dds')
  requireFact(rows.size === files.length,'Wrong '+edition+' texture count')
  for (const {vpath,role,source,width,height,mip_count,format} of files) {
    const row = rows.get(vpath)
    requireFact(row?.path === vpath && row.role === role && row.source === source &&
      row.w === width && row.h === height && row.levels === mip_count && row.format === format,
      'Texture inventory disagrees at '+vpath)
  }
}
