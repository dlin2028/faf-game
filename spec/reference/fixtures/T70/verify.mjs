import assert from 'node:assert/strict'
import {plan} from './envelope.mjs'

const turn = ['root','single','quiet','split','turn','held']
const cases = ['survey', ...turn.flatMap(test=>['d'+test,'o'+test])]
const variants = ['baseline','spaced']
const registry = 'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0'
const sha = /^[a-f0-9]{64}$/
const select = (rows,key)=>rows.map(row=>row[key])
const sum = rows=>rows.reduce((n,v)=>n+Number(v),0)
const count = r=>sum([r.root,r.child1,r.child2,r.child3])
const fields = (row,keys)=>keys.split(' ').map(k=>row[k])
const number = value=>{
  assert.match(value,/^(0|[1-9]\d*)(\.\d+)?$/)
  assert.ok(Number.isFinite(+value))
  return +value
}

function models({metrics,products}, inputs, children) {
  assert.equal(inputs.length,7)
  assert.equal(metrics.length,7)
  assert.equal(products.length,7)
  const facts = inputs.map((bp,i)=>{
    const {family,member} = bp
    const r = metrics[i], m = products[i]
    for (const row of [r,m]) assert.deepEqual([row.family,row.member],[family,member])
    assert.equal(r.uniform_scale,'0.059999998658895')
    const dims = member!=='0' ? ['0.10000000149012','0.10000000149012','1','1']
      : family==='d' ? ['3.7000000476837','6','4','6'] : ['7.25','9.75','8','10']
    assert.deepEqual(fields(r,'size_x size_z footprint_x footprint_z'),dims)
    assert.equal(m.before,bp.generated_sha256)
    assert.match(m.after,sha)
    assert.equal(m.active,String(member==='0'))
    assert.equal(m.before===m.after,member!=='0')
    assert.equal(+m.slots,member==='0' ? (family==='d'?5:8) : 0)
    return {...r,...bp}
  })
  for (const parent of facts.filter(row=>row.member==='0')) {
    const members = facts.filter(row=>row.family===parent.family)
    const name = parent.blueprint.replace('_prop.bp','_lod0.scm')
    const n = sum(select(members,'expected_split_count'))
    const radii = plan(name,n,children,facts)
    for (const [i,pair] of radii.entries()) {
      for (const [k,axis] of ['x','z'].entries()) {
        const edge = Math.min(parent['size_'+axis],parent['footprint_'+axis])/2
        const offset = pair[k]*parent.uniform_scale
        assert.ok(offset+.5<edge)
        assert.ok(Math.abs((offset/(edge-.5))**2-(i+.5)/n)<1e-12)
      }
    }
  }
}

function intervals(rows,lane,limit,stride) {
  const ticks = []
  for (const {first,last} of rows.filter(r=>r.lane===lane)) {
    assert.ok(number(first)<=number(last) && +last<=limit)
    assert.ok(!ticks.length || +first>ticks.at(-1)+stride)
    assert.equal(+first%stride,0)
    assert.equal(+last%stride,0)
    for (let tick=+first;tick<=+last;tick+=stride) ticks.push(tick)
  }
  return ticks
}

function coverage(t, runs, reports, states, checks) {
  const survey = t.case==='survey'
  const limit = survey?75:t.case.endsWith('quiet')?160:360
  const scheduled = Math.floor(limit/50)+1
  const advances = number(t.advances)
  assert.ok(Number.isInteger(advances) && advances>=limit && advances<=limit+127)
  assert.deepEqual(fields(t,'limit last_beat seed sources reports end'),
    [String(limit),String(limit),survey?'9821':'4165',survey?'1':'3',String(scheduled),'stop'])
  for (const [key,value] of Object.entries(t)) if (key.endsWith('_sha256')) assert.match(value,sha)
  assert.equal(t.terrain_sha256,survey?'c24808dd66bcfa4acd2e995470c341a4b8bb09722afc1bd3c97f2d40f2be2441'
    :'7bfaa55d8e1c44780205e552f834a15a2190b4359d32c41daa67afb7c829743e')
  assert.equal(t.save_sha256,survey?'228ad968880b4ba5055b0b41416525c6270825448912d9acb7ac3cad11fd91dd'
    :'9b737d7786c0b1d6361d985e677cb3f44c454884cf5701cbb630b1ebd35d0544')
  assert.equal(reports.length,scheduled)
  for (const [i,r] of reports.entries()) {
    assert.equal(number(r.beat),50*i)
    assert.equal(r.source,survey?'0':'2')
    assert.ok(number(r.prior_advances)>=+r.beat && +r.prior_advances-+r.beat<=127 && +r.prior_advances<advances)
    assert.equal(r.baseline_match,'true')
    assert.equal(r.group_match,survey?'-':String(!checks.includes(+r.beat)))
  }
  assert.deepEqual(select(runs,'role'),survey ? ['server','reader','observer']
    : ['server','reader','observed','empty','group','group-observed'])
  const [server,reader,observer,,group] = runs
  assert.notEqual(server.script_sha256,observer.script_sha256)
  const bits = t.case.startsWith('d')?3:4
  const expected = survey ? '1111111' : t.case.endsWith('root') ? '1'.padEnd(bits,'0')
    : t.case.endsWith('single') ? '01'.padEnd(bits,'0') : '1'.repeat(bits)
  for (const r of runs) {
    const alt = r.role.startsWith('group')
    const observed = r.role.includes('observe')
    const mismatches = alt?checks.length:0
    const n = r===server ? limit+1 : advances+3
    assert.equal(r.priority,'10')
    assert.equal(+r.states,n)
    assert.equal(+r.checks,Math.ceil(n/50))
    assert.equal(+r.mismatch,mismatches)
    assert.equal(+r.status,Number(mismatches>0))
    assert.equal(+r.warnings,(r===server?4:6)+Number(survey)+mismatches)
    for (const value of fields(r,'script_sha256 states_sha256 checks_sha256')) assert.match(value,sha)
    assert.equal(r.script_sha256,(observed?observer:server).script_sha256)
    if (r===server) {
      assert.deepEqual(fields(r,'base_reads overlay_reads registry registry_sha256'),['-','-','-','-'])
      continue
    }
    assert.equal(r.registry,'5334')
    assert.equal(r.registry_sha256,registry)
    assert.equal(r.base_reads,alt?'0'+expected.slice(1):expected)
    assert.equal(r.overlay_reads,String(alt && expected.startsWith('1')))
    for (const key of ['states_sha256','checks_sha256']) assert.equal(r[key],(alt?group:reader)[key])
  }
  if (!survey) {
    assert.equal(group.states_sha256===reader.states_sha256,states.length===0)
    assert.equal(group.checks_sha256===reader.checks_sha256,checks.length===0)
  }
}

// Each row starts a run of identical public observations up to the next row.
const axes = {
  first_inventory:'root child1 child2 child3 mass_offer energy_offer',
  first_action:'moving reclaiming',
  first_credit:'reclaimed_mass reclaimed_energy',
  first_stores:'mass_store energy_store',
}
const publicFields = Object.values(axes).join(' ')
function expand(rows,limit) {
  assert.equal(rows[0]?.tick,'10')
  const timeline = []
  for (const [i,row] of rows.entries()) {
    const start = number(row.tick)
    const end = i+1<rows.length ? number(rows[i+1].tick) : limit+1
    assert.ok(Number.isInteger(start) && start<end && end<=limit+1)
    if (i>0) assert.notDeepEqual(fields(row,publicFields),fields(rows[i-1],publicFields))
    fields(row,publicFields).forEach(number)
    assert.ok(fields(row,'moving reclaiming').every(v=>v==='0'||v==='1'))
    assert.ok(fields(row,'root child1 child2 child3').every(v=>Number.isInteger(+v)))
    for (let tick=start;tick<end;tick++) timeline.push({...row,tick:String(tick)})
  }
  assert.equal(timeline.length,limit-9)
  return timeline
}

function work(name,activity,records,inputs) {
  const oak = name.startsWith('o')
  const quiet = name.endsWith('quiet')
  const child = name.endsWith('single')
  const split = !child && !name.endsWith('root')
  const subject = child ? [0,1,0,0] : [1,0,0,0]
  const members = inputs.filter(p=>p.family===name[0])
  const targets = split ? [...select(members,'expected_split_count').map(Number),0].slice(0,4) : subject
  for (const r of records) {
    if (+r.tick>120 && !quiet) break
    const before = +r.tick<92 ? [0,0,0,0] : +r.tick<100 ? subject : targets
    assert.deepEqual(fields(r,'root child1 child2 child3').map(Number),before)
    assert.deepEqual(fields(r,'moving reclaiming reclaimed_mass reclaimed_energy'),['0','0','0','0'])
  }
  const ordered = records.filter(r=>+r.tick>=120)
  const last = ordered.at(-1)
  const first = pred=>ordered.find(pred)?.tick??'-'
  const changes = ordered.filter((r,i)=>{
    if (!i) return false
    const earlier = ordered[i-1]
    assert.ok(count(r)<=count(earlier))
    assert.ok(+r.reclaimed_mass>=+earlier.reclaimed_mass && +r.reclaimed_energy>=+earlier.reclaimed_energy)
    return r.reclaimed_mass!==earlier.reclaimed_mass || r.reclaimed_energy!==earlier.reclaimed_energy
  })
  const offered = split ? (oak?[12.8000011,128]:[15,100])
    : child ? (oak?[.800000012,8]:[1.5,10]) : (oak?[6.4000001,64]:[7.5,50])
  assert.deepEqual(fields(ordered[0],'mass_offer energy_offer').map(Number),offered)
  const settled = quiet ? [0,0] : split || child ? offered
    : oak ? [6.39999962,64] : [7.49999952,49.9999962]
  assert.deepEqual(fields(last,'reclaimed_mass reclaimed_energy').map(Number),settled)
  assert.equal(count(last),quiet?sum(targets):0)
  assert.deepEqual(activity,{
    case:name,provider:last.provider,initial:'1',order_count:String(sum(targets)),requests:String(quiet?0:sum(targets)),
    first_moving:first(r=>r.moving==='1'),first_reclaim:first(r=>r.reclaiming==='1'),
    first_credit:changes[0]?.tick??'-',first_empty:first(r=>!count(r)),last_credit:changes.at(-1)?.tick??'-',
    remaining:String(count(last)),reclaim_mass:last.reclaimed_mass,reclaim_energy:last.reclaimed_energy,
  })
}

export function verify(data,inputs,children) {
  models(data,inputs,children)
  assert.deepEqual(select(data.trials,'case'),cases)
  assert.equal(new Set(select(data.trials,'recording_sha256')).size,cases.length)
  for (const key of ['roles','reports','intervals','samples','activity','delta']) {
    assert.ok(data[key].every(r=>cases.includes(r.case)))
  }
  assert.ok(data.intervals.every(r=>['state','check'].includes(r.lane)))
  assert.ok(data.samples.every(r=>variants.includes(r.provider)))
  const result = {live:0,scheduled:0,states:0,checks:0,publicTicks:0,changedTicks:0,delays:{}}
  for (const t of data.trials) {
    const name = t.case
    const byCase = key=>data[key].filter(row=>row.case===name)
    const limit = number(t.limit)
    const states = intervals(byCase('intervals'),'state',limit,1)
    const checks = intervals(byCase('intervals'),'check',limit,50)
    coverage(t,byCase('roles'),byCase('reports'),states,checks)
    result.live += limit+1
    result.scheduled += +t.reports
    if (name==='survey') {
      for (const key of ['intervals','samples','activity','delta']) assert.equal(byCase(key).length,0)
      continue
    }
    const activity = byCase('activity')
    assert.deepEqual(select(activity,'provider'),variants)
    const [before,after] = activity.map(r=>{
      const series = expand(byCase('samples').filter(s=>s.provider===r.provider),limit)
      work(name,r,series,inputs)
      return series
    })
    const changed = keys=>before.filter((r,i)=>keys.split(' ').some(k=>r[k]!==after[i][k]))
    const ticks = changed(publicFields)
    const first = Object.fromEntries(Object.entries(axes).map(([key,keys])=>[key,changed(keys)[0]?.tick??'-']))
    assert.deepEqual(byCase('delta'),[{
      case:name,first_state:String(states[0]??'-'),states:String(states.length),
      first_check:String(checks[0]??'-'),checks:String(checks.length),
      first_sample:ticks[0]?.tick??'-',samples:String(ticks.length),...first,
    }])
    assert.equal(first.first_stores,'-')
    if (name.endsWith('single') || name.endsWith('root')) {
      assert.equal(states.length+checks.length+ticks.length,0)
    } else if (name.endsWith('quiet')) {
      assert.deepEqual([states,checks,ticks],[[100],[100],[]])
    } else {
      assert.equal(states[0],100)
      assert.equal(checks[0],100)
      assert.ok(ticks.length>0)
      assert.equal(activity[0].first_moving,name.endsWith('held')?'121':'-')
      assert.equal(activity[1].first_moving,name.endsWith('held')?'121':name[0]==='d'?'132':'131')
      result.delays[name] = activity[1].last_credit-activity[0].last_credit
    }
    result.publicTicks += before.length
    result.changedTicks += ticks.length
    result.states += states.length
    result.checks += checks.length
  }
  return result
}
