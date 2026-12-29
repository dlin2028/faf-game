// T388. Each row refers to a measured model slot, including the
// contributing parents of the motion read by the simulation.
const fixtures = new URL('../../spec/reference/fixtures/',import.meta.url)
const names = new Map([['65','uab3102'],['232','urb3202']])

export function productionInputs(table) {
  const measured = key=>table('T388/'+key,fixtures)
  const controls = Map.groupBy(table('controls'),r=>r.key)
  const units = new Map(table('roster').map(r=>[r.id,r]))
  const groups = Map.groupBy(table('actions'),r=>r.group)
  const transfers = new Map(table('movement-names').map(r=>[r.model+'/'+r.slot,r]))
  function verify(row) {
    const {id,slot,parent,model,scaleBits,restXYZ_WXYZ} = row
    const actor = units.get(id), point = controls.get(id)?.[+slot]
    if (!actor || actor.model!==model || actor.scaleBits!==scaleBits ||
        point?.slot!==slot || point.parent!==parent || point.XYZ_WXYZ!==restXYZ_WXYZ)
      throw Error('Unverified production contact '+id+' at '+slot)
  }
  const models = new Set(), anchors = []
  for (const {id,file,rows} of measured('models')) {
    if (models.has(id) || !/^T(?:365|379|38[01256])\/[a-z0-9-]+$/.test(file))
      throw Error('Invalid production source '+id)
    models.add(id)
    const entries = table(file,fixtures)
    if (!entries.length || entries.length!==+rows) throw Error('Missing production rows on '+id)
    for (const row of entries) {
      const {slot,parent,candidateSelector} = row
      verify(row)
      const change = transfers.get(row.model+'/'+slot)
      if (row.id!==id || !candidateSelector || (change && change.name!==candidateSelector))
        throw Error('Unexpected production selector on '+id+' at '+slot)
      anchors.push({key:id,id,slot,parent,name:change?.before??candidateSelector})
    }
  }

  const reads = new Set(), sources = new Map(), additions = new Set()
  for (const row of measured('reads')) {
    const {group,clip,job,priorReads} = row
    const action = groups.get(group)?.find(a=>a.clip===clip)
    const missing = names.has(group)
    if (action?.clip!==clip || action.provider!==row.provider ||
        !/^(industry|barrier)-[a-z0-9-]+-[ap]$/.test(job) ||
        !/^[1-9]\d*$/.test(row.reads) || (missing ? priorReads!=='0' : !/^[1-9]\d*$/.test(priorReads)) ||
        ![row.manifestSHA256,row.recordingSHA256].every(s=>/^[a-f0-9]{64}$/.test(s)))
      throw Error('Unverified production read '+clip)
    if (missing) {
      if (action.id!==names.get(group)) throw Error('Unexpected new action '+clip)
      additions.add(clip)
    }
    reads.add(group)
  }
  const bindings = measured('inputs').map(row=>{
    verify(row)
    const {id,slot,clip,group,selector:name,refSha256:sha256} = row
    const action = groups.get(group)?.find(a=>a.id===id)
    if (!action || action.clip!==clip || !reads.has(group) ||
        (sources.has(clip) && sources.get(clip)!==group))
      throw Error('Unexpected production binding '+id+' at '+slot)
    sources.set(clip,group)
    return {clip,slot,name,sha256}
  })
  const used = new Set(bindings.map(r=>r.sha256))
  const values = measured('values').map(r=>{
    if (!used.delete(r.refSha256)) throw Error('Unexpected production sample')
    return {...r,sha256:r.refSha256}
  })
  if (used.size || sources.size!==reads.size || additions.size!==names.size ||
      ![...additions].every(clip=>sources.has(clip)))
    throw Error('Incomplete production controls')
  return {anchors,bindings,values,reads:new Set(sources.keys()),additions,sources}
}
