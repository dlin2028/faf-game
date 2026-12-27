import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'

const sha = text => createHash('sha256').update(text).digest('hex')
const pins = {
  'location-passes': 'f57756b260a7f6ea540ccf23e918d85fcc7a43e1165cdb1bdb4c00238c5514d5',
  'location-streams': '1cf871f8d962c46a0ab8eb806640359fde4b9097ac7ca9c4731c017491f14578',
  'location-activity': 'c12e1c0a9e66ad0fb69f95f60ace6d7de3148bd777a4dc2d8c4ae8df646e433f',
  'location-differences': '2db7691d1b25c497abc4a68aa0050b8fec94f95b55ca5be86dd9e5a3d2f2953e',
  'location-keys': 'd3c180f222f44bd18c76c917dcc669dcb01ecc0a58e67ac07bb098affb1a7383'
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
const subject='url0402', wave='final3'
const c=one(table('cases'),{unit:subject})
const field=one(prior('controls'),{test:wave})
const stream=pass=>one(prior('streams'),{test:wave,pass})
const original=pass=>one(table('idle-passes'),{test:wave,pass,mode:'observed'})
const reference=original('R'), control=original(c.model)
const passes=table('location-passes'), streams=table('location-streams')
const runs=table('location-differences'), keys=table('location-keys')
const proposal='ff2e5fd74ce4fd076c93c97fe64f66beaaf236467f1fda86438cfc740e335960'

test('native reads and script selection agree with T76 and the admitted idle control',()=>{
  const input=code=>one(prior('files'),{test:wave,label:code.at(-1)}).sha256
  assert.deepEqual(passes.map(p=>p.pass),[c.model,'L01','L01','L01D','L01D'])
  assert.deepEqual(passes.map(p=>p.mode),['scale','plain','observed','plain','observed'])
  const scale=passes[0].script_sha256
  assert(![control.script_sha256,field.plain_script_sha256].includes(scale))
  assert.notEqual(input(c.model),proposal)
  for(const p of passes){
    const withWalk=p.pass.endsWith('D')
    const base=one(prior('runs'),{test:wave,pass:withWalk?c.pair:c.model})
    assert.equal(p.selection,withWalk?'GG':'GR')
    assert.equal(p.model_sha256,p.mode==='scale'?input(c.model):proposal)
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

test('the admitted tick and the two transition histories retain their original scope',()=>{
  const unit=one(table('idle-gates'),{unit:subject})
  const activity=table('location-activity')
  const history=table('idle-events').filter(r=>[subject,'url0001'].includes(r.unit))
  assert.equal(history.length,8)
  assert(history.every(r=>r.enabled==='0'&&r.who==='ok'&&r.what==='ok'))
  assert.equal(one(table('idle-gates'),{unit:'url0001'}).world_tick,'-')
  assert.deepEqual(rows(history,{unit:subject,moving:'1'}).map(e=>e.tick),['10'])
  for(const p of passes) {
    assert.equal(+p.markers,p.mode==='plain'?0:history.length+6)
    if(p.mode==='plain') continue
    const a=one(activity,{pass:p.pass,mode:p.mode})
    for(const k of ['owner','object','ticks','events_equal','accepted','position','orientation']) assert.equal(a[k],unit[k])
    assert.equal(a.gate,unit.world_tick)
    assert.equal(a.end_order,unit.order_at_60)
    assert.equal(a.moving,'10-60')
    assert.equal(a.angle,'tiny')
    assert.equal(a.distance,p.mode==='scale'?'large':'small')
  }
})

test('a clean verdict on final3 covers only check zero',()=>{
  assert.equal(field.reports,'1')
  assert.equal(streams.length,2)
  for(const s of streams){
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
    assert.equal(s.checks_sha256===base.checks_sha256,s.pass==='L01')
  }
})

const count=span=>span==='-'?0:span.split(',').reduce((n,pair)=>{
  const [first,last=first]=pair.split('-').map(Number)
  return n+last-first+1
},0)

test('identical residual key coverage with zero restorations or losses',()=>{
  assert.equal(keys.length,2)
  assert.equal(runs.length,4)
  for(const {pass} of streams){
    const base=pass.endsWith('D')?c.pair:c.model
    const key=one(keys,{base,pass})
    const old=one(prior('runs'),{test:wave,pass:base})
    assert.equal(key.key,'e_'+c.id_hex)
    for(const interval of ['live','later']){
      const d=one(runs,{base,pass,interval})
      const spans=rows(table('intervals'),{unit:subject,period:interval})
      const residual=spans[0].first+'-'+spans.at(-1).last
      const suffix=interval==='live'?'':'_later'
      const direct=pass==='L01'?(suffix?'-':'5-13,27-28,41-42'):residual
      for(const [label,expected] of [['prior',residual],['current',residual],['direct',direct]]){
        assert.equal(key[label+suffix],expected)
        for(const k of ['states','views']) assert.equal(d[label+'_'+k],expected)
        assert.equal(d[label+'_checks'],suffix||label==='direct'&&pass==='L01'?'-':'50')
      }
      assert.equal(d.entries,field[interval+'_entries'])
      assert.equal(count(residual),+old[interval+'_entries'])
      assert.deepEqual([+d.restored,+d.lost,+d.third],[0,0,count(direct)])
      assert.equal(+d.unchanged_wrong + +d.third,count(residual))
      assert.equal(+d.equal+count(residual),+d.entries)
    }
  }
})
