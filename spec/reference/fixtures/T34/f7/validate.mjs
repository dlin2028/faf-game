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
  deltas:['case arm stream rows',...measurements.flatMap(k=>[k,'first_'+k]),'direct exact outside'].join(' '),
  entries:'case arm stream lane entity first last count',
  warnings:'case arm pass previous current checks_before checks_after added removed status',
  components:['case beat role entry_prior entry_next entry_changed',...fields].join(' '),
  totals:['group stream conditions',...totals].join(' ')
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
  const old=index(read(t30,'f6-deltas'),'case','arm','stream')
  const previous=index(read(t30,'f6-passes'),'case','arm')
  const scene=index(read(t30,'f6-scenes'),'case')
  const priorBeam=index(read(t34,'changes'),'case','beat','role')
  for(const r of data.passes){
    const earlier=previous(r.case,r.arm.replace('7','6'))
    const original=previous(r.case,'reference')
    const id=scene(r.case)
    assert.equal(r.recording,id.recording,'recording identity')
    assert.equal(r.series,id.series)
    assert.equal(r.read,earlier.read)
    for(const name of ['events','activity'])assert.equal(r[name],original[name],'event or activity mismatch')
    for(const [metric,key] of [['states','state'],['checks','checks'],['views','views']]){
      const d=data.deltas.find(d=>d.case===r.case&&d.arm===r.arm&&d.stream===metric)
      assert.equal(r[key]===earlier[key],d.direct==='0','F6 stream agreement')
      assert.equal(r[key]===original[key],d.next==='0','reference stream agreement')
    }
  }
  for(const d of data.deltas){
    const known=old(d.case,d.arm.replace('7','6'),d.stream)
    assert.equal(d.prior,known.next_count,'F6 failures')
    assert.equal(d.first_prior,known.next_first,'F6 onset')
    assert.equal(d.rows,known.rows,'sample count')
  }
  for(const r of data.components){
    const baseline=priorBeam(r.case,r.beat,r.role)
    assert.equal(r.entry_prior,baseline.entry)
    for(const f of fields)assert.equal(Number(baseline[f]),+(['fixed','both','changed'].includes(r[f])),'T34 prior flag')
  }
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
  assert.equal(pins['tools.tsv'],'c78f5ab0cff26b98d11d2c7dc6759d89809d5772583aee5c77ec6069c3452d40','tool identity')
  const pass=index(data.passes,'case','arm')
  const delta=index(data.deltas,'case','arm','stream')
  const warnings=index(data.warnings,'case','arm','pass')
  const components=index(data.components,'case','beat','role')
  index(data.entries,'case','arm','stream','lane','entity')
  let entries=0,measurements=0,checks=0
  for(const id of scenes)for(const arm of movement(id)?['f7','f7walk']:['f7']){
    const r=pass(id,arm)
    assert.equal(r.series==='hold',id.startsWith('audit'),'series')
    assert.equal(r.read,movement(id)?(arm==='f7'?'GR':'GG'):'G-','model or gait')
    assert.equal(r.registry,'5334')
    const d=k=>delta(id,arm,k)
    const stop=+d('states').rows-1
    assert.equal(+d('checks').rows,Math.floor(stop/50)+1,'check coverage')
    for(const name of labels){
      validateCounts(d(name),stop)
      if(!['beam','other'].includes(name))assert.equal(d(name).outside,'0')
      if(['events','activity','economy'].includes(name))assert.equal(d(name).next,'0')
    }
    const state=d('states'),check=d('checks')
    assert.equal(r.check_fail,check.next,'check mismatches')
    for(const key of totals)assert.equal(state[key],d('views')[key],'view agreement')
    const keys=['state','checks','views','entries']
    for(const k of [...keys,'events','activity','recording'])assert.match(r[k],/^[a-f0-9]{64}$/)
    const stamp=sha(keys.map(k=>r[k]).join('\n')+'\n')
    const tested=['clean','army',...(id==='idle'?[]:['ids']),...(sparse.includes(id)?['packet']:[])]
    for(const lane of ['clean','army','ids','packet']){
      if(!tested.includes(lane)){assert.equal(r[lane],'-','scope');continue}
      assert.equal(r[lane],stamp,'ordered streams')
      const w=warnings(id,arm,lane)
      for(const k of ['previous','current','checks_before','checks_after','added','removed','status'])numeric(w[k])
      assert.equal(w.checks_before,check.prior)
      assert.equal(w.checks_after,check.next)
      assert.equal(+w.status,+!!+check.next,'verdict')
      assert.equal(+w.previous-+w.checks_before-+w.removed+ +w.added,+w.current-+w.checks_after,'warning accounting')
      assert.equal(+w.added + +w.removed,0,'new non-check warnings')
      measurements++
    }
    for(const stream of ['beam','other']){
      const changed=data.entries.filter(x=>x.case===id&&x.arm===arm&&x.stream===stream)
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
      const c=components(id,beat,role)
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
      checks++
    }
  }
  assert.deepEqual([data.passes.length,data.deltas.length,data.entries.length,data.components.length,data.warnings.length],[16,144,entries,checks,measurements])
  const aggregate=index(data.totals,'group','stream')
  for(const group of ['stationary','movement','paired','held','all'])for(const stream of labels){
    const row=aggregate(group,stream)
    const selected=data.deltas.filter(d=>d.stream===stream&&({
      stationary:!movement(d.case),movement:movement(d.case)&&d.arm==='f7',paired:d.arm==='f7walk',held:pass(d.case,d.arm).series==='hold',all:true
    })[group])
    assert.equal(row.conditions,String(selected.length))
    for(const k of totals)assert.equal(row[k],String(sum(selected,k)),'totals '+k)
  }
  assert.equal(data.totals.length,45)
  if(priorT30||priorT34)checkOld(data,priorT30,priorT34)
  return {conditions:data.passes.length,readers:measurements,streams:data.deltas.length,updates:entries,comparisons:checks,totals:data.totals.length}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log('T34 F7 verified',validate(source,process.argv[2],process.argv[3]))
}
