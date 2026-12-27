import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import test from 'node:test'
import {planHash,project,script,select,sha256,t96} from './fixture.mjs'
import {checkLog} from './study.mjs'
import {admit,compare,series} from './lanes.mjs'

const u = 2**-17
const cases = {DB:[95,93],PB:[95-u,93-u],DF:[95,93-u],PF:[95-u,93-2*u]}
const original = readFileSync(resolve(project,'spec/reference/fixtures/T96/observe.lua'),'utf8')
  .replaceAll('\r\n','\n')

function prior(fine) {
  const files = new Map(Array.from({length:11},(_,i) => ['mock'+i,Buffer.from('synthetic')]))
  const clip = Buffer.alloc(200)
  clip.writeFloatLE(fine ? 7+u : 7,144)
  clip.writeFloatLE(7,172)
  files.set(t96.clip,clip)
  files.set(script,Buffer.from(original))
  files.set('receipt.json',Buffer.from(JSON.stringify({
    variant:fine ? 'fine' : 'base',method:'fe5138c49b4dbdd1350ba67391ce6257bf4a3be94be459ad017aad340169c3cc',
    engineCommit:'3478e1617c8d20e97d5ec1789c58b70ebf759406',gameRevision:3840,
    requiredEdition:'sim-32',clockReceipt:sha256('synthetic clock'),
  })))
  return files
}

test('selector, actions, exact input identity and the private receipt',() => {
  const receipts = new Set()
  const actions = s => s.split('\n').filter(line =>
    /Create|:Attach|:Detach|Wait|ForkThread|:Set|:Play|detach-failed|mark\('(begin|precision|spawn|armed|wake|release|mask|end)'/.test(line))
  for (const arm of Object.keys(cases)) {
    const fake = prior(arm.endsWith('F'))
    const target = arm.startsWith('P') ? 'plain' : 'dock'
    const full = original.replace("owner, 'dock')","owner, '"+target+"')")
    for (const mode of ['clean','sampled']) {
      const files = select(arm,mode,fake)
      const text = files.get(script).toString()
      if (mode === 'sampled') assert.equal(text,full)
      else {
        assert.deepEqual(actions(text),actions(full))
        assert.doesNotMatch(text,/:Get|:IsValid|BeenDestroyed|sample\(|record\(/)
      }
      const receipt = JSON.parse(files.get('receipt.json'))
      assert.equal(receipt.files.length,13)
      assert.equal(receipt.target,target)
      assert.equal(receipt.variant,arm)
      assert.equal(receipt.mode,mode)
      assert.equal(receipt.plan,planHash)
      assert.equal(receipt.t96Receipt,sha256(fake.get('receipt.json')))
      for (const {path,bytes,sha256:hash} of receipt.files) {
        assert.equal(files.get(path).length,bytes)
        assert.equal(sha256(files.get(path)),hash)
        if (path !== script) assert.deepEqual(files.get(path),fake.get(path))
      }
      receipts.add(sha256(files.get('receipt.json')))
    }
  }
  assert.equal(receipts.size,8)
  assert.throws(() => select('DF','sampled',prior(false)))
  assert.throws(() => select('DB','invalid',prior(false)))
  assert.throws(() => select('sign','sampled',prior(false)))
  const bad = prior(false)
  bad.get(t96.clip).writeFloatLE(8,172)
  assert.throws(() => select('DB','sampled',bad))
})

function log(arm,clean=false) {
  const [first,last] = cases[arm]
  const lines = []
  const row = (...fields) => lines.push('info: D3V1|'+fields.map(x =>
    typeof x === 'number' ? Number(x.toPrecision(9)) : x).join('|'))
  row(5,'begin',1)
  row(5,'precision',93,93-u,93-2*u,99,99-u)
  for (const [id,x,key] of [['zkt9601',104,'61'],['zkt9602',120,'4294967295']]) {
    row(5,'spawn',id,x,16,80,1,0,0,0)
    if (!clean) row(5,'born',id,key,1,x,16,80,-1,0,0,0)
  }
  for (let t=8;t<=15;t++) {
    if (!clean) {
      const time = t === 9 ? .5 : 1
      if (t !== 8) row(t,'clock',time,time,1)
      row(t,'owner','zkt9601','61',1,104,16,80,1,0,0,'-0')
      const rail = t === 8 ? 103 : t === 9 ? 99 : t >= 14 ? 101 : arm.endsWith('F') ? 97-u : 97
      const x = {root:104,yoke:106,rail,arm:rail-1,tip:rail-3,dock:rail-4,plain:rail-4-u,
        spur:t === 8 ? 103 : t === 9 ? 101 : 99}
      for (const [slot,name] of Object.keys(x).entries()) {
        const z = slot ? 76 : 80
        row(t,'point',slot,name,x[name],16,z,x[name],16,z)
      }
      row(t,'cargo','4294967295',t > 8 && t < 13 ? 'owner' : 'self',
        t === 8 ? 120 : t === 9 ? first : last,16,t === 8 ? 80 : 76)
    }
    if (t === 8) row(t,'armed',2,1,2,5)
    if (t === 10) row(t,'wake')
    if (t === 12) row(t,'release',true)
    if (t === 13) row(t,'mask','rail')
  }
  row(15,'end',1)
  return lines.join('\r\n')+'\r\n'
}

test('match nine projected events, 98 sampled events, the precision sentinel and the release',() => {
  for (const arm of Object.keys(cases)) {
    const sampled = checkLog(log(arm),arm,'sampled')
    const clean = checkLog(log(arm,true),arm,'clean')
    assert.equal(sampled.rows,98)
    assert.equal(clean.rows,9)
    assert.equal(sampled.projection,clean.events)
  }
  const good = log('PB')
  const wake = 'info: D3V1|10|wake\r\n'
  const checked = text => checkLog(text,'PB','sampled')
  checked(good.replace(wake,'').replace('info: D3V1|10|clock',wake+'info: D3V1|10|clock'))
  for (const [a,b] of [
    ['92.9999924','92.99999237'],['born|zkt9602|4294967295','born|zkt9602|61'],
    ['4294967295','4294967296'],['61','061'],['point|6|plain|98.9999924','point|6|plain|99'],
    ['|98.9999924|16|76\r\n','|99|16|76\r\n'],['9|cargo|4294967295|owner|94.9999924','9|cargo|4294967295|owner|95'],
    ['10|cargo|4294967295|owner|92.9999924','10|cargo|4294967295|owner|94.9999924'],
    ['14|cargo|4294967295|self|92.9999924','14|cargo|4294967295|self|96.9999924'],
    ['13|cargo|4294967295|self','13|cargo|4294967295|owner'],['release|true','release|false'],
    [wake,''],[wake,wake+wake],['10|wake','11|wake'],['13|mask','12|mask'],
  ]) {
    assert.ok(good.includes(a),a)
    assert.throws(() => checked(good.replace(a,b)),/line /)
  }
  assert.throws(() => checked(good+'D2V2|extra'))
  assert.throws(() => checked(good+'warning: callback failed'),/diagnostic/)
  assert.throws(() => checkLog(good,'PB','sampled',good),/unrelated/)
  assert.throws(() => checked(log('PF')))
  assert.throws(() => checkLog(good,'PB','clean'))
  assert.throws(() => checkLog(log('PB',true).replace(wake,''),'PB','clean'))
})

function synthetic(arm) {
  const signal = t => t < 8 ? 0 : ({DB:0,PB:1,DF:t === 8 ? 0 : 1,PF:t === 8 ? 1 : 2})[arm]
  const d = n => 'abc'[n].repeat(16)
  const lines = (n,fn) => Array.from({length:n},(_,i) => fn(i)+'\r\n').join('')
  function streams(mode,count,packets) {
    const text = log(arm,mode === 'clean')
    const role = {study:'T98',arm,mode,plan:planHash,files:14,log:sha256(text),receipt:sha256(arm+mode),
      t96Receipt:sha256(arm[1]),...checkLog(text,arm,mode),observations:'tagged rows as predicted',
      clock:{phase:'clock',variant:'U',rows:33,setupWait:4,observations:'clock-as-predicted',
        receipt:sha256('clock'),log:sha256('clock log')}}
    const states = lines(count,t => t+' '+d(signal(t)))
    const checks = '0 '+d(0).repeat(2)+'\r\n'
    if (!packets) return {role,states,checks}
    const views = lines(packets,t => t+' 0 1 2 0 0 0 '+[0,0,signal(t),0,0,0,0].map(d).join(' '))
    const entries = lines(packets,t => t+' u ffffffff '+d(0)+'\r\n'+t+' e 0000003d '+d(0)+
      '\r\n'+t+' e ffffffff '+d(signal(t)))
    return {role,states,checks,views,entries,registry:'synthetic\n'}
  }
  return {advances:33,server:streams('sampled',33),clean:streams('clean',36,38),sampled:streams('sampled',36,37)}
}

test('all six predictions in both reader modes, diagonal last and unilateral packets counted separately',() => {
  const cases = ['DB','PB','DF','PF'].map(id => admit(synthetic(id)))
  const reports = [...series(cases)]
  const results = reports.filter(r => r.pair)
  assert.deepEqual(results.map(r => r.pair),['DB-PB','DB-DF','DF-PF','PB-PF','DB-PF','PB-DF'])
  for (const result of results) {
    assert.ok(result.pass)
    for (const mode of ['clean','sampled']) {
      const t = result.pair === 'PB-DF' ? [8] :
        Array.from({length:['DB-DF','PB-PF'].includes(result.pair) ? 24 : 25},(_,i) => 32-i).reverse()
      for (const lane of ['state','packet','ordered-entry']) assert.deepEqual(result[mode].changed[lane],t)
      assert.equal(result[mode].entries.length,t.length)
      assert.ok(result[mode].entries.every(e => e.i === 2 && e.key === 'e ffffffff'))
    }
  }
  assert.equal(reports[0].shared,37)
  assert.deepEqual(reports[0].coverage.clean.unmatched,{first:37,packets:1,entries:3})
  assert.deepEqual(reports[0].coverage.sampled.unmatched,{first:null,packets:0,entries:0})
  assert.throws(() => [...series(cases.slice(1))],/in order/)
})

test('reject identity, role, clock, state and packet errors even after live coverage',() => {
  for (const mutate of [
    s => s.advances++, s => s.sampled.role.clock.setupWait++, s => s.server.role.clock.rows--,
    s => s.clean.role.mode = 'sampled', s => s.clean.role.projection = sha256('bad'),
    s => s.sampled.role.events = sha256('bad'), s => s.sampled.role.parcel = '4294967296',
    s => s.clean.registry += 'x', s => s.clean.states = s.clean.states.replace('35 a','35 b'),
    s => s.server.states = s.server.states.replace('32 a','32 b'),
    s => s.server.checks = s.server.checks.replace('a','c'),
    s => s.sampled.views = s.sampled.views.replace('36 0 1 2 0 0 0 a','36 0 1 2 0 0 0 b'),
    s => s.sampled.entries = s.sampled.entries.replace('36 e ffffffff a','36 e ffffffff b'),
    s => s.clean.views = s.clean.views.replace('37 0 1 2','37 0 1 1'),
    s => s.clean.views = s.clean.views.replace('37 0 1 2','37 0 1 3'),
    s => s.clean.entries = s.clean.entries.replace('37 e ffffffff','37 e 0000003d'),
    s => s.clean.entries = s.clean.entries.replace('37 e ffffffff','37 e 00000001'),
    s => s.clean.entries = s.clean.entries.replace('37 e ffffffff','37 u ffffffff'),
    s => s.clean.views = s.clean.views.replace('37 0 1 2','38 0 1 2'),
    s => s.clean.entries = s.clean.entries.replace('37 e ffffffff a','37 e ffffffff z'),
    s => s.clean.views = s.clean.views.replace(/37 [^\n]+/,'37 x'),
    s => s.clean.views = s.clean.views.split('35 0 1')[0],
    s => s.sampled.entries += '37 e ffffffff aaaaaaaaaaaaaaaa\r\n',
  ]) {
    const fake = synthetic('DB')
    mutate(fake)
    assert.throws(() => admit(fake),Error,String(mutate))
  }
})

test('late changes to other keys, gaps and diagonal persistence fail each applicable lane',() => {
  const db = admit(synthetic('DB'))
  const pb = synthetic('PB')
  for (const role of [pb.server,pb.clean,pb.sampled]) {
    role.states = role.states.replace('15 bbbbbbbbbbbbbbbb','15 aaaaaaaaaaaaaaaa')
    if (role.views) {
      role.views = role.views.replace(/16 0 1 2 [^\n]+/,s => s.replace('bbbbbbbbbbbbbbbb','aaaaaaaaaaaaaaaa'))
      role.entries = role.entries.replace('17 u ffffffff a','17 u ffffffff b')
        .replace('18 e 0000003d a','18 e 0000003d b')
    }
  }
  const result = compare(db,admit(pb))
  assert.equal(result.pass,false)
  for (const mode of ['clean','sampled']) {
    const miss = result[mode].firstMiss
    assert.deepEqual([miss.state.t,miss.packet.t,miss['ordered-entry'].t],[15,16,17])
    assert.equal(miss['ordered-entry'].key,'u ffffffff')
  }
  const wrong = synthetic('PB')
  for (const role of [wrong.clean,wrong.sampled])
    role.entries = role.entries.replace('32 e 0000003d a','32 e 0000003d b')
  assert.equal(compare(db,admit(wrong)).sampled.firstMiss['ordered-entry'].t,32)
  for (const role of [wrong.clean,wrong.sampled])
    role.entries = role.entries.replace('31 e 0000003d','31 e 0000003e')
  assert.equal(compare(db,admit(wrong)).clean.firstMiss['ordered-entry'].reason,'key')
  const df = synthetic('DF')
  for (const role of [df.clean,df.sampled])
    role.entries = role.entries.replace('9 e ffffffff b','9 e ffffffff c')
  const diagonal = compare(admit(synthetic('PB')),admit(df))
  assert.equal(diagonal.clean.firstMiss['ordered-entry'].t,9)
  assert.equal(diagonal.sampled.firstMiss.state,null)
  function* onlyBase() {
    yield db
    yield admit(pb)
    assert.fail('Opened a held case after rejection')
  }
  assert.equal([...series(onlyBase())].at(-1).pass,false)
})
