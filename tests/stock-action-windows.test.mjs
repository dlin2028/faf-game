import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/cases.mjs'

const root=new URL('../spec/reference/fixtures/',import.meta.url)
const rows=name=>table(new URL(name+'.tsv',root))

test('T431 retains late check gaps separately from live simulation problems',()=>{
  const coverage=rows('T431/coverage'),scores=rows('T431/sim-97')
  assert.equal(coverage.length,7)
  assert.deepEqual(scores.map(r=>r.case),coverage.map(r=>r.case))
  const total=key=>scores.reduce((n,r)=>n+Number(r[key]),0)
  assert.deepEqual(['states','checks','storedReports','referenceResults'].map(total),[145012,2906,2901,35])
  const ranges=rows('T431/sim-97-windows')
  for(const [i,r] of scores.entries()){
    assert.equal(r.recordingSHA256,coverage[i].nativeSHA256)
    assert.equal(+r.referenceEnd+1,+r.states)
    assert.equal(+r.checks,Math.floor(r.referenceEnd/50)+1)
    assert.equal(+r.storedReports,+r.checks-Number(r.missingReports!=='-'))
    for(const field of ['state','check']){
      const windows=ranges.filter(w=>w.case===r.case&&w.field===field&&w.scope==='live')
      for(const [kind,column] of [['unequal','Diff'],['missing','Missing']]){
        const count=windows.filter(w=>w.kind===kind).reduce((n,w)=>n+Number(w.count),0)
        assert.equal(count,+r[field+column])
      }
    }
  }
  assert.deepEqual(scores.filter(r=>+r.liveMatch===0).map(r=>[r.case,+r.firstState]),
    [['S37',13947],['S11',27961],['S54',22911]])
})

test('T431–435 interventions keep each recording intact and distinguish a later failure',()=>{
  const expected=[
    ['T431/trials','sink431','-',3],['T431/trials','beam98b','23046',0],
    ['T431/trials','pair431','-',4],['T431/trials','aim431','-',8],
    ['T432/trials','tail432','-',8],['T434/trials','timer434','23265',8],
    ['T434/trials','arms434','-',8],['T435/single','fold435','30262',0],
    ['T435/combined','full435','30262',0]
  ]
  for(const [name,arm,first,timed] of expected){
    const trial=rows(name).find(r=>r.layer===arm)
    const old=rows('T'+trial.source+'/sim-97').find(r=>r.case===trial.case)
    for(const key of ['recordingSHA256','manifestSHA256','states','checks','referenceEnd','referenceResults'])
      assert.equal(trial[key],old[key])
    const files=rows(name+'-files').filter(r=>r.layer===arm)
    const list=files.map(r=>[r.path,+r.bytes,r.sha256])
    assert.equal(hash('sha256',JSON.stringify(list)+'\n'),trial.deltaSHA256)
    assert.equal(files.filter(r=>+r.read).length,arm==='full435'?6:files.length)
    assert.deepEqual([trial.firstState,+trial.matchedBeatResult],[first,timed])
    if(first==='-'){
      assert.equal(trial.end,trial.referenceEnd)
      assert.deepEqual([+trial.liveMatch,+trial.sameEvents,+trial.readerStreamMatch],[1,1,1])
    }else assert(+first>+old.firstState)
  }
})

test('Screened interval measurements remain attributable to their file digests',()=>{
  for(const part of ['T431/S11-27961-pins','T431/S37-13947-receipts',
    'T431/S54-22911-pins','T431/S54-23046-receipts',
    'T432/T432-S51-measurements','T434/S50-21174-pins','T435/S30-20149-pins']){
    const pins=rows(part)
    assert(pins.length>=7)
    assert.equal(new Set(pins.map(r=>r.file)).size,pins.length)
    for(const r of pins){
      assert.match(r.file,/^[A-Za-z0-9-]+\.(tsv|md)$/)
      const data=readFileSync(new URL(part.split('/')[0]+'/'+r.file,root))
      assert.equal(data.length,+r.bytes,r.file)
      assert.equal(hash('sha256',data),r.sha256,r.file)
    }
  }
})
