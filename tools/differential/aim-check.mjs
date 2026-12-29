import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readBatch, report } from './report.mjs'

const work=process.argv[2]
assert(work,'aim-check.mjs <work root containing phase429 and qualification27>')
const sim97='0a41d2c41afec743347e351e3ba21d85b1453c1c95e32bd726921faf447372bb'
const muzzle='213aefe0ffb70fee7ddb3e2e5ae28b5ea0b40dc0c26ee3288b8eedb5a3727e70'
const turret='59be0f2104a1e5c4de8b926f2d634e33d04c81cc65659407c2182fa5eade6367'
for(const gun of [false,true]){
  const screened=join(work,'phase429',gun?'uxl0021':'')
  const family=gun?'aim429a-':'aim429-'
  const load=name=>report(readBatch(join(work,'qualification27','differential',family+name),screened))
  const before=load('97'),after=load(gun?'turret':'muzzle')
  assert.deepEqual(before.trials.map(t=>t.job),after.trials.map(t=>t.job))
  for(const data of [before,after]){
    const fixed=data===after
    const [result]=data.summary.aim
    assert.equal(data.trials.length,2)
    assert.equal(data.summary.missingReports,0)
    assert(result.active&&result.linked&&result.coincident&&result.activeOnTarget&&result.neutral)
    assert.deepEqual([result.live,result.ordered],[fixed,fixed])
    for(const t of data.trials){
      assert.equal(t.candidate,sim97)
      assert.equal(t.overlay,fixed?(gun?turret:muzzle):null)
      assert.equal(t.first?.tick,fixed?undefined:gun?18:5)
      assert.equal(t.streams.state.live.different,fixed?0:gun?133:96)
      assert.equal(t.streams.checks.live.different,fixed?0:gun?3:2)
      assert.equal(t.events.different,fixed?0:gun?(t.job.probe?872:115):(t.job.probe?400:0))
      if(!t.job.probe)continue
      const {reference:r,candidate:c}=t.events.aim
      assert.deepEqual([r.live,r.direct,r.attributed],gun?[7,0,6]:[25,12,11])
      assert.equal(r.calls[0].tick,gun?18:6)
      if(fixed)assert.deepEqual(r,c)
      else if(gun)assert.equal(c.calls[0].tick,19)
      else assert.notDeepEqual(r.calls[0].beam.xyz,c.calls[0].beam.xyz)
    }
    console.log(JSON.stringify({family,layer:fixed?after.trials[0].overlay:null,
      live:data.trials.filter(t=>t.live).length,ordered:data.trials.filter(t=>!t.events.different).length,
      strict:data.trials.filter(t=>t.strict).length}))
  }
}
