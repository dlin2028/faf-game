import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { table } from '../../tools/differential/tables.mjs'

const fixture=p=>new URL('../../spec/reference/fixtures/'+p,import.meta.url)
const json=url=>JSON.parse(readFileSync(url,'utf8'))
const sum=(rows,key)=>rows.reduce((n,row)=>n+Number(row[key]),0)
const manifest=edition=>json(new URL('../../spec/forms/sim-'+edition+'/edition.json',import.meta.url)).manifest_sha256

export function differentialLedger(set,edition){
  const rows=name=>table(fixture(set+'/'+name+'.tsv'))
  const report=json(fixture(set+'/sim-'+edition+'.json'))
  function checkTrials(previous){
    const cases=rows('recordings'),summary=report.comparison
    const index=new Map(cases.map(r=>[r.id,r]))
    assert.equal(report.pin,manifest(edition))
    assert.equal(report.prior,manifest(edition-1))
    assert.equal(index.size,cases.length)
    assert.equal(cases.length,summary.trials)
    assert.equal(summary.paired*2,summary.trials)
    assert.equal(report.delta.nonNeutral+report.delta.incomplete,0)
    const preceding=table(fixture(previous+'/recordings.tsv'))
    for(const p of preceding){
      const r=index.get(p.id)
      assert(r,p.id)
      for(const k of ['scriptSHA256','replaySHA256','cap','states','checks','stored','missing','entries']){
        assert.equal(r[k],p[k],p.id+' '+k)
      }
    }
    assert.equal(sum(cases,'checks')-sum(cases,'stored'),summary.missingReports)
    const groups=rows('comparison')
    assert.equal(groups.at(-1).through,'all')
    for(const g of groups){
      const batch=g.through==='all'?cases:cases.filter(r=>r.set===g.through)
      assert.equal(batch.length,+g.jobs)
      for(const k of ['states','checks','entries','live','ordered','strict']){
        assert.equal(sum(batch,k),+g[k],g.through+' '+k)
      }
    }
    const all=groups.at(-1)
    assert.equal(+all.live,summary.matchedLive)
    assert.equal(+all.ordered,summary.matchedEvents)
    assert.equal(+all.strict,summary.strict)
    assert.equal(rows('operations').length,675)
    return cases
  }
  function checkTransport(){
    const totals=json(fixture(set+'/verified-totals.json')),ordinary=rows('unique-ordinary')
    assert.equal(totals.pin,report.pin)
    assert.equal(new Set(ordinary.map(r=>r.recordingSHA256)).size,69)
    assert.equal(ordinary.length,69)
    assert(ordinary.every(r=>r.liveExact==='1'))
    const fields=['states','checks','views','entries','markers']
    assert.deepEqual(fields.map(k=>sum(ordinary,k)),[31809,690,31809,387534,546])
    for(const k of fields)assert.equal(sum(ordinary,k),totals.uniqueOrdinary[k])
    const observers=['a','mixed','release'].map(k=>totals[k+'-observer'])
    assert.equal(sum(observers,'completed'),20)
    assert.deepEqual(observers.map(x=>x.observations.points),[1879,546,1960])
    assert.deepEqual(observers.map(x=>x.observations.births),[22,21,29])
    for(const {observations:o} of observers){
      assert.equal(o.diffPoints+o.extraPoints+o.diffBirths+o.extraBirths,0)
      assert.equal(o.refPoints,o.points)
      assert.equal(o.refBirths,o.births)
    }
  }
  return {report,rows,checkTrials,checkTransport}
}
