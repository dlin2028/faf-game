import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'

const sha = text => createHash('sha256').update(text).digest('hex')
const pins = {
  'head-passes': '7bfc2ee65f3fd5d345b312123519dc026fa32f68ab6d60813230a7ef650fa5a7',
  'head-streams': 'aa737c8c19caf143f88de2d5592dae9b547282d5721c8d46538700ca9d3dbb7e',
  'head-activity': 'e79f336248aafa0a5b3f0048a8c7ccf32957b45c44fe5dd35014912cf03d8eaa',
  'head-differences': '4b12e9c16a6782c159517b29de96d5c8f325ab07121df77f872b2c0719a5c3c8',
  'head-keys': '3d22736bd5438e3be89f516f4efc899934ed5d41fd8eab9fa2f2f754799ee8e6'
}
function table(name) {
  const raw = readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
  if (pins[name]) assert.equal(sha(raw),pins[name])
  const [header,...rows] = raw.trimEnd().split('\n')
  const keys = header.split('\t')
  return rows.map(row => {
    const fields = row.split('\t')
    assert.equal(fields.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]]))
  })
}
const rows = (list,dict) => list.filter(r=>Object.entries(dict).every(([key,val])=>r[key]===val))
const one = (list,dict) => {
  const found=rows(list,dict)
  assert.equal(found.length,1)
  return found[0]
}
const prior = k => table('../T76/interventions-'+k)
const files = ['states','checks','views','entries','registry'].map(k=>k+'_sha256')
const subject='ual0401', wave='final2'
const c=one(table('cases'),{unit:subject})
const field=one(prior('controls'),{test:wave})
const stream=pass=>one(prior('streams'),{test:wave,pass})
const original=pass=>one(table('idle-passes'),{test:wave,pass,mode:'observed'})
const reference=original('R'), control=original(c.model)
const passes=table('head-passes'), streams=table('head-streams')
const runs=table('head-differences'), keys=table('head-keys')
const models={
  H01:'e4ab835e536cf3dda3af95ee11e6a0abd43a76c8d257e0fa3c8d5218906d7a10',
  H02:'58bdee5c905414a0e2232e091dea3572f93a186d9517bad6b7c4f3a5fb96829f',
  H03:'e609efa4214d3f7600c7de0b79f9090896604313793165c2c60c5ccf1beb0bd7'
}
const proposals=Object.keys(models).flatMap(k=>[k,k+'D'])
const complete=streams.filter(s=>proposals.includes(s.pass))

test('native reads and script selection agree with T76 and the admitted idle control',()=>{
  const input=code=>one(prior('files'),{test:wave,label:code.at(-1)}).sha256
  assert.deepEqual(rows(passes,{mode:'plain'}).map(p=>p.pass),proposals)
  assert.deepEqual(rows(passes,{mode:'observed'}).map(p=>[p.pass,p.attempt,p.admitted]),[
    ['H03','1','1'],['H03D','1','0'],['H03D','2','1']
  ])
  assert.equal(one(passes,{mode:'scale'}).pass,c.model)
  const scale=passes[0].script_sha256
  assert(![control.script_sha256,field.plain_script_sha256].includes(scale))
  assert.equal(new Set([input(c.model),...Object.values(models)]).size,4)
  for(const p of passes){
    const withWalk=p.pass.endsWith('D')
    const base=one(prior('runs'),{test:wave,pass:withWalk?c.pair:c.model})
    assert.equal(p.selection,withWalk?'GG':'GR')
    assert.equal(p.model_sha256,p.mode==='scale'?input(c.model):models[p.pass.slice(0,3)])
    assert.equal(p.walk_sha256,withWalk?input(c.walk):'-')
    assert.equal(p.ops_sha256,reference.ops_sha256)
    assert.equal(p.reader_sha256,field.reader_sha256)
    assert.equal(p.replay_sha256,field.replay_sha256)
    assert.equal(p.script_sha256,{scale,observed:control.script_sha256,plain:field.plain_script_sha256}[p.mode])
    assert.equal(+p.scale_count,Number(p.mode==='scale'))
    for(const k of ['original_ops','generated_ops','exit','ended','mismatches','crash','warnings','checksum_warnings','tracebacks','errors'])
      assert.equal(p[k],base[k])
  }
  for(const k of files) assert.equal(control[k],stream(c.model)[k])
})

test('only qualified observations supply the tick 8 comparison',()=>{
  const unit=one(table('idle-gates'),{unit:subject})
  const activity=table('head-activity')
  const history=rows(table('idle-events'),{unit:subject})
  assert.deepEqual(history.map(e=>+e.tick),[5,9,10,49,50])
  assert(history.every(r=>r.enabled==='0'&&r.who==='ok'&&r.what==='ok'))
  assert.deepEqual(history.map(e=>+e.moving),[0,0,1,0,0])
  assert.equal(history.at(-1).done,'1')
  assert.equal(activity.length,3)
  for(const p of passes) {
    assert.equal(+p.markers,p.mode==='plain'?0:history.length+4)
    if(p.mode==='plain'||p.admitted==='0') continue
    const a=one(activity,{pass:p.pass,mode:p.mode,attempt:p.attempt})
    for(const k of ['owner','object','ticks','events_equal','accepted','orientation']) assert.equal(a[k],unit[k])
    assert.equal(a.gate,unit.world_tick)
    assert.equal(a.end_order,unit.order_at_60)
    assert.equal(a.moving,'10-48')
    assert.deepEqual([a.position,a.distance,a.angle],p.mode==='scale'?
      [unit.position,'medium','medium']:['equal','zero','tiny'])
  }
})

test('the first H03D attempt lacks the last view and its 276 entries',()=>{
  const short=one(streams,{pass:'H03D_short'}), full=one(complete,{pass:'H03D'})
  assert.equal(+full.views - +short.views,1)
  assert.equal(+full.entries - +short.entries,276)
  for(const k of Object.keys(short)){
    if(['pass','views','entries','views_sha256','entries_sha256'].includes(k)) assert.notEqual(short[k],full[k])
    else assert.equal(short[k],full[k])
  }
})

test('all ordinary final2 passes agree at stored check 0 and fail at stored 50',()=>{
  assert.equal(field.reports,'2')
  assert.deepEqual(complete.map(s=>s.pass),proposals)
  for(const s of complete){
    const base=stream(s.pass.endsWith('D')?c.pair:c.model)
    assert.equal(+s.states,+field.last_state+1)
    assert.equal(+s.views,+field.last_view+1)
    assert.equal(s.live_entries,field.live_entries)
    assert.equal(+s.entries,+s.live_entries + +field.later_entries)
    assert.equal(+s.checks,2)
    assert.equal(s.check0,reference.check0)
    assert.notEqual(s.check50,reference.check50)
    assert.equal(s.checks_sha256,sha('0 '+s.check0+'\r\n50 '+s.check50+'\r\n'))
    for(const priorStream of [base,stream('R')]){
      assert.equal(s.registry_sha256,priorStream.registry_sha256)
      for(const k of ['states_sha256','live_states_sha256','views_sha256','entries_sha256']) assert.notEqual(s[k],priorStream[k])
    }
    assert.equal(s.checks_sha256===base.checks_sha256,s.pass==='H01')
  }
})

const count=span=>span==='-'?0:span.split(',').reduce((n,pair)=>{
  const [first,last=first]=pair.split('-').map(Number)
  return n+last-first+1
},0)

test('identical residual key coverage with zero restorations or losses',()=>{
  assert.equal(keys.length,6)
  assert.equal(runs.length,12)
  for(const {pass} of complete){
    const base=pass.endsWith('D')?c.pair:c.model
    const key=one(keys,{base,pass})
    const old=one(prior('runs'),{test:wave,pass:base})
    assert.equal(key.key,'e_'+c.id_hex)
    for(const interval of ['live','later']){
      const d=one(runs,{base,pass,interval})
      const spans=rows(table('intervals'),{unit:subject,period:interval})
      const residual=spans[0].first+'-'+spans.at(-1).last
      const suffix=interval==='live'?'':'_later'
      const direct=pass==='H01'&&!suffix?'5-13,54-60':residual
      for(const [label,expected] of [['prior',residual],['current',residual],['direct',direct]]){
        assert.equal(key[label+suffix],expected)
        for(const k of ['states','views']) assert.equal(d[label+'_'+k],expected)
        assert.equal(d[label+'_checks'],suffix||label==='direct'&&pass==='H01'?'-':'50')
      }
      assert.equal(d.entries,field[interval+'_entries'])
      assert.equal(count(residual),+old[interval+'_entries'])
      assert.deepEqual([+d.restored,+d.lost,+d.third],[0,0,count(direct)])
      assert.equal(+d.unchanged_wrong + +d.third,count(residual))
      assert.equal(+d.equal+count(residual),+d.entries)
    }
  }
})
