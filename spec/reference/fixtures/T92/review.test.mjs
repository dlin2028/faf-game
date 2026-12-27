import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const order='B T P X D G Y GY W DW B2 DW2 D2 W2 R B3 R2 XDW'.split(' ')
const lanes=[...'cuendx']
function table(name) {
  const raw=readFileSync(new URL('results-'+name+'.tsv',import.meta.url),'utf8')
  const [header,...rows]=raw.replace(/\r?\n$/,'').split(/\r?\n/)
  const fields=header.split('\t')
  assert.equal(new Set(fields).size,fields.length)
  return rows.map(line=>{
    const values=line.split('\t')
    assert.equal(values.length,fields.length)
    return Object.fromEntries(fields.map((f,i)=>[f,values[i]]))
  })
}
function byKey(name) {
  const rows=table(name)
  assert.deepEqual(rows.map(r=>r.key),order)
  return Object.fromEntries(rows.map(row=>[row.key,row]))
}
const inputs=byKey('inputs'),runs=byKey('runs'),coverage=byKey('coverage'),nav=byKey('navigation')
const pairs=table('pairs'),first=table('first')
const sum=(rows,key)=>rows.reduce((n,row)=>n+Number(row[key]),0)
function partition(data,column,classes){
  const groups=Object.groupBy(order,k=>data[k][column])
  assert.deepEqual(Object.values(groups).map(keys=>keys.join(' ')).sort(),classes.toSorted(),column)
}
const hash=/^[0-9a-f]{64}$/

test('T92 retains only the specified input combinations',()=>{
  for(const key of order){
    const {arm,...files}=inputs[key]
    assert.equal(arm,key.replace(/\d$/,''))
    for(const field of ['manifest','match','terrain','save','scenario','script'])assert.match(files[field],hash)
    assert.equal(files.manifest,inputs[arm].manifest)
  }
  for(const field of ['match','scenario','script'])partition(inputs,field,[order.join(' ')])
  partition(inputs,'terrain',['B T X Y B2 R B3 R2','P','D D2','G GY','W W2','DW DW2 XDW'])
  partition(inputs,'save',['B T P D G W DW B2 DW2 D2 W2 B3','X XDW','Y GY','R R2'])
})

test('T92 counts raw records, zero and delayed reports, live samples and tails separately',()=>{
  for(const key of order){
    const r=runs[key],v=coverage[key]
    assert.match(r.recording,hash)
    assert.equal(+r.bytes,1931+4+2*23+7*r.advances)
    assert.deepEqual([r.source,r.offset0,r.prior0],['0','1935','0'])
    assert.equal(+r.offset50,1935+23+7*r.prior50)
    assert.equal(+r.lag50,r.prior50-50)
    assert(+r.lag50>=10&&+r.lag50<=15)
    assert(+r.advances>=76&&+r.advances<=89)
    assert.deepEqual([r.warningsServer,r.warningsReader],['7','7'])
    assert.equal(+r.operations,Number(r.stats)+20+4786+9577)
    assert.deepEqual([r.uniqueOperations,r.positive,r.positiveFiles],['19007','9577','4985'])
    assert.deepEqual([+v.states,+v.packets,+v.entries,+v.checks],[76,76,287,2])
    assert.deepEqual(lanes.map(l=>+v[l]),[17,1,193,76,0,0])
    assert.equal(+v.tailStates,+r.advances+3-76)
    assert.equal(+v.tailEntries,5*v.tailPackets)
    assert.deepEqual(lanes.map(l=>+v['tail_'+l]),[0,0,4*v.tailPackets,+v.tailPackets,0,0])
    for(const field of ['statesSHA256','viewsSHA256','entriesSHA256'])assert.match(v[field],hash)
  }
  const all=Object.values(coverage)
  assert.deepEqual(['states','checks','entries','tailStates','tailPackets','tailEntries'].map(k=>sum(all,k)),[1368,36,5166,135,172,860])
  assert.equal(new Set(Object.values(runs).map(r=>r.recording)).size,14)
  assert.equal(runs.B2.recording,runs.R.recording)
  assert.notEqual(runs.B2.state0,runs.R.state0)
})

test('T92 navigation counters distinguish the flooded remote patch',()=>{
  for(const key of order){
    const flooded=['DW','DW2','XDW'].includes(key)
    const flat='1/1860/256/0/0'
    const waterAccess=flooded?flat:'0/0/0/0/0'
    assert.deepEqual(nav[key],{key,Air:flat,Amphibious:waterAccess,Hover:waterAccess,Land:flooded?'1/2816/336/40/40':flat,Water:'0/960/0/0/256'})
  }
})

test('T92 has distinct initial, final, published view and scheduled check partitions',()=>{
  const stable='B T P D Y W B2 D2 W2 B3'
  const initial=[stable,'G GY','X','DW DW2','R R2','XDW']
  const packets=['B T P D Y W DW B2 DW2 D2 W2 B3','G GY','X XDW','R R2']
  const end=['B T P D Y W DW B2 DW2 D2 W2 R B3 R2','G GY','X XDW']
  partition(runs,'state0',initial)
  partition(coverage,'statesSHA256',initial)
  partition(coverage,'viewsSHA256',packets)
  partition(coverage,'entriesSHA256',packets)
  partition(runs,'state75',end)
  partition(runs,'check0',[order.join(' ')])
  partition(runs,'check50',end)
})

test('T92 compares every live key and preserves both values at the first difference',()=>{
  const unchanged='B-T B-P B-D B-Y B-W G-GY D-W B-B2 DW-DW2 D-D2 W-W2 B2-D2 B2-W2 B-B3 R-R2'.split(' ')
  const stateOnly='B-DW D-DW W-DW B2-DW2 D2-DW2 W2-DW2 X-XDW'.split(' ')
  const resource=['B-R','B3-R2']
  const persistent='B-X B-G B-GY D-G Y-G Y-GY X-G'.split(' ')
  const id=r=>r.left+'-'+r.right
  assert.deepEqual(pairs.map(id).sort(),[...unchanged,...stateOnly,...resource,...persistent].sort())
  assert.equal(first.length,50)
  for(const p of pairs){
    const k=id(p), a=runs[p.left], b=runs[p.right]
    const full=persistent.includes(k),mass=resource.includes(k),one=mass||stateOnly.includes(k)
    const army=k==='B-X'||k==='X-G'
    const rows=first.filter(r=>id(r)===k)
    assert.deepEqual([+p.states,+p.packets,+p.checks,+p.army],[full?76:+one,full?76:+mass,+full,army?76:0])
    assert.deepEqual([+p.widths,+p.missing,+p.extra,+p.changed],[0,0,0,full?121:+mass])
    for(const lane of lanes){
      assert.equal(+p['packets_'+lane],lane==='e'?+p.packets:0)
      assert.equal(+p['entries_'+lane],lane==='e'?+p.changed:0)
    }
    const expected=[]
    if(full||one)expected.push(['state','-',0,full?75:0])
    if(army)expected.push(['army','-',0,75])
    if(full||mass)expected.push(['lane','e',0,full?75:0])
    if(full)expected.push(['entry_e','00000000',0,75],['entry_e','10000000',31,75],['check','-',50,50])
    if(mass)expected.push(['entry_e','2ff00000',0,0])
    assert.deepEqual(rows.map(r=>[r.stream,r.key,+r.first,+r.last]),expected)
    for(const r of rows){
      assert.equal(+r.count,1+(r.last-r.first))
      assert.notEqual(r.before,r.after)
      for(const value of [r.before,r.after])assert.match(value,r.stream==='check'?/^[0-9a-f]{32}$/:/^[0-9a-f]{16}$/)
      if(r.stream==='state')assert.deepEqual([r.before,r.after],[a.state0,b.state0])
      if(r.stream==='check')assert.deepEqual([r.before,r.after],[a.check50,b.check50])
    }
  }
})
