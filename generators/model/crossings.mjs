const root = new URL('../../spec/reference/fixtures/T349/',import.meta.url)

// Adapt the screened collision routes to the shared channel and anchor builders.
export function crossingInputs(table) {
  const loads = new Map(table('loads',root).map(r=>[r.path,r]))
  const channels = new Map(table('channels',root).map(r=>[r.id+'/'+r.slot,r]))
  function route(row) {
    const source = loads.get(row.model)
    const channel = channels.get(source?.id+'/'+row.slot)
    if (!channel || source.group!==channel.group || +source.refReads<1 || +source.sim90Reads<1 ||
        channel.scaleBits!==row.scaleBits || channel.parent!==row.parent || channel.restXYZ_WXYZ!==row.restXYZ_WXYZ)
      throw Error('Invalid contact route on '+row.model+' at '+row.slot)
    return channel
  }
  const anchors = table('anchors',root).map(r=>{
    const c = route(r)
    if (r.id!=='xel0209' || c.id!==r.id || c.draftSelector!==r.draftSelector)
      throw Error('Invalid shore point at '+r.slot)
    return {...r,key:r.id,name:c.draftSelector}
  })
  const expected = new Map()
  const bindings = table('inputs',root).map(r=>{
    const c = route(r)
    const clip = loads.get(r.clip)
    if (clip?.group!==c.group || clip.id!==c.id || +clip.refReads<1 || +clip.sim90Reads<1 ||
        c.draftSelector!==r.selector || c.refSha256!==r.refSha256 || c.draft40Sha256===r.refSha256)
      throw Error('Invalid walk control on '+r.clip+' at '+r.slot)
    if (!expected.has(r.clip)) expected.set(r.clip,new Map())
    expected.get(r.clip).set(r.selector,+c.draft40Track)
    return {...r,name:r.selector,sha256:r.refSha256}
  })
  const values = table('values',root).map(r=>({...r,sha256:r.refSha256}))
  if (anchors.length!==4 || expected.size!==4 || bindings.length!==42 ||
      values.length!==42 || new Set(values.map(v=>v.sha256)).size!==42)
    throw Error('Incomplete contact inputs')
  const result = {anchors,bindings,values,expected}
  addTravel(table,result,'',10,34)
  addTravel(table,result,'b-',4,36)
  addTravel(table,result,'c-',0,6)
  return result
}

const windowRoot = new URL('../../spec/reference/fixtures/T356/',import.meta.url)

// The recorded track index refers to the installed sim-91 name after
// transfers. An absent track must still be absent at that stage.
function addTravel(table, result, prefix, anchorCount, laneCount) {
  const rows = key => table(prefix+key,windowRoot)
  const loads = rows('loads')
  const channels = rows('channels')
  const controls = rows('inputs')
  const anchors = rows('anchors')
  const samples = rows('values')
  if (anchors.length!==anchorCount || samples.length!==laneCount || controls.length!==laneCount)
    throw Error('Incomplete travel window '+prefix)

  function loaded(path, id, group) {
    const selected = loads.filter(r=>r.path===path && (!id || id===r.id) && (!group || group===r.group))
    if (selected.length!==2 || !selected[0].test.endsWith('-a') ||
        selected[0].test.slice(0,-1)+'p'!==selected[1].test ||
        selected.some(r=>+r.refReads<1 || +r.sim91Reads<1 || r.id!==selected[0].id ||
          !/^[0-9a-f]{64}$/.test(r.nativeSHA256)))
      throw Error('Missing travel pair on '+path)
    return selected[0]
  }

  function route(r, id, group, name) {
    const matching = channels.filter(c=>c.id===id && c.slot===r.slot && (!group || c.group===group))
    const c = matching[0]
    if (matching.length!==1 || name!==c.candidateSelector || r.parent!==c.parent ||
        r.restXYZ_WXYZ!==c.restXYZ_WXYZ || r.scaleBits!==c.scaleBits)
      throw Error('Invalid travel route on '+r.model+' at '+r.slot)
    return c
  }

  for (const r of anchors) {
    loaded(r.model,r.id,'-')
    const c = route(r,r.id,null,r.candidateSelector)
    if (c.sameRest!=='0') throw Error('Redundant travel anchor on '+r.model)
    result.anchors.push({...r,key:r.id,name:r.candidateSelector})
  }
  for (const r of controls) {
    const {id,group} = loaded(r.clip)
    loaded(r.model,id,'-')
    const c = route(r,id,group,r.selector)
    if (r.refSha256!==c.refSha256 || c.refSha256===c.sim91Sha256 ||
        !/^(?:-1|0|[1-9][0-9]*)$/.test(c.sim91Track))
      throw Error('Invalid travel channel on '+r.clip+' at '+r.slot)
    if (!result.expected.has(r.clip)) result.expected.set(r.clip,new Map())
    result.expected.get(r.clip).set(r.selector,+c.sim91Track)
    result.bindings.push({...r,name:r.selector,sha256:r.refSha256})
  }
  result.values.push(...samples.map(r=>({...r,sha256:r.refSha256})))
}

const foldRoot = new URL('../../spec/reference/fixtures/T355/',import.meta.url)
export const waterPath = '/units/xel0209/xel0209_afold.sca'

export function waterInputs(table) {
  const samples = table('values',foldRoot)
  const entries = table('inputs',foldRoot)
  const route = table('channels',foldRoot).filter(c=>c.onRoute==='1')
  const slots = ['0','3','4','11','12']
  if (route.length!==5 || entries.length!==5 || samples.length!==5)
    throw Error('Incomplete XEL0209 fold')
  const bindings = entries.map((r,i)=>{
    const c = route[i]
    if (r.slot!==slots[i] || c.slot!==r.slot || c.group!=='306' || c.id!=='xel0209' ||
        r.clip!==waterPath || r.model!=='/units/xel0209/xel0209_lod0.scm' ||
        c.scaleBits!=='3d4ccccd' || r.scaleBits!==c.scaleBits || r.parent!==c.parent ||
        c.frames!=='51' || c.secondsBits!=='3fd55555' || c.refSha256!==r.refSha256 ||
        c.restXYZ_WXYZ!==r.restXYZ_WXYZ || r.selector!==c.candidateSelector)
      throw Error('Invalid XEL0209 fold at '+slots[i])
    return {...r,name:r.selector,sha256:r.refSha256}
  })
  return {bindings,values:samples.map(r=>({...r,sha256:r.refSha256}))}
}
