import assert from 'node:assert/strict'
import { splitCases, splitFields, splitLineup } from './split.mjs'

const counts=()=>({rows:0,different:0,first:null})
const widths=Object.fromEntries(Object.entries(splitFields).map(([k,v])=>[k,v?v.split(' ').length:0]))
const vec=v=>v.map(String)

export function inspectSplit(job,rows){
  const options=splitCases.find(c=>c.id===job.id)
  assert(options&&job.cap===560)
  for(const [k,v]of Object.entries(options))assert.equal(job[k],v)
  const {guard,probe}=job
  const sites=splitLineup(guard)
  const source=sites[0],target=sites.at(-1),defense=sites.find(s=>s.role==='defense')
  const goal=vec([target.x,target.y,target.z])
  const groups={magazine:counts(),launch:counts(),defense:counts(),split:counts(),result:counts()}
  const summary={guard,groups,stocked:null,consumed:null,launches:[],hits:[],shots:[],children:[],
    killed:[],injured:[],intercepts:[],requests:[],effects:[],remaining:null,damage:null,
    points:0,samples:0,steering:0,beam:0,sliders:0,enabled:[],split:null}
  const owners=new Map(),actors=new Map(),objects=new Map(),context=[],paths=new Map()
  let tick=0,arrivals=0,finishes=0,stock=0,orders=0,pending=null,beamState
  function take(i,stage,group){
    const r=rows[i]
    assert(r&&+r.tick>=tick&&+r.tick<=559)
    const [tag,...p]=r.marker.split('|')
    assert.equal(tag,stage,job.id+' event '+i)
    assert.equal(p.length,widths[stage],stage+' width')
    tick=+r.tick
    const site=actors.get(p[0])
    groups[group].rows++
    context[i]={entity:site?.id,id:site?.key,tick,group,slot:stage==='point'?+p[2]:undefined}
    return p
  }
  for(let i=0;i<rows.length;i++){
    const [stage,id,obj]=rows[i].marker.split('|')
    const site=actors.get(id)
    const group=['stock','bank'].includes(stage)||stage==='order'&&obj==='build'?'magazine':
      ['health','finish','end'].includes(stage)?'result':
      ['killed','damage','intercept','split','child','assigned'].includes(stage)||objects.get(obj)?.parent?'split':
      site&&site===defense?'defense':'launch'
    const p=take(i,stage,group)
    if(stage==='bank'){
      assert.deepEqual([i,tick,...p],[0,5,'2','30000','3000000'])
    }else if(stage==='spawn'){
      const s=sites[arrivals++]
      assert(s&&!site&&/^\d+$/.test(id)&&tick===5)
      assert.deepEqual(p.slice(1,-1),vec([s.key,s.role,s.army,s.x,s.y,s.z]))
      s.id=id
      s.hp=+p.at(-1)
      assert(s.hp>0)
      if(s===target)assert.equal(s.hp,9000)
      actors.set(id,s)
      owners.set(id,s.key)
    }else if(stage==='health'){
      assert(site&&obj==='true'&&+p[2]<=site.hp)
      if(tick>5){
        assert.equal(site,target)
        summary.effects.push({tick,lost:site.hp-Number(p[2])})
      }
      site.hp=+p[2]
    }else if(stage==='stock'){
      const [when,n,building]=[[5,0,false],[14,0,true],[315,1,false],[340,1,false],[null,0,false]][stock++]
      assert.deepEqual(p,vec([source.id,n,building,0,80]))
      if(when)assert.equal(tick,when)
      else summary.consumed=tick
      if(n===1)summary.stocked??=tick
    }else if(stage==='order'){
      assert.deepEqual([tick,...p],!orders++?[12,source.id,'build']:[340,source.id,'release'])
    }else if(stage==='strike'){
      assert.deepEqual([orders,tick,...p],[2,340,source.id,...goal])
    }else if(stage==='finish'){
      assert.equal(site,sites[finishes++])
      assert.deepEqual([tick,...p],[559,...vec([id,true,site===source?0:'-',site.hp])])
      if(site===target)summary.remaining=target.hp
    }else if(stage==='end'){
      assert.deepEqual([tick,i,finishes],[559,rows.length-1,sites.length])
    }else{
      assert(probe&&site?.route.length)
      if(stage==='bind'){
        assert.deepEqual([tick,...p.slice(1,-1)],[5,'1',site.label])
        assert(site.route.every(k=>k>=0&&k<+p[3]))
      }else if(stage==='pose'){
        const when=tick,phase=obj,points=[]
        for(const label of ['unpack','construction']){
          const c=take(++i,'clock',group)
          assert.deepEqual([tick,...c.slice(0,3)],[when,id,phase,label])
        }
        for(const n of site.route){
          const sample=take(++i,'point',group)
          assert.deepEqual([tick,...sample.slice(0,3)],[when,id,phase,String(n)])
          points.push(sample.slice(3))
          summary.points++
        }
        if(phase==='tick'){
          const k=id+'/'+tick
          assert(!paths.has(k))
          paths.set(k,points)
        }
        if(phase==='launch'){
          const launch=summary.launches.at(-1)
          assert.deepEqual([id,tick],[launch.actor,launch.tick])
          assert.deepEqual(points[site===source?1:points.length-1].slice(0,3),launch.xyz)
          launch.pose={body:p.slice(2),points}
        }
        if(site.key==='xsb4201'){
          const slider=take(++i,'slide',group)
          assert.deepEqual([tick,...slider.slice(0,2)],[when,id,phase])
          summary.sliders++
        }
        if(site.key==='urb4201'){
          const b=take(++i,'beam',group)
          assert.deepEqual([tick,...b.slice(0,2)],[when,id,phase])
          if(beamState!==b[3]){
            beamState=b[3]
            summary.enabled.push({tick,phase,state:beamState})
          }
          summary.beam++
        }
      }else if(stage==='launch'){
        const [actor,n,kind,selector,aim,...v]=p
        assert.deepEqual([+n,kind,selector],[summary.launches.length+1,'string',site.selector])
        if(site===source)assert.deepEqual([+n,aim,...v.slice(0,3)],[1,'-1',...goal])
        const launch={actor,tick,selector,aim,goal:v.slice(0,3),xyz:v.slice(3)}
        summary.launches.push(launch)
        pending=launch
      }else if(stage==='empty'){
        assert(pending&&site===defense&&guard==='beam'&&pending.actor===id)
        pending.empty=true
        pending=null
      }else if(stage==='child'){
        assert(site===source&&objects.has(obj)&&!pending)
        const ordinal=summary.children.length+1
        assert.equal(+p[2],ordinal)
        pending={actor:id,parent:obj,index:ordinal,id:p[3],hp:+p[4],tick,split:summary.split!==null}
        summary.children.push(pending)
      }else if(stage==='birth'){
        assert(pending&&pending.actor===id&&pending.tick===tick&&!objects.has(obj))
        const shot={actor:id,id:obj,tick,parent:pending.parent,child:pending.index,birth:p.slice(2),flights:0}
        if(shot.parent)assert.equal(obj,pending.id)
        else{
          assert.deepEqual(pending.xyz,shot.birth.slice(0,3))
          pending.id=obj
        }
        objects.set(obj,shot)
        summary.shots.push(shot)
        pending=null
      }else if(['flight','assigned','steering','lost','contact','impact'].includes(stage)){
        const shot=objects.get(obj)
        assert(shot&&shot.actor===id&&!shot.lost,stage+' '+obj)
        if(stage==='flight')shot.flights++
        if(stage==='assigned'){
          assert(shot.parent&&summary.split!==null)
          shot.after=p.slice(2)
        }
        if(stage==='steering')summary.steering++
        if(stage==='impact')shot.impact={tick,kind:p[2],recipient:p[3]}
        if(stage==='contact'){
          assert.equal(shot.impact?.tick,tick)
          shot.contact=p.slice(2)
        }
        if(stage==='lost')shot.lost=tick
        if(['flight','assigned','contact'].includes(stage))summary.samples++
      }else if(stage==='damage'||stage==='killed'){
        assert.equal(objects.get(obj)?.actor,id)
        summary[stage==='damage'?'injured':'killed'].push({tick,object:obj,attacker:p[2],details:p.slice(3)})
      }else if(stage==='intercept'){
        assert.equal(id,source.id)
        summary.intercepts.push({tick,goal:p.slice(1,4),attacker:p[4],xyz:p.slice(5,8),object:p[8]})
      }else if(stage==='split'){
        assert.equal(summary.split,null)
        assert.deepEqual([id,obj,p[2]],[source.id,summary.shots[0].id,'true'])
        summary.split=tick
      }else if(stage==='request'){
        assert.equal(site.key,'urb4201')
        summary.requests.push({tick,phase:obj,n:+p[2],selector:p[4],target:p[5]})
      }else if(stage==='hit'){
        assert.equal(site.key,'urb4201')
        summary.hits.push({tick,n:+obj,kind:p[2],recipient:p[3]})
      }else assert.fail(stage)
    }
  }
  assert.deepEqual([stock,orders,arrivals,summary.stocked,pending,rows.at(-1).marker],[5,2,sites.length,315,null,'end'])
  assert(summary.remaining!==null)
  summary.damage=9000-summary.remaining
  if(probe){
    for(const s of sites.filter(t=>t.route.length)){
      assert(paths.has(s.id+'/5'))
      for(let t=339;t<=558;t++)assert(paths.has(s.id+'/'+t))
    }
    assert.equal(summary.launches[0].actor,source.id)
    assert.equal(summary.consumed,summary.shots[0].tick+1)
    const parent=summary.shots[0]
    assert(summary.shots.every(t=>t.lost&&t.lost>t.tick))
    if(!defense){
      assert.equal(summary.damage,6000)
      assert.equal(parent.impact?.recipient,target.id)
      assert.equal(summary.shots.length,1)
    }else{
      assert.deepEqual(summary.children.map(c=>[c.parent,c.split,c.hp]),[
        [parent.id,false,0],[parent.id,true,1],[parent.id,true,1],[parent.id,true,1]
      ])
      for(const c of summary.children)assert(objects.get(c.id).after)
      const ids=[parent.id,summary.children[2].id]
      assert.deepEqual(summary.launches.slice(1).map(t=>t.aim),ids)
      assert.deepEqual(summary.injured.map(o=>o.object),ids)
      assert.deepEqual(summary.killed.map(o=>o.object),ids)
      assert.deepEqual(summary.intercepts.map(o=>o.object),ids)
      for(const t of summary.intercepts){
        assert.deepEqual(t.goal,goal)
        assert.equal(t.attacker,defense.id)
      }
      const recipients=guard==='beam'?summary.hits:
        summary.shots.filter(t=>t.actor===defense.id).map(t=>t.impact)
      assert.deepEqual(recipients.map(t=>t.recipient),ids)
      assert.deepEqual(recipients.map(t=>t.tick),summary.intercepts.map(t=>t.tick))
      assert.equal(summary.split,summary.intercepts[0].tick)
      if(guard==='beam'){
        assert.deepEqual(summary.requests.filter(r=>r.phase==='start').map(r=>r.target),ids)
        assert(summary.launches.slice(1).every(t=>t.empty))
        assert.equal(summary.enabled[0].state,'false')
      }
      assert(summary.damage>0&&summary.damage<6000)
    }
  }
  return {owners,summary,describe(i){
    const item=context[i]
    if(!item)return
    const {entity,id,slot,tick}=item
    const s=actors.get(entity),last=summary.launches.findLast(t=>t.tick<=tick&&t.actor===entity)
    return {entity,id,slot,input:{field:job.field,guard,tick,build:12,strike:340,goal,
      route:s?.route,selector:s?.selector,last,split:summary.split,children:summary.children}}
  },difference(i,delta){
    const g=groups[context[i]?.group??'result']
    g.different++
    g.first??=delta
  }}
}

export function activateSplit(job,events,add){
  const {groups:g}=events.split
  add('urb2108','special','stock','production, discharge and first-round count',g.magazine)
  add('urb2108','targeting','strike','ground order and first rocket target',g.launch)
  const first=[g.launch.first,g.split.first].filter(Boolean).sort((a,b)=>a.row-b.row)[0]??null
  add('urb2108','weapons','birth','first rack, parent trajectory and any child launches',{
    rows:g.launch.rows+g.split.rows,different:g.launch.different+g.split.different,first
  })
  if(job.guard==='open')return
  const beam=job.guard==='beam'
  const id=beam?'urb4201':'xsb4201'
  add(id,'targeting','launch','successive selection of the parent and one child',g.defense)
  add(id,'weapons',beam?'hit':'impact',beam?'two beam activations and confirmed recipients':
    'two defensive projectiles, recoil path and actual recipients',g.defense)
}

export function splitContrasts(trials,pairs){
  const map=new Map(trials.filter(t=>t.job.kind==='split').map(t=>[t.job.id,t]))
  function arm(guard){
    const p=pairs.find(t=>t.sameLiveBehavior&&map.get(t.probe)?.job.guard===guard)
    if(p&&map.has(p.ordinary))return [map.get(p.ordinary),map.get(p.probe)]
  }
  const bare=arm('open')
  if(!bare)return
  for(const guard of ['beam','round']){
    const defended=arm(guard)
    if(!defended)continue
    const t=defended[1]
    const data=[...bare,...defended]
    const failed=data.find(r=>!r.live||r.events.different)
    const damage=defended[1].events.split.damage
    const saved=bare[1].events.split.damage-damage
    assert(saved>0&&damage>0)
    t.exercises.push({id:guard==='beam'?'urb4201':'xsb4201',mechanic:'special',stage:'intercept',
      case:t.job.id,control:bare[1].job.id,scope:'partial protection after a split and a second interception',
      saved,damage,state:failed?'different':'matched',rows:data.reduce((s,r)=>s+r.events.reference,0),
      different:data.reduce((s,r)=>s+r.events.different,0),first:failed?.events.first??failed?.first??null})
  }
}
