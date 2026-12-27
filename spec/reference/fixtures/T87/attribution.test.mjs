import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const read = name => readFileSync(new URL(name,import.meta.url),'utf8')
const table = name => records(read(name+'.tsv'),name)
const field = name => table('../'+name).filter(r=>(r.wave??r.test)==='final1')
const at = (rows,key) => Object.fromEntries(rows.map(r=>[r[key],r]))
const runs = at(field('T76/interventions-runs'),'pass')
const files = at(field('T76/interventions-files'),'label')
const groups = ['03A','03D','03EF','03G','05BCN','06HIJKL','05PQ']
const singles = Object.values(runs).filter(r=>r.directive==='only'&&r.labels.length===1)
const effects = new Map(), links = new Map()
const key = (r,t) => r.lane+(r.id_hex??r.entity)+'/'+t
const insert = (m,k,v) => { assert(!m.has(k),k); m.set(k,v) }

for (const r of field('T76/interventions-effects')) {
  const values = new Map()
  for (const [i,name] of ['matches_F','other1','other2','other3','other4'].entries()) {
    if (r[name]!=='-') for (const p of r[name].split(',')) insert(values,p,i+1)
  }
  for (let t=+r.first;t<=+r.last;t++) insert(effects,key(r,t),values)
}
for (const r of table('attribution')) {
  assert(+r.first>=0 && +r.first<=+r.last && +r.last<=73)
  for (let t=+r.first;t<=+r.last;t++) insert(links,key(r,t),r)
}
const where = fn => new Set([...links].filter(([k,r])=>fn(r,k)).map(([k])=>k))
const span = s => {
  const live = [...s].filter(k=>+k.split('/')[1]<=60).length
  return [live,s.size-live]
}
const support = p => where((r,k)=>effects.get(k)?.has(p))
const third = p => where((r,k)=>effects.get(k)?.get(p)>1)
const diff = (p,q) => where((r,k)=>effects.get(k)?.get(p)!==effects.get(k)?.get(q))

test('final1 uses the same recording, reference and sim-30 readings across comparisons',()=>{
  const pins = name => Object.fromEntries(table('../'+name).map(r=>[r.item,r.sha256]))
  const [c] = field('T76/interventions-controls')
  const s = pins('T78/stationary-inputs'), n = pins('T80/inputs'), f = pins('T85/ordinary-inputs')
  for (const k of ['reader','terrain','descriptor','save','script']) {
    const a = c[(k==='script'?'plain_script':k)+'_sha256']
    assert.deepEqual([s[k],n[k],f[k]],[a,a,a])
  }
  const [old] = field('T80/operations'), [now] = field('T85/ordinary-operations')
  assert.deepEqual([s.final1,old.recording_sha256,now.recording_sha256],Array(3).fill(c.replay_sha256))
  assert.deepEqual([s.manifest,n.sim30,f.sim31,s.S02],[c.manifest_sha256,c.manifest_sha256,n.sim31,n.UEB0304])
  assert.deepEqual([old.selected_models,now.selected_models,now.reports],['UEA0001,UEB0304','UES0202_L0','0,50'])
  const a = at(field('T76/interventions-streams'),'pass')
  const b = at(table('../T78/stationary-streams'),'profile')
  const d = at(table('../T80/streams'),'profile')
  const streams = r => ['states','checks','views','entries','registry'].map(k=>r[k+'_sha256'])
  const same = (x,y) => assert.deepEqual(streams(x),streams(y))
  for (const r of field('T76/identity-streams')) same(r,({R:a.R,C:a.F,S:d.S1})[r.provider])
  same(a.R,b.R1); same(a.R,d.R1); same(a.F,b.C1); same(a['03G'],b.UEB0304)
  const g = at(field('T78/stationary-effects'),'trial')
  assert.deepEqual([g.UEB0304.profile,g.S02.profile,+g.S02.differences,+g.S02.later_differences],['UEB0304','R1',0,0])
  const readers = field('T85/ordinary-readers')
  assert.deepEqual(readers.map(r=>[r.series,r.role,r.profile]),[['01','R','R1'],['71','N','N1'],['81','F','N1'],['82','F','N1']])
  for (const r of readers.slice(2)) assert.deepEqual([r.boundary,r.changed_files,+r.exit,+r.mismatches],['same','-',1,1])
  assert.equal(d.R1.check0,d.N1.check0)
  assert.notEqual(d.R1.check50,d.N1.check50)
  const observed = at(field('T76/identity-objects').filter(r=>r.tick==='50'),'id')
  for (const id of [1342177281,1342177282,1342177283,1342177284])
    assert.deepEqual([observed[id].launcher,observed[id].launcher_unit],['81','xes0307'])
  for (const [id,parent,unit] of [[1342177285,92,'uel0401'],[1342177286,96,'ues0401'],[131,92,'uel0401'],
    [93,1342177285,'-'],[94,93,'zxa0003'],[97,1342177286,'-'],[98,97,'zxa0003'],
    [116,108,'uel0301_engineer'],[117,116,'uea0003'],[118,100,'xeb2402']])
    assert.deepEqual([+observed[id].parent,observed[id].parent_unit],[parent,unit])
  assert.deepEqual([observed[1342177287].launcher,observed[1342177297].launcher],['112','118'])
})

test('every live and later comparison follows from the five link types',()=>{
  const cases = {same_S:[683,153],open:[288,78],fixed:[56,11],S_only:[4,0],extra:[68,0]}
  assert.deepEqual(new Set([...links.values()].map(r=>r.link)),new Set(Object.keys(cases)))
  for (const [name,want] of Object.entries(cases)) assert.deepEqual(span(where(r=>r.link===name)),want)
  function check(name,fields) {
    for (const [col,include] of Object.entries(fields)) {
      const got = new Set()
      for (const r of field(name)) for (const suffix of ['','_later']) {
        if (r[col+suffix]==='-') continue
        for (const piece of r[col+suffix].split(',')) {
          const [start,end=start] = piece.split('-').map(Number)
          assert(start<=end && (suffix?start>60:end<=60))
          for (let t=start;t<=end;t++) { assert(!got.has(key(r,t))); got.add(key(r,t)) }
        }
      }
      assert.deepEqual(got,where(r=>include.includes(r.link)),name+' '+col)
    }
  }
  const current = ['same_S','open'], C = [...current,'fixed'], S = [...C,'S_only']
  check('T76/identity-keys',{S_R:S,C_R:C,C_S:['S_only','open']})
  check('T80/keys',{S_R:S,N_R:current,N_S:['S_only','open','fixed']})
  check('T85/ordinary-keys',{N_R:current,F_R:current,F_N:[]})
  const active = where(r=>current.includes(r.link))
  assert.deepEqual(span(active),[971,231])
  const ids = (set,start=0) => new Set([...set].map(k=>k.slice(start,9))).size
  assert.deepEqual([ids(active),ids(active,1)],[24,21])
  assert.deepEqual(groups.map(p=>ids(support(p))),[4,4,3,1,3,8,2])
  assert.deepEqual(span(where(r=>r.lane==='n'&&current.includes(r.link))),[11,0])
  assert.deepEqual(field('T85/ordinary-coverage').map(r=>[+r.entries,+r.equal,+r.unchanged_wrong,r.F_R_states,r.F_R_views]),
    [[15530,14559,971,'5-60','5-60'],[3938,3707,231,'61-72','61-73']])
})

test('each C12 difference belongs to exactly one selected trial and all single-file outcomes are retained',()=>{
  assert.deepEqual(new Set(effects.keys()),where(r=>r.link!=='S_only'))
  assert.equal(singles.map(r=>r.labels).join(''),'ABCDEFGHIJKLMNOPQ')
  for (const [k,r] of links) {
    const v = effects.get(k)??new Map()
    assert.deepEqual(groups.filter(p=>v.has(p)),r.pass==='-'?[]:[r.pass],k)
    assert.equal(v.get('F'),r.pass==='-'?undefined:1)
    if (r.pass!=='-') assert.equal(v.get(r.pass),1)
    const group = i => singles.filter(s=>v.get(s.pass)===i).map(s=>s.labels).join('')
    assert.equal(group(1)||'-',r.single_C12,k)
    assert.equal([2,3,4,5].map(group).filter(Boolean).sort().join(',')||'-',r.single_other,k)
  }
  for (const p of groups) assert.equal(runs[p].labels,p.slice(2))
  assert.deepEqual(groups.map(p=>span(support(p))),[[224,44],[185,50],[166,37],[56,11],[100,35],[186,39],[110,26]])
  assert.deepEqual(groups.map(p=>span(where(r=>r.pass===p&&r.link==='open'))),[[0,0],[110,26],[110,26],[0,0],[0,0],[0,0],[68,26]])
  assert.deepEqual(support('03G'),where(r=>r.link==='fixed'))
  assert.deepEqual(support('06all'),support('F'))
  assert.equal(diff('06all','F').size,0)
  assert.equal(runs['06omitAll'].equivalent,'R')
})

test('single and paired effects overlap, including rows where R and C12 agree',()=>{
  for (const p of ['03C','03M','03O']) assert.equal(runs[p].equivalent,'R')
  for (const [a,b] of [['03N','03MN'],['05BCN','06BCMN']]) {
    assert.equal(diff(a,b).size,0)
    assert.equal(runs[b].equivalent,a)
  }
  const late = new Set(Array.from({length:16},(_,i)=>'e50000011/'+(56+i)))
  for (const [a,b] of [['03B','03BC'],['05BN','05BCN'],['05ABDEFGHIJKLNPQ','06all']]) {
    assert.deepEqual(diff(a,b),late)
    assert.equal(runs[a].check50,runs[b].check50)
  }
  assert.deepEqual(third('03B'),support('03N'))
  assert.deepEqual(third('05BN'),late)
  assert.deepEqual(diff('03all','06all'),support('05PQ'))
  assert.deepEqual(third('05P'),where(r=>r.pass==='05PQ'&&r.single_other==='P,Q'))
  assert.deepEqual(span(third('05P')),[86,0])
  assert.deepEqual(support('05Q').difference(support('05P')),where(r=>r.link==='extra'))
  assert.deepEqual(span(support('05Q').intersection(support('05P'))),[94,26])
  assert.deepEqual(third('03E'),support('03EF'))
  assert.deepEqual(third('03F'),support('03EF'))
  assert.deepEqual(span(diff('03E','03F')),[102,0])
  assert.equal(runs['03E'].check50,runs['03F'].check50)
  const I = support('03I'), K = support('03K')
  assert.equal(I.intersection(K).size,0)
  assert.deepEqual(I.union(K),support('06HIJKL'))
  assert.deepEqual(support('03H'),support('03J').union(support('03L')))
  assert.deepEqual([span(I),span(K),span(third('03IJ')),span(third('03KL'))],[[62,13],[124,26],[23,13],[54,26]])
  for (const [p,q] of [['03I','03IJ'],['03K','03KL']]) assert.deepEqual(support(p),support(q))
  assert.deepEqual(third('05HIK'),third('03IJ').union(third('03KL')))
  assert.deepEqual(span(third('05HIK')),[77,39])
  for (const [p,q] of [['05HIJ','03I'],['05HKL','03K']]) {
    assert.deepEqual(support(p).difference(third(p)),support(q))
    assert.deepEqual(diff(p,q),support('03H').difference(support(q)))
  }
})

test('the three proposed timing controls retain independently authored slot-zero labels on FAF models',()=>{
  const forms = read('../../../forms/clips.jsonl').split('\n')
  const base = at(table('../../../reproduction/sim-24'),'path')
  const changes = table('../../../reproduction/sim-32-changes')
  const timing = at(table('../../animation-timing'),'vpath')
  const queries = id => table('../'+id+'/model-queries').filter(r=>r.status==='hit'&&r.tests==='final1')
  const early = queries('T06'), late = queries('T15')
  for (const [label,id,frames,duration,index] of [
    ['D','uel0401',432,14.366666793823242,65],
    ['E','ues0401',91,3,43],
    ['F','ues0401',93,3.066666603088379,43]
  ]) {
    const file = files[label], dir = '/units/'+id+'/', path = dir+file.file
    assert.equal(file.model_source,'faf')
    assert.equal(base['content'+path].sha256,file.sha256)
    assert.equal(changes.some(r=>r.path==='content'+path),false)
    assert.deepEqual([+timing[path].version,+timing[path].frame_count,+timing[path].duration_seconds],[5,frames,duration])
    const line = forms.filter(s=>s.startsWith('{"path":"'+path+'"'))
    assert.equal(line.length,1)
    assert.deepEqual([...line[0].matchAll(/\["([^"]+)",\[\[/g)].map(m=>m[1]),[id.toUpperCase()])
    assert.equal(+base['content'+path].bytes,68+36*frames)
    const actor = r => r.model===dir+id+'_lod0.scm'
    assert((label==='D'?late:early).some(r=>actor(r)&&r.selector===id.toUpperCase()&&r.index==='0'))
    for (const api of ['cfunc_EntityAttachToL','cfunc_EntityGetPositionXYZL'])
      assert(early.some(r=>actor(r)&&r.api===api&&r.selector==='ExternalFactoryPoint'&&+r.index===index))
  }
})
