import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {edition} from '../../../forms/editions.mjs'
import {encodeClip, encodeMesh} from '../../../forms/reproduction/reproduce.mjs'

function table(name) {
  const text = readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8')
  const [keys, ...data] = text.trimEnd().split(/\r?\n/).map(line => line.split('\t'))
  return data.map(fields => {
    assert.equal(fields.length, keys.length)
    return Object.fromEntries(keys.map((key,i) => [key, fields[i]]))
  })
}
const cases = table('cases')
const intervals = table('intervals')
const runs = table('../T76/interventions-runs')
const files = table('../T76/interventions-files')
const effects = table('../T76/interventions-effects')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const numbers = rows => rows.length ? rows.join(',') : '-'
const beats = (start, stop) => Array.from({length: +stop - start + 1}, (_,i) => i + Number(start))
const selected = (c, name) => files.find(r => r.test === c.wave && r.label === c[name].slice(2))
const match = c => r => r.wave === c.wave && r.lane === 'e' && r.id_hex === c.id_hex

test('the sampled parent and launcher identify each object independently of actor sequence', () => {
  const actors = table('../T06/actors')
  const objects = table('../T76/identity-objects')
  const keys = table('../T76/identity-keys')
  assert.deepEqual(cases.map(c => c.unit), ['ual0401','url0402','url0001'])
  for (const c of cases) {
    const actor = actors.find(a => a.test === c.wave && a.unit === c.unit)
    assert.deepEqual([actor.seq,actor.order_9,actor.displaced_53], [c.seq,'true','true'])
    assert.equal(actor.model, '/units/' + c.unit + '/' + selected(c,'model').file)
    assert.equal(BigInt(c.object).toString(16), c.id_hex)
    assert.equal(keys.find(match(c)).birth, c.birth)
    const seen = objects.filter(o => o.wave === c.wave && o.id === c.object)
    assert.equal(numbers(seen.map(o => o.tick)), c.observed)
    for (const r of seen) {
      assert.equal(r.enabled,'false')
      for (const role of ['parent','launcher']) {
        assert.equal(r[role],c.owner)
        assert.equal(r[role+'_unit'],c.unit)
        assert.equal(r[role+'_registered'],c.unit)
      }
    }
  }
})

test('the six authored sim-31 inputs encode to the isolated T76 file identities', () => {
  const forms = edition('sim-31')
  const access = table('../T06/access')
  const queries = table('../T06/model-queries')
  const get = (c, key, kind) => {
    const file = selected(c,key)
    const path = '/units/' + c.unit + '/' + file.file
    const record = forms[kind].split('\n').find(line => line.startsWith('{"path":"' + path + '"'))
    assert(record, path)
    const design = JSON.parse(record)
    assert.equal(sha(key === 'model' ? encodeMesh(design) : encodeClip(design)), file.sha256)
    assert(access.find(r => r.vpath === path).data_on.split(',').includes(c.wave))
    return design
  }
  for (const c of cases) {
    const model = get(c,'model','meshes')
    const walk = get(c,'walk','clips')
    const target = +c.beam_slot
    const hits = queries.filter(q => q.model === model.path && q.tests.split(',').includes(c.wave)
      && q.status === 'hit' && q.index === c.beam_slot && q.selector === c.selector)
    assert(hits.some(h => h.api === 'cfunc_CollisionBeamEntity__initL' && h.arg === '6'))
    assert.equal(numbers(hits.filter(h => h.api === 'cfunc_CreateAimControllerL').map(h => h.arg)), c.aim_args)
    const names = model.joints.map(j => j[0])
    assert.equal(names[target], c.selector)
    assert.equal(new Set(names).size, names.length)
    const chain = []
    for (let slot = target; slot >= 0; slot = model.joints[slot][1]) {
      assert(!chain.includes(slot))
      chain.push(slot)
    }
    const tracks = walk.tracks.map(([name]) => names.indexOf(name))
    assert(tracks.every(t => t >= 0))
    assert.equal(numbers(tracks), c.walk_slots)
    assert.equal(numbers(chain), c.chain)
    assert.equal(numbers(chain.filter(t => tracks.includes(t))), c.animated_chain)
    assert.equal(walk.frames, +c.frames)
    assert.equal(numbers(model.joints.flatMap((j,i) => j[1] === target ? [i] : [])), c.children)
    const field = {block:4, beam:6, round:5, plate:5}
    const skin = model.parts.map(p => p[0] === 'panel' ? 0 : p[field[p[0]]])
    assert(skin.every(slot => names[slot]))
    assert.equal(skin.filter(slot => slot === target).length, +c.direct_parts)
  }
})

function valueClass(effect, pass) {
  const cols = ['matches_F','other1','other2','other3','other4']
  const found = cols.filter(k => effect[k].split(',').includes(pass))
  assert(found.length <= 1)
  return found[0] ?? 'R'
}

test('the paired interventions distinguish model-only sensitivity from four distinct outcomes', () => {
  const active = table('../T80/keys')
  const boundaries = table('../T76/interventions-controls')
  const recordings = table('../T06/runs')
  const sums = {live:[0,0],later:[0,0]}
  assert.equal(intervals.length,8)
  for (const c of cases) {
    const relevant = effects.filter(r => r.test === c.wave && r.lane === 'e' && r.entity === c.id_hex)
    const outcome = active.find(match(c))
    const boundary = boundaries.find(r => r.test === c.wave)
    assert.equal(boundary.replay_sha256, recordings.find(r => r.test === c.wave).replay_sha256)
    assert.equal(+boundary.reports, c.wave === 'final2' ? 2 : 1)
    const seen = new Set()
    const records = intervals.filter(row => row.unit === c.unit)
    for (const r of records) {
      for (const beat of beats(r.first,r.last)) {
        assert(!seen.has(beat))
        seen.add(beat)
        assert.equal(r.period, beat <= 60 ? 'live' : 'later')
        const current = relevant.filter(row => +row.first <= beat && beat <= +row.last)
        assert.equal(current.length,1)
        const [m,w,pair] = [c.model,c.walk,c.pair].map(p => valueClass(current[0],p))
        assert.equal(pair,'matches_F')
        if (w === 'R') {
          assert.equal(m,pair)
          assert.deepEqual([r.model,r.walk,r.pair], ['F','R','F'])
          sums[r.period][0]++
        } else {
          assert.equal(new Set(['R',m,w,pair]).size,4)
          assert.deepEqual([r.model,r.walk,r.pair], ['M','W','F'])
          sums[r.period][1]++
        }
      }
    }
    assert.deepEqual([...seen], relevant.flatMap(r => beats(r.first,r.last)))
    for (const [label, suffix] of [['live',''],['later','_later']]) {
      const rows = records.filter(r => r.period === label)
      const list = rows.flatMap(r => beats(r.first,r.last))
      assert.deepEqual(list, list.length ? beats(list[0],list.at(-1)) : [])
      assert.equal(outcome['N_R'+suffix], list.length ? list[0] + '-' + list.at(-1) : '-')
      assert.equal(outcome['N_S'+suffix], '-')
      for (const kind of ['model','walk','pair']) {
        const run = runs.find(x => x.test === c.wave && x.pass === c[kind])
        const n = predicate => rows.filter(predicate).reduce((a,b) => a + +b.last - b.first + 1, 0)
        assert.equal(run.directive,'only')
        assert.equal(run.labels,c[kind].slice(2))
        assert.equal(+run[label+'_entries'], n(r => r[kind] !== 'R'))
        assert.equal(+run[label+'_third'], n(r => ['M','W'].includes(r[kind])))
        assert.equal(run.exit,c.wave === 'final2' ? '1' : '0')
        assert.notEqual(run.check50,'R')
      }
    }
  }
  assert.deepEqual(sums, {live:[22,137],later:[11,2]})
})

test('the T39 delay cases have a model-only arm and lack a generated-walk-only arm', () => {
  const url = cases.find(r => r.unit === 'url0001')
  const source = Object.fromEntries(table('../T39/sources').map(r => [r.name,r.sha256]))
  const gait = table('../T38/variants').find(r => r.arm === 'G0')
  assert.equal(selected(url,'model').sha256, source.model)
  assert.equal(selected(url,'walk').sha256, source.G0)
  assert.equal(gait.sha256, source.G0)
  const controls = table('../T39/passes')
  const later = table('../T55/native-passes')
  const orders = table('../T39/orders')
  for (const name of ['short','long']) {
    const expected = name === 'short' ? [167,169,170,630,630] : [196,198,199,642,0]
    const samples = orders.filter(r => r.case === name)
    const arms = controls.filter(r => r.case === name)
    for (const [arm,read] of [['control','RR'],['empty','RR'],['model','GR'],['G0','GG']]) {
      assert.equal(arms.find(r => r.arm === arm).read,read)
    }
    assert(![...arms,...later.filter(r => r.case === name)].some(r => r.read === 'RG'))
    for (const r of samples) {
      assert.deepEqual([r.first_move,r.last_move,r.accepted], ['53','164','1'])
      assert.deepEqual([r.order,r.first_build,r.helper_2,r.helper_rows].map(Number),expected.slice(0,4))
      assert.equal(r.helper_3,r.helper_2)
      assert.equal(+r.helper_fail, ['G0','G1','G4'].includes(r.arm) ? expected[4] : 0)
    }
  }
})
