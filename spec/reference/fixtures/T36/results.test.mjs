import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {records} from '../../audit.mjs'

const source = name => readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
const table = name => records(source(name),name)
const survey = table('../T25/sim-13')
const samples = {summary:table('summary'),classes:table('classes'),adjacent:table('adjacent')}
const opponents = table('../T04/runs').filter(r=>r.test.startsWith('matrix-ai-'))
const cases = [['own','completea',1],['other','completea',0]]
for (const r of opponents) {
  const fs = r.slot_factions.split(',')
  if(fs.includes('3')) cases.push(['own',r.test,fs.indexOf('3')],['other',r.test,1-fs.indexOf('3')])
  if(fs.includes('4')) cases.push(['four',r.test,fs.indexOf('4')])
}
const first = group => group.length ? String(Math.min(...group.map(c=>+c.first))) : '-'
const total = (group,key) => group.reduce((s,c)=>s+Number(c[key]),0)
const paired = (start,n,length,step=1) => {
  assert.match(n,/^(0|[1-9][0-9]*)$/)
  if (!+n) return assert.equal(start,'-')
  assert.match(start,/^(0|[1-9][0-9]*)$/)
  assert.equal(+start%step,0)
  assert.ok(+start+(+n-1)*step<length)
}

function check({summary,classes,adjacent}) {
  assert.equal(summary.length,73)
  assert.equal(adjacent.length,30)
  const keys=classes.map(r=>[r.view,r.trial,r.arm,r.lane,r.family,r.owner,r.role].join('/'))
  assert.equal(keys.length,243)
  assert.equal(keys.length,new Set(keys).size)
  let used=0
  for(const [view,name,army] of cases) {
    const arms = view==='four' ? ['empty','model','walk','both'] :
      view==='other' ? ['empty','both','full'] : ['empty','model','both','full']
    const match = r=>r.trial===name && r.view===view
    const parts=summary.filter(match)
    assert.deepEqual(parts.map(r=>r.arm),arms)
    const edges=adjacent.filter(match)
    const expected=[]
    if (view!=='other') expected.push(['model','both'])
    if (view!=='four'||army===1) expected.push(['both','full'])
    assert.deepEqual(edges.map(r=>[r.from,r.to]),expected)
    const s=survey.find(r=>r.trial===name)
    const long=name==='completea'
    assert.equal(s.fixture,long?'T03':'T04')
    assert.equal(s.map_read,'true')
    assert.equal(s.registry,'true')
    for (const row of parts) {
      const arm=row.arm
      assert.equal(row.replay_sha256,s.replay_sha256)
      assert.equal(+row.army,army)
      assert.match(row.army,/^[01]$/)
      assert.equal(row.walk,String(['walk','both','full'].includes(arm)))
      assert.equal(row.model,String(['model','both','full'].includes(arm)))
      assert.equal(row.exit,+row.native_mismatches?'1':'0')
      assert.equal(+row.different_checks-Number(row.native_mismatches),Number(long&&arm==='model'))
      if (long) assert.equal(+row.states,+row.end+3)
      else assert.equal(row.end,'-')
      const limit=long?+row.end+1:+s.live_beats
      assert.equal(+row.common,Math.min(+s.live_beats,limit))
      assert.equal(+row.checks,Math.ceil(limit/50))
      assert.equal(+row.missing_checks,+s.live_checks-Number(row.checks))
      assert.equal(+row.missing_states,Math.max(0,+s.live_beats-Number(row.states)))
      paired(row.first_state,row.different_states,Math.min(+s.live_beats,+row.states))
      paired(row.first_check,row.different_checks,+row.common,50)
      paired(row.first_view,row.different_views,+row.common)
      paired(row.first_entry,row.entry_beats,+row.common)
      assert.equal(row.first_view,row.first_entry)
      assert.equal(row.entry_beats,row.different_views)
      if (arm==='empty') {
        assert.equal(row.end,s.live_end)
        assert.equal(+row.entries + +row.entry_beats + +row.different_states + +row.different_checks,0)
      } else {
        assert.ok(+row.entries>=+row.common && +row.entries>=+row.different_entries)
      }
      if (arm==='full') {
        for (const [column,value] of Object.entries({
          end:'reader_end',states:'reader_beats',checks:'reader_checks',
          ...Object.fromEntries(['exit','native_mismatches','first_state','first_check','different_states',
            'different_checks','missing_states','missing_checks'].map(k=>[k,k]))})) assert.equal(row[column],s[value])
      }
      const group=classes.filter(c=>match(c) && c.arm===arm)
      used+=group.length
      assert.equal(first(group),row.first_entry)
      assert.equal(first(group.filter(c=>c.role!=='primary_beam')),row.first_nonbeam)
      assert.equal(total(group,'updates'),+row.different_entries)
      assert.ok(+row.entry_beats<=+row.different_entries)
      for (const c of group) {
        assert.ok(+c.first>=0 && +c.first<=+c.last && +c.last<+row.common)
        assert.ok(+c.updates>0)
        assert.equal(+c.updates,+c.only_control + +c.only_candidate + +c.changed)
        assert.match(c.role,/^(primary_beam|commander|ordinal_[23]|other)$/)
        if (c.role!=='other') {
          assert.equal(c.owner,row.army)
          assert.equal(c.lane,'e')
          assert.equal(c.family,c.role==='primary_beam'?'5':'0')
        }
      }
      if(view==='four') {
        const changed = army===1 && ['model','both'].includes(arm)
        assert.equal(row.first_state,changed?'62':'-')
        assert.equal(row.first_check,changed?'100':'-')
        assert.equal(+row.different_states,changed?489:0)
        if(changed)assert.ok(group.some(c=>c.lane==='u'&&c.owner==='1'&&c.first==='62'))
      }
      if(view==='own' && !long && arm!=='full') {
        const changed = name==='matrix-ai-techcheat' && arm!=='empty'
        assert.equal(row.first_state,changed?'399':'-')
        assert.equal(row.first_nonbeam,changed&&arm==='both'?'453':'-')
      }
      if(view==='other'){
        const own=summary.find(r=>r.view==='own'&&r.trial===name&&r.arm===arm)
        for(const field of Object.keys(row).slice(5,19))assert.equal(row[field],own[field])
      }
    }
    for (const edge of edges) {
      const nodes=[edge.from,edge.to].map(k=>parts.find(x=>x.arm===k) ??
        summary.find(x=>x.trial===name && x.view==='other' && x.arm===k))
      assert.equal(+edge.common,Math.min(...nodes.map(r=>+r.common)))
      if (view==='four' && edge.from==='model')assert.equal(+edge.entry_changes + +edge.state_changes + +edge.check_changes,0)
      for (const k of ['state','check','view']) paired(edge['first_'+k],edge[k+'_changes'],+edge.common,k==='check'?50:1)
      assert.equal(edge.first_entry,edge.first_view)
      assert.ok(+edge.nonbeam_changes<=+edge.entry_changes)
      for (const k of ['entry','nonbeam']) {
        const n=edge[k+'_changes'],start=edge['first_'+k]
        if (+n) assert.ok(+start>=+edge.first_entry && +start<+edge.common)
        else assert.equal(start,'-')
      }
    }
  }
  assert.equal(used,classes.length)
}

test('T36 two perspectives agree on all globals and full matches independent runs',()=>check(samples))
test('T36 canonical table identities',()=>{
  for (const [name,pin] of Object.entries({
    summary:'534de45e6a944df89e69bb35c984b1eb19cf0b9549bf0239354afd2a878e038d',
    classes:'c52488ee3156988da3a03eb1f09ef04c74f6088e09cb5ddf5ba4f5040d6c9524',
    adjacent:'98ea7126906999a12f21dd3f73502b42385283cb6dfd9f7c53c1002180d56a24'
  })) assert.equal(createHash('sha256').update(source(name)).digest('hex'),pin)
})
test('T36 rejects changes even without consulting its digest pins',()=>{
  for (const [table,index,key,value] of [
    ['summary',1,'missing_states','200'],['summary',2,'model','false'],['summary',3,'replay_sha256','0'.repeat(64)],
    ['summary',4,'checks','216'],['summary',4,'different_states','5790'],['summary',6,'first_check','61'],
    ['classes',0,'owner','0'],['classes',1,'updates','1'],['classes',0,'role','other'],
    ['adjacent',0,'from','empty'],['adjacent',0,'nonbeam_changes','2000000'],['adjacent',3,'first_view','62']
  ]) {
    const changed=structuredClone(samples)
    changed[table][index][key]=value
    assert.throws(()=>check(changed),assert.AssertionError)
  }
})
