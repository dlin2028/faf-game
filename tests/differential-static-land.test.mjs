import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const data = file => table('T544/' + file)
const rows = data('trials')
const arm = run => rows.filter(r => r.run === run)
const sum = (group,names) => names.split(' ').map(k => group.reduce((n,r) => n+Number(r[k]),0))

test('T544 replays both arms until the watched slots fire or the first live difference', () => {
  const scripts = data('recordings'), native = data('native'), plans = data('plan')
  const ids = new Set()
  const pairs = data('pairs')
  assert.equal(pairs.length,16)
  assert.equal(plans.length,7)
  for (const p of pairs) {
    const [,seed,unit,count] = p.id.split('-')
    assert.equal(seed,'422')
    const plan = plans.find(r => r.id === unit)
    assert.deepEqual([p.attached,p.detached,p.clips,p.clocks],['41','250','0','0'])
    const cases = familyCases('cargo'+unit.toUpperCase()+count)
    assert.deepEqual(cases.map(c=>c.probe),[false,true])
    for (const input of cases) {
      const {job,script} = generate(input)
      const id = job.id, record = scripts.find(r => r.id === id)
      assert(!ids.has(id))
      ids.add(id)
      assert.equal(job.unit,unit)
      assert.equal(job.staticModel,plan.model)
      assert.deepEqual(job.clips,[])
      assert.deepEqual([job.size,job.prelude,job.carrier,job.cap,job.at],[+plan.class,+count,'ura0104',500,250])
      assert.equal(job.route.join(),plan.route)
      assert.equal(job.watchedSlots.join(),plan.differentSlots)
      assert.equal(job.parents.join(),plan.refParents)
      assert.equal(record.scriptSHA256,hash('sha256',script))
      const original = native.find(r => r.id === id)
      assert.deepEqual([+original.writerFaults,+original.readerFaults,+original.changedStates,
        +original.changedChecks,+original.wrong],[1,1,0,0,0])
      for (const t of rows.filter(r => r.id === id)) {
        assert.deepEqual([t.scriptSHA256,t.manifestSHA256,t.replaySHA256,t.stored],
          [record.scriptSHA256,record.manifestSHA256,original.nativeSHA256,original.distinct])
      }
    }
  }
  assert.equal(ids.size,32)
  const missed = native.filter(r => +r.distinct !== 11)
  assert.deepEqual(missed.map(r => [r.id,r.missing]),[['cargo-422-ual0111-4-p','500']])
  assert.deepEqual(sum(data('through-cap'),'states checks views entries'),[8016,176,8016,76564])
  const groups = Map.groupBy(data('coverage'),r=>r.status)
  assert.deepEqual(Object.fromEntries([...groups].map(([k,v]) => [k,v.length])),
    {point:4,branch:4,unaligned:3,'no-timer':4,unobserved:1})
  assert.deepEqual(groups.get('unobserved').map(r=>[r.id,r.slot]),[['uec0001','3']])
  assert(groups.get('no-timer').every(r=>r.id==='ope6003'))
})

test('T544 holds the body and earlier draws fixed through four measured surface crossings', () => {
  const branches = data('first-branch'), draws = data('actual-draws'), changes = data('branch-changes')
  const calls = Map.groupBy(draws,d=>d.id)
  assert.deepEqual(branches.map(r=>[+r.tick,+r.slot,+r.firstHelperDifference]),
    [[287,2,42],[286,4,38],[275,2,28],[268,2,18]])
  for (const r of branches) {
    const d = calls.get(r.id)
    const select = provider => d.filter(t=>t.provider===provider)
    const ref = select('reference'), other = select('sim113'), i = +r.firstHelperDifference-1
    const input = t => [t.tick,t.draw,t.helper,t.inputsAndResult]
    assert.deepEqual(ref.slice(0,i).map(input),other.slice(0,i).map(input))
    assert.deepEqual(input(ref[i]),[r.tick,r.firstHelperDifference,r.refHelper,r.refBoundsResult])
    assert.deepEqual(input(other[i]),[r.tick,r.firstHelperDifference,r.sim113Helper,r.sim113BoundsResult])
    assert.equal(i,+r.scaleDraw)
    assert.equal(+r.draw,i-1)
    assert.equal(r.refHelper,'GetRandomInt')
    assert.equal(r.sim113Helper,'GetRandomFloat')
    assert(decode(r.refXYZ)[1]<=12 && decode(r.sim113XYZ)[1]>12)
    const base = changes.find(t => t.id===r.id && t.run==='base')
    assert.deepEqual([base.tick,base.draw],[r.tick,r.firstHelperDifference])
  }
  assert.deepEqual(changes.filter(r=>r.run==='single').map(r=>[r.id,+r.tick,+r.draw]),
    [['cargo-422-uec0001-0-p',287,43]])
})

test('T544 recovers the UEC and URC state failures and keeps their later timer reads separate', () => {
  const fields = 'live ordered markerDiff statesDiff checksDiff viewsDiff entriesDiff native'
  assert.deepEqual(sum(arm('base'),fields),[28,14,16357,900,20,900,900,20])
  assert.deepEqual(sum(arm('single'),fields),[2,1,2004,0,0,0,0,0])
  assert.deepEqual(sum(arm('full'),fields),[32,32,0,0,0,0,0,0])
  assert.deepEqual(sum(arm('full'),'states checks views entries markers stored calls strict'),
    [16032,352,16032,153128,38351,351,746,0])
  const failed = arm('base').filter(r=>!+r.live)
  assert.deepEqual(failed.map(t=>t.id),['uec0001','urc0001'].flatMap(id=>['a','p'].map(k=>'cargo-422-'+id+'-0-'+k)))
  for (const r of failed) assert.deepEqual([+r.first,+r.firstCheck,+r.statesDiff,+r.checksDiff],[276,300,225,5])
  const hashes = data('event-hashes')
  assert.equal(hashes.length,rows.length)
  for (const r of rows) {
    const h = hashes.find(t => t.id===r.id && t.run===r.run)
    assert.equal(h.reference===h.observed,+r.markerDiff===0)
    assert.equal(h.refRows,r.markers)
  }
  const actual = data('read-results').filter(r => r.run==='full')
  assert.equal(actual.length,60)
  assert(actual.every(r=>r.position==='matched' && r.side==='matched' && r.reference===r.candidate))
  const timers = data('read-results').filter(r=>r.run==='single')
  assert.deepEqual(timers.filter(t=>t.side==='different').map(t=>[+t.tick,+t.slot]),[[287,1]])
  assert(data('tails').every(t=>+t.first>500))
})
