import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function table(name) {
  const [header,...rows]=readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)
  const keys=header.split('\t')
  return rows.map(row=>{
    const fields=row.split('\t')
    assert.equal(fields.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}

const order=['dpassive','dsingle','da100','da113','db100','db113','pquiet','pqueue']
const arms=['reference','empty','group','child','both']
const recordings=table('recordings'), cases=recordings.map(x=>x.case)
const timing=table('timing'), readings=table('readings'), windows=table('windows')
const one=(rows,predicate)=>{
  const matches=rows.filter(predicate)
  assert.equal(matches.length,1)
  return matches[0]
}
const reader=(version,id,role)=>one(readings,x=>x.version===version&&x.case===id&&x.role===role)
const numbers=s=>s==='-'?[]:s.split(',').map(Number)

test('the recorded report positions fit the checksum schedule',()=>{
  assert(cases.length>=4)
  assert.deepEqual(cases,order.slice(0,cases.length))
  assert.equal(new Set(recordings.map(r=>r.capture_sha256)).size,cases.length)
  assert.equal(readings.length,3+cases.length*10)
  for(const r of recordings){
    for(const [name,value] of Object.entries(r))if(name.endsWith('_sha256'))assert.match(value,/^[a-f0-9]{64}$/)
    assert.notEqual(r.script_sha256,r.observed_sha256)
    const pos=numbers(r.report_positions),stop=r.case.startsWith('p')?360:160
    assert.equal(pos.length,Math.floor(stop/50)+1)
    assert.equal(pos[0],0)
    pos.forEach((at,i)=>assert(at>=50*i&&at<+r.advances&&(!i||at>=pos[i-1])))
    for(const a of readings.filter(x=>x.case===r.case)){
      assert.equal(+a.states,+r.advances+3)
      assert(+a.views>=+a.states&&+a.states>stop)
      assert.equal(+a.checks,Math.ceil(+a.states/50))
      assert.equal(+a.exit,Number(+a.mismatches>0))
    }
  }
})

function validateWindows(rows){
  assert.equal(rows.length,cases.length*10+14)
  const keys=new Set()
  for(const row of rows){
    const get=role=>role.startsWith('v1-')?reader('v1',row.case,role.slice(3)):reader(row.version,row.case,role)
    const l=get(row.left),r=get(row.right)
    const key=[row.version,row.case,row.relation,row.left,row.right].join(' ')
    assert(!keys.has(key))
    keys.add(key)
    assert.equal(+row.shared_views,Math.min(+l.views,+r.views))
    for(const [side,run] of [['left',l],['right',r]]){
      const extra=+row[side+'_extra_views'],entries=+row[side+'_extra_entries']
      assert.equal(+row.shared_views+extra,+run.views)
      assert.equal(+row[side+'_shared_entries']+entries,+run.entries)
      assert(extra>=0&&entries>=0)
      if(extra===0)assert.equal(entries,0)
    }
    if(row.relation!=='reference'||row.case!=='pqueue')assert.equal(row.left_shared_entries,row.right_shared_entries)
  }
  for(const id of cases)for(const arm of arms){
    assert(keys.has('v2 '+id+' observer '+arm+' '+arm+'-observed'))
    assert(keys.has('v2 '+id+' reference reference '+arm))
  }
  for(const older of ['reference','reference-observed','empty'])for(const later of ['reference','reference-observed','empty','empty-observed'])
    assert(keys.has('v2 dpassive external v1-'+older+' '+later))
  const failed=one(rows,x=>x.relation==='rejected')
  assert.deepEqual([failed.version,failed.left,failed.right,failed.shared_views,failed.left_shared_entries,failed.right_extra_views,failed.right_extra_entries],
    ['v1','reference','empty','173','663','1','4'])
}
test('the original rejection stays distinct from every shared interval',()=>{
  validateWindows(windows)
  const copy=structuredClone(windows)
  copy.find(x=>x.relation==='rejected').right_extra_views='0'
  assert.throws(()=>validateWindows(copy))
})

function validateTiming(rows){
  assert.equal(rows.length,cases.length*arms.length)
  for(const id of cases)for(const arm of arms){
    const t=one(rows,r=>r.case===id&&r.arm===arm)
    const split=id.startsWith('p')?'113':id.slice(2).match(/^\d+$/)?.[0]??'-'
    const children=id.startsWith('p')?14:5
    const change=split!=='-'&&['group','child','both'].includes(arm)
    const group=['group','both'].includes(arm)?'G':'R',child=['child','both'].includes(arm)?'G':'R'
    const reads=id==='dpassive'?group+'--':id==='dsingle'?'-'+child+'-':group+child.repeat(children===5?2:3)
    assert.equal(t.reads,reads)
    assert.equal(+t.stop,children===5?160:360)
    assert.equal(+t.ticks,+t.stop-9)
    assert.equal(t.split,split)
    assert.equal(t.order_tick,split)
    assert.equal(+t.created,split==='-'?0:children)
    for(const suffix of ['','-observed']){
      const r=reader('v2',id,arm+suffix)
      assert.equal(r.reads,reads)
      assert.equal(+r.mismatches,numbers(t.checks).filter(k=>k<=+t.stop).length)
    }
    if(id==='pqueue'){
      assert.equal(+t.requests,children)
      assert.equal(t.removal_credit,'matched')
      assert.equal(+t.left,0)
      if(change)assert(t.lanes.split(',').some(s=>/^e2\/113\/[1-9]\d*$/.test(s)))
      continue
    }
    assert.equal(t.states,change?split:'-')
    assert.equal(t.packets,t.states)
    assert.equal(t.checks,change&&split==='100'?'100':'-')
    assert.equal(t.lanes,change?'e2/'+split+'/'+children:'-')
    for(const k of ['army','inventory','offers','actions','payment','stores','moved','worked','removal_credit'])assert.equal(t[k],'-')
    for(const k of ['requests','mass','energy'])assert.equal(+t[k],0)
    assert.equal(+t.left,split==='-'?1:children)
  }
}
test('changing split time moves the update and can miss the checksum',()=>{
  validateTiming(timing)
  for(const [k,value] of [['states','100'],['checks','113'],['reads','RRR'],['payment','113'],['ticks','150']]){
    const copy=structuredClone(timing)
    copy.find(t=>t.case==='da113'&&t.arm==='child')[k]=value
    assert.throws(()=>validateTiming(copy))
  }
})
test('credit evidence requires a measured queue and paired removal ticks',()=>{
  const rows=table('removals')
  assert.equal(rows.length,cases.includes('pqueue')?5:0)
  for(const r of rows){
    const erasures=numbers(r.erasures)
    assert.equal(erasures.length,14)
    assert.deepEqual(numbers(r.inventory),erasures)
    assert.deepEqual(numbers(r.credit),erasures.map(k=>k+1))
  }
})
