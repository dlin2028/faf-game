import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const source=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const sha=s=>createHash('sha256').update(s).digest('hex')
const sparse=['front','idle','turnplus','turnminus','reverse','power','shift','oblique']
const scenes=[...sparse,'travel','low','auditone','audittwo','auditthree','auditfour']
const movement=id=>id==='travel'||id==='auditfour'
const measurements=['prior','next','fixed','gained','both','changed','missing','extra']
const labels=['states','checks','views','beam','other','events','economy','activity','samples']
const fields=['x','y','z','qw','qx','qy','qz']
const totals=['rows','prior','next','exact','fixed','gained','both','changed','direct','missing','extra','outside']
const headers={
  tools:'name sha256',
  passes:'case arm read registry check_fail clean army ids state checks views entries events activity packet recording series',
  deltas:['baseline case arm stream rows',...measurements.flatMap(k=>[k,'first_'+k]),'direct exact outside'].join(' '),
  entries:'baseline case arm stream lane entity first last count',
  warnings:'baseline case arm pass previous current checks_before checks_after added removed status',
  components:['baseline case beat role entry_prior entry_next entry_changed',...fields].join(' '),
  scheduled:'baseline case arm beat prior next direct',
  totals:['baseline group stream conditions',...totals].join(' ')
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
  for(const key of totals)numeric(d[key])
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
function checkOld(data,t30,t34){
  const read=(dir,name)=>rows(readFileSync(join(dir,name+'.tsv'),'utf8'))
  const f7=join(t34,'f7')
  const scene=index(read(t30,'f6-scenes'),'case')
  const against=index([...read(t30,'f6-deltas'),...read(f7,'deltas')],'case','arm','stream')
  const previous=index([...read(t30,'f6-passes').filter(p=>p.arm!=='f5'&&p.arm!=='f5walk'),...read(f7,'passes')],'case','arm')
  const before6=index(read(t34,'changes'),'case','beat','role')
  const before7=index(read(f7,'components'),'case','beat','role')
  for(const r of data.passes)for(const baseline of ['f6','f7']){
    const earlier=previous(r.case,r.arm.replace('f8',baseline))
    const original=previous(r.case,'reference')
    const id=scene(r.case)
    assert.equal(r.recording,id.recording,'recording identity')
    assert.equal(r.series,id.series)
    assert.equal(r.read,earlier.read)
    for(const name of ['events','activity'])assert.equal(r[name],original[name],'event or activity mismatch')
    for(const [metric,key] of [['states','state'],['checks','checks'],['views','views']]){
      const d=data.deltas.find(d=>d.baseline===baseline&&d.case===r.case&&d.arm===r.arm&&d.stream===metric)
      assert.equal(r[key]===earlier[key],d.direct==='0','baseline stream agreement')
      assert.equal(r[key]===original[key],d.next==='0','reference stream agreement')
    }
  }
  for(const d of data.deltas){
    const known=against(d.case,d.arm.replace('f8',d.baseline),d.stream)
    assert.equal(d.prior,known.next_count??known.next,'baseline failures')
    assert.equal(d.first_prior,known.next_first??known.first_next,'baseline onset')
    assert.equal(d.rows,known.rows,'sample count')
  }
  for(const r of data.components){
    const old=(r.baseline==='f6'?before6:before7)(r.case,r.beat,r.role)
    assert.equal(r.entry_prior,old.entry??old.entry_next)
    for(const f of fields){
      const prior=r.baseline==='f6'?Number(old[f]):+['gained','both','changed'].includes(old[f])
      assert.equal(prior,+['fixed','both','changed'].includes(r[f]),'T34 prior flag')
    }
  }
}
function checkSchedule(compare,check,stop,baseline,id,arm){
  const list=[]
  for(let beat=0;beat<=stop;beat+=50){
    const r=compare(baseline,id,arm,beat)
    for(const k of ['prior','next','direct'])assert(['0','1'].includes(r[k]))
    if(r.next!==r.prior)assert.equal(r.direct,'1','scheduled difference')
    if(r.next==='0'&&r.prior==='0')assert.equal(r.direct,'0','matching checks')
    if(baseline==='f7')assert.equal(r.next,compare('f6',id,arm,beat).next,'same F8 check')
    list.push(r)
  }
  const matches={prior:r=>+r.prior,next:r=>+r.next,direct:r=>+r.direct,
    gained:r=>!+r.prior&&+r.next,fixed:r=>+r.prior&&!+r.next,
    both:r=>+r.prior&&+r.next,changed:r=>+r.prior&&+r.next&&+r.direct}
  for(const [key,test] of Object.entries(matches)){
    const selected=list.filter(test)
    assert.equal(selected.length,+check[key],'scheduled count')
    if(key!=='direct')assert.equal(selected[0]?.beat??'-',check['first_'+key],'scheduled first')
  }
  return list.length
}
export function validate(read=source,priorT30,priorT34){
  const pins=JSON.parse(read('pins.json'))
  const data={}
  for(const [name,header] of Object.entries(headers)){
    const file=name+'.tsv'
    const raw=read(file).replaceAll('\r\n','\n')
    assert.equal(sha(raw),pins[file],file+' changed')
    data[name]=rows(raw,header)
  }
  assert.equal(pins['tools.tsv'],'10c09acfb666f28ac93c1320e6858900d49acee88c40cb0892832bba11944430','tool identity')
  const pass=index(data.passes,'case','arm')
  const compare=index(data.scheduled,'baseline','case','arm','beat')
  const delta=index(data.deltas,'baseline','case','arm','stream')
  const warnings=index(data.warnings,'baseline','case','arm','pass')
  const components=index(data.components,'baseline','case','beat','role')
  index(data.entries,'baseline','case','arm','stream','lane','entity')
  let entries=0,measurements=0,checks=0,scheduled=0
  for(const baseline of ['f6','f7'])for(const id of scenes)for(const arm of movement(id)?['f8','f8walk']:['f8']){
    const r=pass(id,arm)
    assert.equal(r.series==='hold',id.startsWith('audit'),'series')
    assert.equal(r.read,movement(id)?(arm==='f8'?'GR':'GG'):'G-','model or gait')
    assert.equal(r.registry,'5334')
    const d=k=>delta(baseline,id,arm,k)
    const stop=+d('states').rows-1
    assert.equal(+d('checks').rows,Math.floor(stop/50)+1,'check coverage')
    for(const name of labels){
      validateCounts(d(name),stop)
      for(const key of ['rows','next','first_next','exact','missing','extra'])assert.equal(d(name)[key],delta('f6',id,arm,name)[key],'F8 results across baselines')
      if(!['beam','other'].includes(name))assert.equal(d(name).outside,'0')
      if(['events','activity','economy'].includes(name))assert.equal(d(name).next,'0')
    }
    const state=d('states'),check=d('checks')
    scheduled+=checkSchedule(compare,check,stop,baseline,id,arm)
    assert.equal(r.check_fail,check.next,'check mismatches')
    for(const key of totals)assert.equal(state[key],d('views')[key],'view agreement')
    const keys=['state','checks','views','entries']
    for(const k of [...keys,'events','activity','recording'])assert.match(r[k],/^[a-f0-9]{64}$/)
    const stamp=sha(keys.map(k=>r[k]).join('\n')+'\n')
    const tested=['clean','army',...(id==='idle'?[]:['ids']),...(sparse.includes(id)?['packet']:[])]
    for(const lane of ['clean','army','ids','packet']){
      if(!tested.includes(lane)){assert.equal(r[lane],'-','scope');continue}
      assert.equal(r[lane],stamp,'ordered streams')
      const w=warnings(baseline,id,arm,lane)
      for(const k of ['previous','current','checks_before','checks_after','added','removed','status'])numeric(w[k])
      assert.equal(w.checks_before,check.prior)
      assert.equal(w.checks_after,check.next)
      assert.equal(+w.status,+!!+check.next,'verdict')
      assert.equal(+w.previous-+w.checks_before-+w.removed+ +w.added,+w.current-+w.checks_after,'warning accounting')
      assert.equal(+w.added + +w.removed,0,'new non-check warnings')
      measurements++
    }
    for(const stream of ['beam','other']){
      const changed=data.entries.filter(x=>x.baseline===baseline&&x.case===id&&x.arm===arm&&x.stream===stream)
      for(const x of changed){
        assert.equal(x.lane,'e','update lane')
        assert(stream==='beam'?x.entity==='50000000':['00000002','00000003'].includes(x.entity),'unexpected role')
        for(const k of ['first','last','count'])numeric(x[k])
        assert(+x.last<=stop&&+x.count>0&&+x.last-+x.first+1>=+x.count)
      }
      entries+=changed.length
      assert.equal(sum(changed,'count'),+d(stream).direct,'direct update count')
      assert.equal(+d(stream).outside,stream==='beam'?0:+d(stream).direct,'non-beam updates')
    }
    if(sparse.includes(id))for(const beat of [53,54,55,70,100])for(const role of ['commander','beam']){
      const c=components(baseline,id,beat,role)
      const flags=fields.map(k=>c[k])
      assert(flags.every(v=>['exact','fixed','gained','both','changed'].includes(v)),'field classification')
      if(role==='commander'||beat===53)assert(flags.every(v=>v==='exact'),'stationary control')
      for(const [key,options] of [['prior',['fixed','both','changed']],['next',['gained','both','changed']],['changed',['fixed','gained','changed']]]){
        assert.equal(c['entry_'+key],String(+flags.some(v=>options.includes(v))),'component and entry')
      }
      if(role==='beam')for(const k of ['prior','next']){
        const first=d('beam')['first_'+k]
        assert.equal(c['entry_'+k],String(+(first!=='-'&&+first<=beat)),'sparse onset')
      }
      const from6=components('f6',id,beat,role)
      for(const f of fields)assert.equal(['exact','fixed'].includes(c[f]),['exact','fixed'].includes(from6[f]),'same F8 component')
      checks++
    }
  }
  assert.deepEqual([data.passes.length,data.deltas.length,data.entries.length,data.components.length,data.warnings.length],[16,288,entries,checks,measurements])
  assert.equal(data.scheduled.length,scheduled)
  const aggregate=index(data.totals,'baseline','group','stream')
  for(const baseline of ['f6','f7'])for(const group of ['stationary','movement','paired','held','all'])for(const stream of labels){
    const row=aggregate(baseline,group,stream)
    const selected=data.deltas.filter(d=>d.baseline===baseline&&d.stream===stream&&({
      stationary:!movement(d.case),movement:movement(d.case)&&d.arm==='f8',paired:d.arm==='f8walk',held:pass(d.case,d.arm).series==='hold',all:true
    })[group])
    assert.equal(row.conditions,String(selected.length))
    for(const k of totals)assert.equal(row[k],String(sum(selected,k)),'totals '+k)
  }
  assert.equal(data.totals.length,90)
  if(priorT30||priorT34)checkOld(data,priorT30,priorT34)
  return {conditions:data.passes.length,readers:measurements/2,streams:data.deltas.length,updates:entries,comparisons:checks,scheduled,totals:data.totals.length}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log('T34 F8 verified',validate(source,process.argv[2],process.argv[3]))
}
