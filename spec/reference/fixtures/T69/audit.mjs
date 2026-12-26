import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, checkReceipt, advanceLimit } from './checks.mjs'

export function load(dir=import.meta.dirname) {
  const file=name=>readFileSync(join(dir,name),'utf8').replaceAll('\r\n','\n')
  const meta=JSON.parse(file('summary.json'))
  checkReceipt(meta)
  const output={meta}
  for(const key of ['positions','native','warnings','outcomes']){
    const name=key+'.tsv',raw=file(name)
    assert.equal(hash(raw),meta.digests[name],name)
    const [header,...rows]=raw.trimEnd().split('\n').map(l=>l.split('\t'))
    assert.equal(header.length,new Set(header).size)
    output[key]=rows.map(row=>{
      assert.equal(row.length,header.length)
      return Object.fromEntries(header.map((k,i)=>[k,row[i]]))
    })
  }
  return output
}

const pin=s=>assert.match(s,/^[0-9a-f]{64}$/)
const sum=(rows,f)=>rows.reduce((n,r)=>n+f(r),0)
const integer=s=>{assert.match(s,/^(0|[1-9]\d*)$/);return Number(s)}
const allSame=values=>assert.equal(new Set(values).size,1)
function commandPositions(r){
  const lags=r.lags.split(',').map(integer)
  assert.equal(lags.length,integer(r.reports))
  assert.equal(lags[0],0)
  let prior=0
  for(const [i,lag] of lags.entries()){
    const n=i*50+lag
    assert(lag<=127&&n>=prior&&n<+r.advances)
    prior=n
  }
  assert.equal(prior,integer(r.prior))
  assert.equal((lags.length-1)*50,integer(r.last))
  const e=integer(r.end),n=integer(r.advances)
  assert(n>=e+1&&n<=e+99)
  pin(r.recording_sha256)
  return lags
}

function historical(r){
  const lags=commandPositions(r)
  assert.equal(+r.max_lag,Math.max(...lags))
  assert.equal(+r.same,lags.filter(x=>x===0).length)
  assert.equal(+r.q,Math.floor(+r.end/50)*50)
  assert.equal(+r.live,+r.q/50+1)
  assert.equal(+r.covered,Math.min(+r.live,+r.reports))
  pin(r.state_sha256)
  pin(r.checks_sha256)
  const count=+r.reports-Number(r.live)
  assert.equal(r.status,['missing','pass','extra'][1+count])
  if(count===0)assert.deepEqual([r.issue,r.producer,r.reader,r.recorded],['-','-','-','-'])
  else if(count<0){
    assert.equal(r.issue,r.q)
    assert.equal(r.producer,r.reader)
    assert.match(r.producer,/^[a-f0-9]{32}$/)
    assert.equal(r.recorded,'-')
  } else {
    assert.equal(+r.issue,+r.q+50)
    assert.equal(r.producer,'-')
    assert.match(r.recorded,/^[a-f0-9]{32}$/)
    assert.equal(r.reader,+r.issue<=+r.end+2?r.recorded:'-')
  }
}

function trial(r){
  const lags=commandPositions(r)
  assert.equal(+r.states,+r.end+1)
  assert.equal(+r.checks,Math.floor(+r.end/50)+1)
  assert.equal(+r.covered,Math.min(+r.reports,+r.checks))
  assert.equal(r.strict,String(+r.reports===+r.checks))
  assert.equal(r.missing,+r.reports<+r.checks?String(+r.checks*50-50):'-')
  assert.equal(r.extra,+r.reports>+r.checks?String(+r.checks*50):'-')
  const stopped=r.field==='A12'
  assert.equal(+r.tail_states,stopped?+r.advances+3-Number(r.states):2)
  assert.equal(+r.tail_checks,Math.ceil((+r.tail_states+Number(r.states))/50)-Number(r.checks))
  if(stopped)assert.equal(r.limit,r.end)
  else assert(+r.end<+r.limit)
  pin(r.states_sha256)
  pin(r.checks_sha256)
  assert.equal(+r.registry,5334)
  assert(+r.models>=2)
  assert.equal(r.commanders,stopped?'uel0001,ual0001':'uel0001,url0001')
  if(r.mode==='gate'){
    assert.equal(r.strict,'true')
    assert(lags.every(n=>n===0))
    assert(+r.advances<=advanceLimit(+r.end))
    assert(['0','1'].includes(r.waited))
  } else assert.equal(r.waited,'-')
}

export function audit({meta,positions,native,warnings,outcomes}){
  checkReceipt(meta)
  for(const [file,key] of [['moho/sim/SimDriver.cpp','driver'],['server/ServerMain.cpp','server']]){
    assert.equal(meta.sources[file],meta.tool.source[key])
    assert.notEqual(meta.tool.source[key],meta.tool.changed[key])
  }
  for(const p of meta.commandPins){
    assert.equal(p.manifest,'d79bc87db85d97dbb585e6e1aa774f94541bfa7af6ee48500d1c8e55bca13d32')
    assert.deepEqual(p.pins.map(v=>v.sha256),[
      'd7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b',
      '4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284',
      '316f493f92a8cb535d927a4b7f0cb779bf060d1ca1f7bd8b47898b2db580bcc3'
    ])
    pin(p.match)
    pin(meta.tool.binary)
    assert.notEqual(meta.tool.binary,p.pins[0].sha256)
  }
  assert.deepEqual([positions.length,native.length,warnings.length,outcomes.length],[66,24,48,3])
  const failures={}
  for(const [set,expected] of [['T52',[54,45,614148,12310,12304,12307]],['T60',[12,10,112176,2250,2250,2252]]]){
    const rows=positions.filter(r=>r.set===set)
    assert.equal(new Set(rows.map(r=>r.field)).size,rows.length)
    for(const r of rows)historical(r)
    assert.deepEqual([rows.length,rows.filter(r=>r.status==='pass').length,sum(rows,r=>+r.end+1),
      ...['live','covered','reports'].map(k=>sum(rows,r=>+r[k]))],expected)
    failures[set]=rows.filter(r=>r.status!=='pass').map(r=>r.field)
    if(set==='T60')for(const r of rows){
      const original=positions.find(p=>p.set==='T52'&&p.field===r.field)
      for(const k of ['end','state_sha256','checks_sha256'])assert.equal(original[k],r[k])
    }
  }
  assert.deepEqual(failures.T52,['A48','A35','A39','A32','A47','A02','A04','A38','A43'])
  assert.deepEqual(failures.T60,['A39','A38'])
  const modes=['pinned','off','gate']
  const limits=[49,50,51,99,100,101,575,28000]
  assert.deepEqual(native.map(r=>r.test),limits.flatMap(n=>modes.map(s=>s+'-'+n)))
  for(const [i,r] of native.entries()){
    assert.equal(r.test,r.mode+'-'+r.limit)
    assert.equal(r.field,+r.limit===28000?'A13':'A12')
    trial(r)
    for(const [j,role] of ['server','reader'].entries()){
      const m=warnings[2*i+j]
      assert.equal(m.test,r.test)
      assert.equal(m.role,role)
      assert.equal(m.archetypes,warnings[2*i].archetypes)
      assert.equal(m.preferences,'1')
      assert.equal(m.checksum,'0')
    }
  }
  for(const n of limits){
    const group=native.filter(r=>+r.limit===n)
    for(const k of ['states_sha256','checks_sha256','states','checks'])allSame(group.map(r=>r[k]))
  }
  assert.deepEqual(outcomes.map(r=>r.test),modes.map(m=>m+'-28000'))
  for(const k of Object.keys(outcomes[0]))if(k!=='test')allSame(outcomes.map(r=>r[k]))
  for(const r of outcomes){
    assert.equal(r.end,native.find(t=>t.test===r.test).end)
    assert.equal(+r.end+3,+r.frames)
    assert.equal(+r.dump_bytes,+r.sync_bytes+8*Number(r.frames))
    for(const k of ['reader_states_sha256','reader_checks_sha256','lanes_sha256','dump_sha256'])pin(r[k])
    assert.deepEqual(r.results.split(',').sort(),['defeat -10','victory 10'])
    assert(r.beats.split(',').map(integer).every(b=>b<=+r.end))
  }
  const rejected=native.filter(r=>r.strict==='false').map(r=>r.test)
  return {historicalFailures:failures,nativeRejects:rejected,gated:native.filter(r=>r.mode==='gate').length}
}

if(import.meta.main)console.log(audit(load(process.argv[2])))
