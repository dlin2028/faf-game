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

// T484. A support upgrade requires its faction's higher-tier HQ on the field.
export function planUpgrades(rows=table('reference/fixtures/T477/operations')) {
  assert.equal(rows.length,675)
  assert.equal(new Set(rows.map(r=>r.id)).size,675)
  assert(rows.every(r=>caps.has(r.id)))
  const has=(r,tag)=>r.categories.split(',').includes(tag)
  const selected=rows.filter(r=>r.untested.split(',').includes('upgrade'))
    .map(r=>caps.get(r.id)).sort((a,b)=>a.id.localeCompare(b.id))
  assert.equal(selected.length,32)
  const duration=(s,id)=>10*cost.get(id)/Number(s.buildRate)
  function edge(s,target,mechanic,role){
    const ticks=duration(s,target)
    assert(Number.isFinite(ticks)&&ticks>0,s.id+' cost')
    assert.equal(builds.get(s.id)?.filter(b=>b.buildId===target).length,1,s.id+' edge')
    return {source:s.id,target,mechanic,role,ticks}
  }
  function headquarters(s,domain){
    const hits=[...caps.values()].filter(r=>r.variant==='base' && r.faction===s.faction &&
      r.tech==='TECH3' && has(r,'FACTORY') && has(r,'RESEARCH') && has(r,domain))
    assert.equal(hits.length,1,s.id+' headquarters')
    const [hq]=hits
    const products=builds.get(hq.id).map(r=>caps.get(r.buildId)).filter(p=>
      p.variant==='base' && p.faction===s.faction && p.tech==='TECH1' && has(p,'MOBILE') &&
      has(p,domain) && (domain!=='NAVAL'||p.motion==='RULEUMT_Water'))
    assert(products.length>0 && products.every(p=>duration(hq,p.id)>0),hq.id+' products')
    products.sort((a,b)=>duration(hq,a.id)-duration(hq,b.id)||a.id.localeCompare(b.id))
    return edge(hq,products[0].id,'factory','steady')
  }
  const groups=[]
  const add=(name,sources,domain,controls=[])=>{
    const field=domain==='NAVAL'?'beach':'flat'
    const routes=[...controls,...sources.map(s=>edge(s,s.upgradeTo,'upgrade','pause'))]
    assert.equal(routes.length,4,name)
    assert.equal(new Set(routes.flatMap(r=>[r.source,r.target])).size,8,name)
    assert(routes.every(r=>caps.get(r.source).layer===(field==='beach'?'Water':'Land')))
    groups.push({batch:'advance-'+name,field,routes,hqs:controls.length})
  }
  const domains=['LAND','AIR','NAVAL']
  for(const domain of domains){
    add(domain.toLowerCase(),selected.filter(s=>has(s,'RESEARCH') && has(s,domain)),domain)
  }
  add('mass',selected.filter(s=>has(s,'MASSEXTRACTION')))
  add('shield',[...selected.filter(s=>has(s,'SHIELD')),
    ...selected.filter(s=>s.tech==='TECH1' && has(s,'FACTORY') && has(s,'AIR'))])
  for(const domain of domains){
    const pairs=selected.filter(s=>has(s,'SUPPORTFACTORY') && has(s,domain))
    assert.equal(pairs.length,4,domain)
    for(const i of [0,2]){
      const pair=pairs.slice(i,i+2)
      add('support-'+domain.toLowerCase()+'-'+(i/2+1),pair,domain,pair.map(s=>headquarters(s,domain)))
    }
  }
  const upgrades=groups.flatMap(g=>g.routes.slice(g.hqs).map(r=>r.source)).sort()
  assert.deepEqual(upgrades,selected.map(s=>s.id))
  return groups
}

export function planMobileFactories() {
  const controls=Map.groupBy(table('v2/attachments/controls'),r=>r.key)
  const inherited=Map.groupBy(t306('build-options').filter(r=>r.evidence==='extra'),r=>r.id)
  const choices={
    uaa0310:['uaa0101','uaa0204',14,15],
    uas0303:['uaa0101','uaa0204',14,11],
    uas0401:['ual0105','ual0309',26,15],
    uel0401:['uel0101','uel0203',65,76],
    ues0401:['uea0101','uea0204',43,32],
    urs0303:['ura0101','ura0204',19,14],
    xss0303:['xsa0101','xsa0204',16,8],
  }
  const helpers=[...caps.values()].filter(r=>r.variant==='external')
  assert.deepEqual(helpers.map(h=>h.base).sort(),Object.keys(choices).sort())
  return helpers.flatMap(({id:helper,base:source,buildRate})=>{
    const base=caps.get(source)
    assert.equal(helper,source+'ef')
    assert(base.categories.split(',').includes('EXTERNALFACTORY'))
    assert(base.commands.split(',').includes('RULEUCC_Move'))
    assert.equal(buildRate,base.buildRate)
    assert.deepEqual(inherited.get(helper).map(r=>r.buildId).sort(),builds.get(source).map(r=>r.buildId).sort())
    const [small,large,a,b]=choices[source]
    const layer=base.motion==='RULEUMT_Air'?'Air':base.layer
    assert(['Water','Land','Air'].includes(layer))
    const points=controls.get(source)
    const sockets=[a,b].map(slot=>{
      const point=points[slot],route=[]
      assert.equal(+point.slot,slot)
      assert.match(point.selector,/^[A-Za-z][A-Za-z0-9_]+$/)
      for(let i=slot;i>=0;i=+points[i].parent){
        assert(+points[i].parent<i)
        route.unshift(i)
      }
      assert.equal(route[0],0)
      return {name:point.selector,slot,route}
    })
    return [false,true].map(moving=>{
      const target=moving?large:small
      assert(builds.get(source).some(r=>r.buildId===target))
      const ticks=Math.ceil(10*cost.get(target)/Number(buildRate))
      assert(ticks>0 && ticks<=150)
      const field=layer==='Water'?'beach':'flat'
      return {source,helper,target,layer,field,moving,sockets,ticks,
        batch:'mobile-'+source+(moving?'-move':'-still')}
    })
  })
}

// T725 pairs research and support factories on four reviewed Syrtis sites.
const row725=[
  [562,36.90625,36.921875],
  [610,36.8828125,36.890625],
  [658,36.9375,36.9453125],
  [706,36.9609375,36.9296875]
]

export function planSupportFactories(rows=table('reference/fixtures/T684/operations')){
  const open=new Set(rows.filter(t=>t.untested.split(',').includes('factory')).map(t=>t.id))
  const has=(unit,tag)=>unit.categories.split(',').includes(tag)
  const factories=[...caps.values()].filter(t=>t.variant==='base'&&t.layer==='Land'&&+t.buildRate>0&&
    has(t,'FACTORY')&&has(t,'STRUCTURE'))
  const roles=[['RESEARCH','TECH2'],['RESEARCH','TECH3'],['SUPPORTFACTORY','TECH2'],['SUPPORTFACTORY','TECH3']]
  return ['AEON','CYBRAN','SERAPHIM','UEF'].flatMap(faction=>['LAND','AIR'].map(domain=>{
    const used=new Set()
    const routes=roles.map(([kind,tier],i)=>{
      const group=factories.filter(t=>t.faction===faction&&t.tech===tier&&has(t,domain)&&has(t,kind))
      assert.equal(group.length,1,[faction,domain,kind,tier].join('/'))
      const [{id:source,buildRate}]=group
      const support=kind==='SUPPORTFACTORY'
      if(support)assert(open.has(source),source+' already covered in T684')
      const choices=builds.get(source).map(t=>caps.get(t.buildId)).filter(t=>t?.variant==='base'&&
        t.faction===faction&&t.tech===(support?tier:'TECH1')&&has(t,'MOBILE')&&has(t,domain)
        &&cost.get(t.id)>0&&!used.has(t.id))
      choices.sort((a,b)=>cost.get(a.id)-cost.get(b.id)||a.id.localeCompare(b.id))
      assert(choices.length,source)
      const target=choices[0].id
      assert.equal(choices.filter(t=>t.id===target).length,1)
      used.add(target)
      const [x,y,goal]=row725[i]
      return {source,target,mechanic:'factory',role:support?'pause':'steady',x,y,rally:[x+16,goal,502],
        ticks:10*cost.get(target)/Number(buildRate)}
    })
    return {batch:'support-725-'+faction.toLowerCase()+'-'+domain.toLowerCase(),field:'syrtis',routes,hqs:2}
  }))
}

export function slotCounts(sites) {
  return Object.fromEntries(sites.flatMap(s=>s.helper?[s.source,s.helper,'zxa0003',s.target]:[s.source,s.target]).map(id=>{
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
