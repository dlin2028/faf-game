// T394, T396–404. Apply only measured consumer paths. Reuse the
// ordinary action clock, signed sample decoder and generated model.
const fixtures = new URL('../../spec/reference/fixtures/',import.meta.url)

export function measuredEventPaths(table,files,numeric,expected,{ordered=false,extraInputs=[],extraValues=[]}={}) {
  const roster = new Map(table('roster').map(r=>[r.id,r]))
  const local = Map.groupBy(table('controls'),r=>r.key)
  // Presets inherit the base action. They have no separate local controls.
  const actions = new Map(table('actions').filter(r=>roster.get(r.id)?.rule!=='preset')
    .map(r=>[r.group,r]))
  const channels = new Map(table('channels').map(r=>[r.group+'/'+r.slot,r.refSha256]))
  const byClip = new Map()
  for (const group of expected.keys()) {
    const action=actions.get(group)
    if (!action) throw Error('Missing base action for group '+group)
    byClip.set(action.clip,group)
  }
  const inputs = files.flatMap(source=>table(source+'inputs',fixtures)).concat(extraInputs).map(r=>{
    const group=byClip.get(r.clip)
    if (!group || (r.group && r.group!==group) || (r.id && r.id!==actions.get(group).id))
      throw Error('Unknown event source '+r.clip)
    return {...r,group,id:actions.get(group).id}
  })
  const order=(a,b)=>+a.group- +b.group || +a.slot- +b.slot
  if (ordered) {
    if (inputs.some((r,i)=>i>0 && order(inputs[i-1],r)>=0))
      throw Error('Unexpected event channel order')
  } else inputs.sort(order)
  const sources = new Map()
  const bindings = []
  for (const r of inputs) {
    const {id,clip,group,slot,selector:name,refSha256:sha256} = r
    const point = local.get(id)?.[+slot]
    const actor = roster.get(id)
    const action = actions.get(group)
    const binding = point?.selector==='-' ? numeric.get(group+'/'+slot) : point?.selector
    if (!actor || actor.model!==r.model || actor.scaleBits!==r.scaleBits ||
        point?.slot!==slot || point.parent!==r.parent || binding!==name ||
        point.XYZ_WXYZ!==r.restXYZ_WXYZ)
      throw Error('Unexpected event attachment on '+id+' at '+slot)
    if (action?.id!==id || action.clip!==clip || expected.get(group)?.shift()!==+slot ||
        channels.get(group+'/'+slot)!==sha256)
      throw Error('Unexpected event channel on '+clip+' at '+slot)
    sources.set(clip,group)
    bindings.push({clip,slot,name,sha256})
  }
  if (sources.size!==expected.size || [...expected.values()].some(v=>v.length))
    throw Error('Incomplete event controls')
  const used = new Set(bindings.map(r=>r.sha256))
  const values = files.flatMap(source=>table(source+'values',fixtures)).concat(extraValues).map(r=>{
    if (!used.delete(r.refSha256)) throw Error('Unbound event samples')
    return {...r,sha256:r.refSha256}
  })
  if (used.size) throw Error('Missing event samples')
  return {roster,local,actions,bindings,values,sources}
}

export function eventInputs(table) {
  const files = ['T394/','T397/','T398/roots-','T398/water-aux-',
    'T398/xas0306-294-aux-','T398/xrs0205-344-root-','T399/','T400/','T401/',
    'T401/sixth/','T401/pitch/','T401/eighth/','T402/','T403/']
  const numeric = new Map([
    ['102/12','Lug12'],['106/1','Lug1'],['106/8','Lug8'],
    ['180/1','Lug1'],['180/2','Lug2'],['181/1','Lug1'],['181/2','Lug2'],
    ['272/2','Leg_L03_B01'],['272/4','Leg_L01_B01'],
    ['282/0','URS0303'],['282/16','Light_02'],['282/18','Light_04'],
    ['283/0','URS0303'],['283/15','Light_01'],
    ['298/0','XEA0002'],['298/1','Turret_Pivot'],['298/11','Turret_Barrel02'],
    ['304/0','XEB2402'],['304/4','B03'],['344/3','Exhaust_Right']
  ])
  const expected = new Map([
    ['102',[0,9,12]],['103',[0]],['106',[0,1,2,8]],['109',[0]],['110',[0]],
    ['112',[0,1,2,3,4,6,8,9,10,12]],['113',[0,1,4,7]],['178',[13,19,20,21]],
    ['180',[0,1,2,4,11,51]],['181',[0,1,2,3,4,15,16,31,40]],
    ['183',[0]],['184',[0]],['272',[0,2,4]],
    ['279',[0,2,3,5,15,22,28,29]],['282',[0,1,3,4,7,8,16,18,20,26,29]],
    ['283',[0,1,4,5,8,9,13,15,20,32,33]],['294',[0,17]],['295',[0,1,2,20]],
    ['298',[0,1,7,11,17]],['304',[0,4,5]],
    ['320',[0,3,7]],['321',[0,8,12]],['344',[0,3]],['345',[0,1]],
    ['437',[16,18,21,24,29,30]],['448',[0,7,27]],['451',[0]],['452',[0]]
  ])
  const {roster,local,actions,bindings,values,sources}=measuredEventPaths(table,files,numeric,expected)
  const anchors = []
  for (const [tick,child] of [[17558,'4'],[17532,'5']]) {
    const path = table('T396/S09-'+tick+'-anchors',fixtures)
    if (path.length!==2) throw Error('Missing waterline parent')
    for (const [i,r] of path.entries()) {
      const point = local.get('xsa0303')[+r.slot]
      const actor = roster.get(r.id)
      if (r.id!=='xsa0303' || actor.model!==r.model || actor.scaleBits!==r.scaleBits ||
          r.slot!==(i?child:'0') || r.parent!==point.parent || point.XYZ_WXYZ!==r.restXYZ_WXYZ ||
          r.candidateSelector!==(i?'Lug'+child:'XSA0303') || r.candidateParent!==r.parent ||
          (r.candidateXYZ_WXYZ===r.restXYZ_WXYZ)!==(i===0))
        throw Error('Invalid waterline control '+r.id+' at '+r.slot)
    }
    const {id,slot,parent,candidateSelector:name}=path[1]
    anchors.push({key:id,id,slot,parent,name})
  }
  const extents=table('T404/anchors',fixtures)
  const order=['Left_Wing_Extent','Tail_Extent','Nose_Extent','Right_Wing_Extent']
  if (extents.length!==order.length) throw Error('Incomplete collision extents')
  for (const [i,r] of extents.entries()) {
    const {id,slot,parent,candidateSelector:name}=r
    const point=local.get('xsa0402')[i+2]
    const actor=roster.get('xsa0402')
    if (id!=='xsa0402' || r.model!==actor.model || r.scaleBits!==actor.scaleBits ||
        slot!==point.slot || parent!=='0' || point.parent!==parent || r.candidateParent!==parent ||
        point.selector!==name || name!==order[i] || point.XYZ_WXYZ!==r.restXYZ_WXYZ ||
        r.candidateXYZ_WXYZ===r.restXYZ_WXYZ) throw Error('Invalid collision extent '+slot)
    anchors.push({key:id,id,slot,parent,name})
  }
  const clock=table('T403/animation-timing',fixtures)
  const action=actions.get('298')
  if (clock.length!==1 || clock[0].vpath!==action.clip || clock[0].frame_count!==action.frames ||
      clock[0].duration_seconds!=='2' || action.secondsBits!=='40000000' || clock[0].read_in!=='T387-S50')
    throw Error('Invalid satellite opening time')
  const additions=new Set([action.clip])
  return {anchors,bindings,values,reads:new Set(sources.keys()),additions,sources}
}
