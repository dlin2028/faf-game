// T406–408, T412. The engine selects the action, phase and numbered point.
import { measuredEventPaths } from './event-controls.mjs'

const fixtures = new URL('../../spec/reference/fixtures/',import.meta.url)

export function waterImpactInputs(table) {
  const files = ['first/water-aux','first/mounted-178','first/mounted-279',
    '441/xss-441-aux','442/xss-442-aux','first/driver11','second/extra',
    'third/sampled-178','fourth/sampled-178','fourth/sampled-279']
    .map(file=>'T408/'+file+'-')
  const numeric = new Map([['178/2','Lug2'],['441/7','Exhaust01'],['441/8','Exhaust02']])
  const expected = new Map([
    ['178',[1,2,3,5,6,16,22,23,25]],
    ['279',[4,6,10,11,12,13,14,20,23]],
    ['441',[7,8]],['442',[5]]
  ])
  const {roster,local,actions,bindings,values,sources}=measuredEventPaths(table,files,numeric,expected)
  const reads = new Set()
  for (const campaign of ['first','second']) {
    const loaded = table('T408/'+campaign+'/actions',fixtures)
    for (const r of loaded) {
      if (sources.get(r.clip)!==r.group || actions.get(r.group)?.id!==r.actor ||
          r.reads!=='1' || !r.id.endsWith('-a')) continue
      const paired = loaded.find(p=>p.id===r.id.slice(0,-1)+'p')
      if (paired?.clip===r.clip && paired.group===r.group && paired.actor===r.actor &&
          paired.provider===r.provider && paired.reads==='1' && +paired.points>0)
        reads.add(r.clip)
    }
  }
  if (reads.size!==expected.size) throw Error('Incomplete paired water reads')

  const nameAt = new Map([['2','Contrail_Right'],['3','Contrail_Left'],['6','Exhaust_03']])
  const aircraft = roster.get('xsa0303')
  const rows = table('T406/xsa236-anchors',fixtures)
  if (rows.length!==nameAt.size || local.get('xsa0303')?.length!==7)
    throw Error('Missing water impact attachments')
  const anchors = rows.map((r,i)=>{
    const {id,slot,parent,candidateSelector:name} = r
    const point = local.get(id)?.[+slot]
    if (id!=='xsa0303' || r.model!==aircraft.model || r.scaleBits!==aircraft.scaleBits ||
        parent!=='0' || point?.parent!==parent || r.candidateParent!==parent ||
        slot!==point.slot || (i && +slot<=+rows[i-1].slot) || nameAt.get(slot)!==name ||
        point.selector!==name || point.XYZ_WXYZ!==r.restXYZ_WXYZ ||
        r.candidateXYZ_WXYZ===r.restXYZ_WXYZ)
      throw Error('Invalid water impact attachment '+slot)
    return {id,key:id,slot,parent,name}
  })
  return {anchors,bindings,values,sources,reads,additions:new Set()}
}
