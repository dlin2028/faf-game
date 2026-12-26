import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../../audit.mjs'

const raw = name => readFileSync(new URL('../../'+name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const table = path => records(raw('fixtures/'+path+'.tsv'),path)
const revision = table('T17/revision/native')
const sum = (rows,key) => rows.reduce((v,r)=>v+Number(r[key]),0)
const omitProvider = ({provider,...sample}) => sample
const split = (rows,key) => rows.filter(r=>r.provider===key).map(omitProvider)

for (const [id,count,events,pairs] of [['T17',12,89,88],['T19',4,32,32]]) {
  test(id+' separates the creation count and the two-frame samples',()=>{
    const rows=table(id+'/results')
    assert.equal(rows.length,count)
    assert.equal(sum(rows,'ref_shots'),events)
    const grouped=Object.fromEntries(['states','checks','health','flights','targets','receipts'].map(name=>{
      const group=Object.groupBy(table(id+'/'+name),r=>r.case)
      assert.deepEqual(Object.keys(group).sort(),rows.map(r=>r.case).sort())
      return [name,group]
    }))
    let complete=0
    for(const row of rows) {
      const key=row.case
      assert.equal(row.first_state,row.first_entry)
      assert.equal(row.first_state,row.first_view)
      for(const [name,first,step] of [['states',row.first_state,1],['checks',row.first_check,50]]) {
        const entries=grouped[name][key]
        assert.equal(entries.length,Math.floor(110/step)+1)
        for(const [i,sample] of entries.entries()) assert.equal(+sample.beat,i*step)
        assert.equal(entries.find(x=>x.reference!==x.replacement)?.beat??'-',first)
      }
      const health=grouped.health[key]
      const hp=split(health,'reference')
      assert.deepEqual(hp,split(health,'replacement'))
      assert.equal(row.first_hp,'-')
      assert.equal(hp.at(-1).health,row.ref_final_hp)
      assert.equal(row.ref_final_hp,row.new_final_hp)
      assert.equal(hp.filter((x,i)=>i&&+x.health<+hp[i-1].health).length,+row.ref_losses)
      assert.equal(row.ref_losses,row.new_losses)
      assert.equal(row.ref_shots,row.new_shots)
      const samples=grouped.flights[key]
      const a=split(samples,'reference'), b=split(samples,'replacement')
      const shots=+row.ref_shots-Number(id==='T17'&&key==='farright1')
      assert.equal(a.length,2*shots)
      assert.equal(b.length,a.length)
      let exact=0
      for (let i=0;i<shots;++i) {
        for(const trial of [a,b]) {
          const frames=trial.slice(2*i,2*i+2)
          assert.deepEqual(frames.map(r=>+r.shot),[i+1,i+1])
          assert.deepEqual(frames.map(r=>+r.frame),[0,1])
          assert.equal(+frames[1].tick,+frames[0].tick+1)
          assert.ok(+frames[1].tick<=110)
        }
        const range=xs=>JSON.stringify(xs.slice(2*i,2*i+2))
        if(range(a)===range(b)) exact++
      }
      const change=revision.find(x=>x.case===key&&x.plate===id)
      assert.equal(+change.shots,shots)
      assert.equal(+change.prior_exact,exact)
      complete+=shots
    }
    assert.equal(complete,pairs)
  })
}

test('flight totals and identified increases in peak error survive the revision',()=>{
  for(const {path,bytes,sha256} of table('T17/revision/pins').filter(x=>x.path.startsWith('fixtures/'))) {
    const input=raw(path)
    assert.equal(Buffer.byteLength(input),+bytes,path)
    assert.equal(createHash('sha256').update(input).digest('hex'),sha256,path)
  }
  assert.equal(revision.length,22)
  assert.deepEqual(['shots','prior_exact','clevis_exact'].map(k=>sum(revision,k)),[168,57,80])
  assert.deepEqual(revision.filter(r=>+r.clevis_worst>+r.prior_worst).map(r=>r.plate+'/'+r.case).sort(),
    ['T17/farleft1','T19/oblique1','T19/west1'])
})
