import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

function rows(file) {
  const text = readFileSync(new URL(file + '.tsv',import.meta.url),'utf8').trimEnd()
  const [header,...data] = text.split(/\r?\n/).map(line => line.split('\t'))
  assert(data.length)
  return data.map(row => {
    assert.equal(row.length,header.length)
    assert(row.every(s => /^[A-Za-z0-9_.+-]+$/.test(s)))
    return Object.fromEntries(header.map((key,i) => [key,row[i]]))
  })
}
const scenes = rows('scenes')
const readers = rows('readers')
const checks = rows('checks')
const outcomes = rows('outcomes')
const health = rows('health')
const projectiles = rows('projectiles')
const carrier = rows('carrier')
const entries = rows('entries')
const deltas = rows('deltas')
const profiles = {
  ref: ['reference','-'],
  cand3: ['proposal3','9a22e1e9733ee37f5c165c9724a39594fb6a6937027524424b6058bc498f9ec0'],
  cand4: ['control4','e58b9a2a348b548f00c35203a4a219e02533740a07c45285ea631b7c0d0d52d0']
}
const select = (list,trial,provider) => list.filter(r => r.trial === trial && (!provider || r.provider === provider))
const path = (data,trial,provider) => select(data,trial,provider).map(({provider,...r}) => r)

test('Seven independent recordings and 42 readers preserve clean and observed streams',() => {
  assert.deepEqual(scenes.map(r => r.trial),['clear','center','ahead','west','centerorder','aheadorder','westorder'])
  assert.equal(new Set(scenes.map(s => s.replay_sha256)).size,7)
  assert.equal(readers.length,42)
  assert.equal(checks.length,168)
  for (const scene of scenes) {
    const {trial} = scene
    const ref = select(checks,trial,'reference')
    assert.deepEqual(ref.map(s => +s.beat),[0,50,100,150,200,250,300,350])
    assert.notEqual(scene.clean_sha256,scene.observer_sha256)
    for (const [label,[provider,model]] of Object.entries(profiles)) {
      const trialRows = select(readers,trial)
      const clean = trialRows.find(r => r.reader === label)
      const observed = trialRows.find(r => r.reader === label+'obs')
      const list = select(checks,trial,provider)
      assert.deepEqual(list.map(s => s.beat),ref.map(s => s.beat))
      const text = list.map(r => r.beat+' '+r.check+'\n').join('')
      assert.equal(clean.checks_sha256,createHash('sha256').update(text).digest('hex'))
      const failed = list.filter((s,i) => s.check !== ref[i].check)
      assert.equal(failed.length,label === 'ref' ? 0 : 7)
      for (const r of [clean,observed]) {
        assert.equal(r.model_sha256,model)
        assert.equal(+r.mismatches,failed.length)
        assert.equal(+r.exit,failed.length ? 1 : 0)
        assert.equal(+r.other_warnings,7)
        assert.equal(+r.carrier_reads,1)
      }
      for (const key of ['live_entries','state_sha256','checks_sha256','views_sha256','entries_sha256']) {
        assert.equal(clean[key],observed[key])
      }
    }
  }
})

test('Autonomous and conditional attacks preserve health and motion on control 4',() => {
  const expected = {
    center:[226,272,286],ahead:[225,271,291],west:[234,282,299],
    centerorder:[226,272,286],aheadorder:[225,271,291],westorder:[234,282,296]
  }
  assert.equal(outcomes.length,21)
  for (const {trial} of scenes) {
    const [reference,proposal,control] = select(outcomes,trial)
    assert.equal(reference.public_sha256,control.public_sha256)
    for (const table of [carrier,health,projectiles]) {
      assert.deepEqual(path(table,trial,'reference'),path(table,trial,'control4'))
    }
    for (const r of [reference,proposal,control]) {
      const {provider} = r
      const target = trial !== 'clear'
      const events = select(health,trial,provider)
      assert.equal(+r.unit_samples,target ? 289 : 148)
      assert.equal(r.first_queue,target ? '222' : '-')
      assert.equal(r.first_attacking,r.first_queue)
      assert.equal(r.first_horizontal_change,target ? '223' : '-')
      const issued = trial === 'westorder' || trial.endsWith('order') && provider === 'proposal3'
      assert.equal(r.ordered,issued ? '280' : '-')
      const shots = select(projectiles,trial,provider)
      assert.deepEqual([shots[0].beat,shots[0].created],['31','2'])
      assert.equal(+r.projectiles_since_220,shots.slice(1).reduce((n,s) => n+Number(s.created),0))
      if (!target) {
        assert.equal(events.length,0)
        assert.equal(shots.length,1)
        continue
      }
      assert.deepEqual([events[0].tick,events[0].target_hp],['220','16000'])
      if (provider === 'proposal3') {
        assert.equal(events.length,1)
        assert.equal(r.first_hp_loss,'-')
        assert.equal(r.target_hp_360,'16000')
        assert.equal(shots.length,1)
        continue
      }
      assert.deepEqual([+r.first_hp_loss,+r.zero_hp,+r.first_removed],expected[trial])
      assert.deepEqual([+events[1].tick,+events.at(-2).tick,+events.at(-1).tick],expected[trial])
      assert.equal(events.at(-2).target_hp,'0')
      assert.equal(events.at(-1).target_hp,'-')
      assert(shots.slice(1).every(s => +s.beat > +r.zero_hp))
      for (let i=1;i<events.length;i++) {
        assert(+events[i].tick > +events[i-1].tick)
        if (events[i].target_hp !== '-') assert(+events[i].target_hp < +events[i-1].target_hp)
      }
    }
  }
})

test('The remaining entry and complete native disagreement remain explicit',() => {
  assert.equal(deltas.length,21)
  for (const r of deltas) {
    const examples = select(entries,r.trial).filter(e => e.before === r.before && e.after === r.after)
    const first = examples[0]
    assert.deepEqual([first.beat,first.lane,first.id_hex],['5','e','50000000'])
    assert.notEqual(first.before_value,first.after_value)
    assert.deepEqual([r.first_state,r.first_check,r.first_view,r.first_entry],['5','50','5','5'])
    assert.deepEqual([r.states,r.checks,r.views,r.e_50000000],['356','7','356','356'])
    assert.equal(+r.entries,356+Number(r.other_entries))
    if (r.trial === 'clear' || r.before === 'reference' && r.after === 'control4') {
      assert.equal(examples.length,1)
      assert.equal(+r.other_entries,0)
      assert.equal(+r.public_rows,0)
    } else {
      assert.equal(examples.length,2)
      assert.equal(r.first_other_entry,examples[1].beat)
      assert.equal(+r.first_public,+r.first_other_entry+1)
      assert(+r.other_entries > 0 && +r.public_rows > 0)
    }
  }
})
