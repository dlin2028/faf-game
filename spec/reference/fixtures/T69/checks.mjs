import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export const hash=data=>createHash('sha256').update(data).digest('hex')

export function checkReceipt(meta) {
  assert.equal(hash(JSON.stringify(meta)),'6045a7c09e3ec72de3277f0ca5b4427017e7bec993a53649774c9cc9075781aa',
    'Unexpected T69 recording or tool receipt')
}

export function advanceLimit(end) {
  assert.ok(Number.isSafeInteger(end) && end>=0)
  return 50*(Math.floor(end/50)+1)
}

export function requireLab() {
  assert(!existsSync(resolve(import.meta.dirname,'../../../BASE.sha256')),
    'Use a private copy outside the project fixtures as described in reproduce.md')
}

export function scan(raw,start) {
  assert(Number.isSafeInteger(start)&&start>0)
  let n=0
  const reports=[]
  let op
  for(let i=start;i<raw.length;){
    assert(i+3<=raw.length)
    op=raw[i]
    const len=raw.readUInt16LE(i+1)
    assert(i+len<=raw.length)
    if(i===start) {
      assert.equal(op,1)
      assert.equal(len,4)
      assert.equal(raw[i+3],0)
    } else if(op===0){
      assert.equal(len,7)
      assert.equal(raw.readUInt32LE(i+3),1)
      n++
    } else {
      assert.equal(op,3,'Unexpected command')
      assert.equal(len,23)
      const beat=raw.readUInt32LE(i+19)
      const digest=raw.subarray(i+3,i+19).toString('hex')
      assert.equal(beat,reports.length*50,'Report order')
      assert(n>=beat&&n-beat<=127&&(!reports.length?n===0:true))
      reports.push({beat,priorAdvances:n,digest})
    }
    i+=len
  }
  assert.equal(op,0,'No final advance')
  assert(reports.length>0)
  return {n,reports}
}

export function analyze({n,reports},end,live,reader) {
  assert(Number.isSafeInteger(end)&&end>0&&n>=end+1&&n<=end+99)
  const q=Math.floor(end/50)*50
  assert.equal(live.length,1+q/50)
  assert.equal(reader.length,1+Math.floor((end+2)/50))
  assert.deepEqual(reader.slice(0,live.length),live)
  const lags=[]
  for(const [i,r] of reports.entries()){
    assert.equal(r.beat,50*i)
    assert(Number.isInteger(r.priorAdvances)&&r.priorAdvances<n)
    if(i>0)assert(reports[i-1].priorAdvances<=r.priorAdvances)
    const lag=r.priorAdvances-r.beat
    assert(lag>=0&&lag<=127&&(i>0||lag===0))
    lags.push(lag)
    assert.match(r.digest,/^[a-f0-9]{32}$/)
    if(i<reader.length)assert.equal(r.digest,reader[i])
  }
  const last=reports.at(-1)
  const delta=reports.length-live.length
  assert([-1,0,1].includes(delta),'Outside the observed defect family')
  const status=['missing','pass','extra'][delta+1]
  assert.equal(last.beat,q+delta*50)
  const issue=delta>0?last.beat:delta<0?q:null
  return {end,advances:n,q,status,live:live.length,covered:Math.min(live.length,reports.length),
    reports:reports.length,last:last.beat,prior:last.priorAdvances,
    issue:issue??'-',producer:live[issue/50] && issue!==null ? live[issue/50]:'-',
    reader:issue===null?'-':reader[issue/50]??'-',recorded:delta>0?last.digest:'-',
    max_lag:Math.max(...lags),same:lags.filter(l=>l===0).length,lags:lags.join(',')}
}

export function tsv(rows) {
  const keys=Object.keys(rows[0])
  const lines=rows.map(row=>{
    assert.deepEqual(Object.keys(row),keys)
    const values=Object.values(row)
    assert(values.every(v=>v!=null&&String(v).length&&!/[\t\r\n]/.test(String(v))))
    return values.join('\t')
  })
  return [keys.join('\t'),...lines].join('\n')+'\n'
}
