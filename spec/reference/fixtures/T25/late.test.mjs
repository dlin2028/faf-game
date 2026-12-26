import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../../audit.mjs'

const source = name => readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
const table = file => records(source(file),file)
const old = table('../T23/trials')
const paths = new Set([
  ...table('../T23/models-extra').map(x=>x.vpath),
  ...table('../T23/animation-timing').map(x=>x.vpath),
  ...table('../T23/model-queries').map(x=>x.model),
])
const files=['trials','history','observations','warnings']
const load = version => Object.fromEntries(files.map(f=>[f,table('sim-'+version+'/'+f)]))
const seats=[2,2,4,2,3,4,5,6,7,8]
const sum = (data,key) => data.reduce((n,r)=>n+Number(r[key]),0)

function previous(t,h,prefix) {
  for (const [kind,key,step] of [['state','states',1],['check','checks',50]]) {
    const n=+t[(prefix?'reader_':'')+key]
    const seen=Math.min(n,+h[key])
    const first=h[prefix+'first_'+kind]
    const changes=+h[prefix+'different_'+key]
    assert.equal(+h[prefix+'missing_'+key],n-seen)
    assert.ok(changes>=0&&changes<=seen)
    if(!changes) assert.equal(first,seen<n?String(step*seen):'-')
    else {
      assert.match(first,/^(0|[1-9]\d*)$/)
      assert.equal(+first%step,0)
      assert.ok(+first/step+changes<=seen)
    }
  }
}

function validate({trials,history,observations,warnings}) {
  assert.equal(paths.size,23)
  assert.equal(old.length,10)
  for(const list of [trials,history]) assert.deepEqual(list.map(x=>x.case),old.map(x=>x.case))
  assert.equal(observations.length,230)
  assert.equal(warnings.length,30)
  for (const [i,t] of old.entries()) {
    const f=trials[i], h=history[i]
    assert.equal(f.map,t.map)
    assert.match(f.recording_sha256,/^[0-9a-f]{64}$/)
    assert.equal(+f.seats,seats[i])
    assert.ok([2,3].includes(+f.winner))
    assert.equal(+f.states,+f.last+1)
    assert.equal(+f.checks,Math.ceil(+f.states/50))
    assert.equal(f.reader_tail,'2')
    assert.equal(f.reader_check_tail,'0')
    for(const key of ['first_state','first_check','extra','duplicate','out_of_order','different','wrong_source','bad_timing']) {
      assert.equal(f[key],'-',key+' in fresh '+t.case)
    }
    assert.equal(+f.different_states + +f.different_checks,0)
    assert.equal(f.passed,String(f.missing==='-'))
    assert.equal(f.reported,f.covered)
    const missing=f.missing==='-'?[]:f.missing.split(',').map(Number)
    assert.equal(+f.covered+missing.length,+f.checks)
    assert.equal(new Set(missing).size,missing.length)
    for (const beat of missing) assert.ok(beat>=0 && beat<=+f.last && beat%50===0)
    assert.equal(h.replay_sha256,t.recording_sha256)
    assert.equal(h.field,i<3?'prior':'current')
    assert.equal(h.status,+h.mismatches?'1':'0')
    assert.ok(+h.mismatches<=+h.different_checks)
    assert.equal(+t.reported, +t.checks - Number(t.missing_report_beat!=='-') + Number(t.extra_report_beat!=='-'))
    assert.ok(+h.mismatches<=+t.reported)
    assert.equal(+h.different_checks-Number(h.mismatches),t.case==='006'?1:0)
    assert.equal(+h.checks,Math.ceil(+h.states/50))
    if (h.end!=='-') assert.equal(+h.states,+h.end+3)
    previous(t,h,'')
    previous(t,h,'old_reader_')
    const ops=observations.filter(x=>x.case===t.case)
    assert.deepEqual(new Set(ops.map(x=>x.path)),paths)
    for (const op of ops) assert.match(op.operations,/^(0|[1-9]\d*)$/)
    const logs=warnings.filter(x=>x.case===t.case)
    assert.deepEqual(logs.map(x=>x.role).sort(),['historical','reader','server'])
    for (const w of logs) {
      const groups=['preferences','missingMesh','selector','checksum','aiFault','locationLookup','discardedObject','otherFault','otherWarning']
      for (const key of groups) assert.match(w[key],/^(0|[1-9]\d*)$/)
      assert.equal(groups.reduce((n,name)=>n+Number(w[name]),0),+w.total)
      assert.ok(+w.right_trail<=+w.selector)
      assert.equal(w.checksum,w.role==='historical'?h.mismatches:'0')
    }
  }
}

const profiles=[
  [8,'de4548bdc95f1b74234a3d43f998ba96af2669f98892ddb1d788979d9ed3f4cb',75996,1526,1524,2,174],
  [9,'926f59c75cbf87df4f074e06bf1af17a1ba267af8662b2d0911626a2ef701680',75720,1520,1519,2,175],
  [10,'5f76edd0d49aea27d3e9103f62464be0a68be8268e4ce21cc40a62b19d24a683',73540,1476,1475,0,166],
  [11,'c58d70c5cae144782192accb6dfd3a63c282ff1f3efca3cc5d80f2ad5f7c1423',72892,1463,1463,0,158],
]

for (const [version,pin,states,checks,reports,prior,operations] of profiles) {
  test('sim-'+version+' measures previous recordings separately from fresh games',()=>{
    const text=files.map(name=>source('sim-'+version+'/'+name)).join('\0')
    assert.equal(createHash('sha256').update(text).digest('hex'),pin)
    const data=load(version)
    validate(data)
    assert.equal(sum(data.trials,'states'),states)
    assert.equal(sum(data.trials,'checks'),checks)
    assert.equal(sum(data.trials,'reported'),reports)
    assert.equal(sum(data.observations,'operations'),operations)
    const matches=data.history.filter(x=>x.first_state==='-'&&x.first_check==='-'&&x.old_reader_first_state==='-'&&
      x.old_reader_first_check==='-'&&x.end!=='-'&&+x.end+1===+old.find(r=>r.case===x.case).states)
    assert.equal(matches.length,prior)
  })
}

test('missing reports and earlier inputs remain observable without the pinned hash',()=>{
  const data=load(10)
  for (const [file,i,columns] of [
    ['trials',5,{missing:'-'}],['trials',5,{passed:'true'}],['trials',5,{missing:'11051'}],
    ['trials',0,{states:'1'}],['trials',0,{duplicate:'50'}],['trials',1,{seats:'8'}],
    ['history',0,{field:'current'}],['history',1,{replay_sha256:'1'.repeat(64)}],
    ['history',9,{old_reader_missing_states:'0'}],['observations',0,{path:data.observations[1].path}],
    ['warnings',1,{total:'-1'}],['warnings',2,{role:'server'}]
  ]){
    const changed=structuredClone(data)
    Object.assign(changed[file][i],columns)
    assert.throws(()=>validate(changed),assert.AssertionError)
  }
})
