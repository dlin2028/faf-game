import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { familyCases, generate, table } from '../../../../tools/differential/cases.mjs'
import { readBatch, report } from '../../../../tools/differential/report.mjs'

const [work,out]=process.argv.slice(2)
assert(work&&out,'record.mjs <work> <new-directory>')
const sim96='dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198'
const cases=[],children=[],poses=[],pins=[]
const keep={bindings:[],callbacks:[],intervals:[],power:[],visits:[],rebuild:[]}
for(const [suffix,family] of [['','podPilot'],['b','podOwners'],['c','podReplacement']]){
  const root=join(work,'phase419'+suffix)
  const screened=name=>table(join(root,'screened',name+'.tsv'))
  const data=report(readBatch(join(work,'qualification27/differential/pods419'+suffix+'-96'),root))
  const jobs=familyCases(family).map(o=>generate(o).job)
  assert.deepEqual(data.trials.map(t=>t.job),jobs)
  const native=screened('native'),receipts=screened('pins')
  for(const [name,rows] of Object.entries(keep))
    if(name!=='rebuild'||suffix==='c')rows.push(...screened(name))
  for(const r of screened('poses')){
    const {id,entity,actor,slot,firstTick,lastTick,bodyXYZ_WXYZ,measuredXYZ,measuredForward}=r
    poses.push({id,entity,actor,slot,firstTick,lastTick,bodyXYZ_WXYZ,measuredXYZ,measuredForward})
  }
  for(const t of data.trials){
    const {job,events,streams,scheduled}=t
    const {id,owner,child,worker}=job
    assert.equal(t.candidate,sim96)
    assert.equal(t.overlay,null)
    const receipt=receipts.find(r=>r.id===id),n=native.find(r=>r.id===id)
    assert.equal(t.manifest,receipt.receiptSHA256)
    assert.equal(t.replay,receipt.recordingSHA256)
    assert.equal(t.replay,n.nativeSHA256)
    assert.equal(receipt.scriptSHA256,job.digest)
    assert.equal(+receipt.rows,events.reference)
    pins.push({...receipt,writerStates:n.writerStates,changedStates:n.changedStates,
      writerChecks:n.writerChecks,changedChecks:n.changedChecks,reports:n.reports,missing:n.missing,wrong:n.wrong})
    const pair=data.pairs.find(p=>p.ordinary===id||p.probe===id)
    const facts=events.pods.reference
    const pointRows=poses.filter(p=>p.id===id).reduce((sum,p)=>sum+(p.lastTick-p.firstTick+1),0)
    assert.equal(pointRows,events.byStage.point?.rows??0)
    cases.push({id,owner,worker,child,probe:job.probe,cap:job.cap,live:t.live,neutral:pair.sameLiveBehavior,
      states:streams.state.live.reference,stateDiff:streams.state.live.different,first:t.first?.tick,
      checks:streams.checks.live.reference,checkDiff:streams.checks.live.different,
      packets:scheduled.received,missing:scheduled.missing.join(','),wrong:t.native,
      views:streams.views.live.reference,viewDiff:streams.views.live.rows,
      entries:streams.entries.live.reference,entryDiff:streams.entries.live.rows,
      markers:events.reference,markerDiff:events.different,firstMarker:events.first?.tick,
      points:pointRows,pointDiff:events.byStage.point?.different??0,firstFull:facts.firstFull,
      finalHP:facts.sites.at(-1).hp,hit:facts.loss?.hit,killed:facts.loss?.killed,
      gone:facts.loss?.gone,replacement:facts.loss?.replacedBy?.first,
      tailStates:streams.state.tail.rows,tailChecks:streams.checks.tail.rows,
      tailViews:streams.views.tail.rows,tailEntries:streams.entries.tail.rows})
    for(const c of facts.children){
      const {visits,sockets,...lifetime}=c
      for(const v of visits){
        const s=keep.visits.find(r=>r.id===id&&r.entity===c.entity&&+r.firstTick===v.first)
        assert.deepEqual([v.last,v.slot,v.body,v.root],[+s.lastTick,+s.closestSlot,+s.firstBodyXYZ,+s.firstRootXYZ])
      }
      const replacement=facts.loss?.replacedBy
      children.push({id,owner,child,...lifetime,sockets:sockets.join(','),visits:visits.length,
        replacement:replacement?.entity===c.entity&&replacement.life===c.life,
        directOrders:facts.directPodOrders,matched:t.live&&pair.sameLiveBehavior&&!events.different})
    }
  }
}
mkdirSync(out)
for(const [name,rows] of Object.entries({pins,'sim-96':cases,children,poses,...keep})){
  const keys=Object.keys(rows[0])
  const fields=rows.map(r=>keys.map(k=>typeof r[k]==='boolean'?+r[k]:String(r[k]??'')||'-').join('\t'))
  writeFileSync(join(out,name+'.tsv'),[keys.join('\t'),...fields].join('\n')+'\n',{flag:'wx'})
}
const sum=k=>cases.reduce((n,c)=>n+c[k],0)
console.log({trials:cases.length,live:sum('live'),ordered:cases.filter(c=>!c.markerDiff).length,
  states:sum('states'),checks:sum('checks'),reports:sum('packets'),points:sum('points'),children:children.length})
