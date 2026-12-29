// T375. The fixture tables contain functional local frames and signed
// action samples. Resolve actions by group, since two owners may read
// one file without sharing the same bindings.
const root=new URL('../../spec/reference/fixtures/',import.meta.url)

const models=[
  'T361/anchors','T361/replacement-anchors','T365/ura-anchors','T366/ual-anchors','T366/orb-anchors',
  'T367/targets','T369/anchors','T369/unbound-anchors','T369/replacement-anchors',
  'T373/anchors',
]
const label=(id,slot,name)=>id==='uab3202' && +slot>=1 && +slot<=5 ? 'Pivot'+slot : name

function rest(table) {
  const controls=Map.groupBy(table('controls'),r=>r.key)
  const units=new Map(table('roster').map(r=>[r.id,r]))
  const seen=new Set()
  function verify(id,p) {
    const r=units.get(id), c=controls.get(id)?.[+p.slot]
    if(!r || !c || r.model!==p.model || r.scaleBits!==p.scaleBits ||
       c.slot!==p.slot || c.parent!==p.parent || c.XYZ_WXYZ!==p.restXYZ_WXYZ)
      throw Error('Unverified local frame '+id+' at '+p.slot)
  }
  const anchors=models.flatMap(file=>table(file,root)).map(row=>{
    const {id,slot,parent,candidateSelector}=row
    verify(id,row)
    const key=id+'/'+slot
    if(seen.has(key))throw Error('Duplicate local correction '+key)
    seen.add(key)
    return {key:id,id,slot,parent,name:label(id,slot,candidateSelector)}
  })
  anchors.sort((a,b)=>a.id===b.id?a.slot-b.slot:a.id<b.id?-1:1)
  return {anchors,verify}
}

export function navalInputs(table) {
  const {anchors,verify}=rest(table)
  const groups=new Map(table('actions').map(a=>[a.group,a]))
  const reads=new Set()
  const additions=new Set()
  for(const {group,vpath,reads:count} of table('T375/loads',root)) {
    if(groups.get(group)?.clip!==vpath || !/^[1-9]\d*$/.test(count))
      throw Error('Unobserved new action '+vpath)
    additions.add(vpath)
    reads.add(vpath)
  }
  for(const file of ['T360/actions','T371/reads','T373/reads']) {
    for(const r of table(file,root)) {
      if(r.group==='-' || !r.path.endsWith('.sca'))continue
      if(groups.get(r.group)?.clip===r.path && /^[1-9]\d*$/.test(r.count))
        reads.add(r.path)
    }
  }
  const bindings=[], values=new Map(), sources=new Map()
  for(const set of table('T375/sets',root)) {
    const key=set.stage+'/'+(set.set==='-'?'':set.set)
    const active=set.groups.split(',').map(g=>groups.get(g))
    const samples=new Map(table(key+'values',root).map(v=>[v.refSha256,v]))
    let size=0
    for(const row of table(key+'inputs',root)) {
      const action=active.find(a=>a.clip===row.clip)
      if(!action)continue
      const {id,group,clip}=action
      verify(id,row)
      const {slot,refSha256:sha256,selector}=row
      const sample=samples.get(sha256)
      if(!reads.has(clip) || sample?.frames!==action.frames ||
         sources.has(clip) && sources.get(clip)!==group)
        throw Error('Unverified naval action '+clip+' at '+slot)
      sources.set(clip,group)
      values.set(sha256,{...sample,sha256})
      bindings.push({slot,clip,sha256,name:label(id,slot,selector)})
      size++
    }
    if(size!==+set.rows)throw Error('Missing measured action in '+key)
  }
  bindings.sort((a,b)=>a.clip===b.clip?a.slot-b.slot:a.clip<b.clip?-1:1)
  for(const path of additions)if(!sources.has(path))throw Error('Missing measured action '+path)
  return {anchors,bindings,values:[...values.values()],reads,additions,sources}
}
