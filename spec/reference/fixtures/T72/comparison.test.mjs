import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {read} from '../T33/revision.mjs'

const table=name=>read(import.meta.url,name)
const earlier=(name,arm)=>table('../T28/'+name).filter(r=>!arm||r.provider===arm)
const candidate={readers:table('readers'),activity:table('activity'),comparison:table('comparison')}
const input=earlier('pins')
const sites=earlier('trials')
const source=earlier('readers','both')
const accounts=earlier('activity','reference')
const previous=earlier('activity','both')
const results=earlier('comparison','both')

test('the screened substitutions and reader comparisons are pinned',()=>{
  const pins={
    activity:'5f35a2fba15225d9c6219d0a9b801c96c90f8dab03becf4777fa7564e176cfa5',
    readers:'2b2ec39ab8145fe989c3f216a73f24b852361c9def85b6b0a5ee2842ed858769',
    comparison:'a4513e816a0fce539a992d4f2fe660802f434080b97f726416afa96f55475d18',
  }
  for(const [file,pin] of Object.entries(pins)){
    const text=readFileSync(new URL(file+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
    assert.equal(createHash('sha256').update(text).digest('hex'),pin)
  }
  const prior=earlier('products')
  const replacements=table('../T70/products')
  const parents={
    d:'82be1eee6d2739e6a86dbe2cf6f3acecb2e345f9c50492d3956a2ea18addae81',
    o:'e9fd55b8c4149ded83562efec4d31bd53c5dacd04fbd06fbc3ce4bf494c227a3'
  }
  assert.equal(replacements.length,7)
  for (const [i,m] of replacements.entries()){
    const p=prior[i]
    assert.deepEqual([m.family,m.member,m.before],[p.family,p.member,p.generated_sha256])
    assert.equal(m.after,p.member==='0'?parents[p.family]:m.before)
  }
})

function validate({readers,activity,comparison}){
  assert.equal(input.length,20)
  const ids=input.map(r=>r.id)
  for(const set of [readers,activity,comparison,sites,source,accounts,previous,results]){
    assert.deepEqual(set.map(r=>r.id),ids)
  }
  const summary={d:[],o:[]}
  for(const [i,site] of sites.entries()){
    const c=comparison[i],a=activity[i],r=readers[i],b=source[i],before=results[i]
    const end=Number(site.stop)
    assert.deepEqual([c.provider,a.provider],['candidate','candidate'])
    assert.deepEqual([r.recording_sha256,r.reader_sha256],[input[i].replay_sha256,input[i].reader_sha256])
    assert.deepEqual([r.reads,r.registry],[b.resolved,'5334'])
    assert.deepEqual([+r.states,+r.packets,+r.checks],[end+1,end+1,Math.floor(end/50)+1])
    assert.deepEqual([r.states,r.packets,r.checks],[b.states,b.views,b.checks])
    assert.equal(r.mismatches,c.checks)
    assert.equal(+r.exit,Number(+c.checks>0))
    for (const [first,count,length,step] of [
      [c.first_state,c.states,r.states,1], [c.first_check,c.checks,r.checks,50],
      [c.first_view,c.views,r.packets,1], [c.first_sample,c.samples,end-9,1],
      [r.first_sample_vs_prior,r.changed_samples_from_prior,end-9,1]
    ]){
      assert.ok(Number.isInteger(+count) && +count>=0 && +count<=+length)
      assert.equal(first==='-',+count===0)
      if(+count) assert.ok(+first>=0 && +first<=end && +first%step===0)
    }
    assert.equal(c.same_requests,'true')
    assert.equal(c.same_play,String(+c.samples===0))
    assert.equal(c.exact,String([c.states,c.checks,c.views,c.entries].every(v=>v==='0')))
    assert.equal(c.same_play,before.same_play)
    assert.equal(c.exact,before.exact)
    for (const field of ['order_count','requests','remaining','reclaimed_mass','reclaimed_energy','final_mass_store','final_energy_store']){
      assert.equal(a[field],accounts[i][field])
      assert.equal(a[field],previous[i][field])
    }
    const ticks=['first_moving','first_reclaim','first_empty','first_credit','last_credit']
    if(c.same_play==='true')for(const field of ticks)assert.equal(a[field],accounts[i][field])
    if(!+r.changed_samples_from_prior)for(const field of ticks)assert.equal(a[field],previous[i][field])
    if(site.order_tick==='120'&&site.action==='split'){
      const credit=[accounts[i],previous[i],a].map(q=>Number(q.last_credit))
      assert.ok(credit.every(v=>Number.isInteger(v)&&v>=120&&v<=end))
      summary[site.family].push([site.id,...credit,+before.samples,+c.samples])
    }
  }
  const sum=(series,key)=>series.reduce((n,v)=>n+Number(v[key]),0)
  assert.deepEqual(['states','checks','mismatches','exit'].map(k=>sum(readers,k)),[6620,148,24,10])
  assert.deepEqual(['states','checks','views','entries','samples'].map(k=>sum(comparison,k)),[534,24,530,842,149])
  assert.deepEqual(['states','checks','packets','samples'].map(k=>sum(readers,'changed_'+k+'_from_prior')),[301,17,297,51])
  assert.equal(comparison.filter(r=>r.exact==='true').length,7)
  assert.equal(comparison.filter(r=>r.same_play==='true').length,15)
  assert.deepEqual(summary.d,[['dsplit',138,138,138,0,0],['dturn',137,138,138,10,10],['dhold',251,247,249,8,5]])
  assert.deepEqual(summary.o,[['osplit',212,147,146,69,82],['oturn',150,147,147,12,12],['ohold',267,256,258,29,40]])
  for(const [family,series] of Object.entries(summary)){
    assert.equal(series.some(([_,ref,old,now])=>Math.abs(now-ref)>Math.abs(old-ref)),family==='o')
    assert.equal(series.some(([,,,,old,now])=>old>0&&now===0),false)
  }
}

test('neither family recovers a full public sequence on the original synthetic cases',()=>validate(candidate))
for(const [reason,mutate] of [
  ['missing holdout',data=>data.activity.splice(16,1)],
  ['changed recording',data=>data.readers[5].recording_sha256=data.readers[3].recording_sha256],
  ['wrong source',data=>data.readers[0].reads='RRR'],
  ['lost mismatch',data=>data.readers[4].mismatches='0'],
  ['dropped credit',data=>data.activity[4].last_credit='-'],
  ['invented movement',data=>data.activity[4].first_moving='123'],
  ['altered payout',data=>data.activity[4].reclaimed_mass='42'],
  ['invented public agreement',data=>data.comparison.find(r=>r.id==='osplit').same_play='true'],
  ['early report',data=>data.comparison.find(r=>r.id==='oturn').first_check='103'],
  ['hidden clock loss',data=>data.readers[1].states='360'],
]){
  test('the comparison rejects '+reason,()=>{
    const changed=structuredClone(candidate)
    mutate(changed)
    assert.throws(()=>validate(changed),assert.AssertionError)
  })
}
