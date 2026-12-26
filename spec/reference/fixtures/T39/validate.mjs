import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const text=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n')
const sha=s=>createHash('sha256').update(s).digest('hex')
const hex=x=>assert.match(x,/^[0-9a-f]{64}$/)
const changes=['prior','next','fixed','gained','both','changed','missing','extra']
const columns={
  sources:'name sha256',
  inputs:'case match map save scenario clean army units recording stop move first_move last_move arrival build live_warnings',
  passes:'case arm read registry check_fail clean army ids state checks views entries events activity recording prefix',
  orders:'case arm order first_move last_move first_build first_focus factory helper_2 helper_3 accepted prior_beams prior_beam_fail birth_fail first_seen first_fail helper_rows helper_fail',
  deltas:['baseline arm case stream rows',...changes.flatMap(k=>[k,'first_'+k]),'direct exact outside'].join(' '),
  entries:'baseline arm case stream lane entity first last count',
  checks:'baseline arm case beat prior next direct',
  warnings:'case arm pass previous current checks_before checks_after added removed status'
}
const scenarios={
  travel:[560,175,30,176,177,626,128,436,129],
  auditfour:[560,180,30,181,182,626,133,441,135],
  short:[620,164,167,169,170,630,117,431,118],
  long:[620,164,196,198,199,642,117,117,117]
}
const streams=['states','checks','views','beam','other','events','economy','activity','samples']
function rows(data,header){
  const [names,...lines]=data.trimEnd().split(/\r?\n/)
  if(header)assert.equal(names,header.replaceAll(' ','\t'),'columns')
  const fields=names.split('\t')
  return lines.map(line=>{
    const cells=line.split('\t')
    assert.equal(cells.length,fields.length,'row width')
    if(header)for(const x of cells)assert.match(x,/^[a-zA-Z0-9_-]+$/,'screen')
    return Object.fromEntries(fields.map((key,i)=>[key,cells[i]]))
  })
}
function keyed(list,...keys){
  const byKey=new Map(list.map(r=>[keys.map(k=>r[k]).join(' '),r]))
  assert.equal(byKey.size,list.length,'duplicate key')
  return (...values)=>{
    const key=values.join(' ')
    assert(byKey.has(key),'missing '+key)
    return byKey.get(key)
  }
}
function upstream(data,folder){
  const load=file=>rows(readFileSync(join(folder,'..',file+'.tsv'),'utf8'))
  const receipts=keyed(load('T30/receipts'),'case')
  const passes=keyed(load('T38/travel-passes'),'case','arm')
  const prior=keyed(load('T38/travel-deltas'),'case','baseline','arm','stream')
  const sources=keyed(data.sources,'name')
  for(const x of [...load('T38/travel-receipts'),...load('T30/pins')]){
    if(data.sources.some(s=>s.name===x.name))assert.equal(sources(x.name).sha256,x.sha256,'source identity')
  }
  for(const x of data.inputs){
    const legacy=x.case==='travel'||x.case==='auditfour'
    const r=receipts(legacy?x.case:'travel')
    for(const k of legacy?Object.keys(r):['match','map','save','scenario'])assert.equal(x[k],r[k],'input identity')
  }
  for(const x of data.passes){
    if(x.prefix!=='-'||x.arm==='G4')continue
    const r=passes(x.case,x.arm)
    for(const k of Object.keys(r))assert.equal(x[k],r[k],'T38 pass')
  }
  for(const x of data.deltas){
    if(scenarios[x.case][0]===620||x.arm==='G4'||x.baseline==='control')continue
    assert.deepEqual(x,prior(x.case,x.baseline,x.arm,x.stream),'T38 pair')
  }
}
function counts(row,stop){
  for(const k of ['rows','direct','outside','exact',...changes])assert.match(row[k],/^(0|[1-9]\d*)$/)
  assert.equal(+row.fixed+ +row.both,+row.prior,'prior failures')
  assert.equal(+row.gained+ +row.both,+row.next,'new failures')
  assert.equal(+row.exact+ +row.next,+row.rows,'coverage')
  assert(+row.changed<=+row.both&&+row.fixed<=+row.exact)
  assert.equal(+row.fixed+ +row.gained+ +row.changed,+row.direct,'direct changes')
  assert.equal(+row.missing+ +row.extra,0,'missing rows')
  for(const k of changes){
    const first=row['first_'+k]
    assert.equal(first==='-',row[k]==='0','first failure')
    if(first!=='-')assert(/^\d+$/.test(first)&&+first<=stop,'interval')
  }
  assert.equal(+row.outside,row.stream==='other'?+row.direct:0,'nonbeam count')
}
export function validate(read=text,folder){
  const pins=JSON.parse(read('pins.json'))
  const data={}
  assert.equal(Object.keys(pins).length,Object.keys(columns).length)
  for(const [key,header] of Object.entries(columns)){
    const file=key+'.tsv',raw=read(file).replaceAll('\r\n','\n')
    assert.equal(sha(raw),pins[file],'digest '+file)
    data[key]=rows(raw,header)
  }
  const source=keyed(data.sources,'name'),input=keyed(data.inputs,'case')
  const pass=keyed(data.passes,'case','arm'),order=keyed(data.orders,'case','arm')
  const warning=keyed(data.warnings,'case','arm','pass')
  const delta=keyed(data.deltas,'case','baseline','arm','stream')
  const check=keyed(data.checks,'case','baseline','arm','beat')
  keyed(data.entries,'case','baseline','arm','entity')
  for(const k of ['server','reader','registry','model','G0','G1','G4'])hex(source(k).sha256)
  assert.equal(source('G4').sha256,'0aeb49ee1e5ec46f3ffc67e5cda92b68258dd9de65560ac1200bbf7047deee25','G4 identity')
  const cal=input('calibration')
  assert.deepEqual([cal.move,cal.first_move,cal.last_move,cal.arrival,cal.stop,cal.build],['30','53','164','166','320','-'],'arrival')
  assert.equal(new Set(data.inputs.map(x=>x.recording)).size,5,'unique recordings')
  for(const x of data.inputs){
    for(const k of ['match','map','save','scenario','clean','recording'])hex(x[k])
    if(x.case!=='calibration')for(const k of ['army','units'])hex(x[k])
    if(x.arrival!=='-'){
      for(const k of ['match','map','save','scenario'])assert.equal(x[k],cal[k],'same field')
      assert.equal(x.live_warnings,'7')
    }
  }
  let seen=0
  for(const [id,[stop,last,request,building,birth,helpers,model,states,beam]] of Object.entries(scenarios)){
    const s=input(id),delay=stop===620
    const arms=delay?['control','empty','model','G0','G1','G4']:['control','model','G0','G1','G4']
    assert.deepEqual([+s.stop,+s.first_move,+s.last_move,+s.build],[stop,53,last,request],'schedule')
    if(delay){
      assert.equal(s.move,'30')
      assert.equal(s.arrival,cal.arrival)
      assert.equal(request- +cal.arrival,id==='short'?1:30,'fixed delay')
    }
    const failures={}
    for(const arm of arms){
      const p=pass(id,arm),o=order(id,arm)
      const original=arm==='control'||arm==='empty'
      const generated=arm.startsWith('G'),overlap=generated&&id!=='long'
      const n=original?0:generated?states:model
      const checks=original?0:overlap?8:2
      failures[arm]={states:n,checks,views:n,beam:original?0:generated?beam:model,other:overlap?helpers:0,events:0,economy:0,activity:0,samples:overlap?2:0}
      assert.deepEqual([p.recording,p.read,p.registry,+p.check_fail],[s.recording,original?'RR':generated?'GG':'GR','5334',checks],'reader identity')
      for(const k of ['clean','army','ids','state','checks','views','entries','events','activity'])hex(p[k])
      assert.equal(p.clean,p.army,'army parity')
      assert.equal(p.clean,p.ids,'ID parity')
      assert.equal(p.clean,sha([p.state,p.checks,p.views,p.entries,''].join('\n')),'native digest')
      if(delay){
        hex(p.prefix)
        assert.equal(p.prefix,pass('short',arm).prefix,'same prefix')
        if(arm==='empty')assert.equal(p.clean,pass(id,'control').clean,'empty mount')
      }else assert.equal(p.prefix,'-')
      assert.deepEqual([+o.order,+o.first_move,+o.last_move,+o.first_build,+o.accepted],[request,53,last,building,1],'active command')
      if(delay)assert(+o.last_move<request,'motion after order')
      for(const k of ['first_focus','factory','helper_2','helper_3'])assert.equal(+o[k],birth,'birth')
      assert.deepEqual([+o.prior_beams,+o.prior_beam_fail],[10,original||id==='long'?0:10],'beam before birth')
      assert.deepEqual([+o.birth_fail,+o.first_seen,+o.first_fail,+o.helper_rows,+o.helper_fail],[overlap?2:0,birth+1,overlap?2:0,helpers,overlap?helpers:0],'helper observations')
      for(const key of ['clean','army','ids']){
        const w=warning(id,arm,key)
        assert.deepEqual([+w.previous,+w.current,+w.checks_before,+w.checks_after,+w.added,+w.removed,+w.status],[7,7+checks,0,checks,0,0,+!!checks],'warning agreement')
      }
    }
    for(const [i,base] of arms.entries())for(const arm of arms.slice(i+1)){
      const entries=data.entries.filter(x=>x.case===id&&x.baseline===base&&x.arm===arm)
      seen+=entries.length
      for(const e of entries){
        assert.equal(e.lane,'e','entity lane')
        assert.equal(e.stream,e.entity==='50000000'?'beam':'other')
        assert(['00000002','00000003','50000000'].includes(e.entity),'entity')
        assert.equal(+e.first,e.stream==='beam'?55:birth,'entry onset')
        assert(+e.last<=stop&&+e.last- +e.first+1===+e.count,'entry interval')
      }
      for(const stream of streams){
        const d=delta(id,base,arm,stream)
        counts(d,stop)
        assert.equal(+d.prior,failures[base][stream],'prior total')
        assert.equal(+d.next,failures[arm][stream],'new total')
        const expected={states:stop+1,views:stop+1,checks:Math.floor(stop/50)+1,samples:delay?4:5,economy:stop-29,events:10}
        if(stream in expected)assert.equal(+d.rows,expected[stream],'row count')
        if(stream==='beam'||stream==='other'){
          const listed=entries.filter(e=>e.stream===stream)
          assert.equal(listed.reduce((n,e)=>n+ +e.count,0),+d.direct,'entry count')
        }
        if(base==='G1'&&arm==='G4')assert.equal(+d.direct,0,'static comparison')
        if(base.startsWith('G')&&stream==='other')assert.equal(+d.direct,0,'same helper updates')
        if(base==='control'&&+d.next)assert.equal(+d.first_next,({checks:100,other:birth,samples:birth+1})[stream]??55,'onset')
        const field={states:'state',checks:'checks',views:'views',events:'events'}[stream]
        if(field)assert.equal(+d.direct===0,pass(id,base)[field]===pass(id,arm)[field],'digest agreement')
      }
      let direct=0
      for(let beat=0;beat<=stop;beat+=50){
        const r=check(id,base,arm,beat)
        const fail=x=>+(beat>=100&&beat<100+50*failures[x].checks)
        assert.deepEqual([+r.prior,+r.next],[fail(base),fail(arm)],'scheduled failures')
        const differs=fail(base)!==fail(arm)
        const sameFailureChanged=fail(base)&&fail(arm)&&beat<=150&&base!=='G1'
        assert.equal(+r.direct,Number(differs||sameFailureChanged),'check changes')
        direct+=+r.direct
      }
      assert.equal(direct,+delta(id,base,arm,'checks').direct)
    }
  }
  assert.deepEqual(Object.values(data).map(r=>r.length),[7,5,22,22,450,seen,630,66],'full coverage')
  if(folder)upstream(data,folder)
  return data
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  validate(text,process.argv[2])
  console.log('Verified 22 arms, 66 replay passes, 50 pairs, 450 comparisons and 630 scheduled checks.')
}
