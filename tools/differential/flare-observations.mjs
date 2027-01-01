import assert from 'node:assert/strict'
import { flareFields, tacticalCases, tacticalLineup } from './tactical.mjs'

const widths=Object.fromEntries(Object.entries(flareFields).map(([k,v])=>[k,v?v.split(' ').length:0]))
const counts=()=>({rows:0,different:0,first:null})
const xyz=(p)=>p.map(String)
const signature=(r)=>[r.tick,r.marker].join('\t')

export function inspectFlare(job,rows){
  const input=tacticalCases.find(c=>c.id===job.id)
  assert(input&&job.cap===560)
  for(const [k,v]of Object.entries(input))assert.equal(job[k],v)
  const {launcher,defended,probe}=job
  const sites=tacticalLineup(launcher,defended)
  const owners=new Map(),entities=new Map(),groups={magazine:counts(),launch:counts(),flare:counts()}
  const context=[],summary={launcher,defended,groups,stocked:null,released:null,shots:[],redirected:null,
    counted:null,damage:null,remaining:null,points:0,clocks:0,follow:0,unavailable:0}
  let at=0,tick=0
  function read(kind,group){
    const r=rows[at]
    assert(r&&+r.tick>=tick&&+r.tick<=559,'invalid '+kind+' event '+at)
    tick=+r.tick
    const [key,...p]=r.marker.split('|')
    assert.equal(key,kind,'event '+at+' on '+job.id)
    assert.equal(p.length,widths[kind],signature(r))
    const entity=entities.has(p[0])?p[0]:undefined
    const site=entities.get(entity)
    group??=site?.role==='defense'?'flare':'launch'
    groups[group].rows++
    context[at++]={group,entity,id:site?.key,tick,slot:kind==='point'?+p[2]:undefined}
    return p
  }
  function exact(when,stage,values,group){
    assert.deepEqual(read(stage,group),xyz(values),stage+' in '+job.id)
    assert.equal(tick,when,stage+' in '+job.id)
  }
  exact(5,'bank',[2,30000,3000000],'magazine')
  for(const s of sites){
    const [id,...p]=read('spawn')
    assert(tick===5&&/^\d+$/.test(id)&&!entities.has(id))
    s.id=id
    s.hp={launcher:900,defense:500,radar:10,target:9000}[s.role]
    assert.deepEqual(p,xyz([s.key,s.role,s.army,s.x,s.y,s.z,s.hp]))
    entities.set(id,s)
    owners.set(id,s.key)
    if(probe&&s.route.length){
      const [actor,mount,label,n]=read('bind')
      assert.deepEqual([tick,actor,mount,label],[5,id,'1',s.label])
      assert(s.route.every(i=>i>=0&&i<+n))
    }
  }
  const source=sites[0],target=sites.at(-1)
  const goal=xyz([target.x,target.y,target.z])
  const seen=new Set()
  let stock=0,magazine=0,orders=0,completed=0
  function pose(){
    const [id,phase,...p]=read('pose'),s=entities.get(id)
    assert(s?.route.length&&['launch','tick','return'].includes(phase))
    const when=tick
    assert(!seen.has([id,tick,phase].join('/')))
    seen.add([id,tick,phase].join('/'))
    const clocks=[]
    for(const channel of ['unpack','construction']){
      const [actor,stage,key,...v]=read('clock')
      assert.deepEqual([actor,stage,key,tick],[id,phase,channel,when])
      clocks.push(v)
      summary.clocks++
    }
    const points=[]
    for(const slot of s.route){
      const [actor,stage,index,...v]=read('point')
      assert.deepEqual([actor,stage,index,tick],[id,phase,String(slot),when])
      points.push(v)
      summary.points++
    }
    return {id,when,phase,body:p,clocks,points}
  }
  function missile(stage,shot){
    const [actor,id,...p]=read(stage)
    if(stage==='birth'){
      assert(/^\d+$/.test(id)&&!summary.shots.some(o=>o.id===id))
      shot.id=id
      shot.birth=p
      assert.deepEqual(p.slice(0,3),shot.xyz)
      assert.deepEqual(p.slice(7,10),['0','0','0'])
    }
    assert.equal(actor,shot.actor)
    assert.equal(id,shot.id)
    const when=tick
    const [owner,object,redirect,count]=read('divert')
    assert.deepEqual([owner,object,tick],[actor,id,when])
    if(actor===source.id){
      assert(['true','false'].includes(redirect)&&count==='-')
      if(redirect==='true')summary.redirected??=tick
    }else{
      assert(redirect==='false'&&['0','1'].includes(count))
      if(count==='1')summary.counted??=tick
    }
    if(p.slice(-3).includes('nan'))summary.unavailable++
    if(stage==='flight')summary.follow++
  }
  while(at<rows.length){
    const [stage,id,object]=rows[at].marker.split('|')
    const s=entities.get(id)
    if(stage==='health'){
      const [actor,alive,hp]=read(stage)
      assert(s&&alive==='true'&&actor===id)
      if(tick===5)assert.equal(+hp,s.hp)
      else{
        assert(s===target&&!defended&&summary.damage===null)
        summary.damage=s.hp-Number(hp)
        s.hp=+hp
      }
    }else if(stage==='stock'){
      const [actor,n,active,work,rate]=read(stage,'magazine')
      const [when,expected,building]=[[5,0,false],[14,0,true],[315,1,false],[340,1,false],[null,0,false]][stock++]
      assert.deepEqual([actor,n,active,work,rate],xyz([source.id,expected,building,0,80]))
      if(when)assert.equal(tick,when)
      else{
        assert(magazine===1&&tick>340)
        summary.released=tick
      }
      if(+n===1)summary.stocked??=tick
      magazine=+n
    }else if(stage==='order'){
      if(!orders++)exact(12,stage,[source.id,'build'],'magazine')
      else{
        assert(magazine===1)
        exact(340,stage,[source.id,'release'])
        exact(340,'strike',[source.id,...goal])
      }
    }else if(probe&&stage==='pose'){
      assert.equal(pose().phase,'tick')
    }else if(probe&&stage==='launch'){
      const [actor,n,kind,selector,aim,...p]=read(stage)
      assert(tick>340&&s?.route.length&&orders===2)
      assert.deepEqual([actor,n,kind,selector],[id,String(summary.shots.length+1),'string',s.selector])
      if(s===source){
        assert(aim==='-1'&&magazine===1&&n==='1')
        assert.deepEqual(p.slice(0,3),goal)
      }else assert(defended&&n==='2'&&aim===summary.shots[0].id)
      const shot={actor,tick,selector,aim,goal:p.slice(0,3),xyz:p.slice(3),route:s.route}
      shot.pose=pose()
      assert.deepEqual([shot.pose.id,shot.pose.phase,shot.pose.when],[actor,'launch',shot.tick])
      assert.deepEqual(shot.pose.points.at(-1).slice(0,3),shot.xyz)
      missile('birth',shot)
      assert.equal(tick,shot.tick)
      const after=pose()
      assert.deepEqual([after.id,after.phase,after.when],[actor,'return',shot.tick])
      summary.shots.push(shot)
    }else if(probe&&['flight','impact','lost'].includes(stage)){
      const shot=summary.shots.find(o=>o.id===object&&o.actor===id)
      assert(shot&&!shot.lost)
      if(stage==='lost'){
        read(stage)
        shot.lost=tick
      }else if(stage==='impact'){
        assert(!shot.impact)
        const [,,kind,victim]=read(stage)
        shot.impact={tick,kind,victim}
        missile('contact',shot)
        assert.equal(tick,shot.impact.tick)
      }else missile(stage,shot)
    }else if(stage==='finish'){
      assert.equal(s,sites[completed++])
      exact(559,stage,[id,true,s===source?0:'-',s.hp])
      if(s===target)summary.remaining=s.hp
    }else{
      exact(559,'end',[])
      assert.equal(at,rows.length)
      break
    }
  }
  assert.equal(rows.at(-1).marker,'end')
  assert.deepEqual([orders,stock,completed,summary.stocked,summary.remaining],[2,5,sites.length,315,defended?9000:3000])
  summary.damage??=0
  if(probe){
    for(const s of sites.filter(o=>o.route.length)){
      for(let t=339;t<=558;t++)assert(seen.has(s.id+'/'+t+'/tick'))
      assert(seen.has(s.id+'/5/tick'))
    }
    const [m,c]=summary.shots
    assert.equal(summary.shots.length,defended?2:1)
    assert.equal(summary.released,m.tick+1)
    assert(m.lost>m.tick)
    if(defended){
      assert(!m.impact&&c.tick<summary.redirected&&summary.redirected===summary.counted&&summary.counted<m.lost)
      assert(c.lost>c.tick&&c.impact?.victim==='-1'&&summary.damage===0)
    }else{
      assert(m.impact?.kind==='Unit'&&m.impact.victim===target.id&&m.impact.tick<m.lost)
      assert(summary.redirected===null&&summary.damage===6000)
    }
  }
  return {owners,summary,describe(i){
    const info=context[i]
    if(!info)return
    const {entity,id,slot,tick}=info
    const s=entities.get(entity),shot=summary.shots.find(o=>o.actor===entity)
    return {entity,id,slot,input:{field:job.field,tick,launcher,defended,build:12,order:340,goal,
      route:s?.route,selector:s?.selector,shot}}
  },difference(i,delta){
    const group=groups[context[i]?.group??'launch']
    group.different++
    group.first??=delta
  }}
}

export function activateFlare(job,events,add){
  const {groups:g}=events.flare
  add(job.launcher,'special','stock','ordered tactical production and one-round consumption',g.magazine)
  add(job.launcher,'targeting','strike','ground order and launch target',g.launch)
  add(job.launcher,'weapons','birth','tactical muzzle, projectile and flight',g.launch)
  if(job.defended){
    add('uab4201','targeting','launch','incoming tactical missile at flare launch',g.flare)
    add('uab4201','weapons','birth','defensive flare launch and flight',g.flare)
  }
}

export function flareContrasts(trials,pairs){
  const paired=new Set(pairs.filter(p=>p.sameLiveBehavior).map(p=>p.probe))
  const active=trials.filter(r=>r.job.kind==='flare'&&paired.has(r.job.id))
  for(const r of active.filter(t=>t.job.defended)){
    const control=active.find(t=>!t.job.defended&&t.job.launcher===r.job.launcher&&t.job.field===r.job.field)
    if(!control)continue
    const evidence=[r,control].flatMap(t=>[t,trials.find(row=>row.job.id===pairs.find(p=>p.probe===t.job.id).ordinary)])
    const a=r.events.flare,b=control.events.flare
    assert(b.damage===6000&&a.damage===0&&a.redirected!==null&&a.counted!==null)
    const failed=evidence.find(t=>!t.live||t.events.different)
    r.exercises.push({id:'uab4201',mechanic:'special',stage:'divert',case:r.job.id,control:control.job.id,
      scope:'diversion and prevention relative to bare target under the same attack',
      state:failed?'different':'matched',rows:evidence.reduce((sum,t)=>sum+t.events.reference,0),
      different:evidence.reduce((sum,t)=>sum+t.events.different,0),first:failed?.events.first??failed?.first??null})
  }
}
