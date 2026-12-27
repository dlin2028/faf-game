import assert from 'node:assert/strict'
import test from 'node:test'
import {loadSeries,verifySeries} from '../T52/verify.mjs'

const prior=loadSeries(new URL('../T81/',import.meta.url))
const data=loadSeries(import.meta.url)
const sum=(rows,key)=>rows.reduce((s,r)=>s+Number(r[key]),0)
const values=(row,keys)=>keys.map(k=>row[k])

function verify(d) {
  assert.deepEqual(verifySeries(d,32,prior.fresh),{
    games:54, armies:277, winners:{2:53,3:1}, passed:48, incomplete:6, boundary:0,
    states:620096, checks:12430, reports:12426, covered:12425, frames:620204, built:85217,
    changedWinner:0, changedEnd:1,
  })
  const {fresh,runs,outcome,compare,armies}=d
  const sizes={same:0,advances:0,reports:0,both:0}
  const gains=[], failures=[], beyondPrior=[]
  let movedAtSameSize=0
  const files=['lanes_bytes','lanes_sha256','dump_bytes','dump_sha256','sync_bytes']
  const timing=['report_lag_max','same_beat_reports','last_report_after']
  for(const [i,r] of fresh.entries()){
    const id=r.case, p=prior.fresh[i], old=prior.outcome[i], o=outcome[i]
    const run=runs[i], before=prior.runs[i], c=compare[i]
    assert.deepEqual([p.case,old.case,before.case,old.capture_sha256],[id,id,id,p.replay_sha256])
    const advances=+r.advances-p.advances, reports=+r.reports-p.reports
    assert.equal(+o.capture_bytes-old.capture_bytes,7*advances+23*reports,id+' size')
    if(advances && reports)sizes.both++
    else if(advances)sizes.advances++
    else if(reports)sizes.reports++
    else {
      sizes.same++
      if(run.last_report_after!==before.last_report_after)movedAtSameSize++
    }
    assert.notDeepEqual(values(run,timing),values(before,timing),id+' timing')
    if(r.verdict!==p.verdict){
      gains.push([id,p.missing,r.verdict,advances,+run.last_report_after])
      if(+run.last_report_after>=+p.advances)beyondPrior.push(id)
    }
    if(r.verdict!=='pass')failures.push([id,r.missing,r.extra,+run.last_report_after])
    const first=c.first_state
    assert.equal(c.first_check,first==='-'?'-':String(50*Math.ceil(+first/50)),id+' schedule')
    if(id==='A29'){
      assert.deepEqual([+p.last,+r.last,r.winner,+first],[45127,49427,'3',14400])
      assert.deepEqual([+c.changed_states,+c.changed_checks],[+c.live_states-first,+c.live_checks-first/50])
      assert.deepEqual([+c.new_states_only,+c.new_checks_only],[4300,86])
      assert.deepEqual([p.built,r.built],[
        '1111,619,643,608,483,559,604,465','1174,497,656,705,597,468,604,391',
      ],'A29 builds')
      for(const k of files)assert.notEqual(o[k],old[k],k)
      assert.deepEqual([advances,reports,+o.capture_bytes-old.capture_bytes],[4307,86,32127])
    }else{
      assert.deepEqual([first,r.last,r.built],['-',p.last,p.built],id)
      assert.deepEqual(values(o,files),values(old,files),id+' reader files')
    }
  }
  assert.deepEqual(sizes,{same:34,advances:14,reports:1,both:5})
  assert.equal(movedAtSameSize,24)
  assert.equal(sum(outcome,'capture_bytes')-sum(prior.outcome,'capture_bytes'),33012)
  assert.deepEqual(gains,[
    ['A35','10350','pass',11,10353],['A17','10750','pass',11,10755],
    ['A46','9450','pass',0,9465],['A04','7900','pass',11,7905],['A42','9350','pass',11,9353],
  ],'recovered reports')
  assert.deepEqual(beyondPrior,['A17'])
  assert.deepEqual(failures,[
    ['A48','13150','-',13103],['A39','-','6700',6703],['A32','13250','-',13211],
    ['A47','6750','-',6714],['A34','10850','-',10814],['A02','13200','-',13156],
  ])
  assert.deepEqual(fresh.filter(r=>+r.tail_checks).map(r=>r.case),['A54','A39','A06','A38'])
  assert.deepEqual([sum(fresh,'advances'),sum(runs,'same_beat_reports')],[620296,723])
  assert.deepEqual(runs.filter(r=>+r.report_lag_max>=88).map(r=>[r.case,+r.report_lag_max]),[['A35',88]])
  assert.equal(armies.filter(a=>a.result==='victory 10').length,138)
  const beats=['26097','24533','49345','49397','43137','31521','33657','28305']
  assert.deepEqual(armies,prior.armies.map(a=>{
    if(a.case!=='A29')return a
    const beat=beats[+a.army-1]
    assert.notEqual(beat,a.beat)
    return {...a,beat}
  }),'army results and beats')
  const warnings=d['fresh-warnings']
  assert.deepEqual(warnings,prior['fresh-warnings'].map(w=>w.case==='A29'?{
    ...w,total:String(w.total-1),selector:'9',aiFault:'0',locationLookup:'7',
    discardedObject:'259',otherFault:'9',otherWarning:w.role==='server'?'25':'27',
  }:w),'warnings by role')
  assert.deepEqual(['server','reader'].map(role=>sum(warnings.filter(w=>w.role===role),'total')),[2023,2096])
}

test('T86 checks both T81 predictions and compares every field, army and role',()=>verify(data))
for(const [label,mutate] of [
  ['A29 size',d=>d.outcome[0].capture_bytes='372419'],
  ['A29 schedule',d=>Object.assign(d.compare[0],{first_check:'14450',changed_checks:'614'})],
  ['A29 builds',d=>d.fresh[0].built='1175,496,656,705,597,468,604,391'],
  ['army results and beats',d=>d.armies[1].beat='24534'],
  ['warnings by role',d=>Object.assign(d['fresh-warnings'][0],{selector:'10',otherFault:'8'})],
  ['recovered reports',d=>d.runs.find(r=>r.case==='A46').last_report_after='9464'],
  ['A30 reader files',d=>d.outcome[1].lanes_sha256=d.outcome[0].lanes_sha256],
]){
  test('T86 detects a change in '+label,()=>{
    const copy=structuredClone(data)
    mutate(copy)
    assert.throws(()=>verify(copy),e=>e instanceof assert.AssertionError && e.message.startsWith(label))
  })
}
