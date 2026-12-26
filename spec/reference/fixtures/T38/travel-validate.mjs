import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const source=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const sha=s=>createHash('sha256').update(s).digest('hex')
const cases=['travel','auditfour']
const tracks=['G0','G1','G2','G3']
const arms=['model',...tracks]
const pairs=arms.flatMap((a,i)=>arms.slice(i+1).map(b=>[a,b]))
const measurements=['prior','next','fixed','gained','both','changed','missing','extra']
const labels=['states','checks','views','beam','other','events','economy','activity','samples']
const totals=['rows','prior','next','exact','fixed','gained','both','changed','direct','outside']
const headers={
  receipts:'name sha256',
  passes:'case arm read registry check_fail clean army ids state checks views entries events activity recording',
  deltas:['baseline arm case stream rows',...measurements.flatMap(k=>[k,'first_'+k]),'direct exact outside'].join(' '),
  entries:'baseline arm case stream lane entity first last count',
  warnings:'case arm pass previous current checks_before checks_after added removed status',
  scheduled:'baseline arm case beat prior next direct',
  totals:['baseline arm stream',...totals].join(' ')
}
function rows(text,header){
  const [names,...lines]=text.replaceAll('\r\n','\n').trimEnd().split('\n')
  if(header)assert.equal(names,header.replaceAll(' ','\t'),'columns')
  const keys=names.split('\t')
  return lines.map(s=>{
    const v=s.split('\t')
    assert.equal(v.length,keys.length,'row width')
    return Object.fromEntries(keys.map((k,i)=>[k,v[i]]))
  })
}
function index(list,...keys){
  const map=new Map()
  for(const item of list){
    const key=keys.map(k=>item[k]).join(' ')
    assert(!map.has(key),'duplicate '+key)
    map.set(key,item)
  }
  return (...v)=>{
    const key=v.join(' ')
    assert(map.has(key),'missing '+key)
    return map.get(key)
  }
}
const sum=(list,key)=>list.reduce((n,v)=>n+Number(v[key]),0)
function numeric(v){
  assert.match(v,/^(0|[1-9]\d*)$/)
  assert(Number.isSafeInteger(+v))
}
function validateCounts(d,stop){
  for(const key of [...totals,'missing','extra'])numeric(d[key])
  assert.equal(+d.prior,+d.fixed + +d.both,'prior count')
  assert.equal(+d.next,+d.gained + +d.both,'new count')
  assert.equal(+d.exact,+d.rows - +d.next,'exact count')
  assert(+d.changed<=+d.both,'persistent failures')
  assert.equal(+d.direct,+d.fixed + +d.gained + +d.changed,'changed values')
  assert(+d.fixed + +d.next<=+d.rows)
  assert.equal(+d.missing + +d.extra,0,'missing or extra')
  for(const name of measurements){
    const first=d['first_'+name]
    assert.equal(first==='-',d[name]==='0','first '+name)
    if(first==='-')continue
    numeric(first)
    assert(+first<=stop,'change outside interval')
    if(d.stream==='checks')assert.equal(+first%50,0,'check schedule')
  }
  for(const [key,sides] of [['prior',['fixed','both']],['next',['gained','both']]]){
    const found=sides.map(n=>d['first_'+n]).filter(v=>v!=='-')
    if(found.length)assert.equal(+d['first_'+key],Math.min(...found.map(Number)),'first failure')
  }
  if(+d.changed)assert(+d.first_changed>=+d.first_both)
}

function upstream(data,folder){
  const read=(name,dir=folder)=>rows(readFileSync(join(dir,name+'.tsv'),'utf8'))
  const t30=join(folder,'../T30')
  const f8=join(folder,'../T34/f8')
  const known=Object.fromEntries(data.receipts.map(r=>[r.name,r.sha256]))
  const variants=read('variants')
  assert.deepEqual(variants.map(v=>v.arm),tracks)
  for(const v of variants){
    assert.equal(v.sha256,known[v.arm],'walk identity')
    assert.equal(v.limb_samples,'126')
    assert.equal(v.tracks,v.arm==='G1'?'6':'7')
  }
  const original=index(read('f6-passes',t30),'case','arm')
  const stored=index(read('passes',f8),'case','arm')
  const deltas=index(read('deltas',f8).filter(d=>d.baseline==='f6'),'case','arm','stream')
  const scenes=index(read('f6-scenes',t30),'case')
  for(const p of data.passes){
    assert.equal(p.recording,scenes(p.case).recording,'recording identity')
    const prior=p.arm==='control'?original(p.case,'reference'):p.arm==='model'?stored(p.case,'f8'):p.arm==='G0'?stored(p.case,'f8walk'):null
    if(prior)for(const key of ['read','registry','check_fail','clean','army','ids','state','checks','views','entries','events','activity']){
      assert.equal(p[key],prior[key],'control identity '+key)
    }
  }
  for(const d of data.deltas){
    const knownArm={model:'f8',G0:'f8walk'}[d.baseline]
    if(knownArm){
      const v=deltas(d.case,knownArm,d.stream)
      assert.equal(d.prior,v.next,'F8 mismatch count')
      assert.equal(d.first_prior,v.first_next,'F8 onset')
      assert.equal(d.rows,v.rows,'F8 coverage')
    }
  }
}
function checkSchedule(byBeat,d){
  const list=[]
  for(let i=0;i<12;i++){
    const r=byBeat(d.case,d.baseline,d.arm,50*i)
    for(const key of ['prior','next','direct'])assert(['0','1'].includes(r[key]))
    assert.equal(r.prior,String(+(i>=2&&i<=(d.baseline==='model'?3:9))),'baseline schedule')
    assert.equal(r.next,String(+(i>=2&&i<=9)),'generated schedule')
    if(r.prior!==r.next)assert.equal(r.direct,'1','different checks')
    if(r.prior==='0'&&r.next==='0')assert.equal(r.direct,'0','exact checks')
    list.push(r)
  }
  const tests={prior:r=>+r.prior,next:r=>+r.next,direct:r=>+r.direct,fixed:r=>+r.prior&&!+r.next,
    gained:r=>!+r.prior&&+r.next,both:r=>+r.prior&&+r.next,changed:r=>+r.prior&&+r.next&&+r.direct}
  for(const [key,test] of Object.entries(tests)){
    const selected=list.filter(test)
    assert.equal(selected.length,+d[key],'scheduled count')
    if(key!=='direct')assert.equal(selected[0]?.beat??'-',d['first_'+key],'scheduled first')
  }
}
export function validate(read=source,priorFolder){
  const pins=JSON.parse(read('travel-pins.json'))
  const data={}
  for(const [name,header] of Object.entries(headers)){
    const file='travel-'+name+'.tsv'
    const raw=read(file).replaceAll('\r\n','\n')
    assert.equal(sha(raw),pins[file],file+' changed')
    data[name]=rows(raw,header)
  }
  assert.equal(pins['travel-receipts.tsv'],'911673872d158a0e72b621649a604381f30c33e39a0249f7860faf9f2952c1bf','input identities')
  const pass=index(data.passes,'case','arm')
  const delta=index(data.deltas,'case','baseline','arm','stream')
  const warn=index(data.warnings,'case','arm','pass')
  const scheduled=index(data.scheduled,'case','baseline','arm','beat')
  const aggregate=index(data.totals,'baseline','arm','stream')
  index(data.entries,'case','baseline','arm','lane','entity')
  let entries=0
  const rejected=[]
  const matches=(scene,from,to,stream,n)=>{
    const listed=data.entries.filter(r=>r.case===scene&&r.baseline===from&&r.arm===to&&r.stream===stream)
    entries+=listed.length
    for(const r of listed){
      assert.equal(r.lane,'e','ordered update lane')
      assert(stream==='beam'?r.entity==='50000000':['00000002','00000003'].includes(r.entity),'entity identity')
      for(const name of ['first','last','count'])numeric(r[name])
      assert(+r.last<=560&&+r.count>0&&+r.last-+r.first+1>=+r.count)
    }
    assert.equal(sum(listed,'count'),n,'ordered entry total')
  }
  for(const scene of cases){
    const originals=pass(scene,'control')
    for(const arm of ['control',...arms]){
      const r=pass(scene,arm)
      assert.equal(r.recording,originals.recording,'recording identity')
      assert.equal(r.read,arm==='control'?'RR':arm==='model'?'GR':'GG','read origin')
      assert.equal(r.registry,'5334','registry')
      const keys=['state','checks','views','entries']
      for(const k of [...keys,'events','activity','recording'])assert.match(r[k],/^[0-9a-f]{64}$/)
      for(const k of ['events','activity'])assert.equal(r[k],originals[k],'public activity')
      const digest=sha(keys.map(k=>r[k]).join('\n')+'\n')
      assert.equal(r.check_fail,arm==='control'?'0':arm==='model'?'2':'8','native mismatches')
      for(const k of ['clean','army','ids']){
        assert.equal(r[k],digest,'reader agreement')
        const w=warn(scene,arm,k)
        assert.equal(w.status,String(+!!+r.check_fail),'native status')
        assert.equal(w.checks_after,r.check_fail)
        assert.equal(w.checks_before,'0')
        assert.equal(w.previous,'7')
        assert.equal(w.current,String(7+Number(w.checks_after)),'warnings')
        assert.equal(w.added,'0')
        assert.equal(w.removed,'0')
      }
      if(arm==='control')continue
      for(const stream of ['beam','other']){
        const c=arm==='model'?delta(scene,'model','G0',stream).prior:delta(scene,'model',arm,stream).next
        matches(scene,'control',arm,stream,+c)
      }
    }
    for(const [from,to] of pairs){
      const d=k=>delta(scene,from,to,k)
      for(const k of labels){
        const r=d(k)
        validateCounts(r,560)
        const known=delta(scene,'model',to,k)
        for(const key of ['rows','next','first_next','exact'])assert.equal(r[key],known[key],'same arm outcomes')
        if(from!=='model'){
          const prior=delta(scene,'model',from,k)
          assert.equal(r.prior,prior.next,'same baseline count')
          assert.equal(r.first_prior,prior.first_next,'same baseline onset')
        }
        if(['events','activity','economy'].includes(k))assert.equal(r.next,'0')
        assert.equal(r.outside,k==='other'?r.direct:'0','outside beam')
        if(['beam','other'].includes(k))matches(scene,from,to,k,+r.direct)
      }
      assert.equal(d('states').rows,'561')
      assert.equal(d('checks').rows,'12')
      for(const key of totals)assert.equal(d('states')[key],d('views')[key],'ordered views')
      for(const [key,k] of [['state','states'],['checks','checks'],['views','views']]){
        assert.equal(pass(scene,from)[key]===pass(scene,to)[key],d(k).direct==='0','direct stream agreement')
      }
      assert.equal(pass(scene,from).entries===pass(scene,to).entries,+d('beam').direct + +d('other').direct===0,'direct entries')
      checkSchedule(scheduled,d('checks'))
    }
  }
  for(const [from,to] of pairs)for(const stream of labels){
    const r=aggregate(from,to,stream)
    const selected=cases.map(id=>delta(id,from,to,stream))
    for(const k of totals)assert.equal(r[k],String(sum(selected,k)),'aggregate '+k)
  }
  for(const arm of tracks.slice(1)){
    const improves=cases.every(id=>{
      const states=delta(id,'G0',arm,'states'),checks=delta(id,'G0',arm,'checks')
      return states.gained==='0'&&checks.gained==='0'&&(+states.fixed>0||+checks.fixed>0)
    })
    if(!improves)rejected.push(arm)
  }
  assert.deepEqual([data.passes.length,data.deltas.length,data.warnings.length,data.entries.length,data.scheduled.length,data.totals.length],[12,180,36,entries,240,90])
  if(priorFolder)upstream(data,priorFolder)
  return {cases:cases.length,newReaders:18,validatedReaders:data.warnings.length,pairs:pairs.length,deltas:data.deltas.length,entries,scheduled:data.scheduled.length,rejected}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log('T38 travel verified',validate(source,process.argv[2]))
}
