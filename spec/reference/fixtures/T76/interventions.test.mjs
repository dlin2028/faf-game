import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records, sequence } from '../../audit.mjs'

const read = name => readFileSync(new URL(name,import.meta.url),'utf8')
const table = name => records(read(name+'.tsv'),name)
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const native = lines => sha(lines.join('\r\n')+'\r\n')
const pick = (rows,wave) => rows.filter(r=>r.test===wave)
const seen = (column,wave) => column==='*'||column.split(',').includes(wave)
const waves = ['final1','final2','final3']
const files = table('interventions-files')
const controls = table('interventions-controls')
const runs = table('interventions-runs')
const streams = table('interventions-streams')
const effects = table('interventions-effects')
const accessed = table('../T06/access')
const batches = [
  ['final2','01','A B D BD AB ABD omitAB omitABD'],
  ['final3','02','A B C D E F G CD EF all'],
  ['final1','03','A B C D E F G H I J K L M N O BC EF IJ KL MN all'],
  ['final3','04','omitAll'],
  ['final1','05','P Q PQ BN BCN HIJ HKL HIK ABDEFGHIJKLNPQ'],
  ['final1','06','HIJKL BCMN all omitAll']
]
const all = {'02':'ABCDEFG','03':'ABCDEFGHIJKLMNO','04':'ABCDEFG','06':'ABCDEFGHIJKLNPQ'}
const names = {
  final1:'xes0307 xea0002 xea0002_aopen01 uel0401_aactivate ues0401_aopen ues0401_aopen02 ueb0304 xea3204 xeb0104 xeb0104_aopen xeb0204 xeb0204_aopen xeb2402_aopen xeb2402_aopen01 forcefield01 uel0301 uel0301_awalk01',
  final2:'uaa0310 ual0401 ual0401_awalk',
  final3:'urb0304 urb4201 url0402 url0402_a001 url0001 url0001_awalk02 xrb2308'
}

test('the six controls retain the T06 recordings, common field, reader and complete registry',()=>{
  const tools = JSON.parse(read('../../../reproduction/pins.json')).tools
  const edition = JSON.parse(read('../../../forms/sim-30/edition.json'))
  const common = Object.fromEntries(table('../T74/inputs').map(r=>[r.item,r.sha256]))
  const registry = table('../T02/registry')
  assert.equal(registry.length,5334)
  const order = native(registry.map(r=>r.ordinal+' '+r.identifier))
  for (const s of streams) assert.equal(s.registry_sha256,order)
  assert.deepEqual(controls.map(c=>c.test),waves)
  for (const c of controls) {
    const w = c.test
    const [run] = pick(table('../T06/runs'),w)
    const [stored] = pick(table('../T59/a29-coverage'),w)
    assert.equal(c.replay_sha256,run.replay_sha256)
    assert.equal(c.reader_sha256,tools.find(r=>r.name==='headless_x64.exe').sha256)
    assert.equal(c.manifest_sha256,edition.manifest_sha256)
    for (const key of ['terrain','save','descriptor','plain_script']) assert.equal(c[key+'_sha256'],common[key])
    assert.deepEqual([run.last_beat,run.live_checks,run.reader_checks],['60','2','2'])
    assert.deepEqual([+c.last_state,+c.last_view],[+run.reader_beats-1,+run.reader_beats])
    assert.equal(c.reports,stored.reports)
    assert.deepEqual([c.reports,stored.first_missing,stored.beat_50_prior_advances],w==='final3'?['1','50','-']:['2','-','64'])
    const prior = pick(table('../T71/verified'),w)
    assert(prior.length)
    for (const a of prior) assert.deepEqual([a.manifest_sha256,a.recording_sha256,a.reports],[c.manifest_sha256,c.replay_sha256,c.reports])
    const samples = pick(table('../T06/samples'),w)
    sequence(samples,60)
    const [R] = pick(streams,w)
    assert.equal(R.live_states_sha256,native(samples.map(r=>r.beat+' '+r.state)))
    assert.equal(R.checks_sha256,native(samples.filter(r=>r.native!=='-').map(r=>r.beat+' '+r.native)))
  }
  assert.deepEqual(controls.map(c=>[+c.live_entries,+c.later_entries,+c.nx2_ops,+c.auxiliary_ops]),
    [[15530,3938,9705,5],[15036,3830,9659,5],[17102,1278,9746,5]])
})

test('the 27 single substitutions resolve to positive T06 reads and the sim-30 inventory',()=>{
  const inventory = new Map(['sim-24','sim-30-changes'].flatMap(n=>table('../../../reproduction/'+n)).map(r=>[r.path,r.sha256]))
  const selectors = table('../T06/model-queries')
  assert.equal(files.length,29)
  assert.deepEqual(pick(files,'all').map(f=>[f.label,f.file,f.model_source,f.sha256]),[
    ['helper','uea0001_lod0.scm','reference','a03b3454c7081e8704ea1f6e9831795c4fbb4e4c7d0e32c8e7faf06ce8efee69'],
    ['turret','xsb2301_lod0.scm','unread','92db4197ae29220a81b040a080187cf6f3f886a05fc66fb13e31195a0085228c']
  ])
  for (const w of waves) {
    const reads = accessed.filter(a=>seen(a.data_on,w)&&a.operations.split(',').includes('read'))
    const resolve = file => reads.filter(r=>r.vpath.endsWith('/'+file))
    assert.deepEqual(resolve('uea0001_lod0.scm').map(r=>r.provider),['units.scd'])
    assert.equal(resolve('xsb2301_lod0.scm').length,0)
    const labels = pick(files,w)
    assert.deepEqual(labels.map(f=>f.file),names[w].split(' ').map(k=>k+(k.includes('_')?'.sca':'_lod0.scm')))
    assert.deepEqual(labels.map(f=>f.label),pick(runs,w).filter(r=>r.labels.length===1&&r.directive==='only').map(r=>r.labels))
    for (const f of labels) {
      assert.match(f.file,/^[a-z0-9]+_[a-z0-9]+\.(scm|sca)$/)
      const found = resolve(f.file)
      assert.equal(found.length,1)
      assert.match(found[0].provider,/^(units|effects)\.scd$/)
      assert.equal(f.sha256,inventory.get('content'+found[0].vpath))
      const model = resolve(f.file.split('_')[0]+'_lod0.scm')
      assert.equal(model.length,1)
      assert.equal(f.model_source,model[0].provider==='units.nx2'?'faf':'reference')
      assert.equal(+f.selector_rows,selectors.filter(s=>s.model===model[0].vpath&&seen(s.tests,w)).length)
    }
  }
})

test('all 53 planned passes retain their direction, explicit labels and provider counts',()=>{
  for (const rows of [files,controls,runs,streams,effects]) for (const r of rows) for (const [k,v] of Object.entries(r))
    assert.match(v,k.endsWith('sha256')?/^[0-9a-f]{64}$/:/^[a-zA-Z0-9_.,-]+$/)
  assert.equal(runs.length,59)
  assert.deepEqual(streams.map(r=>[r.test,r.pass]),runs.map(r=>[r.test,r.pass]))
  for (const c of controls) {
    const labels = pick(files,c.test).map(f=>f.label)
    const expected = [['R','none','-'],['F','full','-']]
    for (const [w,batch,list] of batches) if (w===c.test) for (const arm of list.split(' ')) {
      const requested = arm.replace(/^omit/,'')
      const selected = requested.toLowerCase()==='all'?all[batch]:requested
      assert.equal(labels.filter(k=>selected.includes(k)).join(''),selected)
      expected.push([batch+arm,arm.startsWith('omit')?'omit':'only',selected])
    }
    const passes = pick(runs,c.test)
    assert.deepEqual(passes.map(r=>[r.pass,r.directive,r.labels]),expected)
    const traceSizes = {final1:[24068,24069],final2:[23978,23979,23980],final3:[24171,24172]}
    assert.deepEqual([...new Set(passes.map(r=>+r.access_rows))].sort((a,b)=>a-b),traceSizes[c.test])
    const residual = accessed.filter(r=>r.provider.endsWith('.scd')&&seen(r.data_on,c.test))
    assert.equal(+c.residual_paths,residual.length)
    assert.equal(+c.residual_ops,residual.length+1)
    for (const r of passes) {
      const selected = r.labels==='-'?0:r.labels.length
      const generated = ['full','omit'].includes(r.directive)?+c.residual_ops-selected:selected
      assert.deepEqual([+r.generated_ops,+r.original_ops],[generated,+c.residual_ops-generated])
    }
  }
})

// Every listed value differs from R. Group zero follows F. A positive group
// number identifies a distinct value only within the same key and beat.
function expand(c) {
  const order = pick(runs,c.test).map(r=>r.pass)
  const changes = new Map(order.map(pass=>[pass,[]]))
  const keys = new Set()
  for (const r of pick(effects,c.test)) {
    assert.match(r.lane,/^[en]$/)
    assert.match(r.entity,/^[0-9a-f]{8}$/)
    assert(Number.isInteger(+r.first)&&Number.isInteger(+r.last)&&+r.first>=5&&+r.first<=+r.last&&+r.last<=+c.last_view)
    const groups = [r.matches_F,r.other1,r.other2,r.other3,r.other4].map(v=>v==='-'?[]:v.split(','))
    const changed = groups.flat()
    assert(changed.length&&!changed.includes('R')&&new Set(changed).size===changed.length)
    if (groups[0].length) assert.equal(groups[0][0],'F')
    assert(!groups.slice(1).flat().includes('F'))
    for (const group of groups) assert.deepEqual(order.filter(p=>group.includes(p)),group)
    for (let beat=+r.first;beat<=+r.last;beat++) {
      const key = beat+' '+r.lane+' '+r.entity
      assert(!keys.has(key),'overlapping intervals at '+key)
      keys.add(key)
      for (const [group,codes] of groups.entries()) for (const pass of codes)
        changes.get(pass).push({beat,key,group})
    }
  }
  return changes
}

const count = (rows,pred) => rows.filter(pred).length
const partition = xs => xs.map(x=>xs.indexOf(x))
const live = r => r.beat<=60
const third = r => r.group>0

test('the per-key intervals explain the observed equality classes in every stream',()=>{
  assert.equal(effects.length,72)
  for (const c of controls) {
    const changes = expand(c)
    const observed = pick(streams,c.test)
    const passes = pick(runs,c.test)
    const deltas = [...changes.values()]
    const classes = pred => partition(deltas.map(delta=>delta.filter(pred).map(x=>x.key+' '+x.group).join(',')))
    const whole = classes(()=>true)
    const scheduled = classes(r=>r.beat===0||r.beat===50)
    assert.deepEqual(passes.map(r=>r.equivalent),whole.map(i=>passes[i].pass))
    assert.deepEqual(passes.map(r=>r.check50),scheduled.map(i=>passes[i].pass))
    for (const [name,expected] of [
      ['entries',whole],['views',whole],['states',classes(r=>r.beat<=+c.last_state)],
      ['live_states',classes(live)],['checks',scheduled]
    ]) assert.deepEqual(partition(observed.map(s=>s[name+'_sha256'])),expected,c.test+' '+name)
    for (const r of passes) {
      const delta = changes.get(r.pass)
      const beats = [...new Set(delta.map(x=>x.beat))].sort((a,b)=>a-b)
      const early = count(beats,b=>b<=60)
      assert.deepEqual([r.first,r.last],beats.length?[String(beats[0]),String(beats.at(-1))]:['-','-'])
      assert.deepEqual([+r.live_states,+r.later_states,+r.live_views,+r.later_views],
        [early,count(beats,b=>b>60&&b<=+c.last_state),early,beats.length-early])
      assert.deepEqual([+r.live_entries,+r.later_entries,+r.live_third,+r.later_third],
        [count(delta,live),count(delta,x=>!live(x)),count(delta,x=>live(x)&&third(x)),count(delta,x=>!live(x)&&third(x))])
    }
  }
  // Freeze the measured digests, including files with no equivalent pass.
  const hashes = streams.flatMap(s=>[s.states_sha256,s.checks_sha256,s.views_sha256,s.entries_sha256,s.registry_sha256,s.live_states_sha256])
  hashes.push(...controls.flatMap(c=>[c.keys_sha256,c.rest_sha256]))
  assert.equal(sha(Buffer.from(hashes.join(''),'hex')),'52fd260e90aead5af1c141171c481af110db9ce5467b4c9c3b049eb37e2ee217')
})

test('the native status uses recorded reports, including the absent final3 report at 50',()=>{
  for (const c of controls) {
    const changes = expand(c)
    const [R] = pick(streams,c.test)
    for (const r of pick(runs,c.test)) {
      const different = changes.get(r.pass).some(x=>x.beat===50)
      const actual = streams.find(s=>s.test===c.test&&s.pass===r.pass)
      assert.equal(different,actual.checks_sha256!==R.checks_sha256)
      const mismatch = Number(different&&c.reports==='2')
      assert.deepEqual([+r.exit,+r.mismatches,+r.checksum_warnings,+r.warnings],[mismatch,mismatch,mismatch,8+mismatch])
      assert.deepEqual([r.tracebacks,r.errors,r.ended,r.crash],['1','0','False','False'])
    }
  }
  const substitutions = runs.filter(r=>r.pass.length>1)
  assert.equal(count(substitutions,r=>r.exit==='1'),37)
  assert.equal(count(pick(substitutions,'final3'),r=>r.live_states!=='0'&&r.exit==='0'),10)
})

test('the forward and converse substitutions match all five files on each wave',()=>{
  const outcomes = [
    ['final1','06all','06omitAll',1027,242,18],
    ['final2','01ABD','01omitABD',131,35,4],
    ['final3','02all','04omitAll',1011,82,4]
  ]
  for (const [w,forward,inverse,early,late,other] of outcomes) {
    const passes = pick(runs,w)
    const F = passes[1]
    assert.deepEqual([F.first,+F.live_entries,+F.later_entries],['5',early,late])
    const match = pass => passes.find(r=>r.pass===pass)
    assert.equal(match(forward).labels,match(inverse).labels)
    assert.equal(match(forward).equivalent,'F')
    assert.equal(match(inverse).equivalent,'R')
    assert.equal(count(passes,r=>Number(r.live_third)+Number(r.later_third)>0),other)
    assert.deepEqual(passes.filter(r=>r.equivalent==='F').map(r=>r.pass),['F',forward])
    const neutral = w==='final1'?['03C','03M','03O']:[]
    assert.deepEqual(passes.filter(r=>r.equivalent==='R').map(r=>r.pass),['R',...neutral,inverse])
  }
})

test('single inputs, pairs and partial groups distinguish intermediate values from control matches',()=>{
  const [one,two,three] = controls.map(expand)
  const others = (map,id) => map.get(id).filter(third)
  assert.deepEqual(two.get('01omitAB'),two.get('01D'))
  assert.equal(others(two,'01AB').length,42)
  assert.equal(others(two,'01BD').length,0)
  for (const [single,pair,n] of [['02C','02CD',50],['02E','02EF',47]]) {
    assert.equal(others(three,single).length,n)
    assert.equal(others(three,pair).length,0)
  }
  assert.deepEqual(one.get('03N'),one.get('03MN'))
  assert.deepEqual(one.get('05BCN'),one.get('06BCMN'))
  const partial = others(one,'05ABDEFGHIJKLNPQ')
  assert.deepEqual(partial,others(one,'05BN'))
  assert.deepEqual(partial.map(x=>x.key),Array.from({length:16},(_,i)=>(56+i)+' e 50000011'))
  assert.equal(others(one,'05HIK').length,116)
  assert.equal(others(one,'06HIJKL').length,0)
  const full = new Set(one.get('F').map(x=>x.key))
  const extra = one.get('05Q').filter(x=>!full.has(x.key))
  assert.equal(extra.length,68)
  assert(extra.every(x=>x.beat>=14&&x.beat<=47&&/ (e 0000006c|n 00000074)$/.test(x.key)))
  assert.equal(others(one,'05PQ').length,0)
})
