import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

function table(file) {
  const [head,...rows]=readFileSync(new URL('../../spec/'+file+'.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)
  const keys=head.split('\t')
  return rows.map(row=>{
    const cells=row.split('\t')
    assert.equal(cells.length,keys.length,file)
    return Object.fromEntries(keys.map((k,i)=>[k,cells[i]]))
  })
}

const t306=name=>table('reference/fixtures/T306/'+name)
const caps=new Map(t306('capabilities').map(r=>[r.id,r]))
const builds=Map.groupBy(t306('build-options').filter(r=>r.evidence==='T05'),r=>r.id)
const cost=new Map(t306('behaviors').filter(r=>r.group==='eco')
  .map(r=>[r.id,Number(r.measuredFields.match(/(?:^|,)BuildTime=([^,]+)/)?.[1])]))
const roster=new Map(table('v2/attachments/roster').map(r=>[r.id,r]))
const seenSensors=new Set(['uab3202','xsb3102','urb3102','urb3201'])
const mechanisms=['factory','upgrade']

// Record path and group evidence separately from actual operations in this batch.
export function screenIndustry({units,operations,consumers,actions}) {
  const byId=new Map(units.map(r=>[r.id,r]))
  assert.equal(byId.size,675)
  const rows=['id\tmechanic\tstate\tbuildCauses\tstructural\treadGaps\tgaps\treads']
  for(const {id,mechanic,state} of operations){
    if(!mechanisms.includes(mechanic))continue
    const binding=consumers.filter(c=>c.id===id && /build|rolloff/i.test(c.operation))
    const roots=new Set(binding.flatMap(c=>c.routes.map(p=>p.first)).filter(Boolean))
    const pattern=mechanic==='factory'?/_a(build|open|platform)/i:/_a(upgrade|pump|open|activate)/i
    const clips=actions.filter(a=>a.id===id && pattern.test(a.path))
    const read=a=>a.pathRead && a.pathRead!=='-'
    const gaps=clips.filter(a=>a.differing || a.timing==='missing')
    const groups=v=>[...new Set(v.map(a=>a.group))].join(',')||'-'
    rows.push([id,mechanic,state,roots.size,byId.get(id).structuralGroups.length,
      groups(gaps.filter(read)),groups(gaps),groups(clips.filter(read))].join('\t'))
  }
  return rows.join('\n')+'\n'
}

function choices(r) {
  const {id,mechanic,state}=r
  const s=caps.get(id)
  const tags=s.categories.split(',')
  const upgrade=mechanic==='upgrade'
  const excluded=state!=='untested'?state:
    upgrade && seenSensors.has(id)?'prior-sensor':
    s.variant!=='base' || !tags.includes('STRUCTURE') || !['Land','Water'].includes(s.layer)?'other-placement':
    tags.includes('SUPPORTFACTORY')?'hq-context':tags.includes('EXPERIMENTAL')?'experimental':
    !(+s.buildRate>0)?'no-rate':null
  if(excluded)return {reason:excluded}
  const targets=[]
  for(const {buildId:target} of builds.get(id)??[]){
    const p=caps.get(target)
    const ticks=10*cost.get(target)/Number(s.buildRate)
    if(!p || !(ticks>0 && ticks<=1600))continue
    if(upgrade){
      if(target!==s.upgradeTo)continue
    }else{
      const product=p.categories.split(',')
      const domain=['AIR','NAVAL','LAND'].find(tag=>tags.includes(tag))
      if(p.variant!=='base' || !product.includes('MOBILE') || ticks<50 ||
          !(tags.includes('GATE')?product.includes('SUBCOMMANDER'):domain && product.includes(domain)))continue
    }
    targets.push({target,ticks})
  }
  if(!targets.length)return {reason:'no-short-edge'}
  const score=[+r.buildCauses>0,r.readGaps!=='-',+r.structural>0,r.gaps!=='-',r.reads!=='-']
    .reduce((n,b)=>n*2+Number(b),0)
  return {score,field:s.layer==='Water'?'beach':'flat',
    targets:targets.sort((a,b)=>a.ticks-b.ticks || a.target.localeCompare(b.target))}
}

export function planIndustry(rows=table('reference/fixtures/T376/screen')) {
  const decisions=rows.map(r=>({...r,...choices(r)}))
  const ranked=decisions.filter(d=>!d.reason).sort((a,b)=>b.score-a.score || a.id.localeCompare(b.id))
  const batches=[]
  for(const field of ['flat','beach']){
    for(let i=1;i<=(field==='flat'?12:4);i++){
      const batch=field+'-'+i
      const used=new Set()
      const pick=mechanic=>{
        for(const d of ranked){
          if(d.batch || d.field!==field || d.mechanic!==mechanic || used.has(d.id))continue
          const edge=d.targets.find(t=>!used.has(t.target))
          if(!edge)continue
          d.batch=batch
          used.add(d.id)
          used.add(edge.target)
          return {source:d.id,mechanic,...edge}
        }
        assert.fail('insufficient disjoint '+mechanic+' edges in '+batch)
      }
      const upgrades=[pick('upgrade'),pick('upgrade')]
      const routes=[pick('factory'),pick('factory'),...upgrades]
      batches.push({batch,field,routes})
    }
  }
  batches.push({...batches[0],batch:'held',held:true})
  return {batches,decisions}
}

// T479. Keep HQs active while support yards build their own tier.
export function planYards() {
  const has=(r,tag)=>r.categories.split(',').includes(tag)
  const sources=[...caps.values()].filter(s=>s.variant==='base' && s.layer==='Water' &&
    +s.buildRate>0 && ['TECH2','TECH3'].includes(s.tech) &&
    ['STRUCTURE','FACTORY','NAVAL'].every(tag=>has(s,tag)))
  assert.equal(sources.length,16)
  return ['AEON','CYBRAN','SERAPHIM','UEF'].map(faction=>{
    function route(kind,tech,product,category,role='pause'){
      const matches=sources.filter(s=>s.faction===faction && s.tech===tech && has(s,kind))
      assert.equal(matches.length,1)
      const [{id:source,buildRate}]=matches
      const choices=[]
      for(const {buildId:target} of builds.get(source)){
        const p=caps.get(target)
        const ticks=10*cost.get(target)/Number(buildRate)
        if(p.variant==='base' && p.faction===faction && p.tech===product && has(p,'MOBILE') &&
            has(p,category) && p.layers.split(',').includes('Water') &&
            (category!=='NAVAL' || p.motion==='RULEUMT_Water') && ticks>0)choices.push({target,ticks})
      }
      assert(choices.length,source)
      choices.sort((a,b)=>a.ticks-b.ticks || a.target.localeCompare(b.target))
      return {source,mechanic:'factory',role,...choices[0]}
    }
    const routes=[
      route('RESEARCH','TECH2','TECH1','ENGINEER',faction==='SERAPHIM'?'pause':'retry'),
      route('RESEARCH','TECH3','TECH1','NAVAL'),
      route('SUPPORTFACTORY','TECH2','TECH2','ENGINEER'),
      route('SUPPORTFACTORY','TECH3','TECH3','ENGINEER'),
    ]
    assert.equal(new Set(routes.map(r=>r.target)).size,4)
    return {batch:'yards-'+faction.toLowerCase(),field:'beach',routes,hqs:2}
  })
}

export function slotCounts(sites) {
  return Object.fromEntries(sites.flatMap(s=>[s.source,s.target]).map(id=>{
    const n=+roster.get(id)?.count
    assert(Number.isInteger(n) && n>0,id)
    return [id,n]
  }))
}

if(import.meta.main){
  const [screen]=process.argv.slice(2)
  if(screen){
    const entries=['units','operations','consumers','actions'].map(k=>
      [k,readFileSync(join(screen,k+'.jsonl'),'utf8').trimEnd().split(/\r?\n/).map(JSON.parse)])
    process.stdout.write(screenIndustry(Object.fromEntries(entries)))
  } else console.log(JSON.stringify(planIndustry(),null,2))
}
