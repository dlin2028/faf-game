import {compile} from '../inventory/catalog.mjs'

export function artTable(reference) {
  const rows=compile(reference).files.filter(row=>row.family==='dds')
  const columns=['path','role','w','h','levels','format','source']
  return [columns,...rows.map(({vpath,role,width,height,mip_count,format,source})=>
    [vpath,role,width,height,mip_count||1,format,source])].map(fields=>fields.join('\t')+'\n').join('')
}

if(import.meta.main)process.stdout.write(artTable())
