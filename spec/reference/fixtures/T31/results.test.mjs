import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {records} from '../../audit.mjs'

const source = name => readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
const table = name => records(source(name),name)
const survey = table('../T25/sim-11')
const samples = {summary:table('summary'),classes:table('classes'),adjacent:table('adjacent')}
const arms = ['empty','model','walk','both','full']
const trials = ['completea', ...['adaptive','medium','random','tech','techcheat','turtlecheat'].map(x=>'matrix-ai-'+x)]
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
  assert.deepEqual(summary.map(r=>r.trial+'/'+r.arm),trials.flatMap(name=>arms.map(k=>name+'/'+k)))
  assert.deepEqual(adjacent.map(r=>[r.trial,r.from,r.to]),trials.flatMap(name=>[
    [name,'model','both'],[name,'both','full']]))
  const keys=classes.map(r=>[r.trial,r.arm,r.lane,r.family,r.owner,r.role].join('/'))
  assert.equal(keys.length,161)
  assert.equal(keys.length,new Set(keys).size)
  let used=0
  for (const name of trials) {
    const s=survey.find(r=>r.trial===name)
    const long=name==='completea'
    assert.equal(s.fixture,long?'T03':'T04')
    assert.equal(s.map_read,'true')
    assert.equal(s.registry,'true')
    const parts=summary.filter(r=>r.trial===name)
    for (const row of parts) {
      const arm=row.arm
      assert.equal(row.replay_sha256,s.replay_sha256)
      assert.equal(row.army,parts[0].army)
      assert.match(row.army,/^[01]$/)
      assert.equal(row.walk,String(['walk','both','full'].includes(arm)))
      assert.equal(row.model,String(['model','both','full'].includes(arm)))
      assert.equal(row.exit,+row.native_mismatches?'1':'0')
      assert.equal(row.native_mismatches,row.different_checks)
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
      const group=classes.filter(c=>c.trial===name && c.arm===arm)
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
      if (!long && arm==='model') {
        assert.deepEqual(group.map(c=>c.role),['primary_beam'])
        assert.equal(row.first_state,'61')
        assert.equal(row.first_entry,'61')
        assert.equal(row.first_check,'100')
      }
    }
    for (const edge of adjacent.filter(r=>r.trial===name)) {
      assert.equal(+edge.common,Math.min(...parts.filter(p=>[edge.from,edge.to].includes(p.arm)).map(r=>+r.common)))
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

test('T31 full substitution agrees with T25 and all four comparisons account for changed updates',()=>check(samples))
test('T31 canonical table identities',()=>{
  for (const [name,pin] of Object.entries({
    summary:'b3b497ffd5142b287d647ffc21ee918b778def4308db234ac488b7e614199558',
    classes:'451ef5262ba3c52d788bbd808161140ec48718da447d5d3f228fca25b15a1975',
    adjacent:'217f850e967333aa271eeede5f0f3f0020843239b0426e87fe9a0e51b24027ad'
  })) assert.equal(createHash('sha256').update(source(name)).digest('hex'),pin)
})
test('T31 rejects changes even without consulting its digest pins',()=>{
  for (const [table,index,key,value] of [
    ['summary',1,'missing_states','200'],['summary',2,'model','true'],['summary',3,'replay_sha256','0'.repeat(64)],
    ['summary',4,'checks','217'],['summary',4,'different_states','5790'],['summary',6,'first_check','61'],
    ['classes',0,'owner','0'],['classes',1,'updates','1'],['classes',0,'role','other'],
    ['adjacent',0,'from','empty'],['adjacent',0,'nonbeam_changes','2000000'],['adjacent',3,'first_view','62']
  ]) {
    const changed=structuredClone(samples)
    changed[table][index][key]=value
    assert.throws(()=>check(changed),assert.AssertionError)
  }
})
