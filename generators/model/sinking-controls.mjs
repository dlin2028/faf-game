// T499 and T501 share the signed V2 channel checks in contact-actions.
const fixtures=new URL('../../spec/reference/fixtures/',import.meta.url)

export function sinkingInputs(table) {
  const actions=new Map(table('actions').map(r=>[r.group,r]))
  const channels=new Map(table('channels').map(r=>[r.group+'/'+r.slot,r.refSha256]))
  const roster=new Map(table('roster').map(r=>[r.id,r]))
  const controls=Map.groupBy(table('controls'),r=>r.key)
  const bindings=[], sources=new Map()

  function bind(group,id,slot,name) {
    const action=actions.get(group)
    const sha256=channels.get(group+'/'+slot)
    if (action?.id!==id || !/^[0-9a-f]{64}$/.test(sha256) ||
        !name || !Number.isInteger(+slot) || +controls.get(id)[slot].slot!==+slot)
      throw Error('Invalid measured binding '+group+'/'+slot)
    sources.set(action.clip,group)
    bindings.push({clip:action.clip,slot,name,sha256})
    return sha256
  }

  const values=table('T500/values',fixtures).map(({refSha256:sha256,...sample})=>({sha256,...sample}))
  const inputs=table('T500/inputs',fixtures)
  const id='url0303', actor=roster.get(id)
  for (const [group,count] of [['256',16],['257',12],['258',10]]) {
    const action=actions.get(group)
    const tracks=inputs.filter(r=>r.clip===action.clip)
    if (tracks.length!==count) throw Error('Unexpected cargo channel count on '+group)
    for (const r of tracks) {
      const point=controls.get(id)[r.slot]
      const digest=bind(group,id,r.slot,r.selector)
      if (r.model!==actor.model || r.scaleBits!==actor.scaleBits ||
          r.parent!==point.parent || r.restXYZ_WXYZ!==point.XYZ_WXYZ ||
          (point.selector!=='-' && point.selector!==r.selector) ||
          digest!==r.refSha256)
        throw Error('Unexpected cargo control on '+group+'/'+r.slot)
    }
  }
  if (inputs.length!==38 || values.length!==38) throw Error('Incomplete cargo observations')

  const walk=table('T498/socket-walk',fixtures)
  for (const slot of ['6','16']) {
    const group='405', unit='xsl0001'
    const name=controls.get(unit)[slot].selector
    const sha256=bind(group,unit,slot,name)
    const keys=walk.filter(r=>r.slot===slot).map((r,i)=>{
      const row=r.modelLocalXYZ_WXYZ.split(' ')
      if (r.id!==unit || r.group!==group || +r.start!==i || +r.end!==i || row.length!==7)
        throw Error('Invalid commander walk on '+slot)
      return row
    })
    if (keys.length!==57) throw Error('Incomplete commander walk on '+slot)
    const record={sha256,frames:keys.length}
    for (const [n,axis] of ['X','Y','Z','QW','QX','QY','QZ'].entries())
      record[axis]=keys.map(row=>row[n]).join(',')
    values.push(record)
  }
  if (walk.length!==114 || new Set(values.map(r=>r.sha256)).size!==bindings.length)
    throw Error('Duplicate or unused attachment controls')
  return {values,bindings,sources,anchors:[],reads:new Set(sources.keys()),additions:new Set()}
}

// T504. Add only the absent contributors on observed ship loss paths.
export function shipLossInputs(table) {
  const actors=new Map(table('roster').map(r=>[r.id,r]))
  const actions=new Map(table('actions').map(r=>[r.group,r]))
  const points=Map.groupBy(table('controls'),r=>r.key)
  const chosen=table('T503/union-chosen',fixtures)
  const inputs=table('T503/union-inputs',fixtures)
  const values=table('T503/union-values',fixtures).map(({refSha256:sha256,...sample})=>({sha256,...sample}))
  const sources=new Map(), bindings=[]
  if (chosen.length!==32 || inputs.length!==32 || values.length!==32 || new Set(values.map(v=>v.sha256)).size!==32)
    throw Error('Incomplete ship loss controls')
  for (const t of chosen) {
    const actor=actors.get(t.id), action=actions.get(t.group)
    const r=inputs.find(row=>row.clip===action?.clip && row.slot===t.slot)
    const pt=points.get(t.id)?.[t.slot]
    if (!pt || !r || action.id!==t.id || r.model!==actor.model || r.scaleBits!==actor.scaleBits ||
        r.parent!==pt.parent || r.restXYZ_WXYZ!==pt.XYZ_WXYZ || r.selector!==t.selector ||
        r.refSha256!==t.refSha256 || !(+t.changedPathHits>0) ||
        (pt.selector!=='-' && pt.selector!==r.selector))
      throw Error('Unexpected ship loss binding '+t.group+'/'+t.slot)
    bindings.push({clip:r.clip,slot:r.slot,name:r.selector,sha256:r.refSha256})
    sources.set(r.clip,t.group)
  }
  if (sources.size!==6) throw Error('Unexpected ship loss action count')
  return {values,bindings,sources,anchors:[],reads:new Set(sources.keys()),additions:new Set()}
}
