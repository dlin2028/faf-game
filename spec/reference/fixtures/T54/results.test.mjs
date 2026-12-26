import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
const t28 = file => {
  const [head,...rows] = read('../T28/'+file+'.tsv').trimEnd().split(/\r?\n/)
  return rows.map(line=>Object.fromEntries(line.split('\t').map((s,i)=>[head.split('\t')[i],s])))
}
const pins=t28('pins')
const products=t28('products')
const old=t28('observations')
const ids=['dsplit','dturn','osplit','oturn','dhold','ohold']
const fresh=['dnew','onew']
const controls=['droot','oroot','dsingle','osingle','dquiet','oquiet','absent']
const scenes=[...ids,...controls,...fresh]
const spaced={d:'0d838145c7f7df0a49e5d680b17d087cd307d626d9434d3b8973175b8d12df62',o:'9bbf6b0fc4adda48b38f66aa3fa09e9489eebab4b375a426983d207848f0114e'}
const digest=/^[0-9a-f]{64}$/
const load=()=>JSON.parse(read('results.json'))
function validate(data) {
  assert.equal(data.manifest,'8dc8f37c536edccc310f03dde8c78f0783ef52ad655dffad216f737c5b509bab')
  assert.equal(data.server,pins[0].server_sha256)
  assert.equal(data.reader,pins[0].reader_sha256)
  const base=data.runs.filter(r=>r.arm==='base'&&ids.includes(r.id))
  assert.deepEqual(base.map(r=>r.id),ids)
  assert.equal(data.runs.length,2*scenes.length)
  const keys=new Set()
  for(const r of data.runs) {
    assert(!keys.has(r.arm+r.id))
    assert(scenes.includes(r.id))
    const f=r.id==='absent'?'d':r.id[0]
    const split=ids.includes(r.id)||fresh.includes(r.id)
    const root=r.id.endsWith('root')
    const single=r.id.endsWith('single')
    const quiet=r.id.endsWith('quiet')
    const members=products.filter(p=>p.family===f)
    keys.add(r.arm+r.id)
    assert(['base','spaced'].includes(r.arm))
    assert.equal(r.scale,split||root||quiet?'eligible':'absent')
    assert.equal(r.unsupportedOwners,2)
    assert.match(r.replay,digest)
    assert.match(r.observer,digest)
    assert.notEqual(r.observer,r.clean)
    const p=pins.find(row=>row.id===r.id)
    for(const key of ['terrain','save','scenario','match','clean']){
      assert.match(r[key],digest)
      if(p) assert.equal(r[key],p[key+'_sha256'])
    }
    assert.equal(r.registry,5334)
    assert.deepEqual(r.exit,[0,0,0])
    assert.equal(r.mismatches,0)
    assert.equal(r.stop,360)
    assert.deepEqual(r.warnings,Array(3).fill([1,5,1,0]))
    assert.equal(r.samples,r.stop-9)
    const checks=1+Math.floor(r.stop/50)
    assert.equal(r.reports.length+r.missing,checks)
    assert.deepEqual(r.reports,[...new Set(r.reports)].sort((a,b)=>a-b))
    assert(r.reports.every(beat=>beat%50===0&&beat>=0&&beat<=r.stop))
    for(const [key,count] of Object.entries({states:r.stop+1,checks,views:r.stop+1,entries:r.entries[0]})){
      const [n,...hashes]=r[key]
      assert(n>0&&n===count)
      assert.equal(hashes.length,['states','checks'].includes(key)?3:2)
      assert.equal(new Set(hashes).size,1)
      assert.match(hashes[0],digest)
    }
    const first=r.rows[0]
    assert.equal(first[0],10)
    const payment=[], moving=[]
    let prior=[0,0],request
    for(const [i,row] of r.rows.entries()) {
      assert.equal(row.length,13)
      assert(row.every(Number.isFinite))
      const [tick]=row
      const end=r.rows[i+1]?.[0]??r.stop+1
      assert(tick<end&&end<=r.stop+1)
      assert(row.slice(1,5).every(v=>Number.isInteger(v)&&v>=0))
      assert(row.slice(7,9).every(v=>v===0||v===1))
      if(tick<=120) request=row
      if(row[7]) for(let t=tick;t<end;t++)moving.push(t)
      const pair=row.slice(9,11)
      if(pair.some((v,k)=>v!==prior[k])) {
        assert(pair.every((v,k)=>v>prior[k])&&tick>120)
        payment.push([tick,...pair])
      }
      prior=pair
    }
    const empty=[0,0,0,0]
    const spawned=members.map(p=>+p.expected_split_count).concat([0]).slice(0,4)
    assert.deepEqual(request.slice(1,5),split||quiet?spawned:root?[1,0,0,0]:single?[0,1,0,0]:empty)
    assert.equal(r.orders,split?(f==='d'?5:8):root||single?1:0)
    if(split) assert.equal(r.orders,payment.length)
    assert.deepEqual(r.rows.at(-1).slice(1,5),quiet?spawned:empty)
    const active=split||root||quiet
    const initial=active?(r.arm==='base'?'G':'S'):'-'
    const children=members.slice(1).map((_,i)=>split||quiet||(single&&i===0)?'G':'-').join('')
    assert.equal(r.reads,initial+children)
    assert.equal(r.model,active?(r.arm==='base'?members[0].generated_sha256:spaced[f]):'-')
    assert.equal(r.work.length,8)
    assert.deepEqual(r.work.slice(0,5),[1,r.orders,r.orders,r.orders,0])
    assert(r.work.slice(5).every(x=>Number.isFinite(x)&&x>=0))
    if(!r.orders)assert.deepEqual(r.work.slice(5),[0,0,0])
    else assert(r.work[7]>0)
    const gaps=payment.slice(1).map(([tick],i)=>tick-payment[i][0])
    assert.deepEqual(gaps,r.gaps)
    assert.equal(r.longStill,gaps.filter((g,i)=>g>3&&!moving.some(t=>t>=payment[i][0]&&t<payment[i+1][0])).length)
    const previous=old.filter(x=>x.id===(fresh.includes(r.id)?f+'split':r.id)&&x.provider==='group')
    const credits=previous.filter((x,i)=>i&&x.reclaimed_mass!==previous[i-1].reclaimed_mass)
    assert.deepEqual(payment.map(x=>x.slice(1)),credits.map(x=>[+x.reclaimed_mass,+x.reclaimed_energy]))
  }
  assert.equal(base.flatMap(r=>r.gaps).length,33)
  assert(base.every(r=>r.gaps.every(g=>g===3)))
  for(const f of ['d','o']){
    const family=base.filter(r=>r.id[0]===f)
    assert.equal(new Set(family.map(r=>r.scale)).size,1)
    for(const r of family) assert.equal(keys.has('spaced'+r.id),r.scale==='eligible')
  }
}
test('T54 verifies the six generated trials, provider reads, replay coverage and payment gaps',()=>validate(load()))
test('T54 preserves the reviewed public measurements and native comparison counts',()=>{
  const hash=name=>createHash('sha256').update(read(name).replaceAll('\r\n','\n')).digest('hex')
  assert.equal(hash('results.json'),'4e083ae2c0c631a48915cbe2b9d59948ac19488ba8e769bce5306a2390cf170f')
  assert.equal(hash('comparison.tsv'),'22e64dd4e0fd795fffa57c6eddadf26c2ba6cff05f2c5e0652b053924da7d63d')
})
for(const [name,breakIt] of [
  ['changed observer state',r=>r.states[3]='0'.repeat(64)],
  ['missing live check',r=>r.checks[0]--],
  ['unloaded parent',r=>r.reads='-GG'],
  ['changed payment interval',r=>r.gaps[0]++],
  ['missing registration',r=>r.registry--],
  ['an additional engine warning',r=>r.warnings[1][3]++],
  ['ignored synthetic owner limitation',r=>r.unsupportedOwners=0],
  ['a quote with no corresponding start',r=>r.work[2]++],
  ['a falsified eligibility result',r=>r.scale='rejected'],
  ['altered action script',r=>r.clean='1'.repeat(64)],
  ['missing native report silently dropped',r=>r.reports.pop()]
])test('T54 rejects '+name,()=>{
  const data=load()
  breakIt(data.runs[0])
  assert.throws(()=>validate(data),assert.AssertionError)
})
